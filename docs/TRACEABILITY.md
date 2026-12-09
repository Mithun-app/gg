# Problem statement traceability

| Requirement | Demo feature | Code path | Evidence |
|---|---|---|---|
| Images and descriptions | Report form details and optional browser-local photos | `src/App.tsx`, `src/domain.ts` | Type/size checked, resized and re-encoded in-browser; no network upload or durable storage |
| Time | ISO report timestamps, elapsed-time score | `src/domain.ts` | `scorePair` |
| Location | Venue zone selection, venue-specific shortest walking paths, and proximity score | `src/App.tsx`, `src/domain.ts` | `zonesForVenue`, `walkingMinutesBetween`, `scorePair`; tests cover campus and event paths |
| Autonomous potential matches | Deterministic ranked candidates | `src/domain.ts` | `rankMatches`, `src/domain.test.ts` |
| Ownership questions | Hidden clue verification demo | `src/App.tsx` | Modal challenge; server validation pending |
| Notifications | In-app toast and trace feedback | `src/App.tsx` | Local only, no email/SMS |
| Coordinated recovery | One-time-code screen and staff confirmation | `src/App.tsx` | Simulated handover flow |
| Educational/public/event venues | Northstar campus and City Arts Week seed venues | `src/domain.ts` | venue selector and fixture test |
| Human-in-the-loop | Staff confirmation needed in recovery | `src/App.tsx` | Recovery desk UI |
