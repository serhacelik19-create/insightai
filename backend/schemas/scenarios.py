from pydantic import BaseModel
from typing import Dict, Any


class ScenarioRequest(BaseModel):
    scenario_type: str
    params: Dict[str, Any] = {}
