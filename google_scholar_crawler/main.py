"""Fetch Google Scholar profile statistics and write them to _data/scholar.json.

Run by .github/workflows/google_scholar_crawler.yaml once a week (and on demand).
The website reads _data/scholar.json at build time, so visitors never contact
Google and the numbers show up in mainland China as well.

Only the profile summary is requested (citations, h-index, i10-index, citations
per year). Skipping the per-paper data keeps the number of requests small, which
makes it much less likely that Google Scholar blocks the run.

If Google Scholar cannot be reached, the script keeps the existing file, prints
a warning and exits with code 0, so a failed run never breaks the site.
"""

import json
import os
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

SCHOLAR_ID = os.environ.get("GOOGLE_SCHOLAR_ID", "").strip() or "dD_Yxd4AAAAJ"
OUT = Path(__file__).resolve().parent.parent / "_data" / "scholar.json"
ATTEMPTS = 3


def warn(msg: str) -> None:
    # "::warning::" shows up as an annotation on the GitHub Actions run page.
    print(f"::warning::{msg}")


def fetch(use_proxy: bool = False) -> dict:
    from scholarly import ProxyGenerator, scholarly

    if use_proxy:
        pg = ProxyGenerator()
        if not pg.FreeProxies():
            raise RuntimeError("no free proxy available")
        scholarly.use_proxy(pg)
    author = scholarly.search_author_id(SCHOLAR_ID)
    scholarly.fill(author, sections=["basics", "indices", "counts"])
    return author


def to_record(author: dict) -> dict:
    per_year = author.get("cites_per_year") or {}
    return {
        "name": author.get("name", ""),
        "citations": int(author.get("citedby") or 0),
        "citations_5y": int(author.get("citedby5y") or 0),
        "h_index": int(author.get("hindex") or 0),
        "h_index_5y": int(author.get("hindex5y") or 0),
        "i10_index": int(author.get("i10index") or 0),
        "i10_index_5y": int(author.get("i10index5y") or 0),
        "cites_per_year": {str(y): int(c) for y, c in sorted(per_year.items())},
        "profile_url": f"https://scholar.google.com/citations?user={SCHOLAR_ID}&hl=en",
    }


def load_old() -> dict:
    try:
        return json.loads(OUT.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def main() -> int:
    author = None
    for i in range(ATTEMPTS + 1):
        use_proxy = i == ATTEMPTS  # last try goes through a free proxy
        try:
            author = fetch(use_proxy=use_proxy)
            break
        except Exception as exc:  # scholarly raises many different errors
            print(f"attempt {i + 1} ({'proxy' if use_proxy else 'direct'}) failed: {exc!r}")
            if i < ATTEMPTS:
                time.sleep(20 * (i + 1))
    if author is None:
        warn("Google Scholar could not be reached; kept the existing _data/scholar.json.")
        return 0

    new = to_record(author)
    old = load_old()

    # Guard against partial or blocked responses: never replace good numbers with zeros
    # or with a sudden large drop.
    if new["citations"] == 0 or (old.get("citations") and new["citations"] < 0.8 * old["citations"]):
        warn(f"Suspicious result (citations {new['citations']} vs {old.get('citations')}); file not changed.")
        return 0

    # Only touch the file when a number changed, so the repository gets no empty commits.
    same = {k: v for k, v in old.items() if k != "updated"} == new
    if same:
        print("No change in Google Scholar statistics.")
        return 0

    new["updated"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(new, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Updated {OUT}: {new['citations']} citations, h-index {new['h_index']}, i10-index {new['i10_index']}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
