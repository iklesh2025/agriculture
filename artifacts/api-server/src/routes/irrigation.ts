import { Router } from "express";
import { IrrigationAdviseBody } from "@workspace/api-zod";

const router = Router();

const CROP_WATER_NEEDS: Record<string, number> = {
  Rice: 200,
  Wheat: 60,
  Maize: 75,
  Cotton: 80,
  Sugarcane: 200,
  Potato: 55,
  Tomato: 60,
  Soybean: 65,
  Groundnut: 55,
  Chickpea: 40,
  Mango: 70,
  Banana: 120,
};

const STAGE_MULTIPLIER: Record<string, number> = {
  Seedling: 0.7,
  Vegetative: 1.0,
  Flowering: 1.2,
  Fruiting: 1.1,
  Harvesting: 0.5,
};

router.post("/irrigation/advise", (req, res) => {
  const parsed = IrrigationAdviseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const { soilMoisture, rainfall, temperature, cropStage, cropType } = parsed.data;

  const baseWaterNeed = CROP_WATER_NEEDS[cropType] ?? 70;
  const stageMultiplier = STAGE_MULTIPLIER[cropStage] ?? 1.0;
  const effectiveWaterNeed = baseWaterNeed * stageMultiplier;

  const evapotranspiration = temperature > 35 ? 8 : temperature > 28 ? 6 : temperature > 20 ? 4 : 2;
  const effectiveMoisture = soilMoisture - evapotranspiration * 0.5;
  const moistureDeficit = Math.max(0, 30 - effectiveMoisture);

  const shouldIrrigate = effectiveMoisture < 30 || (rainfall < 10 && effectiveMoisture < 50);

  let urgency: "Immediate" | "Soon" | "Not Required" | "Optional";
  if (effectiveMoisture < 15) urgency = "Immediate";
  else if (effectiveMoisture < 25) urgency = "Soon";
  else if (shouldIrrigate) urgency = "Optional";
  else urgency = "Not Required";

  const waterAmount = shouldIrrigate
    ? Math.round(Math.max(20, effectiveWaterNeed * (moistureDeficit / 30)))
    : 0;

  const frequency = cropStage === "Flowering" ? "Every 3-4 days"
    : cropStage === "Fruiting" ? "Every 4-5 days"
    : cropStage === "Seedling" ? "Every 2-3 days"
    : cropStage === "Harvesting" ? "Withhold irrigation"
    : "Every 5-7 days";

  const reasoning = shouldIrrigate
    ? `Soil moisture is ${soilMoisture}% (below threshold for ${cropStage} stage). Recent rainfall of ${rainfall}mm is insufficient. Temperature of ${temperature}°C increases evapotranspiration. ${cropType} in ${cropStage} stage requires consistent moisture.`
    : `Soil moisture (${soilMoisture}%) is adequate for ${cropType} in ${cropStage} stage. Recent rainfall of ${rainfall}mm provides sufficient water. Monitor for the next 48 hours.`;

  const nextCheckIn = urgency === "Immediate" ? "Check every 6 hours"
    : urgency === "Soon" ? "Irrigate within 24 hours, then check in 3 days"
    : "Monitor in 5-7 days";

  res.json({ shouldIrrigate, urgency, waterAmount, frequency, reasoning, nextCheckIn });
});

export default router;
