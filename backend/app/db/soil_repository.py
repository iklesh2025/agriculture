import json

from app.db.database import get_connection
from app.models.api_contracts import SoilAnalysisInput, SoilAnalysisResult
from app.models.soil_models import SoilHistoryItem


def save_soil_result(user_id: int, payload: SoilAnalysisInput, result: SoilAnalysisResult) -> int:
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            INSERT INTO soil_analysis_records (
                user_id, nitrogen, phosphorus, potassium, ph, organic_matter, crop_type,
                soil_health, soil_type, ph_status, recommendations_json, fertilizers_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                payload.nitrogen,
                payload.phosphorus,
                payload.potassium,
                payload.ph,
                payload.organicMatter,
                payload.cropType,
                result.soilHealth,
                result.soilType,
                result.phStatus,
                json.dumps(result.recommendations),
                json.dumps([item.model_dump() for item in result.fertilizers]),
            ),
        )
        conn.commit()
        return int(cur.lastrowid)
    finally:
        conn.close()


def get_soil_history(user_id: int, limit: int = 20) -> list[SoilHistoryItem]:
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT
                id, crop_type, soil_health, soil_type, ph_status,
                recommendations_json, fertilizers_json, created_at
            FROM soil_analysis_records
            WHERE user_id = ?
            ORDER BY id DESC
            LIMIT ?
            """,
            (user_id, max(1, min(limit, 200))),
        ).fetchall()
        history: list[SoilHistoryItem] = []
        for r in rows:
            result = SoilAnalysisResult(
                soilHealth=str(r["soil_health"]),
                soilType=str(r["soil_type"]),
                fertilizers=json.loads(r["fertilizers_json"]),
                recommendations=json.loads(r["recommendations_json"]),
                phStatus=str(r["ph_status"]),
            )
            history.append(
                SoilHistoryItem(
                    recordId=int(r["id"]),
                    cropType=str(r["crop_type"]),
                    soilHealth=str(r["soil_health"]),
                    soilType=str(r["soil_type"]),
                    phStatus=str(r["ph_status"]),
                    createdAt=str(r["created_at"]),
                    result=result,
                )
            )
        return history
    finally:
        conn.close()
