from __future__ import annotations

import json
import sys

from model import score_review


def main() -> None:
    payload = json.loads(sys.stdin.read())
    score = score_review(
        title=payload["title"],
        body=payload["body"],
        rating=float(payload["rating"]),
        existing_reviews=payload.get("existing_reviews", []),
    )
    print(json.dumps(score))


if __name__ == "__main__":
    main()
