# Smart Agriculture AI System

## Overview

A full-stack AI-powered Smart Agriculture System with 7 ML-based modules accessible via a modern React dashboard. Farmers and agronomists can input field parameters and receive intelligent, data-driven recommendations.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui
- **Charts**: Recharts
- **Forms**: react-hook-form + zod
- **Routing**: wouter

## AI Modules

1. **Crop Recommendation** — Random Forest-style scoring against 12 crop profiles using N/P/K, temperature, humidity, pH, rainfall
2. **Yield Prediction** — Linear regression with environmental multipliers for rainfall, temperature, fertilizer, pesticide
3. **Soil Analysis** — Rule-based fertilizer recommendations based on N/P/K, pH, organic matter
4. **Irrigation Advisory** — Logic-based irrigation decisions using soil moisture, rainfall, crop stage, evapotranspiration
5. **Weather Alerts** — Multi-factor weather risk detection (heat, drought, frost, wind, humidity, pressure)
6. **Market Price Prediction** — Moving average + linear trend with seasonal adjustments and 6-month forecast
7. **Disease Detection** — Symptom-matching against 8 disease profiles (fungal, bacterial, viral, pest, nutritional, environmental)

## API Endpoints

- `GET  /api/dashboard/summary` — Dashboard stats, top crops, recent alerts
- `POST /api/crop/recommend` — Crop recommendation
- `POST /api/yield/predict` — Yield prediction
- `POST /api/soil/analyze` — Soil analysis and fertilizer recommendations
- `POST /api/irrigation/advise` — Irrigation advisory
- `POST /api/weather/alerts` — Weather alert detection
- `POST /api/market/predict` — Market price prediction with monthly forecast
- `POST /api/disease/detect` — Plant disease detection from symptoms

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks from OpenAPI spec
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/smart-agriculture run dev` — run frontend locally

## Pages

- `/` — Dashboard with KPIs, top crops chart, recent alerts, seasonal insights
- `/crop` — Crop Recommendation form
- `/yield` — Yield Prediction form
- `/soil` — Soil Analysis form
- `/irrigation` — Irrigation Advisory form
- `/weather` — Weather Alerts form
- `/market` — Market Price Prediction with Recharts line chart
- `/disease` — Disease Detection with tag-based symptom input
