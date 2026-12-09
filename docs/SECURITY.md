# Security and privacy notes

## Current demo boundary

The frontend stores reports and optional resized photos in browser memory; photos are not sent to a server. It has no real user accounts, durable data store, per-user server authorization or outbound notifications. The mock API validates and trims bounded fields, sanitizes request IDs, uses an explicit CORS allowlist and hardening headers, bounds pagination, and limits intake with a capped in-memory rate-limit map. These controls are not a substitute for production auth or a distributed limiter. Hidden clues are omitted from public item-card markup, but client-side memory is inspectable and is not encryption. Use synthetic demo data only.

## Production controls required

| Area | Required control | Demo status |
|---|---|---|
| OWASP A01 access control | Role checks and per-record authorization at every API handler | Mock API exists; role and per-record authorization are not implemented |
| A02 cryptography | TLS, managed keys, encrypted contact and private-clue columns | Not implemented |
| A03 injection | Schema validation, parameterized persistence, escaped output | Pydantic schema bounds and whitespace trimming are implemented; no persistent query layer exists |
| A04 design | Threat model, abuse limits, safe human review | Human confirmation and simulated claim pause only |
| A05 misconfiguration | CORS allowlist, CSP, HSTS, secure headers, CSRF | CORS, CSP, nosniff, frame and referrer headers added; TLS/HSTS and CSRF depend on production deployment/auth |
| A06 components | Lockfiles, dependency audit, patch cadence | Lockfile and CI `npm audit --audit-level=high`; patch cadence remains an operations task |
| A07 authentication | Argon2 passwords, secure session/refresh cookies, MFA for admins | Not implemented |
| A08 integrity | Signed builds and append-only, hash-chained audit events | Mock trace only |
| A09 logging | Request IDs, redacted security events, retention policy | Request IDs validated/sanitized; persistent audit and retention are pending |
| A10 SSRF | Provider endpoint allowlists and outbound request controls | No server-side fetches |

## Upload and PII controls

A production upload route must validate magic bytes, cap file size/dimensions, decode and re-encode images, strip EXIF/GPS, randomize storage keys, keep files outside the web root and provide a malware-scan hook. Public images need face/document redaction. Public location should be venue-zone level. Add user export/delete and retention jobs.

## LLM safety

OCR and visible text from images are untrusted data. Delimit them in prompts, reject schema-invalid output, and never pass hidden clues to a model that can emit user-facing text. Models cannot invoke release actions. Add prompt-injection tests and rate/attempt limits before enabling a provider.

## Fraud controls

The browser demo challenge is simulated and its private clue is available to the client runtime. Do not use real personal clues. Public API report intake is rate-limited in-process; it resets on restart and is not shared across workers. Production verification needs server-side attempt limits, cooldowns, hashed one-use PINs, expiry checks, claim collision review, immutable audit, and staff confirmation. No AI result should release property automatically.
