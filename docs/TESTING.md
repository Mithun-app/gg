# Testing

`src/domain.test.ts` covers deterministic ranking, venue penalty and the 40-report fixture set. Run with `npm test`. The current test set is intentionally focused on the implemented domain core; backend integration, upload-security, full ownership-verification, Playwright journey and axe tests remain future work.

No coverage percentage or matching-quality score is claimed yet. Add a labelled hard-negative corpus and calculate precision@1, recall@3 and MRR before advertising retrieval quality.
