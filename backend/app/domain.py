"""Pure, deterministic matching primitives used by local and API workflows."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class Report:
    """A minimal report projection for matching."""

    id: str
    kind: str
    category: str
    brand: str
    color: str
    features: tuple[str, ...]
    zone: str
    venue: str
    at: datetime
    description: str


@dataclass(frozen=True)
class Match:
    """Candidate report with transparent score factors."""

    report_id: str
    score: int
    tier: str
    reasons: tuple[str, ...]


def score_pair(lost: Report, found: Report) -> Match:
    """Score a lost/found pair deterministically and explain each bonus."""
    factors = 34
    reasons: list[str] = []
    if lost.category == found.category:
        factors += 8
    for value, other, label in (
        (lost.brand, found.brand, "brand"),
        (lost.color, found.color, "colour"),
    ):
        if value.casefold() == other.casefold():
            if value.casefold() != "unknown":
                factors += 8
                reasons.append(f"Same {label} · {value}")
    shared = set(x.casefold() for x in lost.features) & set(x.casefold() for x in found.features)
    if shared:
        factors += 8
        reasons.append(f"Micro-detail · {sorted(shared)[0]}")
    if lost.zone == found.zone:
        factors += 12
        reasons.append(f"Same zone · {lost.zone}")
    minutes = abs((lost.at - found.at).total_seconds()) / 60
    factors += max(0, round(12 - minutes / 30))
    if minutes < 90:
        reasons.append(f"{round(minutes)} min apart")
    if lost.venue != found.venue:
        factors -= 28
    score = min(99, max(0, factors))
    return Match(found.id, score, "Strong match" if score >= 74 else "Review", tuple(reasons))
