from fastapi import APIRouter, Header, HTTPException, status

from app.db.auth_repository import get_user_by_token
from app.db.yield_repository import (
    get_recent_history,
    get_training_stats,
    save_prediction,
    update_actual_yield,
)
from app.models.yield_models import (
    YieldFeedbackInput,
    YieldFeedbackResult,
    YieldHistoryItem,
    YieldPredictionInput,
    YieldPredictionResult,
    YieldTrainingStats,
)
from app.services.yield_service import predict_yield as predict_yield_service


router = APIRouter(prefix="/yield", tags=["yield"])


@router.post("/predict", response_model=YieldPredictionResult)
def predict_yield_endpoint(
    payload: YieldPredictionInput, authorization: str | None = Header(default=None)
) -> YieldPredictionResult:
    user = _require_user(authorization)
    result = predict_yield_service(payload, user_id=int(user["id"]))
    record_id = save_prediction(
        payload, result, result.calibrationFactor or 1.0, user_id=int(user["id"])
    )
    result.recordId = record_id
    return result


@router.post("/feedback", response_model=YieldFeedbackResult)
def save_actual_yield(payload: YieldFeedbackInput) -> YieldFeedbackResult:
    return update_actual_yield(payload.recordId, payload.actualYield)


@router.get("/history", response_model=list[YieldHistoryItem])
def get_yield_history(
    limit: int = 20, authorization: str | None = Header(default=None)
) -> list[YieldHistoryItem]:
    user = _require_user(authorization)
    return get_recent_history(limit=limit, user_id=int(user["id"]))


@router.get("/training-stats", response_model=YieldTrainingStats)
def training_stats(authorization: str | None = Header(default=None)) -> YieldTrainingStats:
    user = _require_user(authorization)
    return get_training_stats(user_id=int(user["id"]))


def _require_user(authorization: str | None) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing token.")
    token = authorization.replace("Bearer ", "", 1).strip()
    user = get_user_by_token(token)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token.")
    return user
