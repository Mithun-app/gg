from datetime import datetime, timedelta

from app.domain import Report, score_pair


def test_micro_features_and_zone_explain_a_strong_match() -> None:
    now = datetime.now()
    lost = Report("lost", "lost", "Bottle", "Hydro Flask", "Sage", ("crescent scratch",), "Library", "Campus", now, "green")
    found = Report("found", "found", "Bottle", "Hydro Flask", "Sage", ("crescent scratch",), "Library", "Campus", now - timedelta(minutes=25), "green")
    result = score_pair(lost, found)
    assert result.tier == "Strong match"
    assert "Micro-detail · crescent scratch" in result.reasons
    assert result.score == 89


def test_other_venue_is_penalized() -> None:
    now = datetime.now()
    lost = Report("lost", "lost", "Bottle", "Hydro Flask", "Sage", (), "Library", "Campus", now, "green")
    same_venue = Report("same", "found", "Bottle", "Hydro Flask", "Sage", (), "Library", "Campus", now, "green")
    other_venue = Report("other", "found", "Bottle", "Hydro Flask", "Sage", (), "Library", "Event", now, "green")
    assert score_pair(lost, other_venue).score < score_pair(lost, same_venue).score
