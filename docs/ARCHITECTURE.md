# Architecture

## Current runnable demo

The browser app is a self-contained React + TypeScript PWA shell. Domain types and the deterministic scorer are isolated in `src/domain.ts`; UI actions call the scorer and update local state. The default implementation has no network call, so the demo is repeatable and works offline after the assets are cached by the browser.

```mermaid
flowchart TB
  UI[React feature views] --> USE[Typed local use cases]
  USE --> DOMAIN[Pure matching domain]
  USE --> MOCK[Mock trace and notifier]
  DOMAIN --> DATA[Demo report fixtures]
```

## Service boundary

`backend/app/domain.py` contains the pure scoring core; `backend/app/agents.py` defines typed `CaseState`, independent workflow agents and a safe mock orchestrator. `backend/app/main.py` exposes a small validated FastAPI reports/health boundary. It is in-memory and is not yet wired to the orchestration service or a durable datastore. The next slice should introduce repositories and durable persistence. Scoring and zone/time calculations remain pure domain functions. The browser demo includes separate campus and event graphs; shortest-path walking minutes adjust location score and appear in match reasons. LLM and embedding providers are interfaces; the deterministic provider remains the default for local development.

## Key records

`ItemReport` contains public fields and a private verification clue. `MatchResult` exposes a numeric score, tier and factor descriptions. `AgentEvent` contains safe summaries, confidence and duration. A handover record tracks expiry and explicit finder/staff confirmation.

## ADRs

- [ADR 001 — deterministic local-first matching](ADR/001-local-first-matching.md)
- [ADR 002 — private clue trust boundary](ADR/002-private-clues.md)
