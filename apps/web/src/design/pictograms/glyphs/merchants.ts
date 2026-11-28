import { glyph, dot } from '../grid';

/** Merchant pictograms. Module coordinates, 12 x 12. */

export const coffee = glyph('coffee', 'a cup on a saucer with two wisps of steam', [
  'M5 1 V3',
  'M7 1 V3',
  'M2 5 V8 A1 1 0 0 0 3 9 H7 A1 1 0 0 0 8 8 V5 Z',
  'M8 6 H10 V8 H8',
  'M1 11 H9',
]);

export const food = glyph('food', 'a bowl of soup with a spoon and steam', [
  'M1 6 H11 A5 5 0 0 1 1 6',
  'M5 11 H7',
  'M7 5 L10 2',
  'M3 1 V3',
  'M5 1 V3',
]);

export const grocery = glyph('grocery', 'a basket with a handle', [
  'M3 5 A3 3 0 0 1 9 5',
  'M1 5 H11',
  'M2 5 V10 A1 1 0 0 0 3 11 H9 A1 1 0 0 0 10 10 V5',
  'M5 7 V9',
  'M7 7 V9',
]);

export const retail = glyph('retail', 'a shopping bag whose handle strings run down into the bag', [
  'M4 6 V2 H8 V6',
  'M2 4 H10 V11 H2 Z',
]);

export const tvShopping = glyph('tv-shopping', 'a screen showing a shopping bag', [
  'M1 1 H11 V10 H1 Z',
  'M4 11 H8',
  { d: 'M4 5 H8 V8 H4 Z', fill: true },
  'M5 5 L6 4 L7 5',
]);

export const software = glyph('software', 'a window frame with angle brackets', [
  'M1 1 H11 V11 H1 Z',
  'M1 3 H11',
  'M5 5 L3 7 L5 9',
  'M7 5 L9 7 L7 9',
]);

export const advertising = glyph('advertising', 'a billboard on two posts', [
  'M1 1 H11 V7 H1 Z',
  'M4 7 V11',
  'M8 7 V11',
  'M3 3 H9',
  'M3 5 H6',
]);

export const payments = glyph('payments', 'a payment card with a stripe and a chip', [
  'M1 2 H11 V10 H1 Z',
  'M1 5 H11',
  { d: 'M3 7 H5 V8 H3 Z', fill: true },
]);

export const airline = glyph('airline', 'an aircraft seen from above, banking at forty-five degrees', [
  'M2 10 L10 2',
  'M7 5 H3',
  'M7 5 V9',
  'M4 8 H2',
  'M4 8 V10',
]);

export const vacation = glyph('vacation', 'a suitcase with a sun above it', [
  'M4 4 V2 H6 V4',
  'M1 4 H9 V10 H1 Z',
  'M3 6 V8',
  'M7 6 V8',
  'M3 10 V11',
  'M7 10 V11',
  { d: 'M10 2 h0', dot: true },
]);

export const fuel = glyph('fuel', 'a fuel pump with a hose', [
  'M2 11 V2 H8 V11',
  'M1 11 H9',
  { d: 'M4 4 H6 V5 H4 Z', fill: true },
  'M8 6 H10 V9',
]);

export const streaming = glyph('streaming', 'a screen with a play triangle', [
  'M1 1 H11 V9 H1 Z',
  { d: 'M5 3 V7 L7 5 Z', fill: true },
  'M6 9 V11',
  'M4 11 H8',
]);

export const terminal = glyph('terminal', 'a monitor with a rising chart line above a keyboard bar', [
  'M1 1 H11 V8 H1 Z',
  'M3 6 L5 4 L6 5 L8 3',
  'M2 11 H10',
]);

export const sportShop = glyph('sport-shop', 'a pennant on a pole', [
  'M2 1 V11',
  { d: 'M2 2 H10 L7 5 H2 Z', fill: true },
]);

export const storefront = glyph('storefront', 'a shop front with an awning over a door', [
  { d: 'M3 1 H9 L11 3 V4 H1 V3 Z', fill: true },
  'M2 4 V11 H10 V4',
  'M5 11 V7 H7 V11',
]);

export const MERCHANT_GLYPHS = [
  coffee, food, grocery, retail, tvShopping, software, advertising, payments, airline, vacation, fuel, streaming, terminal, sportShop, storefront,
];
export { dot };
