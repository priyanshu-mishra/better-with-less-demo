"""Realistic Point-of-Sale (POS) String Corruption Engine.

Simulates ISO-8583 / Visa / Mastercard card-network settlement strings:
  - Payment aggregator prefixes: SQ *, TST* , PAYPAL *, AMZN MKTP , AUTOMA , STRIPE*, POS , SP *
  - Alphanumeric receipt hashes: XQQJWQ9V4F4, P2FJOC4, LDGX, RYGUSIZY6R4
  - Store / terminal IDs: #0421, CORPO008, STR 0482
  - Vowel dropping & consonant compression: HM SP NTW, FAM EXP
  - Ticker aliases & sub-brands: SWA * EARLYBRD, MSFT *, GOOGL * ADS, SBUX, WMT
  - 22-character ISO-8583 field truncation
"""

from __future__ import annotations

import re
import string
from typing import Literal

import numpy as np

AGGREGATOR_PREFIXES: list[str] = [
    "SQ *",
    "SQ ",
    "TST* ",
    "PAYPAL *",
    "AMZN MKTP ",
    "AUTOMA ",
    "STRIPE*",
    "POS ",
    "SP *",
    "PP*",
    "APLPAY ",
]

TICKER_ALIASES: dict[str, list[str]] = {
    "Southwest Air": ["SWA * EARLYBRD", "SWA * INFLIGHT", "SOUTHWES AIR", "SWAIR"],
    "Microsoft": ["MSFT *", "MSFT * AZURE", "MSFT * XBOX", "MICROSOFT*STORE"],
    "Google Ads": ["GOOGL * ADS", "GOOGLE *ADS", "GGL*ADS", "GOOGL ADS"],
    "Home Shopping Network": ["HM SP NTW", "HSN * TV", "HOME SHOP NTW"],
    "Family Express": ["FAM EXP", "FAMILY EXP", "FAMLY EXPR"],
    "Panera Bread": ["PANERA BREAD", "PANERA BRD", "PNR BREAD"],
    "Starbucks Coffee": ["SBUX", "STARBUCKS STORE", "STRBKS"],
    "Walmart Supercenter": ["WMT", "WAL-MART", "WM SUPERCENTER"],
    "Target Store": ["TGT", "TARGET T-", "TRGT"],
    "Amazon Marketplace": ["AMZN MKTP US", "AMAZON.COM", "AMZN PRIME"],
    "Costco Wholesale": ["COSTCO WHSE", "COSTCO GAS", "CSTCO"],
    "Whole Foods Market": ["WHOLEFDS", "WFM MARKET", "WHOLE FOODS"],
    "Delta Air Lines": ["DAL", "DELTA AIR", "DL * INFLIGHT"],
    "United Airlines": ["UAL", "UNITED AIR", "UA * WIFI"],
    "American Airlines": ["AAL", "AMER AIR", "AA * EARLY"],
    "McDonalds Restaurant": ["MCDONALDS F", "MCD #", "MCDONALDS"],
    "Chipotle Mexican Grill": ["CHIPOTLE", "CHPTL MEX"],
    "Chick Fil A": ["CHICK-FIL-A", "CFA #"],
    "Dunkin Donuts": ["DUNKIN #", "DD/BR"],
    "Home Depot": ["THE HOME DEPOT", "HOMEDEPOT.COM"],
    "Best Buy Electronics": ["BESTBUYCOM", "BEST BUY #"],
    "CVS Pharmacy": ["CVS/PHARMACY", "CVS #"],
    "Walgreens Pharmacy": ["WALGREENS #", "WAG #"],
    "Blue Bottle Coffee": ["BLU BTL COF", "BLUE BOTTLE"],
    "Trader Joes": ["TRADER JOE S #", "TRDR JOES"],
    "Walmart": ["WMT * NBR", "WMT * SUPER", "WMT STORE", "WAL-MART"],
    "Bloomberg Terminal": ["GOOGLE * BLMGRB", "BLMGRB * TERM", "BLOOMBERG LP", "GGL * BLMGRB"],
    "Netflix": ["AUTO DBT NFLX *", "NFLX * STREAM", "NFLX.COM", "AUTO PAY NFLX"],
    "Southwest Vacations": ["SWVC EXP", "SWVC * VAC", "SW VACATIONS"],
}

SUB_BRAND_TAGS: list[str] = [
    "EARLYBRD", "ONLINE", "MOBILE", "WEB", "KIOSK", "APP", "EXPRESS", "DIRECT", "CORP",
]

ALPHANUM = list(string.ascii_uppercase + string.digits)
VOWELS = set("AEIOUaeiou")


def _random_receipt_hash(rng: np.random.Generator, min_len: int = 4, max_len: int = 11) -> str:
    length = int(rng.integers(min_len, max_len + 1))
    return "".join(rng.choice(ALPHANUM, size=length).tolist())


def _random_store_id(rng: np.random.Generator) -> str:
    style = int(rng.integers(0, 4))
    if style == 0:
        return f"#{int(rng.integers(10, 9999)):04d}"
    if style == 1:
        return f"CORPO{int(rng.integers(1, 999)):03d}"
    if style == 2:
        return f"STR {int(rng.integers(100, 9999))}"
    return f"T{int(rng.integers(100, 9999))}"


def drop_vowels(name: str, rng: np.random.Generator, aggressive: bool = False) -> str:
    """Drop internal vowels while keeping first letter of each word readable."""
    words = name.upper().split()
    out_words: list[str] = []
    for w in words:
        if len(w) <= 3:
            out_words.append(w)
            continue
        chars = [w[0]]
        for ch in w[1:]:
            if ch in VOWELS:
                if not aggressive and rng.random() < 0.35:
                    chars.append(ch)
            else:
                chars.append(ch)
        compressed = "".join(chars)
        if aggressive and len(compressed) > 3:
            compressed = compressed[:3]
        out_words.append(compressed)
    return " ".join(out_words)


def abbreviate_words(name: str, rng: np.random.Generator) -> str:
    """Truncate multi-word merchant names to POS-style 3-5 char prefixes."""
    words = name.upper().split()
    out: list[str] = []
    for w in words:
        if len(w) <= 3:
            out.append(w)
        else:
            cut = int(rng.integers(3, min(len(w), 6) + 1))
            out.append(w[:cut])
    return " ".join(out)


DIFFICULTIES = ("easy", "realistic")

# Ambiguous generic words that POS strings routinely contract to the same few letters.
_GENERIC_WORDS = {
    "SERVICES": ["SVC", "SVCS", "SRV"],
    "SERVICE": ["SVC", "SRV"],
    "VACATIONS": ["VAC", "VCTNS", "VC"],
    "CREDIT": ["CRDT", "CR", "CRD"],
    "AIRLINES": ["AIR", "AL", "ARLN"],
    "COMPANY": ["CO", "CMPNY"],
    "GROUP": ["GRP", "GP"],
    "COFFEE": ["COF", "CFE", "CF"],
    "AUTO": ["AUT", "AU"],
    "REPAIR": ["RPR", "RP"],
    "MARKET": ["MKT", "MK"],
    "CENTER": ["CTR", "CNTR"],
    "STUDIO": ["STU", "STDO"],
    "KITCHEN": ["KTCHN", "KIT"],
    "BAKERY": ["BKRY", "BAK"],
    "ROASTERS": ["RSTRS", "ROAST"],
}


def _contract_initial(word: str, rng: np.random.Generator) -> str:
    """Ambiguous contraction: SOUTHWEST -> SW / SWA / STHWST (shared across many merchants)."""
    w = word.upper()
    if w in _GENERIC_WORDS:
        opts = _GENERIC_WORDS[w]
        return opts[int(rng.integers(0, len(opts)))]
    consonants = [c for c in w if c not in VOWELS]
    r = rng.random()
    if r < 0.35 and len(consonants) >= 2:
        return (w[0] + "".join(consonants[1:])[:1] + (consonants[2] if len(consonants) > 2 and rng.random() < 0.5 else "")).upper()
    if r < 0.70:
        return w[: int(rng.integers(2, 4))]
    return "".join(consonants)[: int(rng.integers(3, 6))] or w[:3]


def _realistic_stem(base: str, canonical_name: str, rng: np.random.Generator, alias_p: float, heavy: bool) -> str:
    if canonical_name in TICKER_ALIASES and rng.random() < alias_p:
        als = TICKER_ALIASES[canonical_name]
        return als[int(rng.integers(0, len(als)))]
    words = base.split()
    r = rng.random()
    if heavy:
        # stacked: contraction / aggressive vowel drop / dropped trailing word -> ambiguous stems
        if r < 0.45:
            out = [_contract_initial(w, rng) if len(w) > 3 else w for w in words]
            stem = " ".join(out)
        elif r < 0.80:
            stem = drop_vowels(base, rng, aggressive=True)
        elif r < 0.92:
            stem = abbreviate_words(base, rng)
        else:
            stem = drop_vowels(base, rng, aggressive=False)
        # frequently drop the discriminating trailing word(s) of multi-word names
        sw = stem.split()
        if len(sw) >= 3 and rng.random() < 0.50:
            sw = sw[:-1]
        if len(sw) >= 2 and rng.random() < 0.30:
            sw = sw[:1] + [w[:2] for w in sw[1:]]
        return " ".join(sw)
    if r < 0.38:
        return abbreviate_words(base, rng)
    if r < 0.58:
        return drop_vowels(base, rng, aggressive=False)
    if r < 0.72:
        return drop_vowels(base, rng, aggressive=True)
    if r < 0.88:
        out = [_contract_initial(w, rng) if len(w) > 4 and i > 0 else w for i, w in enumerate(words)]
        return " ".join(out)
    return base


def _corrupt_realistic(
    canonical_name: str,
    rng: np.random.Generator,
    tier: str,
    city: str,
    state: str,
) -> str:
    """Harder, stacked corruption: aggregator + vowel drop + hash + 22-char ISO-8583 truncation."""
    base = canonical_name.upper()
    heavy = tier == "rawcleansed"
    stem = _realistic_stem(base, canonical_name, rng, alias_p=0.45 if heavy else 0.30, heavy=heavy)

    prefix = ""
    if rng.random() < (0.92 if heavy else 0.85):
        prefix = AGGREGATOR_PREFIXES[int(rng.integers(0, len(AGGREGATOR_PREFIXES)))]
    mid_tag = ""
    if rng.random() < (0.35 if heavy else 0.15):
        mid_tag = " * " + SUB_BRAND_TAGS[int(rng.integers(0, len(SUB_BRAND_TAGS)))]

    if heavy:
        suffix = " " + _random_receipt_hash(rng, 7, 12)
        if rng.random() < 0.55:
            suffix = " " + _random_store_id(rng) + suffix
    else:
        r = rng.random()
        if r < 0.55:
            suffix = " " + _random_receipt_hash(rng, 5, 11)
        elif r < 0.80:
            suffix = " " + _random_store_id(rng)
        elif city and state:
            suffix = f" {city[:6].upper()} {state.upper()}"
        else:
            suffix = ""

    raw = re.sub(r"\s+", " ", f"{prefix}{stem}{mid_tag}{suffix}").strip()
    if rng.random() < (0.95 if heavy else 0.78):
        raw = raw[:22].strip()
    return raw


def corrupt_merchant_name(
    canonical_name: str,
    rng: np.random.Generator,
    tier: Literal["rulebased", "esd_rd", "esd_zs", "rawcleansed"] = "esd_rd",
    city: str = "",
    state: str = "",
    difficulty: str = "easy",
) -> str:
    """Generate a realistic corrupted POS string for a canonical merchant name.

    `difficulty="easy"` is the original behaviour (bit-exact RNG stream). `"realistic"`
    applies harder stacked corruption to the unseen tiers (esd_zs lighter, rawcleansed
    heavier); rulebased / esd_rd are intentionally left unchanged.
    """
    if difficulty == "realistic" and tier in ("esd_zs", "rawcleansed"):
        return _corrupt_realistic(canonical_name, rng, tier, city, state)
    base = canonical_name.upper()

    if tier == "rulebased":
        # High-volume chain patterns: occasional ticker/prefix + store ID
        if canonical_name in TICKER_ALIASES and rng.random() < 0.45:
            stem = TICKER_ALIASES[canonical_name][int(rng.integers(0, len(TICKER_ALIASES[canonical_name])))]
        else:
            stem = base

        parts: list[str] = []
        if rng.random() < 0.35:
            parts.append(AGGREGATOR_PREFIXES[int(rng.integers(0, len(AGGREGATOR_PREFIXES)))])
        parts.append(stem)
        if rng.random() < 0.65:
            parts.append(" " + _random_store_id(rng))
        elif rng.random() < 0.40:
            parts.append(" " + _random_receipt_hash(rng, 5, 9))
        raw = "".join(parts)
        return re.sub(r"\s+", " ", raw).strip()[:36]

    if tier in ("esd_rd", "esd_zs"):
        # Moderate POS noise: aggregator + light abbreviation or hash + optional city/store
        if canonical_name in TICKER_ALIASES and rng.random() < 0.35:
            stem = TICKER_ALIASES[canonical_name][int(rng.integers(0, len(TICKER_ALIASES[canonical_name])))]
        elif rng.random() < 0.35:
            stem = abbreviate_words(base, rng)
        elif rng.random() < 0.25:
            stem = drop_vowels(base, rng, aggressive=False)
        else:
            stem = base

        prefix = ""
        if rng.random() < 0.55:
            prefix = AGGREGATOR_PREFIXES[int(rng.integers(0, len(AGGREGATOR_PREFIXES)))]
        suffix = ""
        r = rng.random()
        if r < 0.45:
            suffix = " " + _random_receipt_hash(rng, 4, 11)
        elif r < 0.75:
            suffix = " " + _random_store_id(rng)
        elif city and state:
            suffix = f" {city[:6].upper()} {state.upper()}"

        raw = f"{prefix}{stem}{suffix}"
        raw = re.sub(r"\s+", " ", raw).strip()
        if rng.random() < 0.35:
            raw = raw[:22].strip()
        return raw

    # tier == "rawcleansed": hardest composite POS noise
    if canonical_name in TICKER_ALIASES and rng.random() < 0.65:
        stem = TICKER_ALIASES[canonical_name][int(rng.integers(0, len(TICKER_ALIASES[canonical_name])))]
    else:
        r = rng.random()
        if r < 0.40:
            stem = drop_vowels(base, rng, aggressive=True)
        elif r < 0.75:
            stem = abbreviate_words(base, rng)
        else:
            stem = drop_vowels(base, rng, aggressive=False)

    prefix = ""
    if rng.random() < 0.70:
        prefix = AGGREGATOR_PREFIXES[int(rng.integers(0, len(AGGREGATOR_PREFIXES)))]

    mid_tag = ""
    if rng.random() < 0.25:
        mid_tag = " * " + SUB_BRAND_TAGS[int(rng.integers(0, len(SUB_BRAND_TAGS)))]

    suffix = " " + _random_receipt_hash(rng, 4, 11)
    if rng.random() < 0.30:
        suffix = " " + _random_store_id(rng) + suffix

    raw = f"{prefix}{stem}{mid_tag}{suffix}"
    raw = re.sub(r"\s+", " ", raw).strip()
    # Apply ISO-8583 22-char truncation frequently on Rawcleansed
    if rng.random() < 0.50:
        raw = raw[:22].strip()
    return raw


def normalize_pos_text(raw_text: str) -> str:
    """Lightweight deterministic preprocessing (Step 1 of Figure 5 cascade)."""
    text = raw_text.upper().strip()
    text = re.sub(r"\s+", " ", text)
    return text
