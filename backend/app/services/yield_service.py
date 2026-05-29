from app.db.yield_repository import get_labeled_samples, get_training_stats
from app.models.yield_models import YieldPredictionInput, YieldPredictionResult


CROP_YIELD_PROFILES: dict[str, dict[str, float]] = {
    "rice": {"baseline": 4.3, "rainfall": 210, "temperature": 27, "ph": 6.2, "humidity": 78, "nitrogen": 64, "phosphorus": 35, "potassium": 42},
    "wheat": {"baseline": 3.4, "rainfall": 115, "temperature": 20, "ph": 6.7, "humidity": 58, "nitrogen": 52, "phosphorus": 31, "potassium": 34},
    "maize": {"baseline": 4.8, "rainfall": 140, "temperature": 25, "ph": 6.6, "humidity": 63, "nitrogen": 56, "phosphorus": 32, "potassium": 37},
    "cotton": {"baseline": 2.2, "rainfall": 135, "temperature": 27, "ph": 6.7, "humidity": 62, "nitrogen": 50, "phosphorus": 30, "potassium": 40},
    "sugarcane": {"baseline": 72, "rainfall": 165, "temperature": 25, "ph": 6.5, "humidity": 73, "nitrogen": 66, "phosphorus": 36, "potassium": 49},
    "tomato": {"baseline": 28, "rainfall": 120, "temperature": 23, "ph": 6.5, "humidity": 63, "nitrogen": 55, "phosphorus": 33, "potassium": 42},
    "potato": {"baseline": 24, "rainfall": 130, "temperature": 22, "ph": 6.3, "humidity": 66, "nitrogen": 58, "phosphorus": 35, "potassium": 46},
    "soybean": {"baseline": 2.7, "rainfall": 110, "temperature": 24, "ph": 6.7, "humidity": 57, "nitrogen": 46, "phosphorus": 30, "potassium": 37},
    "onion": {"baseline": 18, "rainfall": 145, "temperature": 25, "ph": 6.2, "humidity": 69, "nitrogen": 55, "phosphorus": 31, "potassium": 43},
    "groundnut": {"baseline": 2.4, "rainfall": 110, "temperature": 24, "ph": 6.7, "humidity": 57, "nitrogen": 46, "phosphorus": 30, "potassium": 37},
}


def _crop_profile(crop_type: str) -> dict[str, float]:
    return CROP_YIELD_PROFILES.get(crop_type.strip().lower(), CROP_YIELD_PROFILES["rice"])


def _feature_distance(payload: YieldPredictionInput, sample: dict) -> float:
    profile = _crop_profile(payload.cropType)
    crop_penalty = 0.0 if payload.cropType.strip().lower() == str(sample.get("crop_type", "Rice")).strip().lower() else 0.65
    # Normalize each dimension so distance is scale-stable.
    parts = [
        crop_penalty,
        abs(payload.rainfall - float(sample["rainfall"])) / max(90.0, profile["rainfall"]),
        abs(payload.temperature - float(sample["temperature"])) / 12.0,
        abs(payload.ph - float(sample["ph"])) / 3.0,
        abs(payload.humidity - float(sample["humidity"])) / 42.0,
        abs(payload.nitrogen - float(sample["nitrogen"])) / profile["nitrogen"],
        abs(payload.phosphorus - float(sample["phosphorus"])) / profile["phosphorus"],
        abs(payload.potassium - float(sample["potassium"])) / profile["potassium"],
    ]
    return sum(parts)


def predict_yield(payload: YieldPredictionInput, user_id: int) -> YieldPredictionResult:
    profile = _crop_profile(payload.cropType)
    rainfall_score = max(0.0, 1 - abs(payload.rainfall - profile["rainfall"]) / max(90.0, profile["rainfall"]))
    temp_score = max(0.0, 1 - abs(payload.temperature - profile["temperature"]) / 12)
    ph_score = max(0.0, 1 - abs(payload.ph - profile["ph"]) / 3)
    humidity_score = max(0.0, 1 - abs(payload.humidity - profile["humidity"]) / 42)

    nutrient_score = min(
        1.2,
        (payload.nitrogen / profile["nitrogen"]) * 0.4
        + (payload.phosphorus / profile["phosphorus"]) * 0.3
        + (payload.potassium / profile["potassium"]) * 0.3,
    )

    multiplier = (
        0.26 * rainfall_score
        + 0.20 * temp_score
        + 0.16 * ph_score
        + 0.12 * humidity_score
        + 0.26 * nutrient_score
    )

    training = get_training_stats(user_id=user_id)
    calibration_factor = training.calibrationFactor

    formula_per_hectare = max(profile["baseline"] * 0.35, profile["baseline"] * multiplier * calibration_factor)
    yield_per_hectare = formula_per_hectare

    # Use nearest labeled history records (actual yields) to anchor prediction in real DB outcomes.
    samples = get_labeled_samples(user_id=user_id, limit=300)
    if samples:
        scored_samples: list[tuple[float, float]] = []
        for sample in samples:
            area = float(sample["area"] or 0.0)
            actual_yield = float(sample["actual_yield"] or 0.0)
            if area <= 0.0 or actual_yield <= 0.0:
                continue
            distance = _feature_distance(payload, sample)
            similarity = 1.0 / (1.0 + distance)
            actual_per_hectare = actual_yield / area
            scored_samples.append((similarity, actual_per_hectare))

        scored_samples.sort(key=lambda x: x[0], reverse=True)
        top = scored_samples[:8]
        if top:
            total_weight = sum(weight for weight, _ in top) or 1.0
            history_per_hectare = sum(weight * yph for weight, yph in top) / total_weight
            blend = min(0.65, 0.25 + 0.05 * len(top))
            yield_per_hectare = max(
                0.8,
                formula_per_hectare * (1.0 - blend) + history_per_hectare * blend,
            )

    total_yield = yield_per_hectare * payload.area
    env_confidence = (rainfall_score + temp_score + ph_score + humidity_score) * 25
    labeled_count = training.labeledRecords
    history_confidence = min(95.0, 58.0 + labeled_count * 1.4)
    confidence = int(max(52, min(97, round(0.7 * env_confidence + 0.3 * history_confidence))))

    if labeled_count > 0:
        note = (
            f"{payload.cropType} prediction calibrated using {labeled_count} labeled yield records from your database."
        )
    else:
        note = (
            f"{payload.cropType} prediction generated from crop-specific agronomic baseline; add actual-yield feedback to improve calibration."
        )

    return YieldPredictionResult(
        predictedYield=round(total_yield, 2),
        yieldPerHectare=round(yield_per_hectare, 2),
        confidence=confidence,
        note=note,
        calibrationFactor=round(calibration_factor, 4),
    )
