import { Router } from "express";
import { RecommendCropBody } from "@workspace/api-zod";

const router = Router();

const CROPS = [
  { name: "Rice", requirements: { N: [60, 120], P: [30, 60], K: [30, 60], temp: [20, 35], humidity: [60, 90], ph: [5.5, 7.0], rainfall: [150, 300] } },
  { name: "Wheat", requirements: { N: [80, 150], P: [40, 80], K: [40, 80], temp: [10, 25], humidity: [40, 70], ph: [6.0, 7.5], rainfall: [50, 100] } },
  { name: "Maize", requirements: { N: [80, 180], P: [40, 80], K: [40, 80], temp: [18, 32], humidity: [50, 80], ph: [5.8, 7.0], rainfall: [60, 110] } },
  { name: "Cotton", requirements: { N: [80, 120], P: [40, 60], K: [40, 60], temp: [20, 35], humidity: [50, 80], ph: [6.0, 7.5], rainfall: [60, 120] } },
  { name: "Sugarcane", requirements: { N: [100, 200], P: [50, 100], K: [100, 200], temp: [22, 38], humidity: [60, 90], ph: [6.0, 7.5], rainfall: [100, 200] } },
  { name: "Potato", requirements: { N: [100, 180], P: [60, 120], K: [120, 200], temp: [15, 25], humidity: [60, 85], ph: [5.0, 6.5], rainfall: [50, 80] } },
  { name: "Tomato", requirements: { N: [80, 150], P: [50, 100], K: [100, 150], temp: [18, 30], humidity: [60, 80], ph: [6.0, 7.0], rainfall: [40, 80] } },
  { name: "Soybean", requirements: { N: [20, 60], P: [40, 80], K: [40, 80], temp: [20, 32], humidity: [60, 80], ph: [6.0, 7.0], rainfall: [60, 100] } },
  { name: "Groundnut", requirements: { N: [20, 40], P: [40, 60], K: [40, 60], temp: [25, 35], humidity: [50, 75], ph: [5.5, 6.5], rainfall: [50, 100] } },
  { name: "Chickpea", requirements: { N: [20, 40], P: [40, 80], K: [30, 60], temp: [15, 25], humidity: [40, 60], ph: [6.0, 8.0], rainfall: [40, 70] } },
  { name: "Mango", requirements: { N: [100, 200], P: [50, 100], K: [100, 200], temp: [24, 38], humidity: [50, 80], ph: [5.5, 7.5], rainfall: [75, 150] } },
  { name: "Banana", requirements: { N: [150, 250], P: [50, 100], K: [200, 350], temp: [22, 32], humidity: [70, 90], ph: [5.5, 7.0], rainfall: [100, 200] } },
];

function scoreInRange(value: number, min: number, max: number): number {
  if (value >= min && value <= max) return 1.0;
  const distance = value < min ? min - value : value - max;
  const range = max - min;
  return Math.max(0, 1 - distance / (range * 0.5));
}

function scoreCrop(crop: typeof CROPS[0], input: {
  nitrogen: number; phosphorus: number; potassium: number;
  temperature: number; humidity: number; ph: number; rainfall: number;
}): number {
  const r = crop.requirements;
  const scores = [
    scoreInRange(input.nitrogen, r.N[0], r.N[1]),
    scoreInRange(input.phosphorus, r.P[0], r.P[1]),
    scoreInRange(input.potassium, r.K[0], r.K[1]),
    scoreInRange(input.temperature, r.temp[0], r.temp[1]),
    scoreInRange(input.humidity, r.humidity[0], r.humidity[1]),
    scoreInRange(input.ph, r.ph[0], r.ph[1]),
    scoreInRange(input.rainfall, r.rainfall[0], r.rainfall[1]),
  ];
  return scores.reduce((a, b) => a + b, 0) / scores.length;
}

router.post("/crop/recommend", (req, res) => {
  const parsed = RecommendCropBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const input = parsed.data;
  const scored = CROPS.map(crop => ({ crop: crop.name, probability: scoreCrop(crop, input) }))
    .sort((a, b) => b.probability - a.probability);

  const best = scored[0];
  const alternatives = scored.slice(1, 4);

  const phNote = input.ph < 6.0 ? "soil is acidic — consider liming" : input.ph > 7.5 ? "soil is alkaline — consider sulfur treatment" : "soil pH is optimal";
  const rainfallNote = input.rainfall < 60 ? "low rainfall area — ensure irrigation" : input.rainfall > 200 ? "high rainfall area — good drainage needed" : "rainfall is adequate";

  res.json({
    recommendedCrop: best.crop,
    confidence: Math.round(best.probability * 100) / 100,
    alternativeCrops: alternatives.map(a => ({ crop: a.crop, probability: Math.round(a.probability * 100) / 100 })),
    insights: `Based on your inputs: N=${input.nitrogen}, P=${input.phosphorus}, K=${input.potassium} kg/ha, temp ${input.temperature}°C, humidity ${input.humidity}%, pH ${input.ph}. Note: ${phNote}. Also, ${rainfallNote}.`,
  });
});

export default router;
