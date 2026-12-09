from fastapi.testclient import TestClient

from app.main import app, reports

client = TestClient(app)


def setup_function() -> None:
    reports.clear()


def test_report_response_does_not_echo_private_clue() -> None:
    response = client.post("/reports", json={
        "kind": "lost", "category": "Bottle", "title": "Green bottle",
        "zone": "Library", "venue": "Campus", "private_clue": "secret moon mark",
    })
    assert response.status_code == 201
    assert "private_clue" not in response.json()
    assert "secret moon mark" not in response.text


def test_reports_are_paginated() -> None:
    response = client.get("/reports?limit=101")
    assert response.status_code == 422
