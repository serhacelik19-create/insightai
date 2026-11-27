from pydantic import BaseModel
from typing import Dict, Any, Optional


class ScenarioRequest(BaseModel):
    scenario_type: str
    params: Dict[str, Any] = {}
    lang: Optional[str] = None
