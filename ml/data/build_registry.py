"""Canonical US Merchant Registry Builder.

Builds a realistic canonical merchant catalog mirroring the structure of
Ding et al. (JPMorgan Chase & Co., 2025):
  - Includes all 6 paper Figure 1 / Table 1 merchants with exact IDs & ZIPs.
  - Includes high-volume US national chains (for Rulebased split) and diverse
    local SMBs across authentic US ZIP codes.
  - Includes deliberate near-duplicate / sibling merchants in overlapping ZIPs
    so Jaccard hard-negative mining and ZIP-scoped retrieval are non-trivial.
  - Optionally ingests external merchant CSVs (e.g., Kaggle/HuggingFace).
"""

from __future__ import annotations

import argparse
import hashlib
from pathlib import Path
from typing import Optional

import numpy as np
import pandas as pd

PAPER_MERCHANTS: list[dict[str, str]] = [
    {
        "merchant_id": "JPMC000",
        "canonical_name": "Panera Bread",
        "zip_code": "19971",
        "category": "Food & Drink",
        "city": "Rehoboth Beach",
        "state": "DE",
        "is_chain": "true",
    },
    {
        "merchant_id": "JPMC001",
        "canonical_name": "Home Shopping Network",
        "zip_code": "12345",
        "category": "Retail & Shopping",
        "city": "St. Petersburg",
        "state": "FL",
        "is_chain": "true",
    },
    {
        "merchant_id": "JPMC002",
        "canonical_name": "Microsoft",
        "zip_code": "67890",
        "category": "Software & Cloud",
        "city": "Redmond",
        "state": "WA",
        "is_chain": "true",
    },
    {
        "merchant_id": "JPMC003",
        "canonical_name": "Southwest Air",
        "zip_code": "13579",
        "category": "Travel & Airlines",
        "city": "Dallas",
        "state": "TX",
        "is_chain": "true",
    },
    {
        "merchant_id": "JPMC004",
        "canonical_name": "Family Express",
        "zip_code": "24680",
        "category": "Gas & Convenience",
        "city": "Valparaiso",
        "state": "IN",
        "is_chain": "true",
    },
    {
        "merchant_id": "JPMC005",
        "canonical_name": "Google Ads",
        "zip_code": "98765",
        "category": "Business Services",
        "city": "Mountain View",
        "state": "CA",
        "is_chain": "true",
    },
]

# Extra confuser merchants in the paper ZIPs so retrieval & trie decoding are tested realistically
PAPER_ZIP_NEIGHBORS: list[dict[str, str]] = [
    {"merchant_id": "JPMC006", "canonical_name": "Panera Catering", "zip_code": "19971", "category": "Food & Drink", "city": "Rehoboth Beach", "state": "DE", "is_chain": "false"},
    {"merchant_id": "JPMC007", "canonical_name": "Rehoboth Bakery", "zip_code": "19971", "category": "Food & Drink", "city": "Rehoboth Beach", "state": "DE", "is_chain": "false"},
    {"merchant_id": "JPMC008", "canonical_name": "Home Goods Depot", "zip_code": "12345", "category": "Retail & Shopping", "city": "St. Petersburg", "state": "FL", "is_chain": "false"},
    {"merchant_id": "JPMC009", "canonical_name": "Home Shopping Outlet", "zip_code": "12345", "category": "Retail & Shopping", "city": "St. Petersburg", "state": "FL", "is_chain": "false"},
    {"merchant_id": "JPMC010", "canonical_name": "Microsoft Azure", "zip_code": "67890", "category": "Software & Cloud", "city": "Redmond", "state": "WA", "is_chain": "true"},
    {"merchant_id": "JPMC011", "canonical_name": "Micro Center", "zip_code": "67890", "category": "Retail & Shopping", "city": "Redmond", "state": "WA", "is_chain": "true"},
    {"merchant_id": "JPMC012", "canonical_name": "Southwest Cargo", "zip_code": "13579", "category": "Travel & Airlines", "city": "Dallas", "state": "TX", "is_chain": "false"},
    {"merchant_id": "JPMC013", "canonical_name": "Southern Air Charter", "zip_code": "13579", "category": "Travel & Airlines", "city": "Dallas", "state": "TX", "is_chain": "false"},
    {"merchant_id": "JPMC014", "canonical_name": "Family Dollar", "zip_code": "24680", "category": "Retail & Shopping", "city": "Valparaiso", "state": "IN", "is_chain": "true"},
    {"merchant_id": "JPMC015", "canonical_name": "Express Mart", "zip_code": "24680", "category": "Gas & Convenience", "city": "Valparaiso", "state": "IN", "is_chain": "false"},
    {"merchant_id": "JPMC016", "canonical_name": "Google Cloud", "zip_code": "98765", "category": "Software & Cloud", "city": "Mountain View", "state": "CA", "is_chain": "true"},
    {"merchant_id": "JPMC017", "canonical_name": "Google Play", "zip_code": "98765", "category": "Software & Cloud", "city": "Mountain View", "state": "CA", "is_chain": "true"},
    # Two extra preset merchants for ambiguous / hard lecture demos
    {"merchant_id": "JPMC018", "canonical_name": "Blue Bottle Coffee", "zip_code": "94107", "category": "Food & Drink", "city": "San Francisco", "state": "CA", "is_chain": "true"},
    {"merchant_id": "JPMC019", "canonical_name": "Blue Ribbon Bakery", "zip_code": "94107", "category": "Food & Drink", "city": "San Francisco", "state": "CA", "is_chain": "false"},
    {"merchant_id": "JPMC020", "canonical_name": "Trader Joes", "zip_code": "10003", "category": "Groceries", "city": "New York", "state": "NY", "is_chain": "true"},
    {"merchant_id": "JPMC021", "canonical_name": "Trade Coffee", "zip_code": "10003", "category": "Food & Drink", "city": "New York", "state": "NY", "is_chain": "false"},
    # Slide 3 In-Class Warm-Up Quiz merchants + lookalike confusers
    {"merchant_id": "QUIZ001", "canonical_name": "Walmart", "zip_code": "72716", "category": "Retail & Shopping", "city": "Bentonville", "state": "AR", "is_chain": "true"},
    {"merchant_id": "QUIZ001B", "canonical_name": "Weight Watchers", "zip_code": "72716", "category": "Health & Wellness", "city": "Bentonville", "state": "AR", "is_chain": "false"},
    {"merchant_id": "QUIZ001C", "canonical_name": "Williams Sonoma", "zip_code": "72716", "category": "Home Goods", "city": "Bentonville", "state": "AR", "is_chain": "false"},
    {"merchant_id": "QUIZ002", "canonical_name": "Bloomberg Terminal", "zip_code": "10022", "category": "Financial Data", "city": "New York", "state": "NY", "is_chain": "true"},
    {"merchant_id": "QUIZ002B", "canonical_name": "Google Pay", "zip_code": "10022", "category": "Payment Services", "city": "New York", "state": "NY", "is_chain": "false"},
    {"merchant_id": "QUIZ002C", "canonical_name": "Google Workspace", "zip_code": "10022", "category": "Software & Cloud", "city": "New York", "state": "NY", "is_chain": "false"},
    {"merchant_id": "QUIZ003", "canonical_name": "Netflix", "zip_code": "95032", "category": "Entertainment", "city": "Los Gatos", "state": "CA", "is_chain": "true"},
    {"merchant_id": "QUIZ003B", "canonical_name": "NFL Shop", "zip_code": "95032", "category": "Retail & Shopping", "city": "Los Gatos", "state": "CA", "is_chain": "false"},
    {"merchant_id": "QUIZ003C", "canonical_name": "Automated Banking Services", "zip_code": "95032", "category": "Financial Services", "city": "Los Gatos", "state": "CA", "is_chain": "false"},
    {"merchant_id": "QUIZ004", "canonical_name": "Southwest Vacations", "zip_code": "75235", "category": "Travel & Hospitality", "city": "Dallas", "state": "TX", "is_chain": "true"},
    {"merchant_id": "QUIZ004B", "canonical_name": "Southwest Airlines", "zip_code": "75235", "category": "Travel & Airlines", "city": "Dallas", "state": "TX", "is_chain": "false"},
    {"merchant_id": "QUIZ004C", "canonical_name": "Southwest Credit Services", "zip_code": "75235", "category": "Financial Services", "city": "Dallas", "state": "TX", "is_chain": "false"},
]

NATIONAL_CHAINS: list[tuple[str, str]] = [
    ("Starbucks Coffee", "Food & Drink"),
    ("Walmart Supercenter", "Retail & Shopping"),
    ("Target Store", "Retail & Shopping"),
    ("Amazon Marketplace", "Retail & Shopping"),
    ("Costco Wholesale", "Groceries"),
    ("Whole Foods Market", "Groceries"),
    ("Kroger Grocery", "Groceries"),
    ("Walgreens Pharmacy", "Health & Pharmacy"),
    ("CVS Pharmacy", "Health & Pharmacy"),
    ("Home Depot", "Home Improvement"),
    ("Lowes Home Improvement", "Home Improvement"),
    ("Best Buy Electronics", "Retail & Shopping"),
    ("Apple Store", "Software & Cloud"),
    ("Netflix Subscription", "Entertainment"),
    ("Spotify Premium", "Entertainment"),
    ("Uber Trip", "Travel & Transit"),
    ("Uber Eats", "Food & Drink"),
    ("Lyft Ride", "Travel & Transit"),
    ("DoorDash Delivery", "Food & Drink"),
    ("Chipotle Mexican Grill", "Food & Drink"),
    ("Chick Fil A", "Food & Drink"),
    ("McDonalds Restaurant", "Food & Drink"),
    ("Dunkin Donuts", "Food & Drink"),
    ("Subway Sandwiches", "Food & Drink"),
    ("Sweetgreen Salad", "Food & Drink"),
    ("Shake Shack", "Food & Drink"),
    ("Five Guys Burgers", "Food & Drink"),
    ("Delta Air Lines", "Travel & Airlines"),
    ("United Airlines", "Travel & Airlines"),
    ("American Airlines", "Travel & Airlines"),
    ("JetBlue Airways", "Travel & Airlines"),
    ("Marriott Hotels", "Travel & Lodging"),
    ("Hilton Hotels", "Travel & Lodging"),
    ("Hyatt Regency", "Travel & Lodging"),
    ("Airbnb Booking", "Travel & Lodging"),
    ("Shell Oil Station", "Gas & Convenience"),
    ("Chevron Gas Station", "Gas & Convenience"),
    ("ExxonMobil Fuel", "Gas & Convenience"),
    ("BP Gas Station", "Gas & Convenience"),
    ("Wawa Food Market", "Gas & Convenience"),
    ("Seven Eleven", "Gas & Convenience"),
    ("Sheetz Convenience", "Gas & Convenience"),
    ("AT&T Wireless", "Telecom & Utilities"),
    ("Verizon Wireless", "Telecom & Utilities"),
    ("T-Mobile Wireless", "Telecom & Utilities"),
    ("Comcast Xfinity", "Telecom & Utilities"),
    ("Adobe Creative Cloud", "Software & Cloud"),
    ("OpenAI ChatGPT", "Software & Cloud"),
    ("GitHub Copilot", "Software & Cloud"),
    ("Slack Technologies", "Software & Cloud"),
    ("Zoom Video Comm", "Software & Cloud"),
    ("Dropbox Storage", "Software & Cloud"),
    ("Nordstrom Department", "Retail & Shopping"),
    ("Macys Department", "Retail & Shopping"),
    ("Nike Factory Store", "Retail & Shopping"),
    ("Lululemon Athletica", "Retail & Shopping"),
    ("Sephora Cosmetics", "Retail & Shopping"),
    ("IKEA Home Furnishings", "Home Improvement"),
    ("Publix Super Markets", "Groceries"),
    ("Safeway Grocery", "Groceries"),
    ("Aldi Food Market", "Groceries"),
    ("Wegmans Food Markets", "Groceries"),
    ("Equinox Fitness", "Health & Fitness"),
    ("Planet Fitness", "Health & Fitness"),
    ("Peloton Interactive", "Health & Fitness"),
    ("AMC Theatres", "Entertainment"),
    ("Regal Cinemas", "Entertainment"),
    ("Ticketmaster Events", "Entertainment"),
    ("FedEx Office", "Business Services"),
    ("UPS Store", "Business Services"),
    ("USPS Post Office", "Business Services"),
    ("Staples Office Supply", "Business Services"),
    ("Office Depot", "Business Services"),
    ("AutoZone Auto Parts", "Automotive"),
    ("OReilly Auto Parts", "Automotive"),
    ("Jiffy Lube Service", "Automotive"),
    ("Hertz Car Rental", "Travel & Transit"),
    ("Enterprise Rent A Car", "Travel & Transit"),
    ("Avis Car Rental", "Travel & Transit"),
    ("Chewy Pet Supplies", "Retail & Shopping"),
    ("PetSmart Store", "Retail & Shopping"),
    ("Petco Animal Supplies", "Retail & Shopping"),
    ("Barnes and Noble", "Retail & Shopping"),
    ("REI Co-op Outdoor", "Retail & Shopping"),
    ("Dicks Sporting Goods", "Retail & Shopping"),
    ("Ulta Beauty", "Retail & Shopping"),
    ("TJ Maxx Store", "Retail & Shopping"),
    ("Marshalls Store", "Retail & Shopping"),
    ("Dollar General", "Retail & Shopping"),
    ("Dollar Tree", "Retail & Shopping"),
    ("Rite Aid Pharmacy", "Health & Pharmacy"),
    ("Quest Diagnostics", "Health & Pharmacy"),
    ("LabCorp Medical", "Health & Pharmacy"),
    ("One Medical Clinic", "Health & Pharmacy"),
    ("State Farm Insurance", "Financial Services"),
    ("GEICO Insurance", "Financial Services"),
    ("Progressive Insurance", "Financial Services"),
    ("TurboTax Intuit", "Financial Services"),
    ("QuickBooks Online", "Business Services"),
    ("Shopify Payments", "Business Services"),
]

# US Metro regions with realistic ZIP code prefixes
US_REGIONS: list[tuple[str, str, int, int]] = [
    ("New York", "NY", 10001, 10292),
    ("Brooklyn", "NY", 11201, 11256),
    ("Boston", "MA", 2108, 2298),
    ("Philadelphia", "PA", 19102, 19197),
    ("Washington", "DC", 20001, 20099),
    ("Atlanta", "GA", 30301, 30399),
    ("Miami", "FL", 33101, 33199),
    ("Orlando", "FL", 32801, 32899),
    ("Charlotte", "NC", 28201, 28299),
    ("Chicago", "IL", 60601, 60699),
    ("Detroit", "MI", 48201, 48288),
    ("Minneapolis", "MN", 55401, 55488),
    ("Dallas", "TX", 75201, 75299),
    ("Houston", "TX", 77001, 77099),
    ("Austin", "TX", 78701, 78799),
    ("Denver", "CO", 80201, 80299),
    ("Phoenix", "AZ", 85001, 85099),
    ("Seattle", "WA", 98101, 98199),
    ("Portland", "OR", 97201, 97299),
    ("San Francisco", "CA", 94102, 94188),
    ("Palo Alto", "CA", 94301, 94309),
    ("Los Angeles", "CA", 90001, 90099),
    ("San Diego", "CA", 92101, 92199),
    ("Wilmington", "DE", 19801, 19899),
    ("Columbus", "OH", 43201, 43299),
    ("Nashville", "TN", 37201, 37250),
    ("Indianapolis", "IN", 46201, 46298),
    ("Las Vegas", "NV", 89101, 89199),
    ("Salt Lake City", "UT", 84101, 84199),
    ("Raleigh", "NC", 27601, 27699),
]

LOCAL_ADJECTIVES = [
    "Blue", "Golden", "Silver", "Oak", "Maple", "Cedar", "Pine", "Harbor",
    "Bay", "Valley", "Summit", "River", "Lake", "Metro", "Central", "North",
    "South", "East", "West", "Main Street", "Parkside", "Downtown", "Uptown",
    "Heritage", "Liberty", "Crown", "Royal", "Pacific", "Atlantic", "Sunrise",
    "Sunset", "Green", "Red", "Iron", "Stone", "Crystal", "Bright", "Prime",
    "Apex", "Classic", "Modern", "Urban", "Artisan", "Village", "Corner",
    "Bayside", "Highland", "Midtown", "Riverside", "Hilltop", "Beacon", "Union",
    "Franklin", "Madison", "Lincoln", "Jefferson", "Hudson", "Fulton", "Mercer",
]

LOCAL_NOUNS_BY_CAT: dict[str, list[str]] = {
    "Food & Drink": [
        "Coffee", "Roasters", "Bakery", "Bistro", "Cafe", "Kitchen", "Grill",
        "Taqueria", "Pizzeria", "Noodle House", "Sushi Bar", "Deli", "Diner",
        "Brewery", "Tavern", "Steakhouse", "Bagels", "Creamery", "Tea House",
    ],
    "Retail & Shopping": [
        "Boutique", "Outfitters", "Goods", "Books", "Jewelers", "Florist",
        "Apparel", "Supply", "Emporium", "Gallery", "Hardware", "Optics",
        "Bike Shop", "Records", "Gifts", "Market",
    ],
    "Health & Pharmacy": [
        "Dental", "Chiropractic", "Optometry", "Clinic", "Wellness", "Pharmacy",
        "Physical Therapy", "Dermatology", "Pediatrics", "Urgent Care", "Apothecary",
    ],
    "Business Services": [
        "Consulting", "Accounting", "Law Group", "Printing", "Logistics",
        "Staffing", "Solutions", "Media", "Design Studio", "Partners", "Advisory",
    ],
    "Automotive": [
        "Auto Repair", "Motors", "Tire Center", "Car Wash", "Collision",
        "Garage", "Detailers", "Service Center", "Transmission", "Imports",
    ],
    "Home Improvement": [
        "Plumbing", "Electric", "Landscaping", "Roofing", "Flooring",
        "Painting", "Builders", "Remodeling", "HVAC", "Interiors", "Nursery",
    ],
    "Health & Fitness": [
        "Yoga Studio", "Pilates", "CrossFit", "Gym", "Athletic Club",
        "Boxing", "Cycling", "Spa", "Massage", "Barbershop", "Salon",
    ],
    "Groceries": [
        "Grocers", "Fresh Market", "Produce", "Butcher Shop", "Seafood",
        "Organic Market", "Food Coop", "Farmstand", "Provisions",
    ],
}


def _generate_zip_pool(n_zips: int, rng: np.random.Generator) -> list[tuple[str, str, str]]:
    """Generate a deterministic pool of authentic US (zip_code, city, state) tuples."""
    pool: list[tuple[str, str, str]] = []
    seen: set[str] = set()
    # Always include paper ZIPs
    for m in PAPER_MERCHANTS + PAPER_ZIP_NEIGHBORS:
        z = m["zip_code"]
        if z not in seen:
            seen.add(z)
            pool.append((z, m["city"], m["state"]))

    # Sample across all 30 metro regions
    all_candidates: list[tuple[str, str, str]] = []
    for city, state, lo, hi in US_REGIONS:
        for z_int in range(lo, hi + 1):
            z_str = f"{z_int:05d}"
            if z_str not in seen:
                all_candidates.append((z_str, city, state))

    rng.shuffle(all_candidates)
    needed = max(0, n_zips - len(pool))
    pool.extend(all_candidates[:needed])
    # If full mode needs even more ZIPs than the metro ranges, synthesize valid 5-digit ZIPs
    idx = 0
    while len(pool) < n_zips:
        z_int = int(rng.integers(1001, 99950))
        z_str = f"{z_int:05d}"
        if z_str not in seen:
            seen.add(z_str)
            city, state, _, _ = US_REGIONS[idx % len(US_REGIONS)]
            pool.append((z_str, city, state))
            idx += 1
    return pool


def build_merchant_registry(
    num_merchants: int = 5000,
    num_zips: int = 1200,
    seed: int = 42,
    external_csv: Optional[str] = None,
    difficulty: str = "easy",
) -> pd.DataFrame:
    """Build the canonical US merchant registry DataFrame.

    `difficulty="realistic"` adds many more same-ZIP lookalike SMBs that share a stem
    (e.g. "Harbor Coffee" / "Harbor Cafe" / "Harbor Kitchen") so that heavily truncated POS
    strings are genuinely ambiguous. `"easy"` is the original generator (bit-exact).

    Columns: merchant_id, canonical_name, zip_code, category, city, state, is_chain
    """
    rng = np.random.default_rng(seed)
    zip_pool = _generate_zip_pool(num_zips, rng)
    realistic = difficulty == "realistic"
    rng_x = np.random.default_rng(seed + 7919)  # isolated stream: easy path never touches it
    sib_p = 0.45 if realistic else 0.12

    records: list[dict[str, str]] = []
    records.extend(PAPER_MERCHANTS)
    records.extend(PAPER_ZIP_NEIGHBORS)

    next_id = len(records)

    # Optional external CSV ingestion (Kaggle / HuggingFace)
    if external_csv is not None:
        ext_path = Path(external_csv)
        if ext_path.exists():
            ext_df = pd.read_csv(ext_path)
            name_col = next(
                (c for c in ext_df.columns if c.lower() in {"canonical_name", "merchant_name", "merchant", "name"}),
                ext_df.columns[0],
            )
            cat_col = next((c for c in ext_df.columns if "cat" in c.lower()), None)
            zip_col = next((c for c in ext_df.columns if "zip" in c.lower()), None)
            for _, row in ext_df.iterrows():
                if len(records) >= num_merchants:
                    break
                name = str(row[name_col]).strip()
                if not name or name.lower() == "nan":
                    continue
                z, city, state = zip_pool[int(rng.integers(0, len(zip_pool)))]
                if zip_col is not None and pd.notna(row[zip_col]):
                    z_raw = "".join(ch for ch in str(row[zip_col]) if ch.isdigit())
                    if len(z_raw) >= 5:
                        z = z_raw[:5]
                cat = str(row[cat_col]) if cat_col and pd.notna(row[cat_col]) else "Retail & Shopping"
                records.append(
                    {
                        "merchant_id": f"JPMC{next_id:06d}",
                        "canonical_name": name[:48],
                        "zip_code": z,
                        "category": cat,
                        "city": city,
                        "state": state,
                        "is_chain": "false",
                    }
                )
                next_id += 1

    # Add national chains distributed across multiple ZIPs (~12% of catalog)
    n_chain_entries = min(max(len(NATIONAL_CHAINS) * 3, int(num_merchants * 0.12)), num_merchants - len(records))
    seen_name_zip: set[tuple[str, str]] = {(r["canonical_name"], r["zip_code"]) for r in records}

    for i in range(n_chain_entries):
        chain_name, category = NATIONAL_CHAINS[i % len(NATIONAL_CHAINS)]
        z, city, state = zip_pool[int(rng.integers(0, len(zip_pool)))]
        if (chain_name, z) in seen_name_zip:
            continue
        seen_name_zip.add((chain_name, z))
        records.append(
            {
                "merchant_id": f"JPMC{next_id:06d}",
                "canonical_name": chain_name,
                "zip_code": z,
                "category": category,
                "city": city,
                "state": state,
                "is_chain": "true",
            }
        )
        next_id += 1

    # Fill remainder with diverse local SMBs + deliberate near-neighbor variants
    categories = list(LOCAL_NOUNS_BY_CAT.keys())
    suffixes = ["", "", "", "", " Co", " LLC", " Express", " Plus", " Studio", " Group", " Corner"]
    second_words = [
        "Ridge", "Creek", "View", "Point", "Square", "Place", "House", "Works",
        "Craft", "Table", "Leaf", "Bean", "Stone", "Coast", "Field", "Grove",
    ]

    while len(records) < num_merchants:
        cat = categories[int(rng.integers(0, len(categories)))]
        nouns = LOCAL_NOUNS_BY_CAT[cat]
        adj = LOCAL_ADJECTIVES[int(rng.integers(0, len(LOCAL_ADJECTIVES)))]
        noun = nouns[int(rng.integers(0, len(nouns)))]
        z, city, state = zip_pool[int(rng.integers(0, len(zip_pool)))]

        if rng.random() < 0.35:
            mid = second_words[int(rng.integers(0, len(second_words)))]
            name = f"{adj} {mid} {noun}"
        else:
            suf = suffixes[int(rng.integers(0, len(suffixes)))]
            name = f"{adj} {noun}{suf}"

        if (name, z) in seen_name_zip:
            # Disambiguate with city or numeric token to guarantee uniqueness per ZIP
            name = f"{city} {adj} {noun}"
            if (name, z) in seen_name_zip:
                continue

        seen_name_zip.add((name, z))
        records.append(
            {
                "merchant_id": f"JPMC{next_id:06d}",
                "canonical_name": name,
                "zip_code": z,
                "category": cat,
                "city": city,
                "state": state,
                "is_chain": "false",
            }
        )
        next_id += 1

        # 12% of the time, also add a near-duplicate sibling in the same or nearby ZIP
        # to enrich Jaccard hard negatives (0.75 < J < 1.0)
        if len(records) < num_merchants and rng.random() < sib_p:
            alt_noun = nouns[int(rng.integers(0, len(nouns)))]
            sib_name = f"{adj} {alt_noun}" if alt_noun != noun else f"{adj} {noun} Grill"
            if (sib_name, z) not in seen_name_zip:
                seen_name_zip.add((sib_name, z))
                records.append(
                    {
                        "merchant_id": f"JPMC{next_id:06d}",
                        "canonical_name": sib_name,
                        "zip_code": z,
                        "category": cat,
                        "city": city,
                        "state": state,
                        "is_chain": "false",
                    }
                )
                next_id += 1

        # Realistic: extra same-ZIP stem-sharing lookalikes ("Southwest Air/Vacations/Credit Services")
        if realistic:
            n_extra = int(rng_x.choice([0, 1, 2], p=[0.40, 0.35, 0.25]))
            for _ in range(n_extra):
                if len(records) >= num_merchants:
                    break
                alt_cat = cat if rng_x.random() < 0.6 else categories[int(rng_x.integers(0, len(categories)))]
                alt_nouns = LOCAL_NOUNS_BY_CAT[alt_cat]
                alt_noun = alt_nouns[int(rng_x.integers(0, len(alt_nouns)))]
                tail = second_words[int(rng_x.integers(0, len(second_words)))] if rng_x.random() < 0.3 else ""
                lk_name = " ".join(x for x in (adj, tail, alt_noun) if x)
                if lk_name == name or (lk_name, z) in seen_name_zip:
                    continue
                seen_name_zip.add((lk_name, z))
                records.append(
                    {
                        "merchant_id": f"JPMC{next_id:06d}",
                        "canonical_name": lk_name,
                        "zip_code": z,
                        "category": alt_cat,
                        "city": city,
                        "state": state,
                        "is_chain": "false",
                    }
                )
                next_id += 1

    df = pd.DataFrame(records[:num_merchants])
    return df


def save_registry(df: pd.DataFrame, output_path: Path) -> Path:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    df.to_parquet(output_path, index=False)
    return output_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Build canonical US merchant registry.")
    parser.add_argument("--mode", choices=["lecture", "full"], default="lecture")
    parser.add_argument("--num-merchants", type=int, default=None)
    parser.add_argument("--num-zips", type=int, default=None)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--external-csv", type=str, default=None)
    parser.add_argument("--output", type=str, default="artifacts/data/merchant_registry.parquet")
    parser.add_argument("--difficulty", choices=["easy", "realistic"], default="realistic")
    args = parser.parse_args()

    n_merch = args.num_merchants or (5000 if args.mode == "lecture" else 100000)
    n_zips = args.num_zips or (1200 if args.mode == "lecture" else 10000)

    df = build_merchant_registry(
        num_merchants=n_merch,
        num_zips=n_zips,
        seed=args.seed,
        external_csv=args.external_csv,
        difficulty=args.difficulty,
    )
    out = save_registry(df, Path(args.output))
    digest = hashlib.sha256(out.read_bytes()).hexdigest()[:12]
    print(f"Built registry: {len(df):,} merchants across {df['zip_code'].nunique():,} ZIPs -> {out} (sha256={digest})")


if __name__ == "__main__":
    main()
