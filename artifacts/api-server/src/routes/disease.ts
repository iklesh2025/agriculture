import { Router } from "express";
import { DetectDiseaseBody } from "@workspace/api-zod";

const router = Router();

interface DiseaseEntry {
  name: string;
  type: "Fungal" | "Bacterial" | "Viral" | "Pest" | "Nutritional" | "Environmental";
  symptoms: string[];
  affectedAreas: string[];
  crops: string[];
  treatments: Array<{ method: string; description: string; priority: string }>;
  preventive: string[];
  spreadRisk: "Low" | "Medium" | "High";
}

const DISEASE_DB: DiseaseEntry[] = [
  {
    name: "Late Blight",
    type: "Fungal",
    symptoms: ["dark spots", "white mold", "yellowing", "wilting", "rotting"],
    affectedAreas: ["Leaves", "Stem", "Fruits"],
    crops: ["Potato", "Tomato"],
    treatments: [
      { method: "Fungicide Application", description: "Apply Mancozeb or Metalaxyl-based fungicide at 2.5 g/L water", priority: "High" },
      { method: "Remove Infected Parts", description: "Prune and destroy infected foliage immediately to prevent spread", priority: "Immediate" },
      { method: "Copper Fungicide", description: "Spray copper oxychloride 50 WP at 3g/L as protective measure", priority: "Medium" },
    ],
    preventive: ["Use certified disease-free seed", "Ensure proper field drainage", "Avoid overhead irrigation", "Apply preventive fungicide during humid weather"],
    spreadRisk: "High",
  },
  {
    name: "Bacterial Leaf Blight",
    type: "Bacterial",
    symptoms: ["water-soaked lesions", "yellowing", "wilting", "leaf curl", "brown edges"],
    affectedAreas: ["Leaves"],
    crops: ["Rice", "Wheat", "Maize"],
    treatments: [
      { method: "Copper Bactericide", description: "Apply copper hydroxide or copper oxychloride solution", priority: "High" },
      { method: "Remove Infected Tissue", description: "Cut and burn infected leaves and stems", priority: "Immediate" },
      { method: "Potassium Fertilization", description: "Apply potassium silicate to strengthen plant cell walls", priority: "Medium" },
    ],
    preventive: ["Use resistant varieties", "Avoid excessive nitrogen fertilization", "Ensure good field drainage", "Treat seeds with bactericide before planting"],
    spreadRisk: "High",
  },
  {
    name: "Powdery Mildew",
    type: "Fungal",
    symptoms: ["white powder", "white coating", "grey patches", "distorted leaves"],
    affectedAreas: ["Leaves", "Stem", "Fruits"],
    crops: ["Wheat", "Chickpea", "Mango", "Tomato"],
    treatments: [
      { method: "Sulfur Fungicide", description: "Apply wettable sulfur 80 WP at 2-3g/L water weekly", priority: "High" },
      { method: "Neem Oil Spray", description: "Spray 5ml neem oil per liter of water with 1ml soap as emulsifier", priority: "Medium" },
    ],
    preventive: ["Maintain plant spacing for air circulation", "Avoid overhead irrigation", "Use resistant cultivars", "Apply potassium bicarbonate as preventive"],
    spreadRisk: "Medium",
  },
  {
    name: "Stem Borer Infestation",
    type: "Pest",
    symptoms: ["dead heart", "entry holes", "frass", "wilting", "damaged stem"],
    affectedAreas: ["Stem", "Whole Plant"],
    crops: ["Rice", "Sugarcane", "Maize"],
    treatments: [
      { method: "Chlorpyrifos Application", description: "Apply chlorpyrifos 20 EC at 2ml/L in whorl stage", priority: "Immediate" },
      { method: "Carbofuran Granules", description: "Apply carbofuran 3G at 16-20 kg/ha in field", priority: "High" },
      { method: "Biological Control", description: "Release Trichogramma egg parasitoids at 5 lakh/ha", priority: "Medium" },
    ],
    preventive: ["Use light traps to monitor adult moths", "Remove and destroy affected tillers", "Maintain balanced nitrogen fertilization", "Crop rotation with non-host crops"],
    spreadRisk: "High",
  },
  {
    name: "Root Rot",
    type: "Fungal",
    symptoms: ["wilting", "stunted growth", "yellow leaves", "rotting roots", "brown roots"],
    affectedAreas: ["Roots", "Whole Plant"],
    crops: ["Cotton", "Soybean", "Groundnut", "Chickpea"],
    treatments: [
      { method: "Seed Treatment", description: "Treat seeds with Thiram or Carbendazim at 2g/kg seed", priority: "Preventive" },
      { method: "Soil Drenching", description: "Apply Metalaxyl or Propiconazole drench around plant base", priority: "High" },
      { method: "Biocontrol Agents", description: "Apply Trichoderma viride at 2.5 kg/ha with FYM", priority: "Medium" },
    ],
    preventive: ["Improve soil drainage", "Avoid waterlogging", "Use raised bed planting", "Apply Trichoderma as soil amendment before planting"],
    spreadRisk: "Medium",
  },
  {
    name: "Mosaic Virus",
    type: "Viral",
    symptoms: ["mosaic pattern", "mottling", "distorted leaves", "stunted growth", "yellowing"],
    affectedAreas: ["Leaves", "Whole Plant"],
    crops: ["Tomato", "Groundnut", "Soybean", "Sugarcane"],
    treatments: [
      { method: "Remove Infected Plants", description: "Uproot and destroy affected plants immediately — no chemical cure for viruses", priority: "Immediate" },
      { method: "Control Vector Insects", description: "Apply imidacloprid or thiamethoxam to control aphids/whiteflies that spread virus", priority: "High" },
      { method: "Mineral Oil Spray", description: "Apply light mineral oil to reduce virus transmission by vectors", priority: "Medium" },
    ],
    preventive: ["Use certified virus-free planting material", "Control insect vectors with sticky traps", "Rogue infected plants early", "Plant resistant varieties"],
    spreadRisk: "High",
  },
  {
    name: "Nitrogen Deficiency",
    type: "Nutritional",
    symptoms: ["yellowing", "pale green leaves", "stunted growth", "older leaves yellowing first"],
    affectedAreas: ["Leaves", "Whole Plant"],
    crops: ["Rice", "Wheat", "Maize", "Sugarcane", "Cotton"],
    treatments: [
      { method: "Urea Top Dressing", description: "Apply urea at 50 kg/ha as top dressing immediately", priority: "High" },
      { method: "Foliar Spray", description: "Apply 2% urea foliar spray (20g/L water) for quick uptake", priority: "Immediate" },
    ],
    preventive: ["Follow recommended fertilizer schedule", "Conduct soil testing before crop season", "Use slow-release nitrogen sources", "Add organic matter to improve nutrient retention"],
    spreadRisk: "Low",
  },
  {
    name: "Heat Stress Damage",
    type: "Environmental",
    symptoms: ["leaf scorch", "wilting", "flower drop", "poor pollination", "sunburn spots"],
    affectedAreas: ["Leaves", "Fruits", "Whole Plant"],
    crops: ["Tomato", "Cotton", "Maize", "Wheat"],
    treatments: [
      { method: "Emergency Irrigation", description: "Provide immediate light irrigation to cool root zone temperature", priority: "Immediate" },
      { method: "Shade Netting", description: "Install 30-50% shade nets over sensitive crops during peak heat", priority: "High" },
      { method: "Kaolin Clay Application", description: "Spray kaolin clay particle film to reflect sunlight and cool leaves", priority: "Medium" },
    ],
    preventive: ["Plant heat-tolerant varieties", "Schedule planting to avoid peak summer", "Mulch to conserve soil moisture", "Use drip irrigation for efficient water use"],
    spreadRisk: "Low",
  },
];

function scoreDisease(disease: DiseaseEntry, input: {
  cropType: string; symptoms: string[]; affectedArea: string; severity: string;
}): number {
  let score = 0;

  const cropMatch = disease.crops.some(c => c.toLowerCase() === input.cropType.toLowerCase());
  if (cropMatch) score += 0.3;

  const areaMatch = disease.affectedAreas.includes(input.affectedArea);
  if (areaMatch) score += 0.2;

  const symptomMatches = input.symptoms.filter(sym =>
    disease.symptoms.some(ds => ds.toLowerCase().includes(sym.toLowerCase()) || sym.toLowerCase().includes(ds.toLowerCase()))
  ).length;
  score += Math.min(0.5, (symptomMatches / Math.max(1, disease.symptoms.length)) * 0.5);

  return score;
}

router.post("/disease/detect", (req, res) => {
  const parsed = DetectDiseaseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const { cropType, symptoms, affectedArea, severity } = parsed.data;

  const scored = DISEASE_DB
    .map(d => ({ disease: d, score: scoreDisease(d, { cropType, symptoms, affectedArea, severity }) }))
    .sort((a, b) => b.score - a.score);

  const best = scored[0];
  const disease = best.disease;

  const severityBoost = severity === "Severe" ? 1.1 : severity === "Moderate" ? 1.0 : 0.85;
  const rawConfidence = Math.min(0.95, best.score * severityBoost + 0.3);
  const confidence = Math.round(rawConfidence * 100) / 100;

  res.json({
    detectedDisease: disease.name,
    confidence,
    diseaseType: disease.type,
    treatments: disease.treatments,
    preventiveMeasures: disease.preventive,
    spreadRisk: disease.spreadRisk,
  });
});

export default router;
