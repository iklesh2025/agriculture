from app.db.database import get_connection
from app.models.yield_models import (
    YieldFeedbackResult,
    YieldHistoryItem,
    YieldPredictionInput,
    YieldPredictionResult,
    YieldTrainingStats,
)


def save_prediction(
    payload: YieldPredictionInput,
    result: YieldPredictionResult,
    calibration_factor: float,
    user_id: int | None = None,
) -> int:
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            INSERT INTO yield_training_records (
                user_id, crop_type, area, rainfall, temperature, nitrogen, phosphorus, potassium,
                humidity, ph, predicted_yield, yield_per_hectare, confidence,
                calibration_factor
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                payload.cropType,
                payload.area,
                payload.rainfall,
                payload.temperature,
                payload.nitrogen,
                payload.phosphorus,
                payload.potassium,
                payload.humidity,
                payload.ph,
                result.predictedYield,
                result.yieldPerHectare,
                result.confidence,
                calibration_factor,
            ),
        )
        conn.commit()
        return int(cur.lastrowid)
    finally:
        conn.close()


def update_actual_yield(record_id: int, actual_yield: float) -> YieldFeedbackResult:
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            UPDATE yield_training_records
            SET actual_yield = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """,
            (actual_yield, record_id),
        )
        conn.commit()
        if cur.rowcount == 0:
            return YieldFeedbackResult(
                status="not_found",
                message="No prediction record found for the provided recordId.",
                recordId=record_id,
            )
        return YieldFeedbackResult(
            status="ok",
            message="Actual yield saved successfully for model calibration.",
            recordId=record_id,
        )
    finally:
        conn.close()


def get_recent_history(limit: int = 20, user_id: int | None = None) -> list[YieldHistoryItem]:
    conn = get_connection()
    try:
        if user_id is None:
            rows = conn.execute(
                """
                SELECT
                    id, area, predicted_yield, actual_yield, confidence,
                    calibration_factor, created_at
                FROM yield_training_records
                ORDER BY id DESC
                LIMIT ?
                """,
                (max(1, min(limit, 200)),),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT
                    id, area, predicted_yield, actual_yield, confidence,
                    calibration_factor, created_at
                FROM yield_training_records
                WHERE user_id = ?
                ORDER BY id DESC
                LIMIT ?
                """,
                (user_id, max(1, min(limit, 200))),
            ).fetchall()
        return [
            YieldHistoryItem(
                recordId=int(r["id"]),
                area=float(r["area"]),
                predictedYield=float(r["predicted_yield"]),
                actualYield=float(r["actual_yield"]) if r["actual_yield"] is not None else None,
                confidence=int(r["confidence"]),
                calibrationFactor=float(r["calibration_factor"]),
                createdAt=str(r["created_at"]),
            )
            for r in rows
        ]
    finally:
        conn.close()


def get_training_stats(user_id: int | None = None) -> YieldTrainingStats:
    conn = get_connection()
    try:
        if user_id is None:
            row = conn.execute(
                """
                SELECT
                    COUNT(*) AS total_records,
                    SUM(CASE WHEN actual_yield IS NOT NULL THEN 1 ELSE 0 END) AS labeled_records,
                    AVG(
                        CASE WHEN actual_yield IS NOT NULL AND predicted_yield > 0
                        THEN actual_yield / predicted_yield
                        END
                    ) AS avg_ratio
                FROM yield_training_records
                """
            ).fetchone()
        else:
            row = conn.execute(
                """
                SELECT
                    COUNT(*) AS total_records,
                    SUM(CASE WHEN actual_yield IS NOT NULL THEN 1 ELSE 0 END) AS labeled_records,
                    AVG(
                        CASE WHEN actual_yield IS NOT NULL AND predicted_yield > 0
                        THEN actual_yield / predicted_yield
                        END
                    ) AS avg_ratio
                FROM yield_training_records
                WHERE user_id = ?
                """,
                (user_id,),
            ).fetchone()

        total_records = int(row["total_records"] or 0)
        labeled_records = int(row["labeled_records"] or 0)
        avg_ratio = float(row["avg_ratio"]) if row["avg_ratio"] is not None else None
        calibration_factor = (
            min(1.25, max(0.75, avg_ratio)) if avg_ratio is not None else 1.0
        )

        return YieldTrainingStats(
            totalRecords=total_records,
            labeledRecords=labeled_records,
            calibrationFactor=round(calibration_factor, 4),
        )
    finally:
        conn.close()


def get_labeled_samples(user_id: int, limit: int = 300) -> list[dict]:
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT
                crop_type, area, rainfall, temperature, nitrogen, phosphorus, potassium,
                humidity, ph, predicted_yield, actual_yield
            FROM yield_training_records
            WHERE user_id = ? AND actual_yield IS NOT NULL AND area > 0
            ORDER BY id DESC
            LIMIT ?
            """,
            (user_id, max(1, min(limit, 1000))),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()
