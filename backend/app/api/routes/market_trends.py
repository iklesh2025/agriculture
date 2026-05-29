from fastapi import APIRouter, Header, HTTPException, status

from app.db.auth_repository import get_user_by_token
from app.db.market_repository import get_market_context, get_market_history, save_market_result
from app.models.api_contracts import MarketPredictionInput, MarketPredictionResult
from app.models.market_models import LiveMarketPrice, MarketHistoryItem
from app.services.market_service import fetch_live_market_price, predict_market


router = APIRouter(prefix="/market", tags=["market"])


@router.get("/live-price", response_model=LiveMarketPrice)
def live_price(
    crop: str = "Wheat",
    state: str | None = None,
    district: str | None = None,
    market: str | None = None,
) -> LiveMarketPrice:
    try:
        return fetch_live_market_price(crop=crop, state=state, district=district, market=market)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Unable to fetch live mandi price: {exc}",
        ) from exc


@router.post("/predict", response_model=MarketPredictionResult)
def predict(
    payload: MarketPredictionInput, authorization: str | None = Header(default=None)
) -> MarketPredictionResult:
    user = _require_user(authorization)
    context_rows = get_market_context(
        user_id=int(user["id"]),
        crop=payload.crop,
        region=payload.region,
        season=payload.season,
    )
    result = predict_market(payload, history_rows=context_rows)
    save_market_result(int(user["id"]), payload, result)
    return result


@router.get("/history", response_model=list[MarketHistoryItem])
def history(
    limit: int = 20, authorization: str | None = Header(default=None)
) -> list[MarketHistoryItem]:
    user = _require_user(authorization)
    return get_market_history(int(user["id"]), limit=limit)


def _require_user(authorization: str | None) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing token.")
    token = authorization.replace("Bearer ", "", 1).strip()
    user = get_user_by_token(token)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token.")
    return user
