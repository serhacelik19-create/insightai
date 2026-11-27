from typing import Optional


def get_user_by_email(email: str, conn) -> Optional[dict]:
    row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    return dict(row) if row else None


def get_user_by_id(user_id: int, conn) -> Optional[dict]:
    row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return dict(row) if row else None


def create_user(
    email: str,
    password_hash: str,
    business_name: str,
    business_type: str,
    conn,
    currency: str = "USD",
    cash_balance: float = 0.0,
    language: str = "en",
) -> int:
    cursor = conn.cursor()
    cursor.execute(
        """
        INSERT INTO users (email, password_hash, business_name, business_type, currency, cash_balance, language)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (email, password_hash, business_name, business_type, currency, cash_balance, language)
    )
    return cursor.lastrowid


def update_profile(
    user_id: int,
    business_name: str,
    business_type: str,
    conn,
    currency: Optional[str] = None,
    cash_balance: Optional[float] = None,
    language: Optional[str] = None,
):
    fields = ["business_name = ?", "business_type = ?"]
    params = [business_name, business_type]
    if currency is not None:
        fields.append("currency = ?")
        params.append(currency)
    if cash_balance is not None:
        fields.append("cash_balance = ?")
        params.append(float(cash_balance))
    if language is not None:
        fields.append("language = ?")
        params.append(language)
    params.append(user_id)
    conn.execute(f"UPDATE users SET {', '.join(fields)} WHERE id = ?", tuple(params))


def update_credentials(user_id: int, email: Optional[str], password_hash: Optional[str], conn):
    if email and password_hash:
        conn.execute("UPDATE users SET email = ?, password_hash = ? WHERE id = ?", (email, password_hash, user_id))
    elif email:
        conn.execute("UPDATE users SET email = ? WHERE id = ?", (email, user_id))
    elif password_hash:
        conn.execute("UPDATE users SET password_hash = ? WHERE id = ?", (password_hash, user_id))
