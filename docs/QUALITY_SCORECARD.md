# Rubric evidence and remaining work

This scorecard maps the judging criteria to code and repeatable checks. It records evidence; it cannot guarantee a particular judging score.

| Criterion | Evidence in this prototype | Check | Remaining limit |
|---|---|---|---|
| Code quality | Typed React/TypeScript UI, separated matching domain, FastAPI service boundary, lint rules, documented setup | `npm run lint`, `npm run build`, CI | Demo state remains intentionally small and in-memory |
| Security | Pydantic input normalization/bounds, sanitized request IDs, CORS allowlist, response hardening, bounded listing, capped in-memory intake limiter, private clue excluded from public response | `pytest backend/tests` | No production authentication, durable authorization, TLS config, distributed throttling, or secure deployment |
| Efficiency | Deterministic local candidate scoring; bounded API pagination; no model/API call needed for normal matching | `python3 scripts/benchmark.py` | Benchmark covers the pure scorer only, not database retrieval or concurrent load |
| Testing | UI journey and axe accessibility smoke checks; report-specific clue regression tests; domain, API and provider tests; backend coverage threshold | `npm test`, `pytest backend/tests --cov=app --cov-fail-under=85` | No browser automation or load test yet; current suite is focused on critical flows |
| Accessibility | Semantic landmarks, labelled modal and fields, keyboard-operable controls, visible focus and reduced-motion styles; automated axe WCAG checks | `src/accessibility.test.tsx` | Automated checks do not replace screen-reader and manual keyboard review |
| Problem alignment | Lost/found intake with optional local photo, venue zones and walking-time graph, explainable candidate ranking, clue-specific ownership challenge, fraud pause, human-confirmed demo handover, data-derived operations view | UI journey tests and demo flow in README | Location is venue-zone guidance, not live GPS; notifications, persistence and real image analysis are simulated |

## Demo data and trust boundary

Use synthetic data only. The app is a local hackathon prototype. Reports live in browser memory and backend demo state is not durable. No real account, server-side image pipeline, face/document redaction, email/SMS delivery, or cryptographic handover credential is provided.
