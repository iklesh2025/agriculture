from app.models.api_contracts import FertilizerRecommendation, SoilAnalysisInput, SoilAnalysisResult


def analyze_soil(payload: SoilAnalysisInput) -> SoilAnalysisResult:
    score = (
        (payload.nitrogen / 80) * 0.3
        + (payload.phosphorus / 50) * 0.2
        + (payload.potassium / 60) * 0.2
        + max(0.0, 1 - abs(payload.ph - 6.6) / 3) * 0.2
        + min(1.2, payload.organicMatter / 3.5) * 0.1
    )
    if score >= 0.9:
        health = "Excellent"
    elif score >= 0.7:
        health = "Good"
    elif score >= 0.5:
        health = "Fair"
    else:
        health = "Poor"

    if payload.ph < 6.0:
        ph_status = "Acidic"
    elif payload.ph > 7.6:
        ph_status = "Alkaline"
    else:
        ph_status = "Near optimum"

    soil_type = "Loamy" if payload.organicMatter >= 1.8 else "Sandy loam"
    fert = [
        FertilizerRecommendation(
            name="Urea",
            quantity=f"{max(20, int(70 - payload.nitrogen))} kg/ha",
            reason="Supports nitrogen-demanding growth stage.",
        ),
        FertilizerRecommendation(
            name="Single Super Phosphate",
            quantity=f"{max(15, int(45 - payload.phosphorus))} kg/ha",
            reason="Improves root development and flowering.",
        ),
        FertilizerRecommendation(
            name="Compost",
            quantity="1.0 t/ha",
            reason="Improves organic carbon and moisture retention.",
        ),
    ]
    recommendations = [
        "Split fertilizer across 2 applications for better uptake.",
        "Retest soil after 30 days to recalibrate nutrient doses.",
    ]
    if ph_status == "Acidic":
        recommendations.append("Apply agricultural lime to raise soil pH gradually.")
    if ph_status == "Alkaline":
        recommendations.append("Apply gypsum and organic matter to improve pH balance.")

    return SoilAnalysisResult(
        soilHealth=health,
        soilType=soil_type,
        fertilizers=fert,
        recommendations=recommendations,
        phStatus=ph_status,
    )
