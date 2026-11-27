import json
import asyncio
import logging
from backend.config import settings
from backend.services.ai import call_openrouter, call_gemini
from backend.repositories.financials import get_financial_records, get_products
from backend.repositories.chat import insert_chat_message

logger = logging.getLogger(__name__)


def _build_deterministic_chat_reply(
    current_user: dict,
    message: str,
    records: list,
    products: list,
    lang: str = "en",
) -> str:
    currency = current_user.get("currency") or "USD"
    cash_balance = float(current_user.get("cash_balance") or 0.0)
    bname = current_user.get("business_name") or ("işletmeniz" if lang == "tr" else "your business")
    is_tr = lang == "tr"

    if not records and not products:
        if is_tr:
            return (
                f"{bname} için henüz finansal veri yüklenmemiş. "
                "Veriye dayalı öngörüler almak için CSV/Excel yükleyin, aylık kayıt ekleyin veya demo verisi yükleyin."
            )
        return (
            f"No financial data has been uploaded for {bname} yet. "
            "Upload a CSV/Excel file, add a monthly record, or load demo data to get data-backed insights."
        )

    if is_tr:
        parts = [f"{bname} ({currency}) için çevrimdışı finansal asistan özeti:"]
    else:
        parts = [f"Offline financial assistant summary for {bname} ({currency}):"]

    if records:
        total_rev = sum(float(r["revenue"]) for r in records)
        total_exp = sum(float(r["expenses"]) for r in records)
        total_prof = total_rev - total_exp
        margin = (total_prof / total_rev * 100) if total_rev > 0 else 0.0
        latest = records[-1]
        if is_tr:
            parts.append(
                f"{len(records)} dönemde toplam gelir {total_rev:,.2f} {currency}, giderler {total_exp:,.2f} {currency} "
                f"ve net kâr {total_prof:,.2f} {currency} (%{margin:.1f} marj). "
                f"Son dönem ({latest['date']}): {latest['profit']:,.2f} {currency} kâr."
            )
        else:
            parts.append(
                f"Across {len(records)} period(s), total revenue is {total_rev:,.2f} {currency}, expenses are "
                f"{total_exp:,.2f} {currency}, and net profit is {total_prof:,.2f} {currency} ({margin:.1f}% margin). "
                f"Latest period ({latest['date']}): {latest['profit']:,.2f} {currency} profit."
            )

        avg_prof = total_prof / len(records)
        if avg_prof < 0:
            runway = (cash_balance / (-avg_prof)) if cash_balance > 0 else 0.0
            if is_tr:
                parts.append(f"Nakit bakiyesi ({cash_balance:,.2f} {currency}), ortalama nakit yakım hızıyla ~{runway:.1f} ay ömür sunuyor.")
            else:
                parts.append(f"Cash balance ({cash_balance:,.2f} {currency}) gives ~{runway:.1f} months of runway at average burn.")
        else:
            if is_tr:
                parts.append(f"Nakit bakiyesi {cash_balance:,.2f} {currency} ve aylık ortalama net nakit akışı pozitif.")
            else:
                parts.append(f"Cash balance is {cash_balance:,.2f} {currency} with positive average monthly net cash flow.")

    if products:
        top_prod = max(products, key=lambda p: float(p.get("revenue") or 0.0))
        if is_tr:
            parts.append(f"Gelire göre en yüksek ürün: {top_prod['name']} ({float(top_prod['revenue']):,.2f} {currency}).")
        else:
            parts.append(f"Top product by revenue: {top_prod['name']} ({float(top_prod['revenue']):,.2f} {currency}).")

    msg_lower = message.lower()
    if "api" in msg_lower or "ai" in msg_lower:
        if is_tr:
            parts.append("Yapay zekâ sohbet yanıtları için backend/.env dosyasına OPENROUTER_API_KEY veya GEMINI_API_KEY ekleyin.")
        else:
            parts.append("Configure OPENROUTER_API_KEY or GEMINI_API_KEY in backend/.env to enable conversational LLM responses.")

    return " ".join(parts)


async def process_chat_message(
    user_id: int,
    current_user: dict,
    message: str,
    conn,
    lang: str = "en",
) -> str:
    records = get_financial_records(user_id, conn)
    products = get_products(user_id, conn)
    resolved_lang = "tr" if lang == "tr" else "en"
    response_language = "Turkish" if resolved_lang == "tr" else "English"

    reply = ""
    if not settings.has_ai_key:
        reply = _build_deterministic_chat_reply(current_user, message, records, products, lang=resolved_lang)
    else:
        try:
            system_context = f"""
            You are the business owner's personal AI financial consultant. Your name is 'InsightAI'.
            Business type: {current_user["business_type"]}.
            Business name: {current_user["business_name"]}.
            Currency: {current_user.get("currency", "USD")}.
            Cash balance: {current_user.get("cash_balance", 0.0)}.
            Business financial data: {json.dumps(records, ensure_ascii=False)}
            Business product data: {json.dumps(products, ensure_ascii=False)}

            Speak professionally, constructively, and strictly in {response_language}. Give clear answers grounded strictly in the provided data.
            If asked for something missing from the data, explain what data is missing rather than inventing numbers.
            """

            history_rows = conn.execute(
                "SELECT role, content FROM chat_history WHERE user_id = ? ORDER BY timestamp ASC LIMIT 30",
                (user_id,),
            ).fetchall()

            if settings.has_openrouter:
                messages = [{"role": "system", "content": system_context}]
                for r in history_rows:
                    role = "user" if r["role"] == "user" else "assistant"
                    messages.append({"role": role, "content": r["content"]})
                messages.append({"role": "user", "content": message})

                reply = await asyncio.to_thread(call_openrouter, messages)
            else:
                contents = [{"role": "user", "parts": [system_context]}]
                for r in history_rows:
                    role = "user" if r["role"] == "user" else "model"
                    contents.append({"role": role, "parts": [r["content"]]})

                contents.append({"role": "user", "parts": [message]})

                reply = await asyncio.to_thread(call_gemini, contents)
        except Exception as e:
            logger.warning("LLM chat failed, falling back to deterministic reply: %s", e)
            reply = _build_deterministic_chat_reply(current_user, message, records, products, lang=resolved_lang)

    try:
        insert_chat_message(user_id, "user", message, conn)
        insert_chat_message(user_id, "model", reply, conn)
        conn.commit()
    except Exception as e:
        logger.error("Failed to save chat history: %s", e)

    return reply
