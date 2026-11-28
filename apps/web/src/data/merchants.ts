import { getLoaded } from './load';

/** Merchant to pictogram. Glyph names are the §1.6 names from design/pictograms; anything unmapped is `storefront`. */
const RULES: Array<[RegExp, string]> = [
  [/blue ?bottle/, 'coffee'],
  [/panera/, 'food'],
  [/trader ?joe/, 'grocery'],
  [/walmart|^wmt/, 'retail'],
  [/home ?shopping|^hsn/, 'tv-shopping'],
  [/microsoft|^msft/, 'software'],
  [/google ?ads?/, 'advertising'],
  [/google ?pay|southwest ?credit|automated ?banking/, 'payments'],
  [/southwest ?vacation|airbnb/, 'vacation'],
  [/southwest ?air|^swa$/, 'airline'],
  [/family ?express/, 'fuel'],
  [/netflix/, 'streaming'],
  [/bloomberg/, 'terminal'],
  [/nfl ?shop/, 'sport-shop'],
];

export const FALLBACK_GLYPH = 'storefront';

const clean = (s: string) => s.toLowerCase().replace(/['’.]/g, '').trim();

/** Merchant display name from a catalogue id, learned from the loaded presets. */
function nameForId(id: string): string | undefined {
  const t = getLoaded()?.traces;
  if (!t) return undefined;
  for (const p of t.presets) {
    if (p.ground_truth_id === id) return p.ground_truth_name;
    for (const m of p.models) if (m.matched_merchant_id === id && m.matched_merchant_name) return m.matched_merchant_name;
  }
  return undefined;
}

/** Pictogram name for a merchant, by display name or catalogue id. Never throws. */
export function merchantGlyph(nameOrId: string | null | undefined): string {
  if (!nameOrId) return FALLBACK_GLYPH;
  const direct = clean(nameOrId);
  for (const [re, glyph] of RULES) if (re.test(direct)) return glyph;
  const byId = nameForId(nameOrId);
  if (byId) {
    const n = clean(byId);
    for (const [re, glyph] of RULES) if (re.test(n)) return glyph;
  }
  return FALLBACK_GLYPH;
}
