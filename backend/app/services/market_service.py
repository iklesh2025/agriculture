import json
import os
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from app.models.api_contracts import MarketPredictionInput, MarketPredictionResult, MonthlyForecastItem
from app.models.market_models import LiveMarketPrice


AGMARKNET_RESOURCE_URL = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"
DEFAULT_DATA_GOV_API_KEY = "579b464db66ec23bdd0000014f4445dd136e43b87038c04d2fb819d7"


def predict_market(payload: MarketPredictionInput, history_rows: list[dict] | None = None) -> MarketPredictionResult:
    prices = payload.historicalPrices or [payload.currentPrice]
    avg_price = sum(prices) / max(1, len(prices))
    last_price = prices[-1]
    momentum = (last_price - avg_price) / avg_price if avg_price else 0.0

    season_factor = {"Kharif": 0.02, "Rabi": 0.01, "Zaid": 0.03}.get(payload.season, 0.0)
    predicted_price = payload.currentPrice * (1 + momentum * 0.5 + season_factor)

    rows = history_rows or []
    if rows:
        # Use past stored outcomes for same crop/region/season to stabilize current estimate.
        weights = []
        db_prices = []
        db_changes = []
        for idx, row in enumerate(rows):
            weight = 1.0 / (1.0 + idx * 0.15)
            weights.append(weight)
            db_prices.append(float(row.get("predicted_price", payload.currentPrice)))
            db_changes.append(float(row.get("price_change", 0.0)) / 100.0)

        total_w = sum(weights) or 1.0
        weighted_db_price = sum(w * p for w, p in zip(weights, db_prices)) / total_w
        weighted_db_change = sum(w * c for w, c in zip(weights, db_changes)) / total_w

        db_anchor = payload.currentPrice * (1.0 + weighted_db_change)
        blended_db_price = (weighted_db_price * 0.55) + (db_anchor * 0.45)
        blend = min(0.65, 0.2 + 0.03 * len(rows))
        predicted_price = predicted_price * (1.0 - blend) + blended_db_price * blend

    price_change = ((predicted_price - payload.currentPrice) / payload.currentPrice) * 100

    if price_change > 2:
        trend = "Rising"
    elif price_change < -2:
        trend = "Falling"
    else:
        trend = "Stable"

    confidence = max(55.0, min(92.0, 70.0 + abs(momentum) * 40))
    if rows:
        consistency_bonus = min(10.0, len(rows) * 0.6)
        confidence = min(96.0, confidence + consistency_bonus)

    monthly = [
        MonthlyForecastItem(month="Month 1", price=round(predicted_price * 0.98, 2)),
        MonthlyForecastItem(month="Month 2", price=round(predicted_price, 2)),
        MonthlyForecastItem(month="Month 3", price=round(predicted_price * 1.02, 2)),
    ]
    advice = (
        "Hold inventory in batches and sell in phases while monitoring mandi arrivals."
        if trend == "Rising"
        else "Sell in planned tranches and watch daily volatility before dispatch."
    )

    return MarketPredictionResult(
        predictedPrice=round(predicted_price, 2),
        priceChange=round(price_change, 2),
        trend=trend,
        confidence=round(confidence, 1),
        monthlyForecast=monthly,
        sellAdvice=advice,
    )


def fetch_live_market_price(
    crop: str,
    state: str | None = None,
    district: str | None = None,
    market: str | None = None,
) -> LiveMarketPrice:
    crop = (crop or "Wheat").strip() or "Wheat"
    attempts = [
        {"commodity": crop, "state": state, "district": district, "market": market},
        {"commodity": crop, "state": state, "district": district},
        {"commodity": crop, "state": state},
        {"commodity": crop},
    ]
    last_payload: dict | None = None
    used_scope = "all India"
    for filters in attempts:
        clean_filters = {key: value for key, value in filters.items() if value}
        payload = _fetch_agmarknet_records(clean_filters)
        last_payload = payload
        records = payload.get("records") or []
        if records:
            record = records[0]
            if clean_filters.get("market"):
                used_scope = "selected market"
            elif clean_filters.get("district"):
                used_scope = "selected district"
            elif clean_filters.get("state"):
                used_scope = "selected state"
            return LiveMarketPrice(
                crop=str(record.get("commodity") or crop),
                state=record.get("state"),
                district=record.get("district"),
                market=record.get("market"),
                variety=record.get("variety"),
                grade=record.get("grade"),
                arrivalDate=record.get("arrival_date"),
                minPrice=_number_or_none(record.get("min_price")),
                maxPrice=_number_or_none(record.get("max_price")),
                modalPrice=float(record.get("modal_price") or 0),
                note=f"Live modal price from {used_scope}; updated {payload.get('updated_date') or 'recently'}.",
            )

    message = "Live mandi price was not available for this crop right now."
    if last_payload and last_payload.get("message"):
        message = str(last_payload["message"])
    raise ValueError(message)


def _fetch_agmarknet_records(filters: dict[str, str], limit: int = 10) -> dict:
    params: dict[str, str | int] = {
        "api-key": os.getenv("DATA_GOV_API_KEY", DEFAULT_DATA_GOV_API_KEY),
        "format": "json",
        "offset": 0,
        "limit": limit,
    }
    for key, value in filters.items():
        params[f"filters[{key}]"] = value
    url = f"{AGMARKNET_RESOURCE_URL}?{urlencode(params)}"
    request = Request(url, headers={"User-Agent": "AgriIntel/1.0"})
    with urlopen(request, timeout=12) as response:
        return json.loads(response.read().decode("utf-8"))


def _number_or_none(value: object) -> float | None:
    try:
        return float(value)
    except (TypeError, ValueError):
        return None
