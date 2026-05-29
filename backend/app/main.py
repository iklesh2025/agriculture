from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.auth import router as auth_router
from app.api.routes.crop_recommendation import router as crop_router
from app.api.routes.health import router as health_router
from app.api.routes.market_trends import router as market_router
from app.api.routes.soil_analysis import router as soil_router
from app.api.routes.yield_predict import router as yield_router
from app.db.database import init_db


app = FastAPI(title="Smart Agriculture API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(yield_router)
app.include_router(crop_router)
app.include_router(auth_router)
app.include_router(market_router)
app.include_router(soil_router)


@app.on_event("startup")
def on_startup() -> None:
    init_db()
