"""Small mock-mode API used as a future durable service boundary."""

from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="Foundry Lost & Found API", version="0.1.0")


class ReportIn(BaseModel):
    kind: str = Field(pattern="^(lost|found)$")
    category: str = Field(min_length=1, max_length=64)
    title: str = Field(min_length=1, max_length=160)
    color: str = Field(default="Unknown", max_length=64)
    zone: str = Field(min_length=1, max_length=96)
    venue: str = Field(min_length=1, max_length=96)
    description: str = Field(default="", max_length=1000)
    private_clue: Optional[str] = Field(default=None, max_length=300)


class ReportOut(BaseModel):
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


@app.get("/health")
def health() -> dict[str, str]:
    """Return a lightweight readiness response."""
    return {"status": "ok", "provider": "mock"}


@app.get("/reports", response_model=list[ReportOut])
def list_reports(kind: Optional[str] = None, venue: Optional[str] = None, limit: int = 50, offset: int = 0) -> list[ReportOut]:
    """Return a bounded, optionally filtered report page."""
    if limit < 1 or limit > 100 or offset < 0:
        raise HTTPException(status_code=422, detail="Use limit 1-100 and a non-negative offset")
    selected = [r for r in reports if (kind is None or r.kind == kind) and (venue is None or r.venue == venue)]
    return selected[offset : offset + limit]


@app.post("/reports", response_model=ReportOut, status_code=201)
def create_report(report: ReportIn) -> ReportOut:
    """Create a mock report; real persistence and protection are not wired yet."""
    saved = ReportOut(**report.model_dump(exclude={"private_clue"}), id=f"LF-{uuid4().hex[:8]}", at=datetime.now(timezone.utc))
    reports.insert(0, saved)
    return saved
