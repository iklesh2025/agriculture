from fastapi import APIRouter, Header, HTTPException, status

from app.db.auth_repository import get_user_by_token
from app.db.soil_repository import get_soil_history, save_soil_result
from app.models.api_contracts import SoilAnalysisInput, SoilAnalysisResult
from app.models.soil_models import SoilHistoryItem
from app.services.soil_service import analyze_soil


router = APIRouter(prefix="/soil", tags=["soil"])


@router.post("/analyze", response_model=SoilAnalysisResult)
def analyze(
    payload: SoilAnalysisInput, authorization: str | None = Header(default=None)
) -> SoilAnalysisResult:
    user = _require_user(authorization)
    result = analyze_soil(payload)
    save_soil_result(int(user["id"]), payload, result)
    return result


@router.get("/history", response_model=list[SoilHistoryItem])
def history(
    limit: int = 20, authorization: str | None = Header(default=None)
) -> list[SoilHistoryItem]:
    user = _require_user(authorization)
    return get_soil_history(int(user["id"]), limit=limit)


def _require_user(authorization: str | None) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing token.")
    token = authorization.replace("Bearer ", "", 1).strip()
    user = get_user_by_token(token)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token.")
    return user
