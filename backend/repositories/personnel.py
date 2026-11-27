from typing import List, Dict, Any, Optional
from backend.utils.dates import normalize_period_date


def get_personnel(user_id: int, conn) -> List[Dict[str, Any]]:
    rows = conn.execute(
        """
        SELECT id, name, surname, role, monthly_salary, overtime_hours, overtime_rate, overtime_expense
        FROM personnel
        WHERE user_id = ?
        ORDER BY id ASC
        """,
        (user_id,)
    ).fetchall()
    return [dict(p) for p in rows]


def get_personnel_summary(user_id: int, conn) -> Dict[str, Any]:
    row = conn.execute(
        """
        SELECT
            COUNT(*) AS headcount,
            COALESCE(SUM(monthly_salary), 0) AS total_base_salary,
            COALESCE(SUM(overtime_expense), 0) AS total_overtime_expense
        FROM personnel
        WHERE user_id = ?
        """,
        (user_id,)
    ).fetchone()
    headcount = int(row["headcount"] or 0) if row else 0
    base_salary = round(float(row["total_base_salary"] or 0.0), 2) if row else 0.0
    overtime_exp = round(float(row["total_overtime_expense"] or 0.0), 2) if row else 0.0
    return {
        "headcount": headcount,
        "total_base_salary": base_salary,
        "total_overtime_expense": overtime_exp,
        "total_monthly_payroll": round(base_salary + overtime_exp, 2),
    }


def create_personnel(user_id: int, data: Dict[str, Any], conn) -> int:
    cursor = conn.cursor()
    cursor.execute(
        """
        INSERT INTO personnel (user_id, name, surname, role, monthly_salary, overtime_hours, overtime_rate, overtime_expense)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user_id,
            data["name"],
            data["surname"],
            data["role"],
            data["monthly_salary"],
            data.get("overtime_hours", 0.0),
            data.get("overtime_rate", 0.0),
            data.get("overtime_expense", 0.0),
        )
    )
    return cursor.lastrowid


def update_personnel(user_id: int, personnel_id: int, data: Dict[str, Any], conn):
    conn.execute(
        """
        UPDATE personnel
        SET name = ?, surname = ?, role = ?, monthly_salary = ?,
            overtime_hours = ?, overtime_rate = ?, overtime_expense = ?
        WHERE id = ? AND user_id = ?
        """,
        (
            data["name"],
            data["surname"],
            data["role"],
            data["monthly_salary"],
            data.get("overtime_hours", 0.0),
            data.get("overtime_rate", 0.0),
            data.get("overtime_expense", 0.0),
            personnel_id,
            user_id,
        )
    )


def get_personnel_by_id(user_id: int, personnel_id: int, conn) -> Optional[dict]:
    row = conn.execute(
        "SELECT * FROM personnel WHERE id = ? AND user_id = ?",
        (personnel_id, user_id)
    ).fetchone()
    return dict(row) if row else None


def delete_personnel(user_id: int, personnel_id: int, conn):
    conn.execute("DELETE FROM personnel WHERE id = ? AND user_id = ?", (personnel_id, user_id))


def sync_personnel_expenses(user_id: int, conn, target_date: Optional[str] = None) -> Optional[Dict[str, Any]]:
    """Sync total monthly payroll to a specific YYYY-MM financial record when target_date is provided."""
    if not target_date:
        return None

    normalized_date = normalize_period_date(target_date)
    if not normalized_date:
        return None

    summary = get_personnel_summary(user_id, conn)
    total_personnel_cost = summary["total_monthly_payroll"]

    record = conn.execute(
        """
        SELECT id, date, revenue, expenses, rent_expense, personnel_expense,
               marketing_expense, material_expense, other_expense
        FROM financial_records
        WHERE user_id = ? AND date = ?
        LIMIT 1
        """,
        (user_id, normalized_date)
    ).fetchone()

    if not record:
        return None

    rec = dict(record)
    rent = float(rec.get("rent_expense") or 0.0)
    old_pers = float(rec.get("personnel_expense") or 0.0)
    marketing = float(rec.get("marketing_expense") or 0.0)
    material = float(rec.get("material_expense") or 0.0)
    other = float(rec.get("other_expense") or 0.0)
    old_expenses = float(rec.get("expenses") or 0.0)

    uncategorized = max(0.0, round(old_expenses - (rent + old_pers + marketing + material + other), 2))
    new_expenses = round(rent + total_personnel_cost + marketing + material + other + uncategorized, 2)
    new_profit = round(float(rec["revenue"]) - new_expenses, 2)

    conn.execute(
        """
        UPDATE financial_records
        SET personnel_expense = ?, expenses = ?, profit = ?
        WHERE id = ? AND user_id = ?
        """,
        (total_personnel_cost, new_expenses, new_profit, rec["id"], user_id)
    )

    return {
        "record_id": rec["id"],
        "date": normalized_date,
        "personnel_expense": total_personnel_cost,
        "expenses": new_expenses,
        "profit": new_profit,
    }
