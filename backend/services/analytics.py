import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, List, Optional
from backend.config import settings
from backend.services.ai import call_openrouter, call_gemini
from backend.repositories.analytics import get_cached_analysis, save_analysis_to_cache
from backend.utils.dates import sort_records_chronologically, add_months, normalize_period_date

logger = logging.getLogger(__name__)

BENCHMARK_DATA = {
    "restaurant": {
        "avg_profit_margin": 12.0,
        "avg_food_cost": 32.0,
        "avg_labor_cost": 30.0,
        "avg_rent_ratio": 10.0,
        "industry_name": "Restaurant & Cafe",
    },
    "ecommerce": {
        "avg_profit_margin": 18.0,
        "avg_cac": 45.0,
        "avg_return_rate": 5.0,
        "avg_aov": 280.0,
        "industry_name": "E-Commerce",
    },
    "b2b": {
        "avg_profit_margin": 25.0,
        "avg_churn_rate": 3.5,
        "avg_ltv_cac_ratio": 12.0,
        "avg_expansion_mrr": 8.0,
        "industry_name": "B2B SaaS",
    },
    "general": {
        "avg_profit_margin": 15.0,
        "avg_expense_ratio": 70.0,
        "avg_growth_rate": 5.0,
        "industry_name": "General Retail",
    },
}


def detect_anomalies(records: list, products: list, user_id: int, conn=None, lang: str = "en") -> list:
    insights = []
    is_tr = lang == "tr"
    sorted_records = sort_records_chronologically(records)

    if len(sorted_records) >= 2:
        recent = sorted_records[-1]
        previous = sorted_records[-2]

        if previous.get("expenses", 0) > 0:
            exp_change = ((recent["expenses"] - previous["expenses"]) / previous["expenses"]) * 100
            if exp_change > 15:
                diff = recent["expenses"] - previous["expenses"]
                insights.append({
                    "title": "Giderlerde Anormal Artış" if is_tr else "Abnormal Increase in Expenses",
                    "description": (
                        f"{recent.get('date')} döneminde giderler {previous.get('date')} dönemine göre %{exp_change:.1f} arttı."
                        if is_tr else
                        f"Expenses rose by {exp_change:.1f}% in {recent.get('date')} compared to {previous.get('date')}."
                    ),
                    "type": "warning",
                    "impact": f"-{diff:,.2f} " + ("etki" if is_tr else "impact"),
                    "difficulty": "Medium",
                    "timeframe": "This month",
                    "confidence": 90,
                    "basis": "Comparison of the last 2 periods of expenses",
                })

        if recent.get("revenue", 0) > 0 and previous.get("revenue", 0) > 0:
            recent_margin = (recent["profit"] / recent["revenue"]) * 100
            prev_margin = (previous["profit"] / previous["revenue"]) * 100
            if recent_margin < prev_margin - 5:
                diff_margin = prev_margin - recent_margin
                impact_val = (recent["revenue"] * diff_margin) / 100
                insights.append({
                    "title": "Kâr Marjında Düşüş" if is_tr else "Decrease in Profit Margin",
                    "description": (
                        f"Kâr marjı önceki döneme göre {diff_margin:.1f} puan geriledi."
                        if is_tr else
                        f"Profit margin fell by {diff_margin:.1f} percentage points compared to the previous period."
                    ),
                    "type": "warning",
                    "impact": f"-{impact_val:,.2f} " + ("kâr kaybı" if is_tr else "profit loss"),
                    "difficulty": "Hard",
                    "timeframe": "This month",
                    "confidence": 85,
                    "basis": "Comparison of the last 2 periods of profit margin",
                })
            elif recent_margin > prev_margin + 5:
                diff_margin = recent_margin - prev_margin
                impact_val = (recent["revenue"] * diff_margin) / 100
                insights.append({
                    "title": "Kâr Marjında İyileşme" if is_tr else "Improvement in Profit Margin",
                    "description": (
                        f"Kâr marjı önceki döneme göre {diff_margin:.1f} puan yükseldi."
                        if is_tr else
                        f"Profit margin improved by {diff_margin:.1f} percentage points compared to the previous period."
                    ),
                    "type": "success",
                    "impact": f"+{impact_val:,.2f} " + ("ek kâr" if is_tr else "additional profit"),
                    "difficulty": "Easy",
                    "timeframe": "This week",
                    "confidence": 85,
                    "basis": "Comparison of the last 2 periods of profit margin",
                })

    if len(sorted_records) >= 3:
        if sorted_records[-1].get("expenses", 0) > sorted_records[-2].get("expenses", 0) > sorted_records[-3].get("expenses", 0):
            diff_total = sorted_records[-1]["expenses"] - sorted_records[-3]["expenses"]
            insights.append({
                "title": "Sürekli Artan Gider Trendi" if is_tr else "Continuously Increasing Expense Trend",
                "description": (
                    "Giderler son 3 dönemdir kesintisiz artıyor. Sabit ve değişken maliyetlerin gözden geçirilmesi önerilir."
                    if is_tr else
                    "Expenses have risen for 3 consecutive periods. Reviewing fixed and variable commitments is recommended."
                ),
                "type": "warning",
                "impact": f"-{diff_total:,.2f} " + ("toplam artış" if is_tr else "total increase"),
                "difficulty": "Medium",
                "timeframe": "This month",
                "confidence": 92,
                "basis": "Last 3 periods expense trend",
            })

    if len(sorted_records) >= 2:
        recent = sorted_records[-1]
        previous = sorted_records[-2]
        categories = [
            ("marketing_expense", "Marketing", "Pazarlama"),
            ("rent_expense", "Rent", "Kira"),
            ("personnel_expense", "Personnel", "Personel"),
            ("material_expense", "Material/Product", "Malzeme/Ürün"),
            ("other_expense", "Other", "Diğer"),
        ]
        for cat_key, cat_en, cat_tr in categories:
            rec_val = recent.get(cat_key, 0) or 0
            prev_val = previous.get(cat_key, 0) or 0
            if prev_val > 0:
                change_pct = ((rec_val - prev_val) / prev_val) * 100
                if change_pct > 25:
                    diff = rec_val - prev_val
                    cat_label = cat_tr if is_tr else cat_en
                    insights.append({
                        "title": f"Yüksek {cat_label} Gideri Artışı" if is_tr else f"High {cat_label} Expense Increase",
                        "description": (
                            f"{cat_label} giderleri önceki döneme göre %{change_pct:.1f} arttı."
                            if is_tr else
                            f"{cat_label} expenses increased by {change_pct:.1f}% compared to the previous period."
                        ),
                        "type": "warning",
                        "impact": f"-{diff:,.2f} " + ("etki" if is_tr else "impact"),
                        "difficulty": "Easy",
                        "timeframe": "This week",
                        "confidence": 88,
                        "basis": f"Comparison of the last 2 periods of {cat_en}",
                    })

    if products:
        total_units = sum((p.get("units") or 0) for p in products)
        uncosted = [p["name"] for p in products if p.get("cost_per_unit") is None]
        if uncosted:
            insights.append({
                "title": "Maliyeti Eksik Ürünler" if is_tr else "Uncosted Products Detected",
                "description": (
                    f"{len(uncosted)} ürünün ({', '.join(uncosted[:3])}) birim maliyeti girilmemiş; bu nedenle net ürün marjı hesaplanamıyor."
                    if is_tr else
                    f"{len(uncosted)} product(s) ({', '.join(uncosted[:3])}) have no unit cost recorded, so exact product margins cannot be calculated."
                ),
                "type": "info",
                "impact": "Eksik marj görünürlüğü" if is_tr else "Incomplete margin visibility",
                "difficulty": "Easy",
                "timeframe": "Today",
                "confidence": 100,
                "basis": "Product cost completeness check",
            })

        for prod in products:
            rev = prod.get("revenue", 0) or 0
            units = prod.get("units", 0) or 0
            cost_per_unit = prod.get("cost_per_unit")
            if cost_per_unit is None:
                continue

            cost_val = units * float(cost_per_unit)
            prod_profit = rev - cost_val
            prod_margin = (prod_profit / rev * 100) if rev > 0 else 0

            if total_units > 0 and (units / total_units) >= 0.30 and prod_margin < 10:
                insights.append({
                    "title": "Yüksek Hacimli Düşük Marjlı Ürün" if is_tr else "High Volume Low Margin Product",
                    "description": (
                        f"'{prod['name']}' satış adedinin %{(units / total_units) * 100:.1f} kadarını oluşturuyor ancak yalnızca %{prod_margin:.1f} marj bırakıyor."
                        if is_tr else
                        f"'{prod['name']}' accounts for {(units / total_units) * 100:.1f}% of unit volume but yields only {prod_margin:.1f}% margin."
                    ),
                    "type": "warning",
                    "impact": "Kârlılık potansiyeli kaybı" if is_tr else "Loss of profitability potential",
                    "difficulty": "Medium",
                    "timeframe": "This month",
                    "confidence": 85,
                    "basis": f"Product sales volume ({(units / total_units) * 100:.0f}%) and margin ({prod_margin:.1f}%)",
                })

    if products and not insights:
        sorted_prods = sorted(products, key=lambda x: x.get("revenue", 0), reverse=True)
        if len(sorted_prods) >= 3:
            top_prod = sorted_prods[0]
            bottom_prod = sorted_prods[-1]
            if bottom_prod["revenue"] > 0 and top_prod["revenue"] > bottom_prod["revenue"] * 3:
                diff = top_prod["revenue"] - bottom_prod["revenue"]
                insights.append({
                    "title": "Ürün Gelir Dağılımı Dengesizliği" if is_tr else "Product Revenue Distribution Imbalance",
                    "description": (
                        f"'{top_prod['name']}' geliri sürüklerken '{bottom_prod['name']}' belirgin biçimde geride kalıyor."
                        if is_tr else
                        f"'{top_prod['name']}' drives high revenue while '{bottom_prod['name']}' lags significantly."
                    ),
                    "type": "info",
                    "impact": f"+{diff * 0.1:,.2f} " + ("potansiyel (Tahmini)" if is_tr else "potential (Estimated)"),
                    "difficulty": "Medium",
                    "timeframe": "This month",
                    "confidence": 80,
                    "basis": "Product revenue distribution",
                })

    return insights


def build_deterministic_analysis(
    current_user: dict,
    records: list,
    products: list,
    anomalies: list,
    lang: str = "en",
) -> dict:
    """Create a deterministic, grounded executive summary and recommendation cards without requiring an LLM."""
    sorted_records = sort_records_chronologically(records)
    currency = current_user.get("currency") or "USD"
    is_tr = lang == "tr"
    bname = current_user.get("business_name") or ("işletmeniz" if is_tr else "your business")

    if sorted_records:
        total_rev = sum(r["revenue"] for r in sorted_records)
        total_exp = sum(r["expenses"] for r in sorted_records)
        total_profit = total_rev - total_exp
        margin = (total_profit / total_rev * 100) if total_rev > 0 else 0.0
        latest = sorted_records[-1]
        if is_tr:
            summary = (
                f"{len(sorted_records)} kayıtlı dönemde {bname} toplam {total_rev:,.2f} {currency} gelir ve "
                f"{total_profit:,.2f} {currency} net kâr elde etti (%{margin:.1f} marj). "
                f"Son dönem ({latest['date']}) {latest['revenue']:,.2f} {currency} gelir üzerinden {latest['profit']:,.2f} {currency} net kâr ile kapandı."
            )
        else:
            summary = (
                f"Across {len(sorted_records)} recorded period(s), {bname} "
                f"generated {total_rev:,.2f} {currency} in revenue and {total_profit:,.2f} {currency} in net profit "
                f"({margin:.1f}% margin). The latest period ({latest['date']}) closed with "
                f"{latest['profit']:,.2f} {currency} net profit on {latest['revenue']:,.2f} {currency} revenue."
            )
    else:
        total_prod_rev = sum(p["revenue"] for p in products)
        if is_tr:
            summary = (
                f"{len(products)} ürün kaydında toplam {total_prod_rev:,.2f} {currency} gelir görünüyor. "
                "Nakit akışı, nakit ömrü ve başabaş analizi için aylık finansal kayıtlar ekleyin."
            )
        else:
            summary = (
                f"You have {len(products)} tracked product(s) generating {total_prod_rev:,.2f} {currency} in recorded revenue. "
                "Add monthly financial records to unlock full cash flow, runway, and break-even analysis."
            )

    cards = anomalies[:4]
    if not cards and sorted_records:
        latest = sorted_records[-1]
        latest_margin = (latest["profit"] / latest["revenue"] * 100) if latest["revenue"] > 0 else 0.0
        cards.append({
            "title": (
                ("Sağlıklı Marj Bazı" if latest_margin >= 10 else "Sıkışık Faaliyet Marjı")
                if is_tr else
                ("Healthy Margin Baseline" if latest_margin >= 10 else "Tight Operating Margin")
            ),
            "description": (
                f"Son dönem ({latest['date']}) %{latest_margin:.1f} net marj elde etti. Değişimleri erken görmek için aylık gider kategorilerini takip etmeye devam edin."
                if is_tr else
                f"Latest period ({latest['date']}) achieved a {latest_margin:.1f}% net margin. Continue tracking monthly expense categories to spot shifts early."
            ),
            "type": "success" if latest_margin >= 10 else "warning",
            "impact": f"{latest['profit']:+,.2f} {currency} " + ("net kâr" if is_tr else "net profit"),
            "difficulty": "Easy",
            "timeframe": "This month",
            "confidence": 90,
            "basis": f"Latest period ({latest['date']}) profit margin",
        })

    return {
        "summary": summary,
        "insights": cards,
        "ai_powered": False,
    }


def _parse_cache_timestamp(created_at: Any) -> Optional[datetime]:
    if isinstance(created_at, datetime):
        return created_at.replace(tzinfo=None)
    if isinstance(created_at, str):
        for fmt in ("%Y-%m-%d %H:%M:%S.%f", "%Y-%m-%d %H:%M:%S", "%Y-%m-%dT%H:%M:%S"):
            try:
                return datetime.strptime(created_at, fmt)
            except ValueError:
                continue
    return None


def generate_analysis_service(current_user: dict, force: bool, conn, lang: str = "en") -> dict:
    resolved_lang = "tr" if lang == "tr" else "en"
    response_language = "Turkish" if resolved_lang == "tr" else "English"

    records = sort_records_chronologically([
        dict(r)
        for r in conn.execute(
            "SELECT date, year, revenue, expenses, profit, rent_expense, personnel_expense, marketing_expense, material_expense, other_expense FROM financial_records WHERE user_id = ?",
            (current_user["id"],),
        ).fetchall()
    ])

    products = [
        dict(p)
        for p in conn.execute(
            "SELECT name, revenue, units, cost_per_unit FROM products WHERE user_id = ?",
            (current_user["id"],),
        ).fetchall()
    ]

    if not records and not products:
        return {"error": "No financial or product data found to analyze."}

    if not force:
        cache = get_cached_analysis(current_user["id"], conn)
        if cache and (cache.get("language") or "en") == resolved_lang:
            created_at_dt = _parse_cache_timestamp(cache.get("created_at"))
            if created_at_dt and (datetime.now(timezone.utc).replace(tzinfo=None) - created_at_dt < timedelta(days=7)):
                return {
                    "summary": cache["summary"],
                    "insights": json.loads(cache["insights"]),
                    "ai_powered": True,
                }

    anomalies = detect_anomalies(records, products, current_user["id"], conn, lang=resolved_lang)

    if not settings.has_ai_key:
        return build_deterministic_analysis(current_user, records, products, anomalies, lang=resolved_lang)

    try:
        prompt = f"""
        You are a professional business analytics and financial consultant.
        Below is the data of a business. Analyze this data and generate insights and recommendations for the business owner strictly in {response_language}.

        Business Type: {current_user["business_type"]}
        Business Name: {current_user["business_name"]}
        Currency: {current_user.get("currency", "USD")}

        Financial Records (Chronological):
        {json.dumps(records, ensure_ascii=False, indent=2)}

        Product/Service Breakdown:
        {json.dumps(products, ensure_ascii=False, indent=2)}

        Detected Mathematical Anomalies:
        {json.dumps(anomalies, ensure_ascii=False, indent=2)}

        Expectations from you:
        1. Write a brief and clear evaluation of the overall financial situation (Maximum 3 sentences) in {response_language}.
        2. Create 3 critical and actionable recommendation cards for the business owner suitable for {current_user["business_type"]} in {response_language}.
        Strictly return valid JSON:
        {{
            "summary": "...",
            "insights": [
                {{
                    "title": "...",
                    "description": "...",
                    "type": "warning",
                    "impact": "...",
                    "difficulty": "Medium",
                    "timeframe": "This month",
                    "confidence": 85,
                    "basis": "..."
                }}
            ]
        }}
        """

        if settings.has_openrouter:
            text = call_openrouter([{"role": "user", "content": prompt}])
        else:
            text = call_gemini([prompt])

        if text.startswith("```json"):
            text = text[7:]
        elif text.startswith("```"):
            text = text[3:]
        if text.endswith("```"):
            text = text[:-3]
        text = text.strip()

        analysis_result = json.loads(text)
        analysis_result["ai_powered"] = True

        try:
            save_analysis_to_cache(
                current_user["id"],
                analysis_result["summary"],
                analysis_result["insights"],
                conn,
                language=resolved_lang,
            )
            conn.commit()
        except Exception as cache_ex:
            logger.warning("Failed to save analysis to cache: %s", cache_ex)

        return analysis_result

    except Exception as e:
        logger.warning("AI analysis failed, falling back to deterministic analysis: %s", e)
        return build_deterministic_analysis(current_user, records, products, anomalies, lang=resolved_lang)


def get_health_score_service(records: list, products: list) -> dict:
    records = sort_records_chronologically(records)

    if not records:
        return {
            "cash_flow_score": 0,
            "cash_flow_status": "No Data",
            "cash_flow_comment": "No financial data found for health score analysis.",
            "radar_metrics": [],
        }

    latest_month = records[-1]
    prev_month = records[-2] if len(records) > 1 else None

    latest_rev = latest_month.get("revenue", 0) or 0
    latest_profit = latest_month.get("profit", 0) or 0
    margin_ratio = (latest_profit / latest_rev) if latest_rev > 0 else 0
    profitability = round(min(100, max(20, (margin_ratio / 0.30) * 100)))

    growth = 50
    if prev_month and (prev_month.get("revenue", 0) or 0) > 0:
        prev_rev = prev_month.get("revenue", 0)
        rev_change = (latest_rev - prev_rev) / prev_rev
        growth = round(min(100, max(20, 50 + (rev_change * 250))))

    latest_expenses = latest_month.get("expenses", 0) or 0
    expense_ratio = (latest_expenses / latest_rev) if latest_rev > 0 else 1
    cost_control = round(min(100, max(20, 100 - ((expense_ratio - 0.5) * 200))))

    prod_count = len(products) if products else 0
    product_diversity = 100 if prod_count >= 4 else 85 if prod_count == 3 else 65 if prod_count == 2 else 40 if prod_count == 1 else 20

    profitable_months = len([r for r in records if (r.get("profit", 0) or 0) >= 0])
    stability = round((profitable_months / len(records)) * 100) if records else 0

    overall_score = round((profitability + growth + cost_control + product_diversity + stability) / 5)

    status_text = "Excellent"
    desc_text = "The financial structure of your business is balanced and positioned for sustainable growth."

    if 50 <= overall_score < 80:
        status_text = "Good"
        desc_text = "Your business is generally healthy, with opportunities to improve profit margin and cost control."
    elif overall_score < 50:
        status_text = "Needs Improvement"
        desc_text = "Risks were detected in key financial metrics. Review your cost structure and cash burn urgently."

    return {
        "cash_flow_score": overall_score,
        "cash_flow_status": status_text,
        "cash_flow_comment": desc_text,
        "radar_metrics": [
            {"subject": "Profitability", "A": profitability, "fullMark": 100},
            {"subject": "Growth", "A": growth, "fullMark": 100},
            {"subject": "Cost Control", "A": cost_control, "fullMark": 100},
            {"subject": "Product Diversity", "A": product_diversity, "fullMark": 100},
            {"subject": "Stability", "A": stability, "fullMark": 100},
        ],
    }


def _linear_forecast(values: List[float], steps: int = 3) -> List[float]:
    """Blend 3-period moving average with linear slope for realistic non-negative SME projections."""
    if not values:
        return []
    n = len(values)
    ma_window = values[-min(3, n):]
    moving_avg = sum(ma_window) / len(ma_window)

    if n < 2:
        return [round(max(0.0, moving_avg), 2) for _ in range(steps)]

    x_mean = (n - 1) / 2.0
    y_mean = sum(values) / n
    denom = sum((i - x_mean) ** 2 for i in range(n))
    slope = (sum((i - x_mean) * (values[i] - y_mean) for i in range(n)) / denom) if denom > 0 else 0.0

    damped_slope = slope * 0.65
    forecasts = []
    for s in range(1, steps + 1):
        val = max(0.0, moving_avg + damped_slope * s)
        forecasts.append(round(val, 2))
    return forecasts


def _make_takeaway(key: str, severity: str, title_en: str, title_tr: str, detail_en: str, detail_tr: str, lang: str) -> dict:
    is_tr = lang == "tr"
    return {
        "key": key,
        "severity": severity,
        "title": title_tr if is_tr else title_en,
        "detail": detail_tr if is_tr else detail_en,
        "title_en": title_en,
        "title_tr": title_tr,
        "detail_en": detail_en,
        "detail_tr": detail_tr,
    }


def get_financial_summary_service(
    current_user: dict,
    records: list,
    products: list,
    conn,
    lang: str = "en",
) -> dict:
    resolved_lang = "tr" if lang == "tr" else "en"
    is_tr = resolved_lang == "tr"
    sorted_records = sort_records_chronologically(records)
    currency = current_user.get("currency") or "USD"
    cash_balance = float(current_user.get("cash_balance") or 0.0)
    business_type = (current_user.get("business_type") or "general").lower()
    periods_count = len(sorted_records)

    total_revenue = round(sum(float(r["revenue"]) for r in sorted_records), 2)
    total_expenses = round(sum(float(r["expenses"]) for r in sorted_records), 2)
    total_profit = round(total_revenue - total_expenses, 2)
    avg_rev = round(total_revenue / periods_count, 2) if periods_count else 0.0
    avg_exp = round(total_expenses / periods_count, 2) if periods_count else 0.0
    avg_profit = round(total_profit / periods_count, 2) if periods_count else 0.0
    margin_pct = round((total_profit / total_revenue) * 100, 2) if total_revenue > 0 else 0.0

    rent_total = round(sum(float(r.get("rent_expense") or 0.0) for r in sorted_records), 2)
    pers_total = round(sum(float(r.get("personnel_expense") or 0.0) for r in sorted_records), 2)
    mark_total = round(sum(float(r.get("marketing_expense") or 0.0) for r in sorted_records), 2)
    mat_total = round(sum(float(r.get("material_expense") or 0.0) for r in sorted_records), 2)
    other_total = round(sum(float(r.get("other_expense") or 0.0) for r in sorted_records), 2)
    categorized_total = rent_total + pers_total + mark_total + mat_total + other_total
    uncategorized_total = round(max(0.0, total_expenses - categorized_total), 2)

    latest = sorted_records[-1] if sorted_records else None
    latest_period = None
    if latest:
        l_rev = float(latest["revenue"])
        l_exp = float(latest["expenses"])
        l_prof = float(latest["profit"])
        latest_period = {
            "date": latest["date"],
            "revenue": round(l_rev, 2),
            "expenses": round(l_exp, 2),
            "profit": round(l_prof, 2),
            "profit_margin_pct": round((l_prof / l_rev) * 100, 2) if l_rev > 0 else 0.0,
        }

    # Cash Runway (based on recent 3-period average net cash flow)
    recent_slice = sorted_records[-min(3, periods_count):] if periods_count else []
    recent_avg_profit = (
        sum(float(r["profit"]) for r in recent_slice) / len(recent_slice)
        if recent_slice
        else 0.0
    )
    if not sorted_records:
        cash_runway = {
            "cash_balance": round(cash_balance, 2),
            "avg_monthly_net_burn": 0.0,
            "runway_months": None,
            "status": "no_data",
            "message": (
                "Nakit ömrünü hesaplamak için aylık finansal kayıtlar ekleyin."
                if is_tr else
                "Add monthly financial records to calculate cash runway."
            ),
        }
    elif recent_avg_profit >= 0:
        cash_runway = {
            "cash_balance": round(cash_balance, 2),
            "avg_monthly_net_burn": 0.0,
            "runway_months": None,
            "status": "profitable",
            "message": (
                f"Pozitif nakit akışı (son dönemlerde aylık ort. +{recent_avg_profit:,.2f} {currency})."
                if is_tr else
                f"Cash-flow positive (+{recent_avg_profit:,.2f} {currency}/month avg over recent periods)."
            ),
        }
    else:
        net_burn = round(-recent_avg_profit, 2)
        runway_months = round(cash_balance / net_burn, 1) if cash_balance > 0 else 0.0
        if runway_months < 3:
            r_status = "critical"
        elif runway_months < 6:
            r_status = "warning"
        else:
            r_status = "healthy"
        cash_runway = {
            "cash_balance": round(cash_balance, 2),
            "avg_monthly_net_burn": net_burn,
            "runway_months": runway_months,
            "status": r_status,
            "message": (
                f"Aylık {net_burn:,.2f} {currency} nakit yakımıyla mevcut bakiye {runway_months} ay yeter."
                if is_tr else
                f"At {net_burn:,.2f} {currency}/month burn, cash balance covers {runway_months} months."
            ),
        }

    # Monthly Break-Even Revenue
    avg_rent = (rent_total / periods_count) if periods_count else 0.0
    avg_pers = (pers_total / periods_count) if periods_count else 0.0
    monthly_fixed_costs = round(avg_rent + avg_pers, 2)
    avg_variable_costs = ((mark_total + mat_total + other_total) / periods_count) if periods_count else 0.0
    variable_ratio = min(0.95, avg_variable_costs / avg_rev) if avg_rev > 0 else 0.0
    contribution_margin_ratio = max(0.0, 1.0 - variable_ratio)

    if not sorted_records:
        break_even = {
            "monthly_fixed_costs": 0.0,
            "variable_cost_ratio": 0.0,
            "contribution_margin_ratio": 1.0,
            "break_even_revenue": None,
            "latest_revenue": 0.0,
            "coverage_ratio": None,
            "status": "insufficient_data",
            "note": (
                "Başabaş gelirini hesaplamak için gelir ve gider kategorilerini içeren aylık kayıtlar ekleyin."
                if is_tr else
                "Add monthly records with revenue and expense categories to compute break-even revenue."
            ),
        }
    else:
        be_rev = round(monthly_fixed_costs / contribution_margin_ratio, 2) if contribution_margin_ratio > 0 else None
        l_rev = float(latest["revenue"])
        cov = round(l_rev / be_rev, 2) if (be_rev and be_rev > 0) else None
        be_status = (
            "above_breakeven"
            if (be_rev is not None and l_rev >= be_rev)
            else ("below_breakeven" if be_rev is not None else "insufficient_data")
        )
        if is_tr:
            note_parts = ["Sabit giderler = ort. kira + personel; değişken giderler = malzeme + pazarlama + diğer."]
            if uncategorized_total > 0:
                note_parts.append("Kategorize edilmemiş giderler mevcut; tam kategorizasyon başabaş doğruluğunu artırır.")
        else:
            note_parts = ["Fixed costs = avg rent + personnel; variable costs = material + marketing + other."]
            if uncategorized_total > 0:
                note_parts.append("Some expenses are uncategorized; break-even accuracy improves with full categorization.")
        break_even = {
            "monthly_fixed_costs": monthly_fixed_costs,
            "variable_cost_ratio": round(variable_ratio, 4),
            "contribution_margin_ratio": round(contribution_margin_ratio, 4),
            "break_even_revenue": be_rev,
            "latest_revenue": round(l_rev, 2),
            "coverage_ratio": cov,
            "status": be_status,
            "note": " ".join(note_parts),
        }

    # Cash flow trend
    cash_flow_trend = []
    cumulative = 0.0
    for r in sorted_records:
        rev = float(r["revenue"])
        exp = float(r["expenses"])
        prof = float(r["profit"])
        cumulative = round(cumulative + prof, 2)
        cash_flow_trend.append({
            "date": r["date"],
            "revenue": round(rev, 2),
            "expenses": round(exp, 2),
            "profit": round(prof, 2),
            "net_cash_flow": round(prof, 2),
            "cumulative_cash_flow": cumulative,
            "profit_margin_pct": round((prof / rev) * 100, 2) if rev > 0 else 0.0,
        })

    # 3-month realistic projection
    forecast_periods = []
    if sorted_records:
        rev_series = [float(r["revenue"]) for r in sorted_records]
        exp_series = [float(r["expenses"]) for r in sorted_records]
        proj_revs = _linear_forecast(rev_series, steps=3)
        proj_exps = _linear_forecast(exp_series, steps=3)
        base_date = normalize_period_date(sorted_records[-1]["date"]) or datetime.now().strftime("%Y-%m")
        for idx in range(3):
            p_rev = proj_revs[idx]
            p_exp = proj_exps[idx]
            forecast_periods.append({
                "date": add_months(base_date, idx + 1),
                "projected_revenue": p_rev,
                "projected_expenses": p_exp,
                "projected_profit": round(p_rev - p_exp, 2),
                "is_projection": True,
            })

    # Benchmark comparison
    benchmarks = BENCHMARK_DATA.get(business_type, BENCHMARK_DATA["general"])
    labor_ratio = round((pers_total / total_revenue) * 100, 2) if total_revenue > 0 else 0.0
    rent_ratio = round((rent_total / total_revenue) * 100, 2) if total_revenue > 0 else 0.0
    mat_ratio = round((mat_total / total_revenue) * 100, 2) if total_revenue > 0 else 0.0
    exp_ratio = round((total_expenses / total_revenue) * 100, 2) if total_revenue > 0 else 0.0

    actuals = {
        "profit_margin_pct": margin_pct,
        "labor_cost_ratio_pct": labor_ratio,
        "rent_ratio_pct": rent_ratio,
        "material_cost_ratio_pct": mat_ratio,
        "expense_ratio_pct": exp_ratio,
    }

    comparisons = [
        {
            "metric": "profit_margin",
            "label": "Net Profit Margin (%)",
            "actual": margin_pct,
            "benchmark": benchmarks["avg_profit_margin"],
            "delta": round(margin_pct - benchmarks["avg_profit_margin"], 2),
            "status": "better" if margin_pct >= benchmarks["avg_profit_margin"] else "worse",
        }
    ]
    if "avg_labor_cost" in benchmarks:
        comparisons.append({
            "metric": "labor_cost",
            "label": "Labor Cost / Revenue (%)",
            "actual": labor_ratio,
            "benchmark": benchmarks["avg_labor_cost"],
            "delta": round(labor_ratio - benchmarks["avg_labor_cost"], 2),
            "status": "better" if labor_ratio <= benchmarks["avg_labor_cost"] else "worse",
        })
    if "avg_rent_ratio" in benchmarks:
        comparisons.append({
            "metric": "rent_ratio",
            "label": "Rent / Revenue (%)",
            "actual": rent_ratio,
            "benchmark": benchmarks["avg_rent_ratio"],
            "delta": round(rent_ratio - benchmarks["avg_rent_ratio"], 2),
            "status": "better" if rent_ratio <= benchmarks["avg_rent_ratio"] else "worse",
        })
    if "avg_food_cost" in benchmarks:
        comparisons.append({
            "metric": "material_cost",
            "label": "COGS / Food Cost (%)",
            "actual": mat_ratio,
            "benchmark": benchmarks["avg_food_cost"],
            "delta": round(mat_ratio - benchmarks["avg_food_cost"], 2),
            "status": "better" if mat_ratio <= benchmarks["avg_food_cost"] else "worse",
        })
    if "avg_expense_ratio" in benchmarks:
        comparisons.append({
            "metric": "expense_ratio",
            "label": "Total Expense / Revenue (%)",
            "actual": exp_ratio,
            "benchmark": benchmarks["avg_expense_ratio"],
            "delta": round(exp_ratio - benchmarks["avg_expense_ratio"], 2),
            "status": "better" if exp_ratio <= benchmarks["avg_expense_ratio"] else "worse",
        })

    anomalies = detect_anomalies(sorted_records, products, current_user["id"], conn, lang=resolved_lang)
    uncosted_count = sum(1 for p in products if p.get("cost_per_unit") is None)
    uncategorized_ratio = round((uncategorized_total / total_expenses) * 100, 2) if total_expenses > 0 else 0.0

    # Structured bilingual takeaways for Overview
    takeaways = []
    if not sorted_records:
        takeaways.append(_make_takeaway(
            key="no_records",
            severity="info",
            title_en="Add Monthly Financial Data",
            title_tr="Aylık Finansal Veri Ekleyin",
            detail_en="Upload a CSV/Excel file or load demo data to unlock cash runway, break-even, and 3-month projections.",
            detail_tr="Nakit ömrü, başabaş ve 3 aylık projeksiyonları görmek için CSV/Excel yükleyin veya demo verisi açın.",
            lang=resolved_lang,
        ))
    else:
        if cash_runway["status"] in {"critical", "warning"}:
            takeaways.append(_make_takeaway(
                key="cash_runway_burn",
                severity=cash_runway["status"],
                title_en=f"{cash_runway['runway_months']} Months Cash Runway",
                title_tr=f"{cash_runway['runway_months']} Ay Nakit Ömrü",
                detail_en=f"Recent average net burn is {cash_runway['avg_monthly_net_burn']:,.2f} {currency}/month against {cash_balance:,.2f} {currency} cash.",
                detail_tr=f"Son dönem ortalama net nakit yakımı aylık {cash_runway['avg_monthly_net_burn']:,.2f} {currency}; mevcut nakit {cash_balance:,.2f} {currency}.",
                lang=resolved_lang,
            ))
        elif cash_runway["status"] == "profitable":
            takeaways.append(_make_takeaway(
                key="cash_flow_positive",
                severity="success",
                title_en="Positive Cash Generation",
                title_tr="Pozitif Nakit Üretimi",
                detail_en=f"Recent periods average +{recent_avg_profit:,.2f} {currency}/month net cash flow.",
                detail_tr=f"Son dönemlerde aylık ortalama +{recent_avg_profit:,.2f} {currency} net nakit akışı sağlanıyor.",
                lang=resolved_lang,
            ))

        if break_even["break_even_revenue"] is not None:
            be_val = break_even["break_even_revenue"]
            if break_even["status"] == "above_breakeven":
                takeaways.append(_make_takeaway(
                    key="above_breakeven",
                    severity="success",
                    title_en="Above Monthly Break-Even",
                    title_tr="Aylık Başabaş Üzerinde",
                    detail_en=f"Latest revenue ({latest_period['revenue']:,.2f} {currency}) exceeds break-even ({be_val:,.2f} {currency}).",
                    detail_tr=f"Son dönem geliri ({latest_period['revenue']:,.2f} {currency}), başabaş noktasının ({be_val:,.2f} {currency}) üzerinde.",
                    lang=resolved_lang,
                ))
            else:
                takeaways.append(_make_takeaway(
                    key="below_breakeven",
                    severity="warning",
                    title_en="Below Monthly Break-Even",
                    title_tr="Aylık Başabaş Altında",
                    detail_en=f"Latest revenue ({latest_period['revenue']:,.2f} {currency}) is below break-even ({be_val:,.2f} {currency}).",
                    detail_tr=f"Son dönem geliri ({latest_period['revenue']:,.2f} {currency}), başabaş noktasının ({be_val:,.2f} {currency}) altında.",
                    lang=resolved_lang,
                ))

        if uncosted_count > 0 or uncategorized_ratio > 10:
            takeaways.append(_make_takeaway(
                key="data_completeness",
                severity="info",
                title_en="Improve Cost Visibility",
                title_tr="Maliyet Görünürlüğünü Artırın",
                detail_en=f"{uncosted_count} uncosted product(s) and {uncategorized_ratio:.1f}% uncategorized expenses.",
                detail_tr=f"{uncosted_count} maliyetsiz ürün ve %{uncategorized_ratio:.1f} kategorize edilmemiş gider bulunuyor.",
                lang=resolved_lang,
            ))

    return {
        "lang": resolved_lang,
        "currency": currency,
        "cash_balance": round(cash_balance, 2),
        "periods_count": periods_count,
        "totals": {
            "total_revenue": total_revenue,
            "total_expenses": total_expenses,
            "total_profit": total_profit,
            "avg_monthly_revenue": avg_rev,
            "avg_monthly_expenses": avg_exp,
            "avg_monthly_profit": avg_profit,
            "profit_margin_pct": margin_pct,
        },
        "latest_period": latest_period,
        "expense_breakdown": {
            "rent": rent_total,
            "personnel": pers_total,
            "marketing": mark_total,
            "material": mat_total,
            "other": other_total,
            "uncategorized": uncategorized_total,
            "total_expenses": total_expenses,
        },
        "cash_runway": cash_runway,
        "break_even": break_even,
        "cash_flow_trend": cash_flow_trend,
        "forecast": {
            "is_projection": True,
            "method": "3_period_moving_avg_and_linear_trend",
            "periods": forecast_periods,
        },
        "benchmark_comparison": {
            "business_type": business_type,
            "industry_name": benchmarks["industry_name"],
            "benchmarks": benchmarks,
            "actuals": actuals,
            "comparisons": comparisons,
        },
        "takeaways": takeaways,
        "anomalies": anomalies,
        "data_completeness": {
            "has_records": periods_count > 0,
            "has_products": len(products) > 0,
            "uncosted_products_count": uncosted_count,
            "uncategorized_expense_ratio_pct": uncategorized_ratio,
        },
    }
