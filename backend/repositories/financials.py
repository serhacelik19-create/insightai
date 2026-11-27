from typing import Optional, List, Dict, Any
from backend.utils.dates import sort_records_chronologically


def get_financial_records(user_id: int, conn) -> List[Dict[str, Any]]:
    rows = conn.execute(
        """
        SELECT id, date, year, revenue, expenses, profit,
               rent_expense, personnel_expense, marketing_expense, material_expense, other_expense
        FROM financial_records
        WHERE user_id = ?
        """,
        (user_id,)
    ).fetchall()
    return sort_records_chronologically([dict(r) for r in rows])


def get_products(user_id: int, conn) -> List[Dict[str, Any]]:
    rows = conn.execute(
        "SELECT id, name, revenue, units, cost_per_unit FROM products WHERE user_id = ? ORDER BY id ASC",
        (user_id,)
    ).fetchall()
    return [dict(p) for p in rows]


def delete_all_financial_records(user_id: int, conn):
    conn.execute("DELETE FROM financial_records WHERE user_id = ?", (user_id,))


def delete_all_products(user_id: int, conn):
    conn.execute("DELETE FROM products WHERE user_id = ?", (user_id,))


def insert_financial_record(user_id: int, data: Dict[str, Any], conn) -> int:
    cursor = conn.cursor()
    cursor.execute(
        """
        INSERT INTO financial_records
        (user_id, date, year, revenue, expenses, profit, rent_expense, personnel_expense, marketing_expense, material_expense, other_expense)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user_id,
            data["date"],
            data.get("year"),
            data["revenue"],
            data["expenses"],
            data["profit"],
            data.get("rent_expense", 0.0),
            data.get("personnel_expense", 0.0),
            data.get("marketing_expense", 0.0),
            data.get("material_expense", 0.0),
            data.get("other_expense", 0.0),
        )
    )
    return cursor.lastrowid


def update_financial_record(user_id: int, record_id: int, data: Dict[str, Any], conn):
    conn.execute(
        """
        UPDATE financial_records
        SET date = ?, year = ?, revenue = ?, expenses = ?, profit = ?,
            rent_expense = ?, personnel_expense = ?, marketing_expense = ?,
            material_expense = ?, other_expense = ?
        WHERE id = ? AND user_id = ?
        """,
        (
            data["date"],
            data.get("year"),
            data["revenue"],
            data["expenses"],
            data["profit"],
            data.get("rent_expense", 0.0),
            data.get("personnel_expense", 0.0),
            data.get("marketing_expense", 0.0),
            data.get("material_expense", 0.0),
            data.get("other_expense", 0.0),
            record_id,
            user_id,
        )
    )


def get_financial_record_by_date(user_id: int, date_str: str, conn) -> Optional[dict]:
    row = conn.execute(
        "SELECT * FROM financial_records WHERE user_id = ? AND date = ? LIMIT 1",
        (user_id, date_str)
    ).fetchone()
    return dict(row) if row else None


def upsert_financial_record(user_id: int, data: Dict[str, Any], conn) -> int:
    existing = get_financial_record_by_date(user_id, data["date"], conn)
    if existing:
        update_financial_record(user_id, existing["id"], data, conn)
        return existing["id"]
    return insert_financial_record(user_id, data, conn)


def insert_product(user_id: int, data: Dict[str, Any], conn) -> int:
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO products (user_id, name, revenue, units, cost_per_unit) VALUES (?, ?, ?, ?, ?)",
        (user_id, data["name"], data["revenue"], data["units"], data.get("cost_per_unit"))
    )
    return cursor.lastrowid


def update_product(user_id: int, product_id: int, data: Dict[str, Any], conn):
    conn.execute(
        """
        UPDATE products
        SET name = ?, revenue = ?, units = ?, cost_per_unit = ?
        WHERE id = ? AND user_id = ?
        """,
        (data["name"], data["revenue"], data["units"], data.get("cost_per_unit"), product_id, user_id)
    )


def get_product_by_name(user_id: int, name: str, conn) -> Optional[dict]:
    row = conn.execute(
        "SELECT * FROM products WHERE user_id = ? AND LOWER(name) = LOWER(?) LIMIT 1",
        (user_id, name.strip())
    ).fetchone()
    return dict(row) if row else None


def upsert_product(user_id: int, data: Dict[str, Any], conn) -> int:
    existing = get_product_by_name(user_id, data["name"], conn)
    if existing:
        update_product(user_id, existing["id"], data, conn)
        return existing["id"]
    return insert_product(user_id, data, conn)


def get_financial_record_by_id(user_id: int, record_id: int, conn) -> Optional[dict]:
    row = conn.execute(
        "SELECT * FROM financial_records WHERE id = ? AND user_id = ?",
        (record_id, user_id)
    ).fetchone()
    return dict(row) if row else None


def get_product_by_id(user_id: int, product_id: int, conn) -> Optional[dict]:
    row = conn.execute(
        "SELECT * FROM products WHERE id = ? AND user_id = ?",
        (product_id, user_id)
    ).fetchone()
    return dict(row) if row else None


def delete_financial_record(user_id: int, record_id: int, conn):
    conn.execute("DELETE FROM financial_records WHERE id = ? AND user_id = ?", (record_id, user_id))


def delete_product(user_id: int, product_id: int, conn):
    conn.execute("DELETE FROM products WHERE id = ? AND user_id = ?", (product_id, user_id))
