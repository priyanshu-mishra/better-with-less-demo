export type Ground = 'paper' | 'sage' | 'blue' | 'cyan';

export interface ActInfo {
  n: 0 | 1 | 2 | 3 | 4 | 5;
  name: string;
  /** act pictogram (design/pictograms) */
  glyph: string;
  /** the field colour of the act ground */
  ground: Ground;
}

export const ACTS: ActInfo[] = [
  { n: 0, name: 'open', glyph: 'receipt', ground: 'paper' },
  { n: 1, name: 'the paper', glyph: 'paper', ground: 'paper' },
  { n: 2, name: 'our replication', glyph: 'chip', ground: 'sage' },
  { n: 3, name: 'specialist vs generalist', glyph: 'balance', ground: 'blue' },
  { n: 4, name: 'beyond the paper', glyph: 'flask', ground: 'cyan' },
  { n: 5, name: 'reproduce it', glyph: 'notebook', ground: 'paper' },
];

export const groundOfAct = (act: number): Ground => ACTS[act]?.ground ?? 'paper';
