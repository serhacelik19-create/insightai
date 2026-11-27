import json
import asyncio
import logging
from backend.config import settings
from backend.services.ai import call_openrouter, call_gemini
from backend.repositories.financials import get_financial_records, get_products
from backend.repositories.personnel import get_personnel
from backend.repositories.menu import get_menu
from backend.repositories.chat import insert_chat_message

logger = logging.getLogger(__name__)


def _build_deterministic_chat_reply(
    current_user: dict,
    message: str,
    records: list,
    products: list,
    personnel: list,
    menu: list,
) -> str:
    currency = current_user.get("currency") or "USD"
    cash_balance = float(current_user.get("cash_balance") or 0.0)
    bname = current_user.get("business_name") or "your business"

    if not records and not products and not personnel and not menu:
        return (
            f"No financial data has been uploaded for {bname} yet. "
            "Upload a CSV/Excel file, add a monthly record, or load demo data to get data-backed insights."
        )

    parts = [f"Offline financial assistant summary for {bname} ({currency}):"]
    if records:
        total_rev = sum(float(r["revenue"]) for r in records)
        total_exp = sum(float(r["expenses"]) for r in records)
        total_prof = total_rev - total_exp
        margin = (total_prof / total_rev * 100) if total_rev > 0 else 0.0
        latest = records[-1]
        parts.append(
            f"Across {len(records)} period(s), total revenue is {total_rev:,.2f} {currency}, expenses are "
            f"{total_exp:,.2f} {currency}, and net profit is {total_prof:,.2f} {currency} ({margin:.1f}% margin). "
            f"Latest period ({latest['date']}): {latest['profit']:,.2f} {currency} profit."
        )
        avg_prof = total_prof / len(records)
        if avg_prof < 0:
            runway = (cash_balance / (-avg_prof)) if cash_balance > 0 else 0.0
            parts.append(f"Cash balance ({cash_balance:,.2f} {currency}) gives ~{runway:.1f} months of runway at average burn.")
        else:
            parts.append(f"Cash balance is {cash_balance:,.2f} {currency} with positive average monthly net cash flow.")

    if products:
        top_prod = max(products, key=lambda p: float(p.get("revenue") or 0.0))
        parts.append(f"Top product by revenue: {top_prod['name']} ({float(top_prod['revenue']):,.2f} {currency}).")

    if personnel:
        payroll = sum(float(p.get("monthly_salary") or 0.0) + float(p.get("overtime_expense") or 0.0) for p in personnel)
        parts.append(f"Active payroll across {len(personnel)} staff: {payroll:,.2f} {currency}/month.")

    if menu:
        high_cost = [m for m in menu if m.get("sale_price", 0) > 0 and (m.get("portion_cost", 0) / m["sale_price"]) > 0.35]
        if high_cost:
            parts.append(f"Menu food-cost alert: {len(high_cost)} item(s) exceed 35% portion cost ({high_cost[0]['item_name']}).")

    msg_lower = message.lower()
    if "api" in msg_lower or "ai" in msg_lower:
        parts.append("Configure OPENROUTER_API_KEY or GEMINI_API_KEY in backend/.env to enable conversational LLM responses.")

    return " ".join(parts)


async def process_chat_message(user_id: int, current_user: dict, message: str, conn) -> str:
    records = get_financial_records(user_id, conn)
    products = get_products(user_id, conn)
    personnel = get_personnel(user_id, conn)
    menu = get_menu(user_id, conn)

    reply = ""
    if not settings.has_ai_key:
        reply = _build_deterministic_chat_reply(current_user, message, records, products, personnel, menu)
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
            Team/Personnel data: {json.dumps(personnel, ensure_ascii=False)}
            Restaurant menu data: {json.dumps(menu, ensure_ascii=False)}

            Speak professionally, constructively, and in English. Give clear answers grounded strictly in the provided data.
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
            reply = _build_deterministic_chat_reply(current_user, message, records, products, personnel, menu)

    try:
        insert_chat_message(user_id, "user", message, conn)
        insert_chat_message(user_id, "model", reply, conn)
        conn.commit()
    except Exception as e:
        logger.error("Failed to save chat history: %s", e)

    return reply
