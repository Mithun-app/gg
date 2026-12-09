# Testing

## Frontend

- `src/domain.test.ts` checks deterministic ranking, venue penalties, report-specific private-clue matching and the seeded fixture set.
- `src/App.test.tsx` exercises lost-item intake, unsupported photo rejection, report-specific private-clue verification, repeat-claim pause, operational counts, and demo handover confirmation.
- `src/accessibility.test.tsx` runs axe WCAG 2.0/2.1 A/AA smoke checks on the overview and verifies the report dialog's accessible name and form label.

Run `npm test`, `npm run lint` and `npm run build`. The frontend suite currently contains 15 tests across 4 files, including image-format/size rejection and the local re-encoding path.

## Backend

Run `python3 -m pytest backend/tests --cov=app --cov-report=term-missing --cov-fail-under=85`. The current suite contains 12 tests and measured 94.53% statement coverage in the local run. CI enforces the 85% minimum.

## Limits

These checks validate implemented local journeys and API boundaries. They do not establish production security, screen-reader usability, retrieval quality, or behavior under load. Add browser automation, manual assistive-technology review, a labelled hard-negative matching corpus, and load testing before making those claims.
