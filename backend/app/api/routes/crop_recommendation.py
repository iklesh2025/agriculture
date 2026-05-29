from fastapi import APIRouter, Header, HTTPException, status

from app.db.auth_repository import get_user_by_token
from app.db.crop_repository import get_crop_history, save_recommendation
from app.models.api_contracts import CropRecommendationInput, CropRecommendationResult
from app.models.crop_models import CropHistoryItem
from app.services.crop_service import recommend_crop


router = APIRouter(prefix="/crop", tags=["crop"])


@router.post("/recommend", response_model=CropRecommendationResult)
def recommend(
    payload: CropRecommendationInput, authorization: str | None = Header(default=None)
) -> CropRecommendationResult:
    user = _require_user(authorization)
    result = recommend_crop(payload)
    save_recommendation(payload, result, int(user["id"]))
    return result


@router.get("/history", response_model=list[CropHistoryItem])
def history(
    limit: int = 20, authorization: str | None = Header(default=None)
) -> list[CropHistoryItem]:
    user = _require_user(authorization)
    return get_crop_history(int(user["id"]), limit=limit)


def _require_user(authorization: str | None) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing token.")
    token = authorization.replace("Bearer ", "", 1).strip()
    user = get_user_by_token(token)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token.")
    return user
