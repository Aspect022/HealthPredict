import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api import pdf_router, prediction_router, user_router
from config.database import Base, engine
from config.settings import settings
from core.metrics import metrics

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logging.getLogger("httpx").setLevel(logging.WARNING)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="HealthPredict API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.allowed_origins.split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
for router in (user_router, prediction_router, pdf_router):
    app.include_router(router, prefix="/api/v1")
    app.include_router(router, include_in_schema=False)  # the addresses from before /api/v1


@app.get("/")
def root():
    return {"message": "HealthPredict API is running", "environment": settings.app_env}


@app.get("/health/ready")
def readiness():
    return {"status": "ready", "ai_configured": bool(settings.gemini_api_key), "environment": settings.app_env}


@app.get("/metrics")
def get_metrics():
    return metrics


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
