import json

from app.db.database import get_connection
from app.models.api_contracts import MarketPredictionInput, MarketPredictionResult
from app.models.market_models import MarketHistoryItem


def save_market_result(
    user_id: int, payload: MarketPredictionInput, result: MarketPredictionResult
) -> int:
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            INSERT INTO market_trend_records (
                user_id, crop, current_price, season, region, historical_prices_json,
                predicted_price, price_change, trend, confidence, sell_advice, monthly_forecast_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                payload.crop,
                payload.currentPrice,
                payload.season,
                payload.region,
                json.dumps(payload.historicalPrices),
                result.predictedPrice,
                result.priceChange,
                result.trend,
                result.confidence,
                result.sellAdvice,
                json.dumps([item.model_dump() for item in result.monthlyForecast]),
            ),
        )
        conn.commit()
        return int(cur.lastrowid)
    finally:
        conn.close()


def get_market_history(user_id: int, limit: int = 20) -> list[MarketHistoryItem]:
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT
                id, crop, season, region, predicted_price, price_change, trend, confidence,
                sell_advice, monthly_forecast_json, created_at
            FROM market_trend_records
            WHERE user_id = ?
            ORDER BY id DESC
            LIMIT ?
            """,
            (user_id, max(1, min(limit, 200))),
        ).fetchall()
        history: list[MarketHistoryItem] = []
        for r in rows:
            result = MarketPredictionResult(
                predictedPrice=float(r["predicted_price"]),
                priceChange=float(r["price_change"]),
                trend=str(r["trend"]),
                confidence=float(r["confidence"]),
                monthlyForecast=json.loads(r["monthly_forecast_json"]),
                sellAdvice=str(r["sell_advice"]),
            )
            history.append(
                MarketHistoryItem(
                    recordId=int(r["id"]),
                    crop=str(r["crop"]),
                    season=str(r["season"]),
                    region=str(r["region"]),
                    createdAt=str(r["created_at"]),
                    result=result,
                )
            )
        return history
    finally:
        conn.close()


def get_market_context(
    user_id: int, crop: str, region: str, season: str, limit: int = 120
) -> list[dict]:
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT
                current_price, predicted_price, price_change, trend, confidence, created_at
            FROM market_trend_records
            WHERE user_id = ? AND crop = ? AND region = ? AND season = ?
            ORDER BY id DESC
            LIMIT ?
            """,
            (user_id, crop, region, season, max(1, min(limit, 1000))),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()
