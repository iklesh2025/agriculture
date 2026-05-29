from pydantic import BaseModel, Field

from app.models.api_contracts import AlternativeCrop


class CropHistoryItem(BaseModel):
    recordId: int
    nitrogen: float = Field(..., ge=0)
    phosphorus: float = Field(..., ge=0)
    potassium: float = Field(..., ge=0)
    temperature: float
    humidity: float = Field(..., ge=0, le=100)
    ph: float = Field(..., ge=0, le=14)
    rainfall: float = Field(..., ge=0)
    recommendedCrop: str
    confidence: float
    alternativeCrops: list[AlternativeCrop]
    insights: str
    createdAt: str
