from fastapi import APIRouter, Depends, HTTPException
from backend.database import get_db_connection
from backend.security import get_current_user
from backend.schemas.financials import ActionCreate, ActionUpdate
from backend.repositories.actions import (
    get_actions as repo_get_actions,
    get_action_by_id,
    create_action as repo_create_action,
    update_action_status,
    delete_action as repo_delete_action,
)

router = APIRouter(prefix="/api/actions", tags=["Action Plan"])


@router.get("")
def get_actions(current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        return repo_get_actions(current_user["id"], conn)
    finally:
        conn.close()


@router.post("")
def create_action(action: ActionCreate, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        data = {
            "title": action.title,
            "impact": action.impact,
            "financial_impact_value": action.financial_impact_value,
        }
        new_id = repo_create_action(current_user["id"], data, conn)
        conn.commit()
    finally:
        conn.close()
    return {"status": "success", "id": new_id, "message": "Action item created successfully."}


@router.put("/{action_id}")
def update_action(action_id: int, action: ActionUpdate, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        existing = get_action_by_id(current_user["id"], action_id, conn)
        if not existing:
            raise HTTPException(status_code=404, detail="Action item not found or you do not have permission to update it.")
        update_action_status(current_user["id"], action_id, action.status, conn)
        conn.commit()
    finally:
        conn.close()
    return {"status": "success", "message": "Action item updated successfully."}


@router.delete("/{action_id}")
def delete_action(action_id: int, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        existing = get_action_by_id(current_user["id"], action_id, conn)
        if not existing:
            raise HTTPException(status_code=404, detail="Action item not found or you do not have permission to delete it.")
        repo_delete_action(current_user["id"], action_id, conn)
        conn.commit()
    finally:
        conn.close()
    return {"status": "success", "message": "Action item deleted successfully."}
