from fastapi.testclient import TestClient

from app.main import app, reports, report_requests

client = TestClient(app)


def setup_function() -> None:
    reports.clear()
    report_requests.clear()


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


def test_security_headers_and_request_id_are_present() -> None:
    response = client.get("/health", headers={"Origin": "http://localhost:5173"})
    assert response.status_code == 200
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert response.headers["cache-control"] == "no-store"
    assert response.headers["x-request-id"]
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_public_intake_is_rate_limited() -> None:
    payload = {
        "kind": "found", "category": "Bottle", "title": "Demo bottle",
        "zone": "Library", "venue": "Campus",
    }
    statuses = [client.post("/reports", json=payload).status_code for _ in range(21)]
    assert statuses[:20] == [201] * 20
    assert statuses[20] == 429
