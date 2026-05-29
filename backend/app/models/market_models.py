from pydantic import BaseModel

from app.models.api_contracts import MarketPredictionResult


class MarketHistoryItem(BaseModel):
    recordId: int
    crop: str
    season: str
    region: str
    createdAt: str
    result: MarketPredictionResult


class LiveMarketPrice(BaseModel):
    crop: str
    state: str | None = None
    district: str | None = None
    market: str | None = None
    variety: str | None = None
    grade: str | None = None
    arrivalDate: str | None = None
    minPrice: float | None = None
    maxPrice: float | None = None
    modalPrice: float
    source: str = "data.gov.in Agmarknet"
    note: str
