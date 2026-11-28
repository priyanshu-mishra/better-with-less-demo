import { glyph } from '../grid';

export const writer = glyph('writer', 'a pen nib', [
  'M6 11 L2 7 V6 A3 3 0 0 1 5 3 V1 H7 V3 A3 3 0 0 1 10 6 V7 Z',
  'M6 11 V8',
  { d: 'M6 6 h0', dot: true },
]);

export const translator = glyph('translator', 'two opposed arrows on one axis', [
  'M1 4 H11', 'M8 1 L11 4 L8 7',
  'M11 8 H1', 'M4 5 L1 8 L4 11',
]);

export const matcher = glyph('matcher', 'target rings with a dot', [
  'M1 6 A5 5 0 1 1 11 6 A5 5 0 1 1 1 6',
  'M3 6 A3 3 0 1 1 9 6 A3 3 0 1 1 3 6',
  { d: 'M5 6 A1 1 0 1 1 7 6 A1 1 0 1 1 5 6', fill: true },
]);

export const llm = glyph('llm', 'a three by three block of modules, the large generalist', [
  'M1 1 H3 V3 H1 Z', 'M5 1 H7 V3 H5 Z', 'M9 1 H11 V3 H9 Z',
  'M1 5 H3 V7 H1 Z', { d: 'M5 5 H7 V7 H5 Z', fill: true }, 'M9 5 H11 V7 H9 Z',
  'M1 9 H3 V11 H1 Z', 'M5 9 H7 V11 H5 Z', 'M9 9 H11 V11 H9 Z',
]);

export const rules = glyph('rules', 'a straightedge with tick marks', [
  'M1 4 H11 V8 H1 Z',
  'M3 4 V6', 'M5 4 V6', 'M7 4 V6', 'M9 4 V6',
]);

export const esd = glyph('esd', 'calipers measuring a gap', [
  { d: 'M5 2 A1 1 0 1 1 7 2 A1 1 0 1 1 5 2', dot: false },
  'M6 3 L3 6 V8 L5 10',
  'M6 3 L9 6 V8 L7 10',
]);

export const rerank = glyph('rerank', 'a funnel', [
  'M1 2 H11 L7 6 V10 H5 V6 Z',
]);

export const check = glyph('check', 'a check mark', [
  'M1 7 L4 10 L11 3',
]);

export const cross = glyph('cross', 'a cross', [
  'M2 2 L10 10',
  'M10 2 L2 10',
]);

export const arrow = glyph('arrow', 'a right arrow', [
  'M1 6 H11',
  'M8 3 L11 6 L8 9',
]);
