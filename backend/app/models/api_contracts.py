from typing import Literal

from pydantic import BaseModel, Field


class HealthStatus(BaseModel):
    status: str


class CropRecommendationInput(BaseModel):
    nitrogen: float = Field(..., ge=0, le=300)
    phosphorus: float = Field(..., ge=0, le=300)
    potassium: float = Field(..., ge=0, le=400)
    temperature: float = Field(..., ge=-10, le=60)
    humidity: float = Field(..., ge=0, le=100)
    ph: float = Field(..., ge=0, le=14)
    rainfall: float = Field(..., ge=0, le=5000)
    country: str | None = None
    state: str | None = None
    district: str | None = None
    marketRegion: str | None = None
    season: Literal["Kharif", "Rabi", "Zaid"] | None = None
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    soilType: str | None = None
    organicMatter: float | None = Field(default=None, ge=0, le=20)


class AlternativeCrop(BaseModel):
    crop: str
    probability: float


class CropRecommendationResult(BaseModel):
    recommendedCrop: str
    confidence: float
    alternativeCrops: list[AlternativeCrop]
    insights: str
    locationFit: str | None = None
    soilFit: str | None = None


class YieldFactor(BaseModel):
    factor: str
    impact: str
    value: float


class YieldPredictionResultContract(BaseModel):
    predictedYield: float
    yieldPerHectare: float
    confidence: float
    factors: list[YieldFactor]


class SoilAnalysisInput(BaseModel):
    nitrogen: float = Field(..., ge=0)
    phosphorus: float = Field(..., ge=0)
    potassium: float = Field(..., ge=0)
    ph: float = Field(..., ge=0, le=14)
    organicMatter: float = Field(..., ge=0)
    cropType: str


class FertilizerRecommendation(BaseModel):
    name: str
    quantity: str
    reason: str


class SoilAnalysisResult(BaseModel):
    soilHealth: Literal["Excellent", "Good", "Fair", "Poor"]
    soilType: str
    fertilizers: list[FertilizerRecommendation]
    recommendations: list[str]
    phStatus: str


class IrrigationInput(BaseModel):
    soilMoisture: float = Field(..., ge=0, le=100)
    rainfall: float = Field(..., ge=0)
    temperature: float
    cropStage: Literal["Seedling", "Vegetative", "Flowering", "Fruiting", "Harvesting"]
    cropType: str


class IrrigationResult(BaseModel):
    shouldIrrigate: bool
    urgency: Literal["Immediate", "Soon", "Not Required", "Optional"]
    waterAmount: float
    frequency: str
    reasoning: str
    nextCheckIn: str


class WeatherInput(BaseModel):
    temperature: float
    humidity: float = Field(..., ge=0, le=100)
    rainfall: float = Field(..., ge=0)
    windSpeed: float = Field(..., ge=0)
    pressure: float = Field(..., ge=0)


class WeatherAlert(BaseModel):
    type: str
    severity: str
    message: str
    action: str


class WeatherResult(BaseModel):
    riskLevel: Literal["Low", "Medium", "High", "Critical"]
    alerts: list[WeatherAlert]
    forecast: str
    farmingAdvice: str


class MarketPredictionInput(BaseModel):
    crop: str
    currentPrice: float = Field(..., ge=0)
    historicalPrices: list[float]
    season: Literal["Kharif", "Rabi", "Zaid"]
    region: str


class MonthlyForecastItem(BaseModel):
    month: str
    price: float


class MarketPredictionResult(BaseModel):
    predictedPrice: float
    priceChange: float
    trend: Literal["Rising", "Falling", "Stable"]
    confidence: float
    monthlyForecast: list[MonthlyForecastItem]
    sellAdvice: str


class DiseaseDetectionInput(BaseModel):
    cropType: str
    symptoms: list[str]
    affectedArea: Literal["Leaves", "Stem", "Roots", "Fruits", "Whole Plant"]
    severity: Literal["Mild", "Moderate", "Severe"]


class TreatmentItem(BaseModel):
    method: str
    description: str
    priority: str


class DiseaseDetectionResult(BaseModel):
    detectedDisease: str
    confidence: float
    diseaseType: Literal["Fungal", "Bacterial", "Viral", "Pest", "Nutritional", "Environmental"]
    treatments: list[TreatmentItem]
    preventiveMeasures: list[str]
    spreadRisk: Literal["Low", "Medium", "High"]


class TopCropItem(BaseModel):
    crop: str
    count: int
    avgYield: float


class RecentAlertItem(BaseModel):
    type: str
    message: str
    timestamp: str


class DashboardSummary(BaseModel):
    totalAnalyses: int
    cropRecommendations: int
    activeFarmAlerts: int
    avgYieldImprovement: float
    topCrops: list[TopCropItem]
    recentAlerts: list[RecentAlertItem]
    seasonalInsight: str
    marketTrend: str
