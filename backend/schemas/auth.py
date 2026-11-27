from typing import Optional
from pydantic import BaseModel, EmailStr, field_validator

SUPPORTED_CURRENCIES = {"USD", "TRY", "EUR"}


def _validate_currency(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    normalized = value.strip().upper()
    if normalized not in SUPPORTED_CURRENCIES:
        raise ValueError(f"Unsupported currency '{value}'. Supported values: USD, TRY, EUR.")
    return normalized


class UserRegister(BaseModel):
    email: EmailStr
    password: str
    business_name: Optional[str] = "My Business"
    business_type: Optional[str] = "general"
    currency: Optional[str] = "USD"
    cash_balance: Optional[float] = 0.0

    @field_validator("currency")
    @classmethod
    def check_currency(cls, v: Optional[str]) -> str:
        return _validate_currency(v) or "USD"


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class BusinessProfileUpdate(BaseModel):
    business_name: str
    business_type: str
    currency: Optional[str] = None
    cash_balance: Optional[float] = None

    @field_validator("currency")
    @classmethod
    def check_currency(cls, v: Optional[str]) -> Optional[str]:
        return _validate_currency(v)


class CredentialsUpdate(BaseModel):
    email: Optional[EmailStr] = None
    password: Optional[str] = None
