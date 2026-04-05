from __future__ import annotations

import json

from model import ARTIFACT_PATH, MODEL_VERSION, load_training_rows, train_bundle


def main() -> None:
    rows = load_training_rows()
    bundle = train_bundle()
    summary = {
        "trained_examples": len(rows),
        "artifact_path": str(ARTIFACT_PATH),
        "model_version": bundle.version or MODEL_VERSION,
    }
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
