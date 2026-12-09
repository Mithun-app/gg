"""Typed, deterministic mock agent pipeline for the recovery use case."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from hashlib import sha256
from secrets import randbelow
from time import perf_counter
from typing import Protocol

from .domain import Match, Report, score_pair


@dataclass(frozen=True)
class AgentEvent:
    """Safe trace event; summaries never include private challenge answers."""

    agent: str
    action: str
    summary: str
    confidence: float
    duration_ms: float
    at: str


@dataclass
class CaseState:
    """Shared context passed through the ordered agent workflow."""

    reports: list[Report]
    target_id: str
    matches: list[Match] = field(default_factory=list)
    challenge_question: str | None = None
    notifications: list[str] = field(default_factory=list)
    pin_digest: str | None = None
    pin_expires_at: datetime | None = None
    events: list[AgentEvent] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)


class Agent(Protocol):
    """Agent contract: consume a shared case and return its updated state."""

    name: str

    def run(self, state: CaseState) -> CaseState:
        """Apply one bounded workflow step."""
        ...


class TimedAgent:
    """Common trace-emitting base for deterministic agents."""

    name = "Agent"
    action = "process"

    def process(self, state: CaseState) -> tuple[CaseState, str, float]:
        """Perform a subclass step and return a safe summary and confidence."""
        raise NotImplementedError

    def run(self, state: CaseState) -> CaseState:
        """Time and trace one agent step, degrading errors into safe state."""
        started = perf_counter()
        try:
            state, summary, confidence = self.process(state)
        except (ValueError, KeyError) as error:
            state.errors.append(f"{self.name}: workflow step deferred")
            summary, confidence = "Rule-based step deferred for review", 0.0
        state.events.append(AgentEvent(
            self.name, self.action, summary, confidence,
            round((perf_counter() - started) * 1000, 3),
            datetime.now(timezone.utc).isoformat(),
        ))
        return state


class IntakeForensicsAgent(TimedAgent):
    """Prepare a safe summary from structured report attributes."""

    name = "Intake & Forensics"
    action = "extract_attributes"

    def process(self, state: CaseState) -> tuple[CaseState, str, float]:
        report = next(item for item in state.reports if item.id == state.target_id)
        details = len(report.features) + bool(report.brand != "Unknown") + bool(report.color != "Unknown")
        confidence = min(0.98, 0.45 + details * 0.12)
        return state, f"Indexed {report.category}; {len(report.features)} private micro-feature(s) kept out of public trace", confidence


class SpatioTemporalMatcherAgent(TimedAgent):
    """Rank other-venue-compatible found reports by deterministic score."""

    name = "Spatio-Temporal Matcher"
    action = "rank_candidates"

    def process(self, state: CaseState) -> tuple[CaseState, str, float]:
        target = next(item for item in state.reports if item.id == state.target_id)
        if target.kind != "lost":
            raise ValueError("Matching requires a lost report")
        state.matches = sorted(
            (score_pair(target, item) for item in state.reports if item.kind == "found" and item.venue == target.venue),
            key=lambda result: result.score,
            reverse=True,
        )
        if not state.matches:
            return state, "No found reports in this venue; continue watching", 0.25
        best = state.matches[0]
        return state, f"Ranked {len(state.matches)} candidate(s); top score {best.score}/99", best.score / 100


class AdversarialVerifierAgent(TimedAgent):
    """Generate a question without copying hidden clues to the trace."""

    name = "Adversarial Verifier"
    action = "prepare_private_question"

    def process(self, state: CaseState) -> tuple[CaseState, str, float]:
        if not state.matches:
            raise ValueError("No candidate to verify")
        found = next(item for item in state.reports if item.id == state.matches[0].report_id)
        clues = [clue for clue in found.features if clue.strip()]
        if not clues:
            return state, "No private clue available; route claim to staff", 0.3
        state.challenge_question = "Describe one small detail that is not shown in the public listing."
        return state, "Prepared a private detail challenge; answer withheld from trace", 0.78


class NotificationAgent(TimedAgent):
    """Queue a privacy-safe local notification for a promising candidate."""

    name = "Notification"
    action = "queue_possible_match"

    def process(self, state: CaseState) -> tuple[CaseState, str, float]:
        if not state.matches or state.matches[0].score < 74:
            return state, "No high-confidence notification queued", 0.4
        state.notifications.append(f"Possible match for {state.target_id}; sign in to verify privately")
        return state, "Queued a privacy-safe possible-match notification", 0.95


class RecoveryCoordinatorAgent(TimedAgent):
    """Prepare a short-lived hashed pickup code without releasing the item."""

    name = "Recovery Coordinator"
    action = "prepare_handover"

    def process(self, state: CaseState) -> tuple[CaseState, str, float]:
        if not state.matches or not state.challenge_question:
            raise ValueError("Ownership challenge must precede recovery")
        pin = f"{randbelow(1_000_000):06d}"
        state.pin_digest = sha256(pin.encode()).hexdigest()
        state.pin_expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)
        # Plain PIN is intentionally never placed in shared state or trace. A
        # production API would return it once to the authorized claimant.
        return state, "Handover remains pending; staff confirmation is required", 0.6


class LifecycleGuardianAgent(TimedAgent):
    """Flag reports at the configured day-7 and day-30 lifecycle thresholds."""

    name = "Lifecycle Guardian"
    action = "check_aging"

    def process(self, state: CaseState) -> tuple[CaseState, str, float]:
        now = datetime.now(timezone.utc)
        aged = [item for item in state.reports if (now - item.at.replace(tzinfo=timezone.utc)).days >= 7]
        escalated = sum((now - item.at.replace(tzinfo=timezone.utc)).days >= 30 for item in aged)
        return state, f"{len(aged)} aged item(s) queued; {escalated} need day-30 staff escalation", 0.9


class Orchestrator:
    """Run independent agents in a review-safe order."""

    def __init__(self, agents: list[Agent] | None = None) -> None:
        self._agents = agents or [
            IntakeForensicsAgent(), SpatioTemporalMatcherAgent(),
            AdversarialVerifierAgent(), NotificationAgent(), RecoveryCoordinatorAgent(),
            LifecycleGuardianAgent(),
        ]

    def execute(self, state: CaseState) -> CaseState:
        """Run intake, match, private challenge and notification steps."""
        for agent in self._agents:
            state = agent.run(state)
        return state
