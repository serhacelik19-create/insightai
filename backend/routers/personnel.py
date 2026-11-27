from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from backend.database import get_db_connection
from backend.security import get_current_user
from backend.schemas.personnel import PersonnelCreate, PersonnelSyncRequest
from backend.utils.dates import normalize_period_date
from backend.repositories.analytics import invalidate_analysis_cache
from backend.repositories.personnel import (
    get_personnel as repo_get_personnel,
    get_personnel_summary as repo_get_personnel_summary,
    create_personnel as repo_create_personnel,
    update_personnel as repo_update_personnel,
    get_personnel_by_id,
    delete_personnel as repo_delete_personnel,
    sync_personnel_expenses,
)

router = APIRouter(prefix="/api/personnel", tags=["Personnel"])


@router.get("")
def get_personnel(current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        return repo_get_personnel(current_user["id"], conn)
    finally:
        conn.close()


@router.get("/summary")
def get_personnel_summary(current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        return repo_get_personnel_summary(current_user["id"], conn)
    finally:
        conn.close()


@router.post("")
def create_personnel(personnel: PersonnelCreate, current_user: dict = Depends(get_current_user)):
    overtime_hours = float(personnel.overtime_hours or 0.0)
    overtime_rate = float(personnel.overtime_rate or 0.0)
    overtime_expense = round(overtime_hours * overtime_rate, 2)

    conn = get_db_connection()
    try:
        data = {
            "name": personnel.name,
            "surname": personnel.surname,
            "role": personnel.role,
            "monthly_salary": personnel.monthly_salary,
            "overtime_hours": overtime_hours,
            "overtime_rate": overtime_rate,
            "overtime_expense": overtime_expense,
        }
        new_id = repo_create_personnel(current_user["id"], data, conn)
        synced = sync_personnel_expenses(current_user["id"], conn, target_date=personnel.sync_date)
        invalidate_analysis_cache(current_user["id"], conn)
        conn.commit()
        summary = repo_get_personnel_summary(current_user["id"], conn)
        created = get_personnel_by_id(current_user["id"], new_id, conn)
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error adding staff member: {str(e)}")
    finally:
        conn.close()

    return {
        "status": "success",
        "id": new_id,
        "message": "Staff member added successfully.",
        "overtime_expense": overtime_expense,
        "total_monthly_payroll": summary["total_monthly_payroll"],
        "personnel": created,
        "synced_record": synced,
    }


@router.put("/{personnel_id}")
def update_personnel(personnel_id: int, personnel: PersonnelCreate, current_user: dict = Depends(get_current_user)):
    overtime_hours = float(personnel.overtime_hours or 0.0)
    overtime_rate = float(personnel.overtime_rate or 0.0)
    overtime_expense = round(overtime_hours * overtime_rate, 2)

    conn = get_db_connection()
    try:
        existing = get_personnel_by_id(current_user["id"], personnel_id, conn)
        if not existing:
            raise HTTPException(status_code=404, detail="Staff member not found or you do not have permission to update them.")

        data = {
            "name": personnel.name,
            "surname": personnel.surname,
            "role": personnel.role,
            "monthly_salary": personnel.monthly_salary,
            "overtime_hours": overtime_hours,
            "overtime_rate": overtime_rate,
            "overtime_expense": overtime_expense,
        }
        repo_update_personnel(current_user["id"], personnel_id, data, conn)
        synced = sync_personnel_expenses(current_user["id"], conn, target_date=personnel.sync_date)
        invalidate_analysis_cache(current_user["id"], conn)
        conn.commit()
        summary = repo_get_personnel_summary(current_user["id"], conn)
        updated = get_personnel_by_id(current_user["id"], personnel_id, conn)
    finally:
        conn.close()

    return {
        "status": "success",
        "message": "Staff member updated successfully.",
        "overtime_expense": overtime_expense,
        "total_monthly_payroll": summary["total_monthly_payroll"],
        "personnel": updated,
        "synced_record": synced,
    }


@router.delete("/{personnel_id}")
def delete_personnel(
    personnel_id: int,
    sync_date: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user),
):
    conn = get_db_connection()
    try:
        personnel = get_personnel_by_id(current_user["id"], personnel_id, conn)
        if not personnel:
            raise HTTPException(status_code=404, detail="Staff member not found or you do not have permission to delete them.")

        repo_delete_personnel(current_user["id"], personnel_id, conn)
        synced = sync_personnel_expenses(current_user["id"], conn, target_date=sync_date)
        invalidate_analysis_cache(current_user["id"], conn)
        conn.commit()
        summary = repo_get_personnel_summary(current_user["id"], conn)
    finally:
        conn.close()
    return {
        "status": "success",
        "message": "Staff member deleted successfully.",
        "total_monthly_payroll": summary["total_monthly_payroll"],
        "synced_record": synced,
    }


@router.post("/sync")
def sync_personnel_to_month(payload: PersonnelSyncRequest, current_user: dict = Depends(get_current_user)):
    normalized = normalize_period_date(payload.date)
    if not normalized:
        raise HTTPException(status_code=400, detail="Invalid date format. Please provide a valid period such as YYYY-MM.")

    conn = get_db_connection()
    try:
        synced = sync_personnel_expenses(current_user["id"], conn, target_date=normalized)
        if not synced:
            raise HTTPException(
                status_code=404,
                detail=f"No financial record found for period {normalized}. Create the record first before syncing payroll.",
            )
        invalidate_analysis_cache(current_user["id"], conn)
        conn.commit()
    finally:
        conn.close()

    return {
        "status": "success",
        "message": f"Payroll synced to period {normalized}.",
        "synced_record": synced,
    }
