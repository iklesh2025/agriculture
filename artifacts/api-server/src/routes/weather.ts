import { Router } from "express";
import { GetWeatherAlertsBody } from "@workspace/api-zod";

const router = Router();

router.post("/weather/alerts", (req, res) => {
  const parsed = GetWeatherAlertsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const { temperature, humidity, rainfall, windSpeed, pressure } = parsed.data;

  const alerts: Array<{ type: string; severity: string; message: string; action: string }> = [];
  let riskPoints = 0;

  if (temperature > 42) {
    alerts.push({ type: "Extreme Heat", severity: "Critical", message: `Temperature at ${temperature}°C — severe heat stress risk for all crops`, action: "Activate emergency irrigation immediately. Provide shade nets for vegetable crops." });
    riskPoints += 4;
  } else if (temperature > 38) {
    alerts.push({ type: "High Temperature", severity: "High", message: `Temperature at ${temperature}°C — heat stress likely for sensitive crops`, action: "Increase irrigation frequency. Apply mulch to reduce soil temperature." });
    riskPoints += 3;
  } else if (temperature < 5) {
    alerts.push({ type: "Frost Risk", severity: "Critical", message: `Temperature at ${temperature}°C — frost damage risk for crops`, action: "Cover frost-sensitive crops. Use smudge pots or wind machines if available." });
    riskPoints += 4;
  } else if (temperature < 10) {
    alerts.push({ type: "Cold Stress", severity: "Medium", message: `Temperature at ${temperature}°C — growth retardation expected`, action: "Delay sowing of warm-season crops. Protect seedlings with row covers." });
    riskPoints += 2;
  }

  if (rainfall > 100) {
    alerts.push({ type: "Heavy Rainfall", severity: "High", message: `${rainfall}mm rainfall — waterlogging and root rot risk`, action: "Ensure proper field drainage. Avoid machinery operations in field." });
    riskPoints += 3;
  } else if (rainfall < 5 && temperature > 30) {
    alerts.push({ type: "Drought Conditions", severity: "High", message: `Only ${rainfall}mm rainfall with high temperature — drought stress`, action: "Initiate deficit irrigation scheduling. Consider drought-tolerant varieties." });
    riskPoints += 3;
  }

  if (windSpeed > 60) {
    alerts.push({ type: "Strong Winds", severity: "Critical", message: `Wind speed at ${windSpeed} km/h — lodging and physical crop damage`, action: "Install windbreaks. Stake tall crops. Delay pesticide/fertilizer spraying." });
    riskPoints += 4;
  } else if (windSpeed > 35) {
    alerts.push({ type: "Moderate Winds", severity: "Medium", message: `Wind speed at ${windSpeed} km/h — spray operations not recommended`, action: "Postpone spraying operations. Check crop supports and stakes." });
    riskPoints += 2;
  }

  if (humidity > 90 && temperature > 25) {
    alerts.push({ type: "Fungal Disease Risk", severity: "High", message: `High humidity (${humidity}%) with warm temperature creates ideal fungal conditions`, action: "Apply preventive fungicide. Ensure adequate crop spacing for air circulation." });
    riskPoints += 3;
  } else if (humidity < 20) {
    alerts.push({ type: "Low Humidity", severity: "Medium", message: `Humidity at ${humidity}% — increased evapotranspiration and spider mite risk`, action: "Increase irrigation. Monitor for pest infestations." });
    riskPoints += 2;
  }

  if (pressure < 990) {
    alerts.push({ type: "Low Pressure System", severity: "Medium", message: `Atmospheric pressure at ${pressure} hPa — storm system approaching`, action: "Secure farm structures. Harvest mature crops if storm imminent." });
    riskPoints += 2;
  }

  if (alerts.length === 0) {
    alerts.push({ type: "Normal Conditions", severity: "Low", message: "Weather conditions are within optimal range for farming operations", action: "Continue regular farming activities. Monitor daily for changes." });
  }

  let riskLevel: "Low" | "Medium" | "High" | "Critical";
  if (riskPoints >= 6) riskLevel = "Critical";
  else if (riskPoints >= 4) riskLevel = "High";
  else if (riskPoints >= 2) riskLevel = "Medium";
  else riskLevel = "Low";

  const forecast = temperature > 35
    ? "Hot and dry conditions expected to persist for 3-5 days. Evapotranspiration will remain high."
    : temperature < 15
    ? "Cool weather expected. Growth rates may slow. Watch for frost overnight."
    : rainfall > 50
    ? "Wet weather pattern continuing. Field operations may be delayed."
    : "Moderate conditions favorable for most farming activities.";

  const farmingAdvice = riskLevel === "Critical"
    ? "Suspend all non-essential field operations. Focus on crop protection and emergency water management."
    : riskLevel === "High"
    ? "Prioritize protective measures. Consult with local agricultural extension office if conditions worsen."
    : riskLevel === "Medium"
    ? "Proceed with caution. Monitor conditions every 6 hours and have contingency plans ready."
    : "Good conditions for planting, spraying, and harvest operations. Ideal time for soil preparation.";

  res.json({ riskLevel, alerts, forecast, farmingAdvice });
});

export default router;
