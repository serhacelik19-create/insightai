from fastapi import APIRouter, Depends, HTTPException
from backend.database import get_db_connection
from backend.security import get_current_user, hash_password
from backend.schemas.auth import BusinessProfileUpdate, CredentialsUpdate
from backend.repositories.user import update_profile, update_credentials, get_user_by_email, get_user_by_id
from backend.repositories.analytics import invalidate_analysis_cache

router = APIRouter(prefix="/api/profile", tags=["Profile"])


def _profile_payload(user: dict) -> dict:
    return {
        "business_name": user["business_name"],
        "business_type": user["business_type"],
        "email": user["email"],
        "currency": user.get("currency") or "USD",
        "cash_balance": float(user.get("cash_balance") or 0.0),
        "language": user.get("language") or "en",
    }


@router.get("")
def get_profile(current_user: dict = Depends(get_current_user)):
    return _profile_payload(current_user)


@router.post("")
@router.put("")
def update_profile_endpoint(profile: BusinessProfileUpdate, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        update_profile(
            current_user["id"],
            profile.business_name,
            profile.business_type,
            conn,
            currency=profile.currency,
            cash_balance=profile.cash_balance,
            language=profile.language,
        )
        invalidate_analysis_cache(current_user["id"], conn)
        conn.commit()
        updated = get_user_by_id(current_user["id"], conn) or current_user
    finally:
        conn.close()
    return {"status": "success", "message": "Profile updated successfully.", "profile": _profile_payload(updated)}


@router.post("/credentials")
def update_credentials_endpoint(creds: CredentialsUpdate, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        if creds.email and creds.email != current_user["email"]:
            existing = get_user_by_email(creds.email, conn)
            if existing:
                raise HTTPException(status_code=400, detail="This email address is already in use.")

        password_hash = hash_password(creds.password) if creds.password else None
        update_credentials(current_user["id"], creds.email, password_hash, conn)
        conn.commit()
    finally:
        conn.close()
    return {"status": "success", "message": "Credentials updated successfully."}
