import { Router } from "express";
import { PredictYieldBody } from "@workspace/api-zod";

const router = Router();

const BASE_YIELDS: Record<string, number> = {
  Rice: 3.5,
  Wheat: 3.2,
  Maize: 4.5,
  Cotton: 1.8,
  Sugarcane: 70,
  Potato: 18,
  Tomato: 25,
  Soybean: 2.2,
  Groundnut: 1.8,
  Chickpea: 1.2,
  Mango: 10,
  Banana: 30,
};

router.post("/yield/predict", (req, res) => {
  const parsed = PredictYieldBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const { crop, area, rainfall, temperature, fertilizer, pesticide } = parsed.data;

  const baseYield = BASE_YIELDS[crop] ?? 3.0;

  let rainfallFactor = 1.0;
  if (rainfall < 50) rainfallFactor = 0.65;
  else if (rainfall < 80) rainfallFactor = 0.80;
  else if (rainfall <= 150) rainfallFactor = 1.0;
  else if (rainfall <= 200) rainfallFactor = 1.05;
  else rainfallFactor = 0.90;

  let tempFactor = 1.0;
  if (temperature < 10) tempFactor = 0.6;
  else if (temperature < 15) tempFactor = 0.80;
  else if (temperature <= 30) tempFactor = 1.0;
  else if (temperature <= 35) tempFactor = 0.90;
  else tempFactor = 0.70;

  const fertFactor = Math.min(1.0 + (fertilizer / 200) * 0.3, 1.35);
  const pestFactor = Math.min(1.0 + (pesticide / 5) * 0.1, 1.15);

  const yieldPerHectare = Math.round(baseYield * rainfallFactor * tempFactor * fertFactor * pestFactor * 100) / 100;
  const predictedYield = Math.round(yieldPerHectare * area * 100) / 100;

  const factors = [
    { factor: "Rainfall", impact: rainfall < 60 ? "Negative" : rainfall > 180 ? "Slightly Negative" : "Positive", value: Math.round(rainfallFactor * 100) / 100 },
    { factor: "Temperature", impact: temperature < 15 || temperature > 35 ? "Negative" : "Positive", value: Math.round(tempFactor * 100) / 100 },
    { factor: "Fertilizer Usage", impact: fertilizer > 50 ? "Positive" : "Neutral", value: Math.round(fertFactor * 100) / 100 },
    { factor: "Pest Control", impact: pesticide > 1 ? "Positive" : "Neutral", value: Math.round(pestFactor * 100) / 100 },
  ];

  res.json({
    predictedYield,
    yieldPerHectare,
    confidence: 0.82,
    factors,
  });
});

export default router;
