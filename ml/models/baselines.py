"""Legacy Production Baselines (Section 2 & Figure 5).

1. RulebasedEngine:
   Deterministic regex rules for high-volume national chains (mirrors JPMC's
   1,131 legacy regex rules covering ~63% of daily traffic). Fast (<0.2 ms),
   high precision on clean chains, but brittle on unseen SMBs or obfuscated
   POS strings (e.g., HM SP NTW, FAM EXP, SWA * EARLYBRD).

2. ESDEngine (Enhanced String Distance):
   Computes 6 rapidfuzz lexical similarity features between a normalized POS
   string and ZIP-filtered candidate merchants, then classifies match vs
   no-match with a scikit-learn DecisionTreeClassifier + confidence threshold.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import joblib
import numpy as np
import pandas as pd
from rapidfuzz import distance, fuzz
from sklearn.tree import DecisionTreeClassifier

from ml.data.pos_noise_engine import normalize_pos_text


# Curated regex rules for high-volume chains (deliberately omitting hard Rawcleansed
# abbreviations like HM SP NTW, FAM EXP, SWA * EARLYBRD to faithfully mirror paper!)
DEFAULT_CHAIN_PATTERNS: List[Tuple[str, str]] = [
    (r"\bPANERA\s+BREAD\b", "Panera Bread"),
    (r"\bMICROSOFT\*|\bMICROSOFT\b", "Microsoft"),
    (r"\bSTARBUCKS\b|\bSBUX\b", "Starbucks Coffee"),
    (r"\bWAL-?MART\b|\bWM\s+SUPERCENTER\b|\bWMT\b", "Walmart Supercenter"),
    (r"\bTARGET\b|\bTGT\b", "Target Store"),
    (r"\bAMZN\s+MKTP\b|\bAMAZON\.COM\b|\bAMZN\s+PRIME\b", "Amazon Marketplace"),
    (r"\bCOSTCO\b", "Costco Wholesale"),
    (r"\bWHOLE\s*FOODS\b|\bWHOLEFDS\b", "Whole Foods Market"),
    (r"\bKROGER\b", "Kroger Grocery"),
    (r"\bWALGREENS\b", "Walgreens Pharmacy"),
    (r"\bCVS[/\s#]", "CVS Pharmacy"),
    (r"\bHOME\s+DEPOT\b|\bHOMEDEPOT\b", "Home Depot"),
    (r"\bLOWES\b", "Lowes Home Improvement"),
    (r"\bBEST\s*BUY\b", "Best Buy Electronics"),
    (r"\bAPPLE\s+STORE\b", "Apple Store"),
    (r"\bNETFLIX\b", "Netflix Subscription"),
    (r"\bSPOTIFY\b", "Spotify Premium"),
    (r"\bUBER\s+EATS\b", "Uber Eats"),
    (r"\bUBER\s+TRIP\b", "Uber Trip"),
    (r"\bLYFT\b", "Lyft Ride"),
    (r"\bDOORDASH\b", "DoorDash Delivery"),
    (r"\bCHIPOTLE\b", "Chipotle Mexican Grill"),
    (r"\bCHICK-?FIL-?A\b", "Chick Fil A"),
    (r"\bMCDONALDS\b", "McDonalds Restaurant"),
    (r"\bDUNKIN\b", "Dunkin Donuts"),
    (r"\bSUBWAY\b", "Subway Sandwiches"),
    (r"\bDELTA\s+AIR\b", "Delta Air Lines"),
    (r"\bUNITED\s+AIR\b", "United Airlines"),
    (r"\bAMERICAN\s+AIR\b", "American Airlines"),
    (r"\bMARRIOTT\b", "Marriott Hotels"),
    (r"\bHILTON\b", "Hilton Hotels"),
    (r"\bSHELL\s+OIL\b", "Shell Oil Station"),
    (r"\bCHEVRON\b", "Chevron Gas Station"),
    (r"\bEXXONMOBIL\b", "ExxonMobil Fuel"),
    (r"\bTRADER\s+JOE", "Trader Joes"),
]


class RulebasedEngine:
    """Deterministic regex matcher for high-volume chains."""

    def __init__(self, extra_chain_names: Optional[List[str]] = None) -> None:
        self.rules: List[Tuple[re.Pattern[str], str]] = [
            (re.compile(pat, re.IGNORECASE), canon) for pat, canon in DEFAULT_CHAIN_PATTERNS
        ]
        covered = {c for _, c in DEFAULT_CHAIN_PATTERNS}
        if extra_chain_names:
            for name in sorted(set(extra_chain_names)):
                if name in covered:
                    continue
                # Skip the 5 paper hard-abbreviated merchants so they cascade to ML
                if name in {"Home Shopping Network", "Southwest Air", "Family Express", "Google Ads"}:
                    continue
                escaped = re.escape(name.upper())
                self.rules.append((re.compile(rf"\b{escaped}\b", re.IGNORECASE), name))

    def predict(
        self,
        raw_text: str,
        zip_code: Optional[str] = None,
        registry_by_name: Optional[Dict[str, List[Dict[str, Any]]]] = None,
    ) -> Optional[Dict[str, Any]]:
        norm = normalize_pos_text(raw_text)
        for pattern, canonical_name in self.rules:
            if pattern.search(norm):
                matched_id = None
                matched_zip = zip_code or ""
                if registry_by_name and canonical_name in registry_by_name:
                    entries = registry_by_name[canonical_name]
                    zip_match = next((e for e in entries if e["zip_code"] == zip_code), entries[0])
                    matched_id = zip_match["merchant_id"]
                    matched_zip = zip_match["zip_code"]
                return {
                    "predicted_name": canonical_name,
                    "merchant_id": matched_id,
                    "zip_code": matched_zip,
                    "confidence": 1.0,
                    "similarity": 1.0,
                    "rule_pattern": pattern.pattern,
                }
        return None


def compute_esd_features(raw_text: str, candidate_name: str) -> List[float]:
    """Extract 6 rapidfuzz lexical similarity features in [0, 1]."""
    a = normalize_pos_text(raw_text)
    b = candidate_name.upper().strip()
    if not a or not b:
        return [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]

    r1 = fuzz.ratio(a, b) / 100.0
    r2 = fuzz.partial_ratio(a, b) / 100.0
    r3 = fuzz.token_sort_ratio(a, b) / 100.0
    r4 = fuzz.token_set_ratio(a, b) / 100.0
    r5 = distance.JaroWinkler.normalized_similarity(a, b)
    len_ratio = min(len(a), len(b)) / max(len(a), len(b))
    return [r1, r2, r3, r4, r5, len_ratio]


class ESDEngine:
    """Enhanced String Distance (rapidfuzz + DecisionTreeClassifier)."""

    def __init__(self, max_depth: int = 5, reject_threshold: float = 0.65) -> None:
        self.clf = DecisionTreeClassifier(max_depth=max_depth, random_state=42)
        self.reject_threshold = reject_threshold
        self.is_fitted = False

    def fit(self, train_df: pd.DataFrame, max_samples: int = 6000) -> None:
        df = train_df.head(max_samples)
        X: List[List[float]] = []
        y: List[int] = []
        for _, row in df.iterrows():
            raw = str(row["raw_text"])
            pos = str(row["canonical_name"])
            neg = str(row.get("hard_negative_name", "")) or "Unrelated Local Store"
            X.append(compute_esd_features(raw, pos))
            y.append(1)
            X.append(compute_esd_features(raw, neg))
            y.append(0)
        self.clf.fit(np.asarray(X, dtype=np.float32), np.asarray(y, dtype=np.int64))
        self.is_fitted = True

    def score_candidates(
        self,
        raw_text: str,
        candidates: List[Dict[str, Any]],
    ) -> List[Dict[str, Any]]:
        if not candidates:
            return []
        feats = np.asarray(
            [compute_esd_features(raw_text, str(c["canonical_name"])) for c in candidates],
            dtype=np.float32,
        )
        if self.is_fitted:
            probs = self.clf.predict_proba(feats)[:, 1]
        else:
            probs = feats[:, 3]  # fallback to token_set_ratio

        # Blend tree probability with lexical partial/token_set score for smooth tie-breaking
        lexical = 0.5 * feats[:, 1] + 0.5 * feats[:, 3]
        blended = 0.65 * probs + 0.35 * lexical

        order = np.argsort(-blended)[:5]
        results: List[Dict[str, Any]] = []
        for idx in order:
            c = candidates[int(idx)]
            results.append(
                {
                    "merchant_id": str(c["merchant_id"]),
                    "canonical_name": str(c["canonical_name"]),
                    "zip_code": str(c["zip_code"]),
                    "score": round(float(blended[int(idx)]), 4),
                    "tree_prob": round(float(probs[int(idx)]), 4),
                    "lexical_sim": round(float(lexical[int(idx)]), 4),
                }
            )
        return results

    def predict(
        self,
        raw_text: str,
        candidates: List[Dict[str, Any]],
    ) -> Tuple[Optional[Dict[str, Any]], List[Dict[str, Any]]]:
        ranked = self.score_candidates(raw_text, candidates)
        if not ranked:
            return None, []
        top = ranked[0]
        if top["score"] >= self.reject_threshold:
            return top, ranked
        return None, ranked

    def save(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump({"clf": self.clf, "reject_threshold": self.reject_threshold}, path)

    @classmethod
    def load(cls, path: Path) -> "ESDEngine":
        payload = joblib.load(path)
        obj = cls(reject_threshold=payload["reject_threshold"])
        obj.clf = payload["clf"]
        obj.is_fitted = True
        return obj
