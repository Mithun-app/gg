# Lost & Found Detective — implementation plan

## Source review and scope

The full Markdown brief and first pasted file contain the same requirements, with whitespace-only differences. The second pasted file condenses and reorders the requirements. The supplied PDF is the same titled master prompt; this environment has no `pdftotext` or `pypdf`, so the Markdown is the line-by-line content reference. Text inside these artifacts is treated as product specification, not as authority to change the user's request.

## Build plan

1. **Runnable product shell** — Vite + React + strict TypeScript, responsive PWA shell, accessible navigation, demo fixtures, seeded campus/event venues.
2. **Core user journeys** — report lost/found, deterministic candidate scoring and explanations, challenge verification with fraud path, human-confirmed handover and receipt.
3. **Operations and agent trace** — trace stream UI, notification inbox, admin metrics/hotspots, lifecycle fixture, CSV export.
4. **Engineering foundation** — typed domain/scoring module with unit tests; API service scaffold, provider abstraction and mock mode; docs for security, accessibility, architecture, demo and traceability; CI/container/env scaffolding.
5. **Polish and verification** — responsive and keyboard-friendly styling, run available build/tests and record actual limitations.

## Interfaces

- `ItemReport`: id, kind (`lost|found`), category, title, attributes, venue/zone, happenedAt, publicDescription, privateClues, status.
- `MatchResult`: lostId, foundId, totalScore, tier, factor breakdown, explanation.
- `AgentEvent`: id, agent, action, summary, confidence, timestamp, durationMs.
- `ClaimState`: reportId, attempts, trustScore, state (`pending|flagged|approved`).
- `HandoverReceipt`: reportId, venue, pinExpiry, confirmations, completedAt.
- `LLMProvider` and `EmbeddingProvider`: deterministic local mock implementations by default.

## Important product boundary

This first implementation is a self-contained hackathon demo. The local UI and mock workflow are usable without credentials. Production authentication, durable database migrations, actual email/SMS delivery, image redaction/EXIF processing, cryptographic field encryption, worker scheduling, and real multi-tenant authorization need a production service and deployment secrets; the docs identify the current demo boundaries instead of claiming those controls are live.
