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


def test_invalid_request_id_is_replaced_with_safe_generated_value() -> None:
    response = client.get("/health", headers={"X-Request-ID": "bad id;set-cookie"})
    assert response.status_code == 200
    request_id = response.headers["x-request-id"]
    assert request_id != "bad id;set-cookie"
    assert len(request_id) == 36


def test_report_text_is_trimmed_and_whitespace_only_title_is_rejected() -> None:
    payload = {
        "kind": "found", "category": " Bottle ", "title": " Flask ",
        "zone": " Library ", "venue": " Campus ",
    }
    response = client.post("/reports", json=payload)
    assert response.status_code == 201
    assert response.json()["title"] == "Flask"
    payload["title"] = "   "
    assert client.post("/reports", json=payload).status_code == 422


def test_rate_limiter_rejects_new_keys_when_its_bounded_map_is_full(monkeypatch) -> None:
    import app.main as main

    monkeypatch.setattr(main, "MAX_RATE_LIMIT_BUCKETS", 0)
    response = client.post("/reports", json={
        "kind": "found", "category": "Bottle", "title": "Demo",
        "zone": "Library", "venue": "Campus",
    })
    assert response.status_code == 429
    assert response.headers["retry-after"] == "60"
    assert response.headers["x-content-type-options"] == "nosniff"
