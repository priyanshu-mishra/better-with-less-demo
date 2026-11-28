import { glyph, dot } from '../grid';

export const receipt = glyph('receipt', 'a receipt slip with a torn edge and three lines', [
  'M2 1 H10 V9 L8 11 L6 9 L4 11 L2 9 Z',
  'M4 3 H8',
  'M4 5 H8',
  'M4 7 H6',
]);

export const pos = glyph('pos', 'a card reader with a card in its slot', [
  'M4 4 V1 H8 V4',
  'M2 4 H10 V11 H2 Z',
  'M4 6 H8',
  dot(4, 8), dot(6, 8), dot(8, 8),
]);

export const catalogue = glyph('catalogue', 'a drawer of stacked index cards', [
  'M4 5 V3 H10 V7',
  'M2 7 V5 H8 V7',
  'M1 7 H11 V11 H1 Z',
  'M5 9 H7',
]);

export const zip = glyph('zip', 'a map pin', [
  'M3 5 A3 3 0 0 1 9 5 V7 L6 10 L3 7 Z',
  dot(6, 5),
]);

export const clock = glyph('clock', 'a clock face with one hand at forty-five degrees', [
  'M1 6 A5 5 0 1 1 11 6 A5 5 0 1 1 1 6',
  'M6 6 L9 3',
]);

export const chip = glyph('chip', 'a chip with pins and a die', [
  'M3 3 H9 V9 H3 Z',
  { d: 'M5 5 H7 V7 H5 Z', fill: true },
  'M5 1 V3', 'M7 1 V3',
  'M5 9 V11', 'M7 9 V11',
  'M1 5 H3', 'M1 7 H3',
  'M9 5 H11', 'M9 7 H11',
]);

export const gate = glyph('gate', 'a field gate between two posts, braced across', [
  'M2 3 H10 V9 H2 Z',
  'M4 9 L10 3',
  'M2 3 V1',
  'M10 3 V1',
  'M2 9 V11',
  'M10 9 V11',
]);

export const balance = glyph('balance', 'a beam balance with two pans', [
  'M3 2 H9',
  'M6 2 V10',
  'M3 10 H9',
  'M1 4 L3 2 L5 4 A2 2 0 0 1 1 4',
  'M7 4 L9 2 L11 4 A2 2 0 0 1 7 4',
]);

export const notebook = glyph('notebook', 'a notebook with a spiral binding and a code cell', [
  'M3 1 H11 V11 H3 Z',
  'M1 3 H3', 'M1 6 H3', 'M1 9 H3',
  'M6 4 H5 V8 H6',
  'M8 4 H9 V8 H8',
]);

export const gpu = glyph('gpu', 'a graphics card with a fan and edge connector', [
  'M1 1 H11 V9 H1 Z',
  'M4 5 A2 2 0 1 1 8 5 A2 2 0 1 1 4 5',
  'M3 9 V11', 'M5 9 V11', 'M7 9 V11', 'M9 9 V11',
]);

export const paper = glyph('paper', 'a page with a folded corner and lines of text', [
  'M2 1 H8 L10 3 V11 H2 Z',
  'M8 1 V3 H10',
  'M4 5 H8',
  'M4 7 H8',
  'M4 9 H6',
]);

export const flask = glyph('flask', 'a conical flask with a liquid line', [
  'M4 1 H8',
  'M5 1 V4 L2 7 V10 A1 1 0 0 0 3 11 H9 A1 1 0 0 0 10 10 V7 L7 4 V1',
  { d: 'M2 8 H10 V10 A1 1 0 0 1 9 11 H3 A1 1 0 0 1 2 10 Z', fill: true },
  dot(6, 6),
]);

export const noise = glyph('noise', 'a jagged line above a straight line', [
  'M1 5 L3 3 L5 5 L7 3 L9 5 L11 3',
  'M1 9 H11',
]);

export const eye = glyph('eye', 'an eye', [
  'M1 6 L4 3 H8 L11 6 L8 9 H4 Z',
  { d: 'M5 6 A1 1 0 1 1 7 6 A1 1 0 1 1 5 6', fill: true },
]);

export const map = glyph('map', 'scattered points with one ringed', [
  'M4 7 A3 3 0 1 1 10 7 A3 3 0 1 1 4 7',
  dot(7, 7), dot(2, 3), dot(5, 2),
]);

export const lock = glyph('lock', 'a padlock', [
  'M4 5 V3 A2 2 0 0 1 8 3 V5',
  'M2 5 H10 V11 H2 Z',
  'M6 7 V9',
]);
