from math import exp

from app.models.api_contracts import AlternativeCrop, CropRecommendationInput, CropRecommendationResult
from app.data.crop_profiles import CROP_PROFILES, CROPS_BY_CATEGORY
from app.db.database import get_connection


REGION_CROP_PRIORITIES: dict[str, list[str]] = {
    "andhra pradesh": ["Rice", "Maize", "Groundnut", "Cotton", "Chili Pepper", "Sugarcane", "Banana"],
    "arunachal pradesh": ["Rice", "Maize", "Millet", "Ginger", "Orange", "Pineapple"],
    "assam": ["Rice", "Tea", "Jute", "Mustard", "Banana", "Papaya"],
    "bihar": ["Rice", "Wheat", "Maize", "Lentil", "Chickpea", "Sugarcane", "Potato"],
    "chhattisgarh": ["Rice", "Maize", "Pigeon Pea", "Soybean", "Groundnut"],
    "goa": ["Rice", "Coconut", "Cashew", "Arecanut", "Mango"],
    "gujarat": ["Cotton", "Groundnut", "Pearl Millet", "Wheat", "Mustard", "Sesame", "Castor"],
    "haryana": ["Wheat", "Rice", "Cotton", "Mustard", "Pearl Millet", "Sugarcane"],
    "himachal pradesh": ["Apple", "Wheat", "Maize", "Barley", "Potato", "Peach", "Plum"],
    "jharkhand": ["Rice", "Maize", "Pigeon Pea", "Lentil", "Groundnut", "Potato"],
    "karnataka": ["Rice", "Maize", "Ragi", "Finger Millet", "Sugarcane", "Coffee", "Cotton", "Groundnut"],
    "kerala": ["Rice", "Coconut", "Rubber", "Black Pepper", "Cardamom", "Banana", "Pineapple"],
    "madhya pradesh": ["Soybean", "Wheat", "Chickpea", "Maize", "Mustard", "Cotton", "Lentil"],
    "maharashtra": ["Cotton", "Soybean", "Sugarcane", "Rice", "Jowar", "Sorghum", "Pigeon Pea", "Onion", "Grape"],
    "manipur": ["Rice", "Maize", "Pineapple", "Ginger", "Turmeric"],
    "meghalaya": ["Rice", "Maize", "Potato", "Ginger", "Turmeric", "Pineapple"],
    "mizoram": ["Rice", "Maize", "Ginger", "Turmeric", "Banana"],
    "nagaland": ["Rice", "Maize", "Millet", "Ginger", "Chili Pepper"],
    "odisha": ["Rice", "Pigeon Pea", "Groundnut", "Mustard", "Sugarcane", "Jute"],
    "punjab": ["Wheat", "Rice", "Maize", "Cotton", "Mustard", "Sugarcane"],
    "rajasthan": ["Pearl Millet", "Wheat", "Mustard", "Chickpea", "Cotton", "Sesame", "Groundnut"],
    "sikkim": ["Maize", "Rice", "Cardamom", "Ginger", "Orange"],
    "tamil nadu": ["Rice", "Sugarcane", "Cotton", "Groundnut", "Banana", "Coconut", "Turmeric"],
    "telangana": ["Rice", "Cotton", "Maize", "Pigeon Pea", "Soybean", "Chili Pepper"],
    "tripura": ["Rice", "Jute", "Rubber", "Pineapple", "Tea"],
    "uttar pradesh": ["Wheat", "Rice", "Sugarcane", "Potato", "Mustard", "Chickpea", "Maize"],
    "uttarakhand": ["Rice", "Wheat", "Maize", "Finger Millet", "Barley", "Apple"],
    "west bengal": ["Rice", "Jute", "Potato", "Mustard", "Tea", "Maize"],
}

DISTRICT_CROP_PRIORITIES: dict[str, list[str]] = {
    "pune": ["Sugarcane", "Onion", "Grape", "Soybean", "Wheat", "Sorghum", "Pomegranate"],
    "nashik": ["Grape", "Onion", "Tomato", "Wheat", "Pomegranate"],
    "nagpur": ["Orange", "Cotton", "Soybean", "Pigeon Pea"],
    "kolhapur": ["Sugarcane", "Rice", "Groundnut"],
    "amravati": ["Cotton", "Soybean", "Pigeon Pea"],
    "solapur": ["Sorghum", "Pomegranate", "Sugarcane", "Chickpea"],
}

SEASON_CROP_PRIORITIES: dict[str, list[str]] = {
    "kharif": ["Rice", "Maize", "Cotton", "Soybean", "Pigeon Pea", "Groundnut", "Sorghum", "Pearl Millet"],
    "rabi": ["Wheat", "Barley", "Chickpea", "Lentil", "Mustard", "Potato", "Onion"],
    "zaid": ["Cucumber", "Watermelon", "Muskmelon", "Pumpkin", "Bitter Gourd", "Green Gram", "Sweet Corn"],
}

SOIL_TYPE_PRIORITIES: dict[str, list[str]] = {
    "black": ["Cotton", "Soybean", "Sorghum", "Pigeon Pea", "Sugarcane", "Wheat"],
    "alluvial": ["Rice", "Wheat", "Sugarcane", "Jute", "Maize", "Potato"],
    "red": ["Groundnut", "Millet", "Pigeon Pea", "Cotton", "Rice"],
    "laterite": ["Tea", "Coffee", "Rubber", "Coconut", "Cashew", "Rice"],
    "sandy": ["Pearl Millet", "Groundnut", "Sesame", "Mustard", "Watermelon"],
    "loamy": ["Rice", "Wheat", "Maize", "Sugarcane", "Vegetable", "Tomato", "Potato"],
    "clay": ["Rice", "Sugarcane", "Jute", "Taro"],
}

CROP_CATEGORY_BY_NAME: dict[str, str] = {
    crop.lower(): category for category, crops in CROPS_BY_CATEGORY.items() for crop in crops
}

COMMON_PRIORITY_CROPS: set[str] = {
    _crop.lower()
    for _priorities in (
        list(REGION_CROP_PRIORITIES.values())
        + list(DISTRICT_CROP_PRIORITIES.values())
        + list(SEASON_CROP_PRIORITIES.values())
        + list(SOIL_TYPE_PRIORITIES.values())
    )
    for _crop in _priorities
}

CATEGORY_REQUIREMENTS: dict[str, dict[str, tuple[float, float]]] = {
    "wet_cereal": {"rainfall": (130, 320), "temperature": (20, 36), "humidity": (60, 95), "ph": (5.2, 7.4)},
    "temperate_cereal": {"rainfall": (45, 170), "temperature": (8, 27), "humidity": (35, 75), "ph": (5.5, 8.0)},
    "warm_cereal": {"rainfall": (55, 220), "temperature": (18, 36), "humidity": (40, 85), "ph": (5.5, 8.0)},
    "millet": {"rainfall": (25, 140), "temperature": (20, 39), "humidity": (25, 70), "ph": (5.0, 8.5)},
    "pulse": {"rainfall": (35, 170), "temperature": (15, 34), "humidity": (30, 75), "ph": (5.8, 8.0)},
    "oilseed": {"rainfall": (40, 190), "temperature": (14, 35), "humidity": (30, 80), "ph": (5.5, 8.0)},
    "root_tuber": {"rainfall": (60, 220), "temperature": (12, 32), "humidity": (45, 85), "ph": (5.0, 7.6)},
    "vegetable": {"rainfall": (45, 210), "temperature": (12, 34), "humidity": (40, 85), "ph": (5.5, 7.8)},
    "leafy_herb": {"rainfall": (40, 180), "temperature": (10, 31), "humidity": (40, 85), "ph": (5.8, 7.8)},
    "spice": {"rainfall": (70, 260), "temperature": (18, 35), "humidity": (50, 90), "ph": (5.0, 7.8)},
    "plantation": {"rainfall": (100, 360), "temperature": (18, 34), "humidity": (55, 95), "ph": (4.5, 7.5)},
    "fruit_tropical": {"rainfall": (70, 300), "temperature": (18, 38), "humidity": (45, 92), "ph": (5.0, 8.0)},
    "fruit_temperate": {"rainfall": (45, 180), "temperature": (5, 28), "humidity": (35, 80), "ph": (5.5, 7.8)},
    "fibre": {"rainfall": (55, 240), "temperature": (20, 38), "humidity": (40, 85), "ph": (5.5, 8.2)},
    "sugar": {"rainfall": (90, 300), "temperature": (18, 36), "humidity": (50, 90), "ph": (5.5, 8.0)},
    "nut": {"rainfall": (35, 220), "temperature": (10, 34), "humidity": (30, 80), "ph": (5.5, 8.0)},
    "forage": {"rainfall": (35, 190), "temperature": (8, 32), "humidity": (30, 80), "ph": (5.5, 8.0)},
}


def _score(value: float, ideal: float, spread: float) -> float:
    if spread <= 0:
        return 0.0
    return max(0.0, 1.0 - abs(value - ideal) / spread)


def _bell_score(value: float, ideal: float, spread: float) -> float:
    if spread <= 0:
        return 0.0
    distance = (value - ideal) / spread
    return exp(-0.5 * distance * distance)


def _range_score(value: float, low: float, high: float) -> float:
    if low <= value <= high:
        return 1.0
    tolerance = max((high - low) * 0.4, 1.0)
    distance = low - value if value < low else value - high
    return max(0.0, 1.0 - distance / tolerance)


def _norm(value: str | None) -> str:
    return (value or "").strip().lower()


def _contains_crop(crop: str, priorities: list[str]) -> bool:
    crop_norm = _norm(crop)
    return any(crop_norm == _norm(item) for item in priorities)


def _priority_score(crop: str, priorities: list[str], weight: float) -> float:
    if not priorities:
        return 0.0
    crop_norm = _norm(crop)
    for item in priorities:
        item_norm = _norm(item)
        if crop_norm == item_norm:
            return weight
        crop_tokens = set(crop_norm.split())
        item_tokens = set(item_norm.split())
        if crop_tokens and item_tokens and crop_tokens == item_tokens:
            return weight
        if item_tokens and item_tokens.issubset(crop_tokens):
            return weight * 0.58
    return 0.0


def _practicality_score(crop: str, priority_lists: list[list[str]]) -> float:
    crop_norm = _norm(crop)
    if any(_contains_crop(crop, priorities) for priorities in priority_lists):
        return 1.0
    if crop_norm in COMMON_PRIORITY_CROPS:
        return 0.84
    if CROP_CATEGORY_BY_NAME.get(crop_norm) in {"wet_cereal", "temperate_cereal", "warm_cereal", "millet", "pulse", "oilseed"}:
        return 0.66
    return 0.48


def _soil_type_priorities(soil_type: str | None) -> list[str]:
    text = _norm(soil_type)
    for key, crops in SOIL_TYPE_PRIORITIES.items():
        if key in text:
            return crops
    return []


def _organic_matter_score(value: float | None) -> float:
    if value is None:
        return 0.68
    if value >= 2.5:
        return 1.0
    if value >= 1.5:
        return 0.86
    if value >= 0.75:
        return 0.62
    return 0.38


def _category_score(crop: str, payload: CropRecommendationInput) -> float:
    category = CROP_CATEGORY_BY_NAME.get(crop.lower())
    if not category:
        return 0.72

    requirements = CATEGORY_REQUIREMENTS.get(category)
    if not requirements:
        return 0.72

    return (
        0.35 * _range_score(payload.rainfall, *requirements["rainfall"])
        + 0.28 * _range_score(payload.temperature, *requirements["temperature"])
        + 0.20 * _range_score(payload.humidity, *requirements["humidity"])
        + 0.17 * _range_score(payload.ph, *requirements["ph"])
    )


def _input_reliability(payload: CropRecommendationInput) -> float:
    score = 1.0
    if not payload.state:
        score -= 0.06
    if not payload.district and not payload.marketRegion:
        score -= 0.05
    if not payload.season:
        score -= 0.06
    if not payload.soilType:
        score -= 0.03
    if payload.organicMatter is None:
        score -= 0.03
    return max(0.72, score)


def _limiting_factors(payload: CropRecommendationInput, ideal: dict[str, float], category_fit: float) -> list[str]:
    factors: list[str] = []
    differences = [
        ("rainfall", abs(payload.rainfall - ideal["rainfall"]) / 180),
        ("temperature", abs(payload.temperature - ideal["temperature"]) / 16),
        ("humidity", abs(payload.humidity - ideal["humidity"]) / 40),
        ("pH", abs(payload.ph - ideal["ph"]) / 3.5),
        ("nitrogen", abs(payload.nitrogen - ideal["nitrogen"]) / 50),
        ("phosphorus", abs(payload.phosphorus - ideal["phosphorus"]) / 30),
        ("potassium", abs(payload.potassium - ideal["potassium"]) / 35),
    ]
    for name, _ in sorted(differences, key=lambda item: item[1], reverse=True)[:2]:
        factors.append(name)
    if category_fit < 0.65:
        factors.append("crop climate range")
    return factors[:3]


def _load_crop_profiles() -> list[tuple[str, dict[str, float]]]:
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT crop_name, rainfall, temperature, ph, nitrogen, phosphorus, potassium, humidity
            FROM crop_profiles
            """
        ).fetchall()
    except Exception:
        rows = []
    finally:
        conn.close()

    if rows:
        return [
            (
                str(row["crop_name"]),
                {
                    "rainfall": float(row["rainfall"]),
                    "temperature": float(row["temperature"]),
                    "ph": float(row["ph"]),
                    "nitrogen": float(row["nitrogen"]),
                    "phosphorus": float(row["phosphorus"]),
                    "potassium": float(row["potassium"]),
                    "humidity": float(row["humidity"]),
                },
            )
            for row in rows
        ]

    return [
        (
            str(profile["crop"]),
            {
                "rainfall": float(profile["rainfall"]),
                "temperature": float(profile["temperature"]),
                "ph": float(profile["ph"]),
                "nitrogen": float(profile["nitrogen"]),
                "phosphorus": float(profile["phosphorus"]),
                "potassium": float(profile["potassium"]),
                "humidity": float(profile["humidity"]),
            },
        )
        for profile in CROP_PROFILES
    ]


def recommend_crop(payload: CropRecommendationInput) -> CropRecommendationResult:
    crops = _load_crop_profiles()
    state_key = _norm(payload.state)
    district_key = _norm(payload.district or payload.marketRegion)
    season_key = _norm(payload.season)
    state_priorities = REGION_CROP_PRIORITIES.get(state_key, [])
    district_priorities = DISTRICT_CROP_PRIORITIES.get(district_key, [])
    season_priorities = SEASON_CROP_PRIORITIES.get(season_key, [])
    soil_priorities = _soil_type_priorities(payload.soilType)
    organic_score = _organic_matter_score(payload.organicMatter)
    priority_lists = [district_priorities, state_priorities, season_priorities, soil_priorities]

    scored: list[tuple[str, float, dict[str, float]]] = []
    for crop, ideal in crops:
        rain_score = _bell_score(payload.rainfall, ideal["rainfall"], 95)
        temp_score = _bell_score(payload.temperature, ideal["temperature"], 7.5)
        ph_score = _bell_score(payload.ph, ideal["ph"], 1.15)
        n_score = _bell_score(payload.nitrogen, ideal["nitrogen"], 28)
        p_score = _bell_score(payload.phosphorus, ideal["phosphorus"], 18)
        k_score = _bell_score(payload.potassium, ideal["potassium"], 22)
        humidity_score = _bell_score(payload.humidity, ideal["humidity"], 18)
        category_fit = _category_score(crop, payload)
        climate_score = 0.42 * rain_score + 0.33 * temp_score + 0.25 * humidity_score
        nutrient_score = 0.38 * n_score + 0.29 * p_score + 0.33 * k_score
        soil_score = 0.62 * ph_score + 0.24 * nutrient_score + 0.14 * organic_score
        region_score = (
            _priority_score(crop, district_priorities, 1.20)
            + _priority_score(crop, state_priorities, 0.90)
            + _priority_score(crop, season_priorities, 0.58)
            + _priority_score(crop, soil_priorities, 0.38)
        )
        region_score = min(1.0, region_score / 1.75)
        practicality_score = _practicality_score(crop, priority_lists)
        agronomic_score = 0.48 * climate_score + 0.31 * soil_score + 0.21 * category_fit
        score = 0.57 * agronomic_score + 0.34 * region_score + 0.09 * practicality_score
        scored.append(
            (
                crop,
                score,
                {
                    "climate": climate_score,
                    "soil": soil_score,
                    "nutrients": nutrient_score,
                    "region": region_score,
                    "category": category_fit,
                    "practicality": practicality_score,
                    **ideal,
                },
            )
        )

    scored.sort(key=lambda item: item[1], reverse=True)
    top_crop, top_score, top_details = scored[0]
    alt_candidates = scored[1:3]

    alt_scores_sum = sum(exp(max(0.01, s) * 5.0) for _, s, _ in alt_candidates) or 1.0
    alternatives = [
        AlternativeCrop(crop=name, probability=round(exp(max(0.01, s) * 5.0) / alt_scores_sum, 3))
        for name, s, _ in alt_candidates
    ]

    second_score = scored[1][1] if len(scored) > 1 else 0.0
    margin = max(0.0, top_score - second_score)
    reliability = _input_reliability(payload)
    confidence = round(min(96.0, max(18.0, (top_score * 82.0 + margin * 55.0) * reliability)), 1)
    location_name = payload.district or payload.marketRegion or payload.state or "your area"
    location_fit = (
        f"Matched against {payload.season or 'seasonal'} patterns for {location_name}, {payload.state or payload.country or 'your region'}."
    )
    soil_fit = (
        f"Soil match used NPK {payload.nitrogen:.0f}-{payload.phosphorus:.0f}-{payload.potassium:.0f}, "
        f"pH {payload.ph:.1f}"
        + (f", {payload.organicMatter:.1f}% organic matter" if payload.organicMatter is not None else "")
        + (f", and {payload.soilType} texture." if payload.soilType else ".")
    )
    limiting = _limiting_factors(payload, top_details, top_details["category"])
    strengths = [
        name
        for name, value in (
            ("climate", top_details["climate"]),
            ("soil chemistry", top_details["soil"]),
            ("NPK nutrients", top_details["nutrients"]),
            ("regional/season fit", top_details["region"]),
        )
        if value >= 0.72
    ]
    strength_text = ", ".join(strengths[:2]) if strengths else "overall agronomic fit"
    caution = (
        f" Check {', '.join(limiting)} before sowing."
        if confidence < 70 or top_details["category"] < 0.75
        else ""
    )
    insights = (
        f"{top_crop} is the strongest match for {location_name} based on {strength_text}. "
        f"This is a decision-support recommendation, not a guarantee; validate with local variety, water availability, and market demand.{caution}"
    )

    return CropRecommendationResult(
        recommendedCrop=top_crop,
        confidence=confidence,
        alternativeCrops=alternatives,
        insights=insights,
        locationFit=location_fit,
        soilFit=soil_fit,
    )
