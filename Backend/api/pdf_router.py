import fitz
from fastapi import APIRouter, File, HTTPException, UploadFile

from core.ai import AIUnavailable, ask
from core.metrics import metrics
from core.report import find_values

pdf_router = APIRouter()
MAX_BYTES = 10 * 1024 * 1024
TASK = (
    "Summarise this medical report for the person it is about, in under 180 words. Say what was tested, which values are "
    "outside the range printed in the report, and what those values measure. Then write the line 'Questions for your doctor:' "
    "and three short questions, one per line, each starting with a dash."
)


@pdf_router.post("/analyze-pdf")
async def analyze_pdf(file: UploadFile = File(...)):
    """Reads a report in memory. Nothing is saved."""
    metrics["pdf_analysis_requests_total"] += 1
    data = await file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="The file is larger than 10 MB")
    try:
        with fitz.open(stream=data, filetype="pdf") as document:
            text = "\n".join(page.get_text() for page in document)
    except Exception:
        metrics["pdf_analysis_failures_total"] += 1
        raise HTTPException(status_code=400, detail="This file could not be read as a PDF")
    if not text.strip():
        raise HTTPException(status_code=422, detail="This PDF has no text in it. It may be a scan or a photo")
    try:
        analysis = await ask(TASK, f"<report>\n{text[:20000]}\n</report>")
    except AIUnavailable:
        analysis = None
    return {"values": find_values(text), "analysis": analysis}
