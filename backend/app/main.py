"""Validated public-report API with conservative demo security controls."""

from collections import defaultdict, deque
from datetime import datetime, timezone
import os
from time import monotonic
from typing import Deque, Dict, Optional
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="Foundry Lost & Found API", version="0.2.0")

origins = [
    value.strip()
    for value in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:5174").split(",")
    if value.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "X-Request-ID"],
    expose_headers=["X-Request-ID"],
)

RATE_LIMIT = 20
RATE_WINDOW_SECONDS = 60
report_requests: Dict[str, Deque[float]] = defaultdict(deque)


class ReportIn(BaseModel):
    """Public report intake; private clue is accepted but never returned."""

    kind: str = Field(pattern="^(lost|found)$")
    category: str = Field(min_length=1, max_length=64)
    title: str = Field(min_length=1, max_length=160)
    color: str = Field(default="Unknown", max_length=64)
    zone: str = Field(min_length=1, max_length=96)
    venue: str = Field(min_length=1, max_length=96)
    description: str = Field(default="", max_length=1000)
    private_clue: Optional[str] = Field(default=None, max_length=300)


class ReportOut(BaseModel):
    """Public report response with private fields excluded by construction."""

    kind: str
    category: str
    title: str
    color: str
    zone: str
    venue: str
    description: str
    id: str
    at: datetime
    status: str = "reported"


reports: list[ReportOut] = []


@app.middleware("http")
async def security_middleware(request: Request, call_next) -> Response:
    """Attach a request ID, basic hardening headers and anonymous intake limit."""
    request_id = request.headers.get("x-request-id", str(uuid4()))[:128]
    if request.method == "POST" and request.url.path == "/reports":
        client = request.client.host if request.client else "unknown"
        bucket = report_requests[f"{client}:/reports"]
        now = monotonic()
        while bucket and bucket[0] <= now - RATE_WINDOW_SECONDS:
            bucket.popleft()
        if len(bucket) >= RATE_LIMIT:
            response = Response(status_code=429, content="Too many reports. Try again shortly.")
        else:
            bucket.append(now)
            response = await call_next(request)
    else:
        response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
    response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/health")
def health() -> dict[str, str]:
    """Return a lightweight readiness response."""
    return {"status": "ok", "provider": "mock"}


@app.get("/reports", response_model=list[ReportOut])
def list_reports(
    kind: Optional[str] = None,
    venue: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
) -> list[ReportOut]:
    """Return a bounded, optionally filtered report page."""
    if limit < 1 or limit > 100 or offset < 0:
        raise HTTPException(status_code=422, detail="Use limit 1-100 and a non-negative offset")
    selected = [
        report for report in reports
        if (kind is None or report.kind == kind)
        and (venue is None or report.venue == venue)
    ]
    return selected[offset : offset + limit]


@app.post("/reports", response_model=ReportOut, status_code=201)
def create_report(report: ReportIn) -> ReportOut:
    """Create a mock report; private clue is excluded from public storage/output."""
    saved = ReportOut(
        **report.model_dump(exclude={"private_clue"}),
        id=f"LF-{uuid4().hex[:8]}",
        at=datetime.now(timezone.utc),
    )
    reports.insert(0, saved)
    return saved
