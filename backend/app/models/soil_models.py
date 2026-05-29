from pydantic import BaseModel

from app.models.api_contracts import SoilAnalysisResult


class SoilHistoryItem(BaseModel):
    recordId: int
    cropType: str
    soilHealth: str
    soilType: str
    phStatus: str
    createdAt: str
    result: SoilAnalysisResult
