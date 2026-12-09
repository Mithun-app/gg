# Security and privacy notes

## Current demo boundary

This prototype stores reports in browser memory only. It has no real user accounts, durable data store, uploaded image pipeline, server authorization or outbound notifications. Hidden clues are omitted from public item-card markup, but browser memory is not encryption. Use synthetic demo data only.

## Production controls required

| Area | Required control | Demo status |
|---|---|---|
| OWASP A01 access control | Role checks and per-record authorization at every API handler | Not implemented; no API yet |
| A02 cryptography | TLS, managed keys, encrypted contact and private-clue columns | Not implemented |
| A03 injection | Schema validation, parameterized persistence, escaped output | UI input is ordinary text; server validation pending |
| A04 design | Threat model, abuse limits, safe human review | Human confirmation and simulated claim pause only |
| A05 misconfiguration | CORS allowlist, CSP, HSTS, secure headers, CSRF | Deployment configuration pending |
| A06 components | Lockfiles, dependency audit, patch cadence | Add audit checks before production |
| A07 authentication | Argon2 passwords, secure session/refresh cookies, MFA for admins | Not implemented |
| A08 integrity | Signed builds and append-only, hash-chained audit events | Mock trace only |
| A09 logging | Request IDs, redacted security events, retention policy | Browser demo trace only |
| A10 SSRF | Provider endpoint allowlists and outbound request controls | No server-side fetches |

## Upload and PII controls

A production upload route must validate magic bytes, cap file size/dimensions, decode and re-encode images, strip EXIF/GPS, randomize storage keys, keep files outside the web root and provide a malware-scan hook. Public images need face/document redaction. Public location should be venue-zone level. Add user export/delete and retention jobs.

## LLM safety

OCR and visible text from images are untrusted data. Delimit them in prompts, reject schema-invalid output, and never pass hidden clues to a model that can emit user-facing text. Models cannot invoke release actions. Add prompt-injection tests and rate/attempt limits before enabling a provider.

## Fraud controls

The demo challenge is simulated and its code is visible in client source. Production verification needs server-side attempt limits, cooldowns, hashed one-use PINs, expiry checks, claim collision review, immutable audit, and staff confirmation. No AI result should release property automatically.
