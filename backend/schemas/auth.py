from typing import Optional
from pydantic import BaseModel, EmailStr, field_validator

SUPPORTED_CURRENCIES = {"USD", "TRY", "EUR"}
SUPPORTED_LANGUAGES = {"en", "tr"}


def _validate_currency(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    normalized = value.strip().upper()
    if normalized not in SUPPORTED_CURRENCIES:
        raise ValueError(f"Unsupported currency '{value}'. Supported values: USD, TRY, EUR.")
    return normalized


def _validate_language(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    normalized = value.strip().lower()
    if normalized not in SUPPORTED_LANGUAGES:
        raise ValueError(f"Unsupported language '{value}'. Supported values: en, tr.")
    return normalized


class UserRegister(BaseModel):
    email: EmailStr
    password: str
    business_name: Optional[str] = "My Business"
    business_type: Optional[str] = "general"
    currency: Optional[str] = "USD"
    cash_balance: Optional[float] = 0.0
    language: Optional[str] = "en"

    @field_validator("currency")
    @classmethod
    def check_currency(cls, v: Optional[str]) -> str:
        return _validate_currency(v) or "USD"

    @field_validator("language")
    @classmethod
    def check_language(cls, v: Optional[str]) -> str:
        return _validate_language(v) or "en"


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class BusinessProfileUpdate(BaseModel):
    business_name: str
    business_type: str
    currency: Optional[str] = None
    cash_balance: Optional[float] = None
    language: Optional[str] = None

    @field_validator("currency")
    @classmethod
    def check_currency(cls, v: Optional[str]) -> Optional[str]:
        return _validate_currency(v)

    @field_validator("language")
    @classmethod
    def check_language(cls, v: Optional[str]) -> Optional[str]:
        return _validate_language(v)


class CredentialsUpdate(BaseModel):
    email: Optional[EmailStr] = None
    password: Optional[str] = None
