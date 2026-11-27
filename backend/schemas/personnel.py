from pydantic import BaseModel
from typing import Optional


class PersonnelCreate(BaseModel):
    name: str
    surname: str
    role: str
    monthly_salary: float
    overtime_hours: Optional[float] = 0.0
    overtime_rate: Optional[float] = 0.0
    sync_date: Optional[str] = None


class PersonnelSyncRequest(BaseModel):
    date: str
