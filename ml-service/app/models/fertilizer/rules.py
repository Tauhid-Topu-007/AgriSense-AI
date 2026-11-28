"""Layer 1 (agronomic rule engine) + Layer 3 (validation) of the fertilizer module.

The engine NEVER invents numeric doses. A dose is only returned when the rules
file contains an explicit `doses` entry for that crop + nutrient carrying a source.
"""
import json
from functools import lru_cache
from typing import Any, Dict, List

from app.core.config import settings


@lru_cache(maxsize=1)
def load_rules() -> Dict[str, Any]:
    return json.loads(settings.rules_path.read_text())


def classify(value: float, band: Dict[str, float]) -> str:
    if value < band["low_below"]:
        return "low"
    if value > band["high_above"]:
        return "high"
    return "adequate"


def recommend(req: dict) -> dict:
    rules = load_rules()
    crop = req["crop"].strip().lower()
    warnings: List[str] = []
    crop_rules = rules.get("crops", {}).get(crop)
    if crop_rules is None:
        warnings.append(f"No verified rules for crop '{req['crop']}'. Showing generic soil status only.")
    verified = bool(rules.get("meta", {}).get("verified", False))
    if not verified:
        warnings.append(
            "Thresholds in the rules file are UNVERIFIED placeholders. Replace them with values from "
            "official local guidance (for example the BARC Fertilizer Recommendation Guide) before use."
        )

    findings = []
    for nutrient in ("N", "P", "K"):
        value = req.get(nutrient)
        band = (crop_rules or {}).get("bands", {}).get(nutrient) or rules["default_bands"].get(nutrient)
        if value is None or band is None:
            findings.append({"nutrient": nutrient, "status": "unknown", "value": value})
            continue
        item = {"nutrient": nutrient, "value": value, "status": classify(float(value), band), "unit": band.get("unit")}
        dose = ((crop_rules or {}).get("doses") or {}).get(nutrient)
        if dose and item["status"] == "low":
            item["dose"] = dose
        findings.append(item)

    ph_note = None
    ph = req.get("ph")
    if ph is not None:
        lo, hi = (crop_rules or {}).get("ph_range", rules["default_ph_range"])
        if ph < lo:
            ph_note = f"Soil pH {ph} is below the target range {lo}-{hi} (acidic). Liming guidance must come from a local advisor."
        elif ph > hi:
            ph_note = f"Soil pH {ph} is above the target range {lo}-{hi} (alkaline). Consult a local advisor before amending."
        else:
            ph_note = f"Soil pH {ph} is within the target range {lo}-{hi}."

    deficient = [f["nutrient"] for f in findings if f["status"] == "low"]
    excess = [f["nutrient"] for f in findings if f["status"] == "high"]
    advice = []
    if deficient:
        advice.append(f"Low soil status for: {', '.join(deficient)}. Consider fertilizer sources supplying these nutrients.")
    if excess:
        advice.append(f"High soil status for: {', '.join(excess)}. Avoid adding more of these without a soil test.")
    if not deficient and not excess and all(f["status"] != "unknown" for f in findings):
        advice.append("All supplied nutrients are in the adequate band; maintenance management is usually enough.")
    if any(f["status"] == "unknown" for f in findings):
        advice.append("Provide missing N, P and K values for a complete assessment.")
    if req.get("growth_stage"):
        stage = ((crop_rules or {}).get("stage_notes") or {}).get(req["growth_stage"].lower())
        advice.append(stage or "No verified growth-stage guidance for this crop and stage.")
    advice.append("Always confirm doses with a local agricultural extension officer or a soil-test report.")

    return {
        "crop": req["crop"],
        "findings": findings,
        "phAssessment": ph_note,
        "advice": advice,
        "warnings": warnings,
        "engine": "agronomic-rules",
        "rulesVerified": verified,
        "modelVersion": rules.get("meta", {}).get("version", "rules-v0"),
    }
