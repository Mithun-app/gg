"""Small deterministic scorer benchmark for 1k and 10k candidate sets."""

from __future__ import annotations

import sys
from datetime import datetime, timedelta
from pathlib import Path
from time import perf_counter

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from app.domain import Report, score_pair  # noqa: E402


def main() -> None:
    now = datetime.now()
    lost = Report("lost", "lost", "Bottle", "Hydro", "Green", ("scratch",), "Library", "Campus", now, "green bottle")
    for size in (1_000, 10_000):
        candidates = [Report(str(i), "found", "Bottle", "Hydro" if i % 5 == 0 else "Unknown", "Green", ("scratch",), "Library", "Campus", now - timedelta(minutes=i), "bottle") for i in range(size)]
        started = perf_counter()
        for candidate in candidates:
            score_pair(lost, candidate)
        elapsed = (perf_counter() - started) * 1000
        print(f"{size:>5} candidates: {elapsed:.2f} ms total · {elapsed / size:.4f} ms/candidate · 0 model calls")


if __name__ == "__main__":
    main()
