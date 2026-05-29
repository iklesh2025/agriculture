import json

from app.db.database import get_connection
from app.models.api_contracts import AlternativeCrop, CropRecommendationInput, CropRecommendationResult
from app.models.crop_models import CropHistoryItem


def save_recommendation(
    payload: CropRecommendationInput, result: CropRecommendationResult, user_id: int
) -> int:
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            INSERT INTO crop_recommendation_records (
                user_id, nitrogen, phosphorus, potassium, temperature, humidity,
                ph, rainfall, recommended_crop, confidence, alternatives_json, insights
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                payload.nitrogen,
                payload.phosphorus,
                payload.potassium,
                payload.temperature,
                payload.humidity,
                payload.ph,
                payload.rainfall,
                result.recommendedCrop,
                result.confidence,
                json.dumps(
                    [
                        {"crop": alt.crop, "probability": alt.probability}
                        for alt in result.alternativeCrops
                    ]
                ),
                result.insights,
            ),
        )
        conn.commit()
        return int(cur.lastrowid)
    finally:
        conn.close()


def get_crop_history(user_id: int, limit: int = 20) -> list[CropHistoryItem]:
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT
                id, nitrogen, phosphorus, potassium, temperature, humidity,
                ph, rainfall, recommended_crop, confidence, alternatives_json,
                insights, created_at
            FROM crop_recommendation_records
            WHERE user_id = ?
            ORDER BY id DESC
            LIMIT ?
            """,
            (user_id, max(1, min(limit, 200))),
        ).fetchall()
        history: list[CropHistoryItem] = []
        for r in rows:
            try:
                alternatives_raw = json.loads(r["alternatives_json"])
            except json.JSONDecodeError:
                alternatives_raw = []
            alternatives = [
                AlternativeCrop(crop=str(a.get("crop")), probability=float(a.get("probability")))
                for a in alternatives_raw
                if isinstance(a, dict) and "crop" in a and "probability" in a
            ]
            history.append(
                CropHistoryItem(
                    recordId=int(r["id"]),
                    nitrogen=float(r["nitrogen"]),
                    phosphorus=float(r["phosphorus"]),
                    potassium=float(r["potassium"]),
                    temperature=float(r["temperature"]),
                    humidity=float(r["humidity"]),
                    ph=float(r["ph"]),
                    rainfall=float(r["rainfall"]),
                    recommendedCrop=str(r["recommended_crop"]),
                    confidence=float(r["confidence"]),
                    alternativeCrops=alternatives,
                    insights=str(r["insights"]),
                    createdAt=str(r["created_at"]),
                )
            )
        return history
    finally:
        conn.close()
