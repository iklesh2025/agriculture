from pydantic import BaseModel, Field


class YieldPredictionInput(BaseModel):
    cropType: str = "Rice"
    area: float = Field(..., gt=0)
    rainfall: float = Field(..., ge=0)
    temperature: float
    nitrogen: float = Field(..., ge=0)
    phosphorus: float = Field(..., ge=0)
    potassium: float = Field(..., ge=0)
    humidity: float = Field(..., ge=0, le=100)
    ph: float = Field(..., ge=0, le=14)


class YieldPredictionResult(BaseModel):
    predictedYield: float
    yieldPerHectare: float
    confidence: int
    note: str
    recordId: int | None = None
    calibrationFactor: float | None = None


class YieldFeedbackInput(BaseModel):
    recordId: int = Field(..., gt=0)
    actualYield: float = Field(..., gt=0)


class YieldFeedbackResult(BaseModel):
    status: str
    message: str
    recordId: int


class YieldHistoryItem(BaseModel):
    recordId: int
    area: float
    predictedYield: float
    actualYield: float | None = None
    confidence: int
    calibrationFactor: float
    createdAt: str


class YieldTrainingStats(BaseModel):
    totalRecords: int
    labeledRecords: int
    calibrationFactor: float
