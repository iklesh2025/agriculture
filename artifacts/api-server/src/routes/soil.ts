import { Router } from "express";
import { AnalyzeSoilBody } from "@workspace/api-zod";

const router = Router();

router.post("/soil/analyze", (req, res) => {
  const parsed = AnalyzeSoilBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const { nitrogen, phosphorus, potassium, ph, organicMatter, cropType } = parsed.data;

  let healthScore = 0;
  let healthFactors = 0;

  if (nitrogen >= 50 && nitrogen <= 200) healthScore += 1;
  else if (nitrogen >= 30) healthScore += 0.5;
  healthFactors += 1;

  if (phosphorus >= 25 && phosphorus <= 100) healthScore += 1;
  else if (phosphorus >= 15) healthScore += 0.5;
  healthFactors += 1;

  if (potassium >= 30 && potassium <= 200) healthScore += 1;
  else if (potassium >= 20) healthScore += 0.5;
  healthFactors += 1;

  if (ph >= 6.0 && ph <= 7.5) healthScore += 1;
  else if (ph >= 5.5 && ph <= 8.0) healthScore += 0.5;
  healthFactors += 1;

  if (organicMatter >= 3.0) healthScore += 1;
  else if (organicMatter >= 1.5) healthScore += 0.5;
  healthFactors += 1;

  const healthRatio = healthScore / healthFactors;
  let soilHealth: "Excellent" | "Good" | "Fair" | "Poor";
  if (healthRatio >= 0.85) soilHealth = "Excellent";
  else if (healthRatio >= 0.65) soilHealth = "Good";
  else if (healthRatio >= 0.40) soilHealth = "Fair";
  else soilHealth = "Poor";

  let soilType = "Loamy";
  if (organicMatter > 5 && potassium > 150) soilType = "Clayey";
  else if (organicMatter < 1.5 && ph > 7) soilType = "Sandy";
  else if (ph < 5.5) soilType = "Acidic Laterite";
  else if (organicMatter > 3 && ph >= 6 && ph <= 7.5) soilType = "Rich Loamy";

  const fertilizers = [];

  if (nitrogen < 50) {
    fertilizers.push({ name: "Urea (46% N)", quantity: `${Math.round((80 - nitrogen) * 2)} kg/ha`, reason: `Nitrogen deficiency detected (current: ${nitrogen} kg/ha, optimal: 80-150 kg/ha)` });
  }
  if (phosphorus < 25) {
    fertilizers.push({ name: "Single Super Phosphate (SSP)", quantity: `${Math.round((40 - phosphorus) * 3)} kg/ha`, reason: `Phosphorus deficiency (current: ${phosphorus} kg/ha)` });
  }
  if (potassium < 30) {
    fertilizers.push({ name: "Muriate of Potash (MOP)", quantity: `${Math.round((60 - potassium) * 2)} kg/ha`, reason: `Potassium deficiency (current: ${potassium} kg/ha)` });
  }
  if (organicMatter < 2) {
    fertilizers.push({ name: "Farm Yard Manure (FYM)", quantity: "8-10 tonnes/ha", reason: "Low organic matter impairs soil structure and microbial activity" });
  }
  if (fertilizers.length === 0) {
    fertilizers.push({ name: "Balanced NPK Maintenance", quantity: "50-50-50 kg/ha", reason: "Soil nutrients are adequate — apply maintenance dose to sustain fertility" });
  }

  const recommendations = [];
  if (ph < 5.5) recommendations.push("Apply agricultural lime at 2-3 tonnes/ha to correct soil acidity");
  if (ph > 7.8) recommendations.push("Apply gypsum or elemental sulfur to reduce alkalinity");
  if (organicMatter < 2) recommendations.push("Incorporate green manure crops (dhaincha/sunhemp) before main crop");
  if (nitrogen > 200) recommendations.push("Reduce nitrogen application — excessive N causes lodging and nitrate leaching");
  recommendations.push(`Soil testing recommended after every ${cropType === "Sugarcane" ? "6" : "12"} months`);
  recommendations.push("Use drip fertigation for precise nutrient delivery");

  let phStatus = "Optimal";
  if (ph < 5.5) phStatus = "Strongly Acidic — requires liming";
  else if (ph < 6.0) phStatus = "Slightly Acidic — monitor closely";
  else if (ph > 8.0) phStatus = "Strongly Alkaline — requires amendment";
  else if (ph > 7.5) phStatus = "Slightly Alkaline — suitable for most crops";

  res.json({ soilHealth, soilType, fertilizers, recommendations, phStatus });
});

export default router;
