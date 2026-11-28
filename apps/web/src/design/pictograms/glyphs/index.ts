import type { GlyphDef } from '../grid';
import * as merchants from './merchants';
import * as concepts from './concepts';
import * as models from './models';

const all: GlyphDef[] = [
  ...Object.values(merchants).filter((g): g is GlyphDef => typeof g === 'object' && 'paths' in g),
  ...Object.values(concepts).filter((g): g is GlyphDef => typeof g === 'object' && 'paths' in g),
  ...Object.values(models).filter((g): g is GlyphDef => typeof g === 'object' && 'paths' in g),
];

export const GLYPHS: Record<string, GlyphDef> = Object.fromEntries(all.map((g) => [g.name, g]));
export type PictogramName =
  | 'coffee' | 'food' | 'grocery' | 'retail' | 'tv-shopping' | 'software' | 'advertising' | 'payments'
  | 'airline' | 'vacation' | 'fuel' | 'streaming' | 'terminal' | 'sport-shop' | 'storefront'
  | 'receipt' | 'pos' | 'catalogue' | 'zip' | 'clock' | 'chip' | 'gate' | 'balance' | 'notebook'
  | 'gpu' | 'paper' | 'flask' | 'noise' | 'eye' | 'map' | 'lock'
  | 'writer' | 'translator' | 'matcher' | 'llm' | 'rules' | 'esd' | 'rerank' | 'check' | 'cross' | 'arrow';

export const GLYPH_GROUPS = {
  merchants: Object.values(merchants).filter((g): g is GlyphDef => typeof g === 'object' && 'paths' in g),
  concepts: Object.values(concepts).filter((g): g is GlyphDef => typeof g === 'object' && 'paths' in g),
  models: Object.values(models).filter((g): g is GlyphDef => typeof g === 'object' && 'paths' in g),
};
