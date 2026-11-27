import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from backend.database import get_db_connection
from backend.security import get_current_user
from backend.schemas.chat import ChatRequest
from backend.services.analytics import (
    BENCHMARK_DATA,
    generate_analysis_service,
    get_health_score_service,
    get_financial_summary_service,
)
from backend.services.chat import process_chat_message
from backend.repositories.financials import get_financial_records, get_products
from backend.repositories.chat import get_chat_history, clear_chat_history

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Analytics"])


def _resolve_lang(lang: Optional[str], current_user: dict) -> str:
    candidate = (lang or current_user.get("language") or "en").strip().lower()
    return candidate if candidate in {"en", "tr"} else "en"


@router.post("/api/analyze")
def generate_analysis(
    force: bool = False,
    lang: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user),
):
    resolved_lang = _resolve_lang(lang, current_user)
    conn = get_db_connection()
    try:
        result = generate_analysis_service(current_user, force, conn, lang=resolved_lang)
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return result
    finally:
        conn.close()


@router.get("/api/analytics/summary")
def get_analytics_summary(
    lang: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user),
):
    resolved_lang = _resolve_lang(lang, current_user)
    conn = get_db_connection()
    try:
        records = get_financial_records(current_user["id"], conn)
        products = get_products(current_user["id"], conn)
        return get_financial_summary_service(current_user, records, products, conn, lang=resolved_lang)
    finally:
        conn.close()


@router.get("/api/chat/history")
def get_chat_history_endpoint(current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        return get_chat_history(current_user["id"], conn)
    finally:
        conn.close()


@router.post("/api/chat")
async def chat_with_ai(request: ChatRequest, current_user: dict = Depends(get_current_user)):
    resolved_lang = _resolve_lang(request.lang, current_user)
    conn = get_db_connection()
    try:
        reply = await process_chat_message(current_user["id"], current_user, request.message, conn, lang=resolved_lang)
        return {"reply": reply}
    finally:
        conn.close()


@router.get("/api/health")
def get_health_score(current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        records = get_financial_records(current_user["id"], conn)
        products = get_products(current_user["id"], conn)
    finally:
        conn.close()
    return get_health_score_service(records, products)


@router.get("/api/benchmark/{business_type}")
def get_sector_benchmark(business_type: str, current_user: dict = Depends(get_current_user)):
    return BENCHMARK_DATA.get(business_type.lower(), BENCHMARK_DATA["general"])


@router.post("/api/chat/clear")
def clear_chat_history_endpoint(current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        clear_chat_history(current_user["id"], conn)
        conn.commit()
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error clearing chat history: {str(e)}")
    finally:
        conn.close()
    return {"status": "success", "message": "Chat history cleared successfully."}
