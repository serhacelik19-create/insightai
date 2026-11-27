import json
import logging
from fastapi import HTTPException
from backend.config import settings
from backend.services.ai import call_openrouter, call_gemini
from backend.utils.dates import sort_records_chronologically

logger = logging.getLogger(__name__)


def _to_float(val, default: float = 0.0) -> float:
    try:
        if val is None or val == "":
            return default
        return float(val)
    except (ValueError, TypeError):
        return default


def _build_deterministic_commentary(
    stype: str,
    current_profit: float,
    projected_profit: float,
    profit_change: float,
    margin_change: float,
    details: dict,
    lang: str = "en",
) -> str:
    is_tr = lang == "tr"
    if stype == "expense_change":
        monthly_amt = details.get("monthly_amount")
        pct = details.get("change_percent")
        cat = details.get("category", "all")
        if is_tr:
            direction = "artar" if profit_change >= 0 else "azalır"
            change_desc = (
                f"aylık {monthly_amt:+,.2f} gider değişikliği"
                if monthly_amt is not None
                else f"%{pct:+.1f} {cat} gideri değişikliği"
            )
            return (
                f"Gider değişikliği ({change_desc}) senaryosunda tahmini net kâr {abs(profit_change):,.2f} {direction} "
                f"({current_profit:,.2f} -> {projected_profit:,.2f}) ve kâr marjı {margin_change:+.1f} puan değişir."
            )
        direction = "increases" if profit_change >= 0 else "decreases"
        change_desc = (
            f"{monthly_amt:+,.2f}/month expense adjustment"
            if monthly_amt is not None
            else f"{pct:+.1f}% change in {cat} expenses"
        )
        return (
            f"Under this expense change ({change_desc}), projected net profit {direction} by {abs(profit_change):,.2f} "
            f"(from {current_profit:,.2f} to {projected_profit:,.2f}), shifting profit margin by {margin_change:+.1f} percentage points."
        )

    if is_tr:
        direction = "artar" if profit_change >= 0 else "azalır"
        label = "fiyat değişikliği" if stype == "price_change" else "satış hacmi değişikliği"
        note = ""
        if details.get("uncosted_products"):
            note = " Not: Birim maliyeti girilmemiş ürünler 0 maliyetle hesaplandı."
        return (
            f"{label.capitalize()} senaryosunda tahmini net kâr {abs(profit_change):,.2f} {direction} "
            f"({current_profit:,.2f} -> {projected_profit:,.2f}) ve kâr marjı {margin_change:+.1f} puan değişir.{note}"
        )

    direction = "increases" if profit_change >= 0 else "decreases"
    note = ""
    if details.get("uncosted_products"):
        note = " Note: uncosted products were treated as 0 unit cost because no cost_per_unit was provided."
    return (
        f"Under the {stype.replace('_', ' ')} scenario, projected profit {direction} by {abs(profit_change):,.2f} "
        f"(from {current_profit:,.2f} to {projected_profit:,.2f}), shifting profit margin by {margin_change:+.1f} percentage points.{note}"
    )


def run_scenario_analysis_service(
    stype: str,
    params: dict,
    records: list,
    products: list,
    business_type: str,
    lang: str = "en",
) -> dict:
    if not records:
        raise HTTPException(status_code=400, detail="Financial records must exist to run scenario analysis.")

    resolved_lang = "tr" if lang == "tr" else "en"
    sorted_records = sort_records_chronologically(records)
    num_periods = len(sorted_records)

    current_revenue = sum(float(r["revenue"]) for r in sorted_records)
    current_expenses = sum(float(r["expenses"]) for r in sorted_records)
    current_profit = current_revenue - current_expenses
    current_margin = (current_profit / current_revenue * 100) if current_revenue > 0 else 0.0

    projected_revenue = current_revenue
    projected_expenses = current_expenses
    details = {"periods_modeled": num_periods}

    if stype == "price_change":
        price_change_percent = _to_float(
            params.get("price_change_percent") if params.get("price_change_percent") is not None else (params.get("percent") or params.get("value")),
            0.0,
        )
        demand_elasticity = _to_float(params.get("demand_elasticity"), 0.3)
        product_name = str(params.get("product_name") or params.get("product") or "").strip()

        pct = price_change_percent / 100.0
        demand_change_ratio = -pct * demand_elasticity
        demand_multiplier = max(0.0, 1.0 + demand_change_ratio)
        matched_products = [p for p in products if p["name"].lower() == product_name.lower()] if product_name else []

        if not matched_products:
            projected_revenue = max(0.0, current_revenue * (1.0 + pct) * demand_multiplier)
            total_material = sum(float(r.get("material_expense") or 0.0) for r in sorted_records)
            material_delta = total_material * (demand_multiplier - 1.0)
            projected_expenses = max(0.0, current_expenses + material_delta)
        else:
            prod_rev_sum = sum(float(p["revenue"]) for p in matched_products)
            prod_cost_sum = 0.0
            uncosted = []
            for p in matched_products:
                cpu = p.get("cost_per_unit")
                if cpu is None:
                    uncosted.append(p["name"])
                    continue
                prod_cost_sum += float(p["units"]) * float(cpu)

            new_prod_rev = max(0.0, prod_rev_sum * (1.0 + pct) * demand_multiplier)
            projected_revenue = max(0.0, current_revenue + (new_prod_rev - prod_rev_sum))
            cost_delta = prod_cost_sum * (demand_multiplier - 1.0)
            projected_expenses = max(0.0, current_expenses + cost_delta)
            if uncosted:
                details["uncosted_products"] = uncosted

        details.update({
            "price_change_percent": price_change_percent,
            "demand_elasticity": demand_elasticity,
            "demand_change_percent": round((demand_multiplier - 1.0) * 100, 2),
            "product_name": product_name or "all",
        })

    elif stype == "expense_change":
        category = str(params.get("category") or "all").lower()
        monthly_amount = params.get("monthly_amount")
        if monthly_amount is not None and monthly_amount != "":
            monthly_delta = _to_float(monthly_amount, 0.0)
            total_delta = monthly_delta * num_periods
            projected_expenses = max(0.0, current_expenses + total_delta)
            details.update({
                "category": category,
                "monthly_amount": round(monthly_delta, 2),
                "total_expense_delta": round(total_delta, 2),
            })
        else:
            change_percent = _to_float(
                params.get("change_percent") if params.get("change_percent") is not None else (params.get("percent") or params.get("value")),
                0.0,
            )
            if category == "all":
                category_sum = current_expenses
            elif category == "fixed":
                category_sum = sum(
                    float(r.get("rent_expense") or 0.0) + float(r.get("personnel_expense") or 0.0)
                    for r in sorted_records
                )
            elif category in ["rent", "personnel", "marketing", "material", "other"]:
                col_name = f"{category}_expense"
                category_sum = sum(float(r.get(col_name) or 0.0) for r in sorted_records)
            else:
                category_sum = sum(float(r.get("other_expense") or 0.0) for r in sorted_records)

            delta = category_sum * (change_percent / 100.0)
            projected_expenses = max(0.0, current_expenses + delta)
            details.update({
                "category": category,
                "change_percent": change_percent,
                "category_baseline": round(category_sum, 2),
                "total_expense_delta": round(delta, 2),
            })

    elif stype == "revenue_change":
        change_percent = _to_float(
            params.get("change_percent") if params.get("change_percent") is not None else (params.get("percent") or params.get("value")),
            0.0,
        )
        projected_revenue = max(0.0, current_revenue * (1.0 + change_percent / 100.0))
        details.update({"change_percent": change_percent})

    else:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid scenario type '{stype}'. Supported types: price_change, expense_change, revenue_change.",
        )

    projected_profit = projected_revenue - projected_expenses
    projected_margin = (projected_profit / projected_revenue * 100) if projected_revenue > 0 else 0.0
    profit_change = projected_profit - current_profit
    margin_change = projected_margin - current_margin

    ai_powered = False
    ai_commentary = ""
    response_language = "Turkish" if resolved_lang == "tr" else "English"

    if settings.has_ai_key:
        try:
            prompt = f"""
            You are a financial expert consultant. A scenario analysis has been performed for a business.
            Business Type: {business_type}
            Scenario Type: {stype}
            Parameters: {json.dumps(params, ensure_ascii=False)}

            Current Situation: Revenue={current_revenue:.2f}, Expenses={current_expenses:.2f}, Profit={current_profit:.2f}, Margin={current_margin:.1f}%
            Projected Situation: Revenue={projected_revenue:.2f}, Expenses={projected_expenses:.2f}, Profit={projected_profit:.2f}, Margin={projected_margin:.1f}%
            Impact: Profit Change={profit_change:.2f}, Margin Change={margin_change:.1f}%

            Write a concise, constructive analysis of maximum 2 sentences strictly in {response_language} interpreting this scenario's impact.
            """
            if settings.has_openrouter:
                ai_commentary = call_openrouter([{"role": "user", "content": prompt}])
            else:
                ai_commentary = call_gemini([prompt])
            ai_powered = bool(ai_commentary)
        except Exception as e:
            logger.warning("AI scenario commentary failed, falling back to deterministic summary: %s", e)

    if not ai_commentary:
        ai_commentary = _build_deterministic_commentary(
            stype=stype,
            current_profit=current_profit,
            projected_profit=projected_profit,
            profit_change=profit_change,
            margin_change=margin_change,
            details=details,
            lang=resolved_lang,
        )

    return {
        "scenario_type": stype,
        "lang": resolved_lang,
        "current": {
            "total_revenue": round(current_revenue, 2),
            "total_expenses": round(current_expenses, 2),
            "total_profit": round(current_profit, 2),
            "profit_margin": round(current_margin, 2),
        },
        "projected": {
            "total_revenue": round(projected_revenue, 2),
            "total_expenses": round(projected_expenses, 2),
            "total_profit": round(projected_profit, 2),
            "profit_margin": round(projected_margin, 2),
        },
        "impact": {
            "profit_change": round(profit_change, 2),
            "margin_change": round(margin_change, 2),
        },
        "details": details,
        "ai_commentary": ai_commentary,
        "ai_powered": ai_powered,
    }
