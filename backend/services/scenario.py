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
    current_revenue: float,
    current_expenses: float,
    current_profit: float,
    projected_revenue: float,
    projected_expenses: float,
    projected_profit: float,
    profit_change: float,
    margin_change: float,
    details: dict,
) -> str:
    direction = "increases" if profit_change >= 0 else "decreases"
    if stype == "target_profit":
        req_rev = details.get("required_monthly_revenue")
        growth = details.get("required_revenue_growth_pct")
        if req_rev is None:
            return (
                "Target profit cannot be reached solely by scaling revenue because current variable costs exceed revenue. "
                "Reduce variable costs or improve contribution margin first."
            )
        return (
            f"To achieve {details.get('target_monthly_profit', 0):,.2f} monthly profit, monthly revenue needs to reach "
            f"{req_rev:,.2f} ({growth:+.1f}% vs current {details.get('current_monthly_revenue', 0):,.2f}). "
            f"Total projected profit would shift by {profit_change:+,.2f}."
        )
    if stype == "hire_personnel":
        added = details.get("monthly_payroll_added", 0.0)
        return (
            f"Adding {details.get('headcount', 1)} staff member(s) adds {added:,.2f}/month in payroll. "
            f"Across the modeled horizon, net profit {direction} by {abs(profit_change):,.2f} "
            f"(margin {margin_change:+.1f} pp)."
        )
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
) -> dict:
    if not records:
        raise HTTPException(status_code=400, detail="Financial records must exist to run scenario analysis.")

    sorted_records = sort_records_chronologically(records)
    num_periods = len(sorted_records)

    current_revenue = sum(float(r["revenue"]) for r in sorted_records)
    current_expenses = sum(float(r["expenses"]) for r in sorted_records)
    current_profit = current_revenue - current_expenses
    current_margin = (current_profit / current_revenue * 100) if current_revenue > 0 else 0.0

    projected_revenue = current_revenue
    projected_expenses = current_expenses
    details = {"periods_modeled": num_periods}

    if stype == "expense_reduction":
        category = str(params.get("category") or "other").lower()
        reduction_percent = _to_float(
            params.get("reduction_percent") if params.get("reduction_percent") is not None else (params.get("percent") or params.get("value")),
            0.0,
        )
        if category == "all":
            category_sum = current_expenses
        elif category in ["rent", "personnel", "marketing", "material", "other"]:
            col_name = f"{category}_expense"
            category_sum = sum(float(r.get(col_name) or 0.0) for r in sorted_records)
        else:
            category_sum = sum(float(r.get("other_expense") or 0.0) for r in sorted_records)

        reduction_amount = category_sum * (reduction_percent / 100.0)
        projected_expenses = max(0.0, current_expenses - reduction_amount)
        details.update({
            "category": category,
            "reduction_percent": reduction_percent,
            "category_baseline": round(category_sum, 2),
            "savings": round(reduction_amount, 2),
        })

    elif stype == "revenue_increase":
        increase_percent = _to_float(
            params.get("increase_percent") if params.get("increase_percent") is not None else (params.get("percent") or params.get("value")),
            0.0,
        )
        projected_revenue = max(0.0, current_revenue * (1.0 + increase_percent / 100.0))
        details.update({"increase_percent": increase_percent})

    elif stype == "price_change":
        price_change_percent = _to_float(
            params.get("price_change_percent") if params.get("price_change_percent") is not None else (params.get("percent") or params.get("value")),
            0.0,
        )
        demand_elasticity = _to_float(params.get("demand_elasticity"), 0.3)
        product_name = str(params.get("product_name") or params.get("product") or "").strip()

        pct = price_change_percent / 100.0
        # Positive price change with positive elasticity reduces demand; price cut increases demand
        demand_change_ratio = -pct * demand_elasticity
        demand_multiplier = max(0.0, 1.0 + demand_change_ratio)
        matched_products = [p for p in products if p["name"].lower() == product_name.lower()] if product_name else []

        if not matched_products:
            projected_revenue = max(0.0, current_revenue * (1.0 + pct) * demand_multiplier)
            total_material = sum(float(r.get("material_expense") or 0.0) for r in sorted_records)
            # Only adjust recorded material expenses proportionally to volume change (zero fake ratios)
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

    elif stype == "product_removal":
        product_name = str(params.get("product_name") or params.get("product") or params.get("value") or "").strip()
        matched_products = [p for p in products if p["name"].lower() == product_name.lower()]
        if not matched_products:
            raise HTTPException(status_code=400, detail=f"Product named '{product_name}' not found.")

        prod_rev_sum = sum(float(p["revenue"]) for p in matched_products)
        prod_cost_sum = 0.0
        uncosted = []
        for p in matched_products:
            cpu = p.get("cost_per_unit")
            if cpu is None:
                uncosted.append(p["name"])
                continue
            prod_cost_sum += float(p["units"]) * float(cpu)

        projected_revenue = max(0.0, current_revenue - prod_rev_sum)
        projected_expenses = max(0.0, current_expenses - prod_cost_sum)
        details.update({
            "product_name": product_name,
            "removed_revenue": round(prod_rev_sum, 2),
            "removed_direct_cost": round(prod_cost_sum, 2),
        })
        if uncosted:
            details["uncosted_products"] = uncosted

    elif stype == "hire_personnel":
        monthly_salary = max(0.0, _to_float(params.get("monthly_salary") if params.get("monthly_salary") is not None else params.get("salary"), 0.0))
        headcount = max(1, int(_to_float(params.get("headcount"), 1)))
        role = str(params.get("role") or "New Hire").strip()
        expected_lift_pct = _to_float(params.get("expected_revenue_lift_percent"), 0.0)

        monthly_payroll_added = monthly_salary * headcount
        total_payroll_added = monthly_payroll_added * num_periods
        projected_expenses = current_expenses + total_payroll_added
        projected_revenue = max(0.0, current_revenue * (1.0 + expected_lift_pct / 100.0))
        details.update({
            "role": role,
            "headcount": headcount,
            "monthly_salary": monthly_salary,
            "monthly_payroll_added": round(monthly_payroll_added, 2),
            "total_payroll_added": round(total_payroll_added, 2),
            "expected_revenue_lift_percent": expected_lift_pct,
        })

    elif stype == "target_profit":
        if params.get("target_monthly_profit") is not None:
            target_monthly_profit = _to_float(params.get("target_monthly_profit"), 0.0)
        elif params.get("target_profit") is not None:
            target_monthly_profit = _to_float(params.get("target_profit"), 0.0) / num_periods
        else:
            target_monthly_profit = _to_float(params.get("value"), 0.0)

        avg_rev = current_revenue / num_periods
        total_fixed = sum(float(r.get("rent_expense") or 0.0) + float(r.get("personnel_expense") or 0.0) for r in sorted_records)
        avg_fixed = total_fixed / num_periods
        avg_var = max(0.0, (current_expenses - total_fixed) / num_periods)

        var_ratio = (avg_var / avg_rev) if avg_rev > 0 else 0.0
        cm_ratio = 1.0 - var_ratio

        if cm_ratio <= 0:
            required_monthly_rev = None
            required_growth_pct = None
            projected_revenue = current_revenue
            projected_expenses = current_expenses
        else:
            required_monthly_rev = max(0.0, (avg_fixed + target_monthly_profit) / cm_ratio)
            required_growth_pct = ((required_monthly_rev - avg_rev) / avg_rev * 100) if avg_rev > 0 else None
            projected_revenue = required_monthly_rev * num_periods
            projected_expenses = (avg_fixed + required_monthly_rev * var_ratio) * num_periods

        details.update({
            "target_monthly_profit": round(target_monthly_profit, 2),
            "current_monthly_revenue": round(avg_rev, 2),
            "monthly_fixed_costs": round(avg_fixed, 2),
            "contribution_margin_ratio": round(cm_ratio, 4),
            "required_monthly_revenue": round(required_monthly_rev, 2) if required_monthly_rev is not None else None,
            "required_revenue_growth_pct": round(required_growth_pct, 2) if required_growth_pct is not None else None,
        })

    else:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Invalid scenario type '{stype}'. Supported types: expense_reduction, "
                "revenue_increase, price_change, product_removal, hire_personnel, target_profit."
            ),
        )

    projected_profit = projected_revenue - projected_expenses
    projected_margin = (projected_profit / projected_revenue * 100) if projected_revenue > 0 else 0.0
    profit_change = projected_profit - current_profit
    margin_change = projected_margin - current_margin

    ai_powered = False
    ai_commentary = ""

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

            Write a concise, constructive analysis of maximum 2 sentences in English interpreting this scenario's impact.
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
            current_revenue=current_revenue,
            current_expenses=current_expenses,
            current_profit=current_profit,
            projected_revenue=projected_revenue,
            projected_expenses=projected_expenses,
            projected_profit=projected_profit,
            profit_change=profit_change,
            margin_change=margin_change,
            details=details,
        )

    return {
        "scenario_type": stype,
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
