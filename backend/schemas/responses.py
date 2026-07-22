from pydantic import BaseModel
from typing import Dict, Any, Optional

class HealthResponse(BaseModel):
    status: str
    message: str

class GenericStateResponse(BaseModel):
    data: Dict[str, Any]
