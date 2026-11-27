import csv
import io
import json
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, File, UploadFile, HTTPException, Depends, Form
from fastapi.responses import StreamingResponse
import pandas as pd
from backend.database import get_db_connection
from backend.security import get_current_user
from backend.schemas.financials import FinancialRecordCreate, ProductCreate
from backend.seed_db import seed_demo_data_for_user
from backend.utils.dates import normalize_period_date, extract_year_from_period
from backend.repositories.analytics import invalidate_analysis_cache
from backend.repositories.financials import (
    get_financial_records,
    get_products,
    delete_all_financial_records,
    delete_all_products,
    insert_financial_record,
    update_financial_record,
    upsert_financial_record,
    insert_product,
    update_product,
    upsert_product,
    get_financial_record_by_id,
    get_product_by_id,
    delete_financial_record,
    delete_product,
)

router = APIRouter(tags=["Financials"])

FIELD_SYNONYMS: Dict[str, List[str]] = {
    "date": ["date", "tarih", "ay", "month", "tarihler", "dönem", "donem", "period", "yıl", "yil"],
    "revenue": ["revenue", "gelir", "ciro", "kazanç", "kazanc", "satis", "satış", "tutar", "gelirler", "satış tutarı", "sales_revenue"],
    "expenses": ["expenses", "gider", "giderler", "expense", "harcama", "harcamalar", "total_expenses"],
    "product": ["product", "ürün", "urun", "hizmet", "ürünler", "urunler", "product_name", "item", "name", "ad", "isim", "ürün adı"],
    "units": ["units", "adet", "miktar", "sales", "satışlar", "satıslar", "sayı", "sayi", "satış adedi", "quantity", "qty"],
    "cost_per_unit": ["cost_per_unit", "birim_maliyet", "maliyet_adet", "birim maliyet", "unit_cost", "cogs_per_unit"],
    "rent_expense": ["rent", "kira", "kiralar", "kira gideri", "rent_expense"],
    "personnel_expense": ["personnel", "personel", "staff", "maaş", "maas", "personel gideri", "personnel_expense", "payroll"],
    "marketing_expense": ["marketing", "pazarlama", "reklam", "reklam gideri", "tanıtım", "marketing_expense"],
    "material_expense": ["material", "malzeme", "hammadde", "cogs", "ürün maliyeti", "urun maliyeti", "malzeme gideri", "material_expense"],
    "other_expense": ["other", "diğer", "diger", "diğer giderler", "other_expense", "misc"],
}

MAPPING_ALIASES = {
    "name": "product",
    "rent": "rent_expense",
    "personnel": "personnel_expense",
    "marketing": "marketing_expense",
    "material": "material_expense",
    "other": "other_expense",
}


def _serialize_record(r: Dict[str, Any]) -> Dict[str, Any]:
    rent = float(r.get("rent_expense") or 0.0)
    pers = float(r.get("personnel_expense") or 0.0)
    mark = float(r.get("marketing_expense") or 0.0)
    mat = float(r.get("material_expense") or 0.0)
    other = float(r.get("other_expense") or 0.0)
    expenses = float(r.get("expenses") or 0.0)
    uncategorized = max(0.0, round(expenses - (rent + pers + mark + mat + other), 2))
    return {
        "id": r["id"],
        "date": r["date"],
        "year": r.get("year") or extract_year_from_period(r["date"]),
        "revenue": float(r["revenue"]),
        "expenses": expenses,
        "profit": float(r["profit"]),
        "rent_expense": rent,
        "personnel_expense": pers,
        "marketing_expense": mark,
        "material_expense": mat,
        "other_expense": other,
        "uncategorized_expense": uncategorized,
    }


def _serialize_product(p: Dict[str, Any]) -> Dict[str, Any]:
    cpu = p.get("cost_per_unit")
    return {
        "id": p["id"],
        "name": p["name"],
        "revenue": float(p["revenue"]),
        "units": int(p["units"]),
        "cost_per_unit": float(cpu) if cpu is not None else None,
        "is_costed": cpu is not None,
    }


def _read_dataframe(file: UploadFile) -> pd.DataFrame:
    filename = (file.filename or "").lower()
    if filename.endswith(".csv"):
        return pd.read_csv(file.file)
    if filename.endswith((".xls", ".xlsx")):
        return pd.read_excel(file.file)
    raise HTTPException(status_code=400, detail="Only CSV or Excel (.csv, .xls, .xlsx) files are supported.")


def _safe_float(val: Any, default: Optional[float] = 0.0) -> Optional[float]:
    if val is None or pd.isna(val) or str(val).strip() == "":
        return default
    try:
        return float(val)
    except (ValueError, TypeError):
        return default


def _safe_int(val: Any, default: int = 0) -> int:
    if val is None or pd.isna(val) or str(val).strip() == "":
        return default
    try:
        return int(float(val))
    except (ValueError, TypeError):
        return default


def _resolve_column_mappings(
    raw_columns: List[str],
    user_mapping: Optional[Dict[str, Optional[str]]] = None,
) -> tuple[Dict[str, Optional[str]], List[str]]:
    lower_to_orig = {c.strip().lower(): c for c in raw_columns}
    resolved: Dict[str, Optional[str]] = {}

    normalized_user_map: Dict[str, Optional[str]] = {}
    if user_mapping:
        for k, v in user_mapping.items():
            canonical = MAPPING_ALIASES.get(k, k)
            normalized_user_map[canonical] = v

    for field, synonyms in FIELD_SYNONYMS.items():
        if field in normalized_user_map:
            chosen = normalized_user_map[field]
            if chosen is None or str(chosen).strip() == "":
                resolved[field] = None
            else:
                chosen_lower = str(chosen).strip().lower()
                if chosen_lower not in lower_to_orig:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Mapped column '{chosen}' for field '{field}' was not found in the uploaded file.",
                    )
                resolved[field] = lower_to_orig[chosen_lower]
        else:
            matched_orig = next(
                (lower_to_orig[col_l] for col_l in lower_to_orig if col_l in synonyms),
                None,
            )
            resolved[field] = matched_orig

    used_cols = {col for col in resolved.values() if col is not None}
    unmatched = [c for c in raw_columns if c not in used_cols]
    return resolved, unmatched


@router.get("/api/data")
def get_financial_data(current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        records = get_financial_records(current_user["id"], conn)
        products = get_products(current_user["id"], conn)
    finally:
        conn.close()

    return {
        "records": [_serialize_record(r) for r in records],
        "products": [_serialize_product(p) for p in products],
    }


@router.get("/api/data/export")
def export_financial_data_csv(current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        records = get_financial_records(current_user["id"], conn)
    finally:
        conn.close()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "date",
        "revenue",
        "expenses",
        "profit",
        "rent_expense",
        "personnel_expense",
        "marketing_expense",
        "material_expense",
        "other_expense",
        "uncategorized_expense",
    ])
    for r in records:
        s = _serialize_record(r)
        writer.writerow([
            s["date"],
            s["revenue"],
            s["expenses"],
            s["profit"],
            s["rent_expense"],
            s["personnel_expense"],
            s["marketing_expense"],
            s["material_expense"],
            s["other_expense"],
            s["uncategorized_expense"],
        ])
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=insightai_financial_records.csv"},
    )


@router.post("/api/demo")
def load_demo_data(current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        counts = seed_demo_data_for_user(current_user["id"], conn, set_default_cash_if_zero=True)
        conn.commit()
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to load demo data: {str(e)}")
    finally:
        conn.close()

    return {
        "status": "success",
        "message": "Demo data loaded successfully.",
        "seeded": counts,
    }


@router.post("/api/upload/preview")
async def preview_upload_file(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    try:
        df = _read_dataframe(file)
        raw_columns = [str(c).strip() for c in df.columns]
        df.columns = raw_columns

        suggested_mapping, unmatched_columns = _resolve_column_mappings(raw_columns)

        if suggested_mapping.get("product"):
            detected_type = "products"
        elif suggested_mapping.get("date") or suggested_mapping.get("expenses"):
            detected_type = "records"
        else:
            detected_type = "unknown"

        sample_df = df.head(5).where(pd.notna(df.head(5)), None)
        sample_rows = []
        for _, row in sample_df.iterrows():
            clean_row = {}
            for col in raw_columns:
                val = row[col]
                if hasattr(val, "isoformat"):
                    clean_row[col] = val.isoformat()
                else:
                    clean_row[col] = val
            sample_rows.append(clean_row)

        return {
            "columns": raw_columns,
            "sample_rows": sample_rows,
            "total_rows": int(len(df)),
            "suggested_mapping": suggested_mapping,
            "unmatched_columns": unmatched_columns,
            "detected_type": detected_type,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Unable to preview file: {str(e)}")


@router.post("/api/upload")
async def upload_file(
    file: UploadFile = File(...),
    column_mapping: Optional[str] = Form(None),
    import_mode: str = Form("merge"),
    current_user: dict = Depends(get_current_user),
):
    mode = (import_mode or "merge").strip().lower()
    if mode not in {"merge", "replace"}:
        raise HTTPException(status_code=400, detail="Invalid import_mode. Supported values: 'merge', 'replace'.")

    parsed_mapping: Optional[Dict[str, Optional[str]]] = None
    if column_mapping:
        try:
            loaded = json.loads(column_mapping)
            if not isinstance(loaded, dict):
                raise ValueError("column_mapping must be a JSON object.")
            parsed_mapping = loaded
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid column_mapping JSON: {str(e)}")

    try:
        df = _read_dataframe(file)
        raw_columns = [str(c).strip() for c in df.columns]
        df.columns = raw_columns

        mapping, unmatched_columns = _resolve_column_mappings(raw_columns, parsed_mapping)

        date_col = mapping.get("date")
        rev_col = mapping.get("revenue")
        exp_col = mapping.get("expenses")
        prod_col = mapping.get("product")
        units_col = mapping.get("units")
        rent_col = mapping.get("rent_expense")
        personnel_col = mapping.get("personnel_expense")
        marketing_col = mapping.get("marketing_expense")
        material_col = mapping.get("material_expense")
        other_col = mapping.get("other_expense")
        cpu_col = mapping.get("cost_per_unit")

        quality_score = 100
        strong_points: List[str] = []
        missing_points: List[str] = []

        total_cells = df.size
        empty_cells = int(df.isna().sum().sum())
        empty_ratio = empty_cells / total_cells if total_cells > 0 else 0.0
        if empty_ratio > 0.2:
            quality_score -= 20
            missing_points.append(f"Dataset contains {empty_ratio * 100:.0f}% empty cells.")
        elif empty_ratio > 0:
            quality_score -= 5
            missing_points.append(f"Dataset contains {empty_ratio * 100:.0f}% empty cells.")
        else:
            strong_points.append("No empty cells detected.")

        negative_issues = False
        for col, label in [(rev_col, "Revenue"), (exp_col, "Expenses"), (units_col, "Units")]:
            if col and pd.to_numeric(df[col], errors="coerce").fillna(0).lt(0).any():
                negative_issues = True
                missing_points.append(f"Negative values detected in {label} column.")
        if negative_issues:
            quality_score -= 15

        if not rev_col:
            quality_score -= 20
            missing_points.append("Revenue column is missing or unmapped.")
        if not exp_col and not prod_col:
            quality_score -= 20
            missing_points.append("Expenses or Product column is missing or unmapped.")

        if len(df) >= 6:
            quality_score = min(100, quality_score + 10)
            strong_points.append("At least 6 periods/rows detected for trend analysis.")
        elif len(df) < 3:
            quality_score -= 10
            missing_points.append("Dataset has fewer than 3 rows; trend confidence is limited.")

        records: List[Dict[str, Any]] = []
        products: List[Dict[str, Any]] = []
        skipped_invalid_dates = 0

        if prod_col:
            uncosted_rows = 0
            for _, row in df.iterrows():
                name_val = str(row[prod_col]).strip() if pd.notna(row[prod_col]) else ""
                if not name_val:
                    continue
                rev_val = _safe_float(row[rev_col], 0.0) if rev_col else 0.0
                units_val = _safe_int(row[units_col], 0) if units_col else 0
                cpu_val = _safe_float(row[cpu_col], None) if cpu_col else None
                if cpu_val is None:
                    uncosted_rows += 1
                products.append({
                    "name": name_val,
                    "revenue": float(rev_val or 0.0),
                    "units": units_val,
                    "cost_per_unit": cpu_val,
                })
            if uncosted_rows > 0:
                missing_points.append(f"{uncosted_rows} product row(s) have no unit cost and are marked as uncosted.")
        else:
            if not date_col:
                quality_score -= 20
                missing_points.append("Date/Period column is missing or unmapped.")
                raise HTTPException(
                    status_code=400,
                    detail="Date/Period column is required for financial records. Use column_mapping or include a Date column.",
                )

            for _, row in df.iterrows():
                norm_date = normalize_period_date(row[date_col] if pd.notna(row[date_col]) else None)
                if not norm_date:
                    skipped_invalid_dates += 1
                    continue

                rev_val = float(_safe_float(row[rev_col], 0.0) or 0.0) if rev_col else 0.0
                exp_val = float(_safe_float(row[exp_col], 0.0) or 0.0) if exp_col else 0.0
                rent_val = float(_safe_float(row[rent_col], 0.0) or 0.0) if rent_col else 0.0
                pers_val = float(_safe_float(row[personnel_col], 0.0) or 0.0) if personnel_col else 0.0
                mark_val = float(_safe_float(row[marketing_col], 0.0) or 0.0) if marketing_col else 0.0
                mat_val = float(_safe_float(row[material_col], 0.0) or 0.0) if material_col else 0.0
                other_val = float(_safe_float(row[other_col], 0.0) or 0.0) if other_col else 0.0

                records.append({
                    "date": norm_date,
                    "year": extract_year_from_period(norm_date),
                    "revenue": rev_val,
                    "expenses": exp_val,
                    "profit": round(rev_val - exp_val, 2),
                    "rent_expense": rent_val,
                    "personnel_expense": pers_val,
                    "marketing_expense": mark_val,
                    "material_expense": mat_val,
                    "other_expense": other_val,
                })

            if skipped_invalid_dates > 0:
                quality_score -= 10
                missing_points.append(f"{skipped_invalid_dates} row(s) skipped due to unparseable dates.")
            elif records:
                strong_points.append("All period dates normalized cleanly to YYYY-MM.")

        quality_score = max(0, min(100, int(quality_score)))

        if not records and not products:
            raise HTTPException(
                status_code=400,
                detail="No valid financial records or product rows could be imported from the file.",
            )

        conn = get_db_connection()
        try:
            if records:
                if mode == "replace":
                    delete_all_financial_records(current_user["id"], conn)
                    for rec in records:
                        insert_financial_record(current_user["id"], rec, conn)
                else:
                    for rec in records:
                        upsert_financial_record(current_user["id"], rec, conn)
            if products:
                if mode == "replace":
                    delete_all_products(current_user["id"], conn)
                    for prod in products:
                        insert_product(current_user["id"], prod, conn)
                else:
                    for prod in products:
                        upsert_product(current_user["id"], prod, conn)
            invalidate_analysis_cache(current_user["id"], conn)
            conn.commit()
        finally:
            conn.close()

        return {
            "status": "success",
            "message": "File imported successfully.",
            "import_mode": mode,
            "records_count": len(records),
            "products_count": len(products),
            "quality_score": quality_score,
            "strong_points": strong_points,
            "missing_points": missing_points,
            "unmatched_columns": unmatched_columns,
            "applied_mapping": mapping,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Unexpected error processing uploaded file: {str(e)}")


def _build_record_payload(record: FinancialRecordCreate) -> Dict[str, Any]:
    normalized_date = normalize_period_date(record.date)
    if not normalized_date:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid date '{record.date}'. Expected formats like YYYY-MM, 'July 2025', or 'Nisan 2026'.",
        )

    profit = round(record.revenue - record.expenses, 2)
    return {
        "date": normalized_date,
        "year": extract_year_from_period(normalized_date),
        "revenue": float(record.revenue),
        "expenses": float(record.expenses),
        "profit": profit,
        "rent_expense": float(record.rent_expense or 0.0),
        "personnel_expense": float(record.personnel_expense or 0.0),
        "marketing_expense": float(record.marketing_expense or 0.0),
        "material_expense": float(record.material_expense or 0.0),
        "other_expense": float(record.other_expense or 0.0),
    }


@router.post("/api/data/record")
def create_financial_record_endpoint(record: FinancialRecordCreate, current_user: dict = Depends(get_current_user)):
    data = _build_record_payload(record)
    conn = get_db_connection()
    try:
        new_id = insert_financial_record(current_user["id"], data, conn)
        invalidate_analysis_cache(current_user["id"], conn)
        conn.commit()
        created = get_financial_record_by_id(current_user["id"], new_id, conn)
    except HTTPException:
        raise
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error adding financial record: {str(e)}")
    finally:
        conn.close()

    return {
        "status": "success",
        "message": "Financial record added successfully.",
        "id": new_id,
        "profit": data["profit"],
        "record": _serialize_record(created) if created else None,
    }


@router.put("/api/data/record/{record_id}")
def update_financial_record_endpoint(
    record_id: int,
    record: FinancialRecordCreate,
    current_user: dict = Depends(get_current_user),
):
    data = _build_record_payload(record)
    conn = get_db_connection()
    try:
        existing = get_financial_record_by_id(current_user["id"], record_id, conn)
        if not existing:
            raise HTTPException(status_code=404, detail="Record not found or you do not have permission to update it.")

        update_financial_record(current_user["id"], record_id, data, conn)
        invalidate_analysis_cache(current_user["id"], conn)
        conn.commit()
        updated = get_financial_record_by_id(current_user["id"], record_id, conn)
    finally:
        conn.close()

    return {
        "status": "success",
        "message": "Financial record updated successfully.",
        "record": _serialize_record(updated) if updated else None,
    }


@router.post("/api/data/product")
def create_product_endpoint(product: ProductCreate, current_user: dict = Depends(get_current_user)):
    data = {
        "name": product.name,
        "revenue": float(product.revenue),
        "units": int(product.units),
        "cost_per_unit": float(product.cost_per_unit) if product.cost_per_unit is not None else None,
    }
    conn = get_db_connection()
    try:
        new_id = insert_product(current_user["id"], data, conn)
        invalidate_analysis_cache(current_user["id"], conn)
        conn.commit()
        created = get_product_by_id(current_user["id"], new_id, conn)
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error adding product: {str(e)}")
    finally:
        conn.close()

    return {
        "status": "success",
        "message": "Product added successfully.",
        "id": new_id,
        "product": _serialize_product(created) if created else None,
    }


@router.put("/api/data/product/{product_id}")
def update_product_endpoint(
    product_id: int,
    product: ProductCreate,
    current_user: dict = Depends(get_current_user),
):
    data = {
        "name": product.name,
        "revenue": float(product.revenue),
        "units": int(product.units),
        "cost_per_unit": float(product.cost_per_unit) if product.cost_per_unit is not None else None,
    }
    conn = get_db_connection()
    try:
        existing = get_product_by_id(current_user["id"], product_id, conn)
        if not existing:
            raise HTTPException(status_code=404, detail="Product not found or you do not have permission to update it.")

        update_product(current_user["id"], product_id, data, conn)
        invalidate_analysis_cache(current_user["id"], conn)
        conn.commit()
        updated = get_product_by_id(current_user["id"], product_id, conn)
    finally:
        conn.close()

    return {
        "status": "success",
        "message": "Product updated successfully.",
        "product": _serialize_product(updated) if updated else None,
    }


@router.delete("/api/data/record/{record_id}")
def delete_financial_record_endpoint(record_id: int, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        record = get_financial_record_by_id(current_user["id"], record_id, conn)
        if not record:
            raise HTTPException(status_code=404, detail="Record not found or you do not have permission to delete it.")

        delete_financial_record(current_user["id"], record_id, conn)
        invalidate_analysis_cache(current_user["id"], conn)
        conn.commit()
    finally:
        conn.close()
    return {"status": "success", "message": "Financial record deleted successfully."}


@router.delete("/api/data/product/{product_id}")
def delete_product_endpoint(product_id: int, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        product = get_product_by_id(current_user["id"], product_id, conn)
        if not product:
            raise HTTPException(status_code=404, detail="Product not found or you do not have permission to delete it.")

        delete_product(current_user["id"], product_id, conn)
        invalidate_analysis_cache(current_user["id"], conn)
        conn.commit()
    finally:
        conn.close()
    return {"status": "success", "message": "Product deleted successfully."}
