# ADR 001: deterministic local-first matching

Status: Accepted

Use a deterministic typed scorer for the default workflow. It runs without credentials or network, exposes factor explanations and is straightforward to test. A future embedding reranker can sit behind the scorer's shortlist boundary without becoming the authority for release decisions.
