# Foundry · Lost & Found Detective

A privacy-first lost-and-found matching desk for campuses, public spaces and events. This repository currently contains a working local demo: reports with optional browser-local photos, deterministic matching, hidden-clue verification, agent activity, venue operations and simulated human-confirmed handover.

## Run it

Requires Node.js 20+ and npm.

```sh
npm ci
make demo
```

In VS Code, use **Terminal → Run Task → Foundry: Start prototype**. Then open **Command Palette → Simple Browser: Show** and enter the local URL printed by Vite (usually `http://localhost:5173/`). Use **Foundry: Verify** from Run Task for build, tests, and lint. No API key or network connection is needed for matching. `make build`, `make test` and `make lint` are also available.

## Product flow

```mermaid
flowchart LR
  A[Lost or found report] --> B[Local forensics & attribute extraction]
  B --> C[Deterministic score: details + zone + time]
  C --> D[Ranked candidate + explanation]
  D --> E[Private ownership challenge]
  E -->|Verified| F[One-time handover code]
  F --> G[Human confirms transfer]
  G --> H[Session-only demo receipt]
  C -. each step .-> T[Accessible agent trace]
```

## Architecture

- `src/domain.ts` holds typed reports, venue-specific walking graphs, deterministic scoring and demo fixtures. Nearby-zone candidates receive a shortest-path walking-time explanation.
- `src/App.tsx` composes accessible user journeys, in-memory state, admin views and the mock trace.
- `src/styles.css` provides responsive styling, focus states and reduced-motion handling.
- `backend/app` contains a validated FastAPI mock API and agent/provider scaffolding; connect durable storage and authorization before production use.
- `docs/` records the trust boundary, accessible interaction requirements, demo flow and [rubric evidence scorecard](docs/QUALITY_SCORECARD.md).

## Demo interactions

1. From Overview, open **Review match** on the sage bottle. For the successful path, enter `small moon engraving under the lid`. To see the fraud pause, reload the page first, then submit an incorrect clue; the same case stays paused for the rest of that browser session.
2. Use **I lost something** or **Log a found item** to add a report. It is immediately included in local match ranking.
3. In either report form, choose a venue zone; the location helper explains that zones use estimated walking paths and no exact GPS is collected. Match cards show the estimated walk between zones.
4. Open **Operations** to see hotspot and lifecycle views and export the report register as CSV.
5. Open **Quality & trust** to see demo boundaries and the statement-to-feature mapping.

## Local scorer benchmark

`python3 scripts/benchmark.py` scores each candidate without external model calls. A local smoke run measured about **2 ms for 1k** candidates and **18 ms for 10k** candidates (about 0.002 ms per candidate). These are a smoke benchmark for the pure scorer, not production retrieval or end-to-end request latency.

## What is simulated

The app intentionally defaults to deterministic local data. Optional report photos are type/size checked, resized and re-encoded in the browser, then kept in browser memory; the prototype does not upload them. Re-encoding strips metadata, but it does not detect or redact faces or documents. It does not yet provide production authentication, durable persistence, actual image analysis/redaction, email/SMS delivery, cryptographic PIN storage, real audit immutability, or multi-tenant authorization. The quality page and [Security](docs/SECURITY.md) call these out. Do not use this demo to store real personal or sensitive information.

## License

Hackathon prototype. Add the project license before public distribution.
