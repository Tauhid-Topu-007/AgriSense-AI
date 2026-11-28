"""Fertilizer ML training is intentionally NOT implemented.

None of the listed datasets is guaranteed to contain validated fertilizer labels.
Until you obtain reliable labelled soil-test + recommendation data, the service uses the
agronomic rule engine in app/models/fertilizer/rules.py driven by data/rules/fertilizer_rules.json.
"""
import json
import sys

from app.core.config import settings


def main():
    rules = json.loads(settings.rules_path.read_text())
    print("Fertilizer module runs on the rule engine.")
    print("Rules version:", rules["meta"]["version"], "| verified:", rules["meta"]["verified"])
    if not rules["meta"]["verified"]:
        print("ACTION NEEDED: replace placeholder thresholds with official guidance, then set meta.verified=true.")
    print("To add ML: provide a labelled dataset and implement a trainer here (same pattern as crop/train.py).")
    sys.exit(0)


if __name__ == "__main__":
    main()
