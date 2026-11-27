from fastapi import APIRouter, HTTPException, Depends, Response
from backend.config import settings
from backend.database import get_db_connection
from backend.schemas.auth import UserRegister, UserLogin
from backend.security import hash_password, verify_password, create_access_token, get_current_user
from backend.repositories.user import get_user_by_email, create_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _user_payload(user: dict) -> dict:
    return {
        "email": user["email"],
        "business_name": user["business_name"],
        "business_type": user["business_type"],
        "currency": user.get("currency") or "USD",
        "cash_balance": float(user.get("cash_balance") or 0.0),
        "language": user.get("language") or "en",
    }


@router.post("/register")
def register(user_in: UserRegister):
    conn = get_db_connection()
    try:
        existing = get_user_by_email(user_in.email, conn)
        if existing:
            raise HTTPException(status_code=400, detail="An account with this email address already exists.")

        hashed = hash_password(user_in.password)
        create_user(
            user_in.email,
            hashed,
            user_in.business_name or "My Business",
            user_in.business_type or "general",
            conn,
            currency=user_in.currency or "USD",
            cash_balance=float(user_in.cash_balance or 0.0),
            language=user_in.language or "en",
        )
        conn.commit()
    except HTTPException:
        raise
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error registering user: {str(e)}")
    finally:
        conn.close()
    return {"status": "success", "message": "User registered successfully."}


@router.post("/login")
def login(user_in: UserLogin, response: Response):
    conn = get_db_connection()
    try:
        user = get_user_by_email(user_in.email, conn)
    finally:
        conn.close()

    if not user or not verify_password(user_in.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email address or password.")

    token = create_access_token({"sub": user["email"]})
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
    )
    return {
        "status": "success",
        "user": _user_payload(user),
    }


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie("access_token")
    return {"status": "success", "message": "Logged out successfully."}


@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return _user_payload(current_user)
