import logging
import time

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ValidationError

from core import predictor
from core.ai import AIUnavailable, ask
from core.metrics import metrics
from schemas.disease import (
    DepressionInput, DiabetesInput, HeartInput, HepatitisInput,
    KidneyInput, ParkinsonsInput, StrokeInput, ThyroidInput,
)

logger = logging.getLogger("healthpredict")
prediction_router = APIRouter()
disease_models = {
    "diabetes": DiabetesInput,
    "stroke": StrokeInput,
    "parkinsons": ParkinsonsInput,
    "thyroid": ThyroidInput,
    "depression": DepressionInput,
    "hepatitis": HepatitisInput,
    "heart": HeartInput,
    "kidney": KidneyInput,
}


class Finding(BaseModel):
    """What the page shows, in words, so the text cannot disagree with the screen."""
    title: str
    answer: str
    values: list[str]
    pushed_up: list[str] = []
    out_of_range: list[str] = []


class Question(BaseModel):
    message: str


# A plain function: FastAPI runs it in a thread, so a slow model does not block other requests
@prediction_router.post("/predict/{disease_name}")
def predict_disease(disease_name: str, input_data: dict):
    metrics["prediction_requests_total"] += 1
    if disease_name not in disease_models:
        raise HTTPException(status_code=404, detail="There is no model with this name")
    started = time.perf_counter()
    try:
        answer = predictor.predict(disease_name, disease_models[disease_name](**input_data).model_dump())
    except ValidationError as error:
        metrics["prediction_failures_total"] += 1
        raise HTTPException(status_code=422, detail="; ".join(f"{'.'.join(map(str, e['loc']))}: {e['msg']}" for e in error.errors()))
    except Exception:
        metrics["prediction_failures_total"] += 1
        logger.exception("prediction_failure disease=%s", disease_name)
        raise HTTPException(status_code=500, detail="The model could not answer")
    # The values themselves are never logged
    logger.info("prediction_success disease=%s latency_ms=%.0f", disease_name, (time.perf_counter() - started) * 1000)
    return answer


@prediction_router.post("/explain")
async def explain(finding: Finding):
    task = (
        "Explain this result in under 130 words: what it says, which values matter most and what those values measure. "
        "Then write the line 'Questions for your doctor:' and three short questions, one per line, each starting with a dash. "
        "A screening model made the answer. It can be wrong, and it did not examine the person."
    )
    try:
        return {"text": await ask(task, finding.model_dump_json(indent=1))}
    except AIUnavailable as error:
        raise HTTPException(status_code=503, detail=str(error))


@prediction_router.post("/assistant")
async def assistant(question: Question):
    task = "Answer a general health question in under 120 words. If it sounds urgent, say first to call 112 or go to a hospital."
    try:
        return {"message": await ask(task, question.message[:2000])}
    except AIUnavailable as error:
        raise HTTPException(status_code=503, detail=str(error))
