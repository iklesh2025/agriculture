import { Router } from "express";
import { PredictMarketPriceBody } from "@workspace/api-zod";

const router = Router();

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const SEASONAL_ADJUSTMENTS: Record<string, Record<string, number>> = {
  Kharif: { Rice: 0.05, Maize: 0.08, Soybean: 0.10, Cotton: 0.06 },
  Rabi: { Wheat: 0.07, Chickpea: 0.09, Potato: -0.05 },
  Zaid: { Maize: 0.12, Groundnut: 0.08 },
};

function movingAverage(prices: number[], window: number): number {
  const slice = prices.slice(-window);
  return slice.reduce((a, b) => a + b, 0) / slice.length;
}

function linearTrend(prices: number[]): number {
  const n = prices.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += prices[i];
    sumXY += i * prices[i];
    sumX2 += i * i;
  }
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  return slope;
}

router.post("/market/predict", (req, res) => {
  const parsed = PredictMarketPriceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const { crop, currentPrice, historicalPrices, season, region } = parsed.data;

  const allPrices = [...historicalPrices, currentPrice];
  const ma3 = movingAverage(allPrices, 3);
  const slope = linearTrend(allPrices);

  const seasonalAdj = SEASONAL_ADJUSTMENTS[season]?.[crop] ?? 0;
  const regionFactor = region.toLowerCase().includes("north") ? 1.02
    : region.toLowerCase().includes("south") ? 0.98
    : 1.0;

  const basePredicted = ma3 + slope * 2 + currentPrice * seasonalAdj;
  const predictedPrice = Math.round(basePredicted * regionFactor * 100) / 100;
  const priceChange = Math.round(((predictedPrice - currentPrice) / currentPrice) * 10000) / 100;

  let trend: "Rising" | "Falling" | "Stable";
  if (priceChange > 3) trend = "Rising";
  else if (priceChange < -3) trend = "Falling";
  else trend = "Stable";

  const today = new Date();
  const monthlyForecast = Array.from({ length: 6 }, (_, i) => {
    const monthIndex = (today.getMonth() + 1 + i) % 12;
    const monthProgress = slope * (i + 1) * 1.5;
    const seasonalWave = Math.sin((i / 6) * Math.PI) * currentPrice * 0.04;
    const price = Math.round((predictedPrice + monthProgress + seasonalWave) * 100) / 100;
    return { month: MONTHS[monthIndex], price };
  });

  const sellAdvice = trend === "Rising"
    ? `Prices are trending upward by ${priceChange}%. Consider holding ${crop} stock for 2-4 weeks to benefit from price appreciation. Estimated gain: ₹${Math.abs(Math.round(predictedPrice - currentPrice))}/quintal.`
    : trend === "Falling"
    ? `Market prices showing a decline of ${Math.abs(priceChange)}%. Recommend selling ${crop} within the next 7-10 days to avoid further losses. Consider futures hedging.`
    : `Market is stable for ${crop}. Sell based on your storage capacity and immediate cash flow needs. No strong timing signal in either direction.`;

  res.json({ predictedPrice, priceChange, trend, confidence: 0.76, monthlyForecast, sellAdvice });
});

export default router;
