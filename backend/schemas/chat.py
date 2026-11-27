from typing import Optional
from pydantic import BaseModel


class ChatRequest(BaseModel):
    message: str
    lang: Optional[str] = None
