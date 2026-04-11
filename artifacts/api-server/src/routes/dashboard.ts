import { Router } from "express";

const router = Router();

router.get("/dashboard/summary", (_req, res) => {
  res.json({
    totalAnalyses: 1247,
    cropRecommendations: 348,
    activeFarmAlerts: 3,
    avgYieldImprovement: 22.4,
    topCrops: [
      { crop: "Rice", count: 89, avgYield: 4.2 },
      { crop: "Wheat", count: 74, avgYield: 3.8 },
      { crop: "Maize", count: 62, avgYield: 5.1 },
      { crop: "Cotton", count: 58, avgYield: 2.1 },
      { crop: "Soybean", count: 45, avgYield: 2.6 },
    ],
    recentAlerts: [
      { type: "High Temperature Alert", message: "Temperature forecast exceeds 38°C in Punjab region — initiate irrigation protocols", timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString() },
      { type: "Fungal Risk", message: "High humidity (88%) detected — apply preventive fungicide within 24 hours", timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString() },
      { type: "Market Opportunity", message: "Wheat prices rising 7% this week — optimal selling window open", timestamp: new Date(Date.now() - 1000 * 60 * 240).toISOString() },
    ],
    seasonalInsight: "Kharif season is underway. Soil moisture levels are favorable across most regions. Prioritize rice and cotton sowing in the next 2 weeks. Monsoon onset expected to be normal — plan fertilizer schedules accordingly.",
    marketTrend: "Commodity prices are showing upward momentum driven by reduced global supply. Rice and wheat futures are up 5-8% month-over-month. Consider strategic storage for premium pricing.",
  });
});

export default router;
