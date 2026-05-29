# API Contracts (Step 3)

This file defines the agreed API surface for backend implementation.

## Implemented
- `GET /healthz`
  - Response: `HealthStatus`
- `POST /yield/predict`
  - Request: `YieldPredictionInput` (from `yield_models.py`)
  - Response: `YieldPredictionResult`
- `POST /yield/feedback`
  - Request: `YieldFeedbackInput`
  - Response: `YieldFeedbackResult`
- `GET /yield/history`
  - Response: `list[YieldHistoryItem]`
- `GET /yield/training-stats`
  - Response: `YieldTrainingStats`
  - Auth: `Bearer` token required (user-scoped stats)

## Planned Contracts
- `POST /crop/recommend`
  - Request: `CropRecommendationInput`
  - Response: `CropRecommendationResult`
- `POST /soil/analyze`
  - Request: `SoilAnalysisInput`
  - Response: `SoilAnalysisResult`
- `POST /irrigation/advise`
  - Request: `IrrigationInput`
  - Response: `IrrigationResult`
- `POST /weather/alerts`
  - Request: `WeatherInput`
  - Response: `WeatherResult`
- `POST /market/predict`
  - Request: `MarketPredictionInput`
  - Response: `MarketPredictionResult`
- `POST /disease/detect`
  - Request: `DiseaseDetectionInput`
  - Response: `DiseaseDetectionResult`
- `GET /dashboard/summary`
  - Response: `DashboardSummary`

## Source of Truth for Planned Models
- `backend/app/models/api_contracts.py`
