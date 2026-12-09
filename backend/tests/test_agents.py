from datetime import datetime, timedelta, timezone

from app.agents import CaseState, Orchestrator
from app.domain import Report


def test_orchestrator_traces_private_safe_match_to_pending_handover() -> None:
    now = datetime.now(timezone.utc)
    reports = [
        Report("lost", "lost", "Bottle", "Hydro Flask", "Green", ("daisy sticker",), "Library", "Campus", now, "green bottle"),
        Report("found", "found", "Bottle", "Hydro Flask", "Green", ("daisy sticker",), "Library", "Campus", now - timedelta(minutes=20), "green bottle"),
    ]
    result = Orchestrator().execute(CaseState(reports=reports, target_id="lost"))
    assert len(result.events) == 6
    assert result.matches[0].report_id == "found"
    assert result.notifications
    assert result.challenge_question
    assert result.pin_digest is not None
    assert result.pin_expires_at is not None
    assert result.pin_expires_at > datetime.now(timezone.utc)
    assert all("daisy sticker" not in event.summary for event in result.events)
    assert "staff confirmation" in result.events[-2].summary
