import type { ProductSpecs } from '@shop/contracts';

export type KeycapProfile = Extract<
  ProductSpecs,
  { kind: 'keycap-set' }
>['profile'];

/** How high a key of a row is, and how much its top leans. */
interface Row {
  height: number;
  lean: number;
}
/** From the function row down to the space bar. */
type Rows = [Row, Row, Row, Row, Row, Row];

interface Profile {
  rows: Rows;
  /** The top of a key that is one unit wide. */
  top: { width: number; depth: number; back: number; corner: number };
  dish: number;
  round?: boolean;
  edge: number;
}

const rows = (...all: [height: number, lean: number][]) =>
  all.map(([height, lean]) => ({ height, lean })) as Rows;

/** In millimetres and degrees. */
export const profiles: Record<KeycapProfile, Profile> = {
  cherry: {
    rows: rows([9.6, 7], [9.6, 7], [8.3, 5], [7.7, -1], [8.2, -7], [8.2, -7]),
    top: { width: 12.2, depth: 14.2, back: 1.2, corner: 2 },
    ...{ dish: 0.75, edge: 0.55 },
  },
  oem: {
    rows: rows([11.4, 8], [11.4, 8], [9.9, 5], [9.4, -1], [9.8, -6], [9.8, -6]),
    top: { width: 12.4, depth: 14.2, back: 1, corner: 2 },
    ...{ dish: 0.8, edge: 0.5 },
  },
  // As tall as OEM, with round tops.
  osa: {
    rows: rows([11.5, 8], [11.5, 8], [10, 5], [9.2, 0], [9.6, -6], [9.6, -4]),
    top: { width: 12.8, depth: 13.6, back: 0.6, corner: 3.4 },
    ...{ dish: 0.9, round: true, edge: 0.8 },
  },
  ksa: {
    rows: rows([15.6, 13], [15.6, 13], [13, 7], [12, 0], [12.6, -8], [11.8, 0]),
    top: { width: 12.4, depth: 12.8, back: 0.2, corner: 3.4 },
    ...{ dish: 1, round: true, edge: 0.8 },
  },
  // GMK publishes no heights. Taken from photos, next to Cherry keycaps.
  mtnu: {
    rows: rows(
      [12.4, 9],
      [12.4, 9],
      [10.8, 5],
      [10, 0],
      [10.6, -7],
      [10.6, -5],
    ),
    top: { width: 12.6, depth: 13.2, back: 0.6, corner: 2.6 },
    ...{ dish: 1.15, round: true, edge: 0.6 },
  },
  sa: {
    rows: rows(
      [14.6, 12],
      [14.6, 12],
      [12.9, 6],
      [12.4, 0],
      [13.2, -7],
      [12.6, 0],
    ),
    top: { width: 12.6, depth: 12.8, back: 0, corner: 3 },
    ...{ dish: 1, round: true, edge: 0.7 },
  },
  xda: {
    rows: rows([9.1, 0], [9.1, 0], [9.1, 0], [9.1, 0], [9.1, 0], [9.1, 0]),
    top: { width: 14.4, depth: 14.4, back: 0, corner: 3.2 },
    ...{ dish: 0.75, round: true, edge: 0.8 },
  },
};

export const heightsOf = (profile: KeycapProfile): number[] =>
  profiles[profile].rows.map(({ height }) => height);
