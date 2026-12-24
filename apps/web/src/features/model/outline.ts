import type { Key } from './layouts';

export type Point = readonly [x: number, y: number];

/** All layouts put their keys on a grid of a quarter of a key. */
const CELLS_PER_UNIT = 4;

/**
 * The openings in the top of a case: one around every group of keys that touch
 * each other. In keyboard units.
 */
export function openingsAround(keys: Omit<Key, 'code' | 'label'>[]) {
  const cells = new Set<string>();
  for (const { x, y, width, height = 1 } of keys) {
    for (let cx = x * CELLS_PER_UNIT; cx < (x + width) * CELLS_PER_UNIT; cx++) {
      for (
        let cy = y * CELLS_PER_UNIT;
        cy < (y + height) * CELLS_PER_UNIT;
        cy++
      ) {
        cells.add(`${cx},${cy}`);
      }
    }
  }
  return outlinesOf(cells).map((outline) =>
    outline.map(([x, y]): Point => [x / CELLS_PER_UNIT, y / CELLS_PER_UNIT]),
  );
}

/** Walks around each group of cells, with the cells on the right. */
function outlinesOf(cells: ReadonlySet<string>): Point[][] {
  const edges = new Map<string, Point[]>();
  const add = (from: Point, to: Point) =>
    edges.set(String(from), [...(edges.get(String(from)) ?? []), to]);

  for (const cell of cells) {
    const [x, y] = cell.split(',').map(Number) as [number, number];
    if (!cells.has(`${x},${y - 1}`)) add([x, y], [x + 1, y]);
    if (!cells.has(`${x + 1},${y}`)) add([x + 1, y], [x + 1, y + 1]);
    if (!cells.has(`${x},${y + 1}`)) add([x + 1, y + 1], [x, y + 1]);
    if (!cells.has(`${x - 1},${y}`)) add([x, y + 1], [x, y]);
  }

  const outlines: Point[][] = [];
  for (const start of edges.keys()) {
    const outline: Point[] = [];
    let at = start;
    let next = edges.get(at)?.shift();
    while (next) {
      outline.push(at.split(',').map(Number) as unknown as Point);
      at = String(next);
      next = edges.get(at)?.shift();
    }
    if (outline.length > 0) outlines.push(outline.filter(isCorner));
  }
  return outlines;
}

function isCorner(point: Point, i: number, all: Point[]): boolean {
  const before = all.at(i - 1)!;
  const after = all[(i + 1) % all.length]!;
  return before[0] !== after[0] && before[1] !== after[1];
}

/** Moves every side of an outline outwards. */
export function grow(outline: Point[], by: number): Point[] {
  return outline.map((point, i) => {
    const before = directionTo(outline.at(i - 1)!, point);
    const after = directionTo(point, outline[(i + 1) % outline.length]!);
    // The outside of a side is on its left.
    return [
      point[0] + (before[1] + after[1]) * by,
      point[1] - (before[0] + after[0]) * by,
    ];
  });
}

/**
 * Rounds the corners. Every corner gets the same number of points, so outlines
 * of different sizes can be joined point by point. `between` adds points to the
 * straight sides, for surfaces that bend there.
 */
export function rounded(
  outline: Point[],
  radius: number,
  steps = 6,
  between = 0,
): Point[] {
  const corners = roundedCorners(outline, radius, steps);
  return corners.flatMap((corner, i) => {
    const from = corner.at(-1)!;
    const to = corners[(i + 1) % corners.length]![0]!;
    const side = Array.from({ length: between }, (_, step): Point => {
      const share = (step + 1) / (between + 1);
      return [
        from[0] + (to[0] - from[0]) * share,
        from[1] + (to[1] - from[1]) * share,
      ];
    });
    return [...corner, ...side];
  });
}

function roundedCorners(
  outline: Point[],
  radius: number,
  steps: number,
): Point[][] {
  return outline.map((point, i) => {
    const before = outline.at(i - 1)!;
    const after = outline[(i + 1) % outline.length]!;
    const [ax, ay] = directionTo(point, before);
    const [bx, by] = directionTo(point, after);
    const size = Math.min(
      Math.max(radius, 1e-4),
      Math.hypot(point[0] - before[0], point[1] - before[1]) / 2,
      Math.hypot(point[0] - after[0], point[1] - after[1]) / 2,
    );
    const centre: Point = [
      point[0] + (ax + bx) * size,
      point[1] + (ay + by) * size,
    ];
    return Array.from({ length: steps + 1 }, (_, step): Point => {
      const angle = (step / steps) * (Math.PI / 2);
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      return [
        centre[0] - (bx * cos + ax * sin) * size,
        centre[1] - (by * cos + ay * sin) * size,
      ];
    });
  });
}

export const rectangle = (
  width: number,
  depth: number,
  [x, y]: Point = [0, 0],
): Point[] => [
  [x - width / 2, y - depth / 2],
  [x + width / 2, y - depth / 2],
  [x + width / 2, y + depth / 2],
  [x - width / 2, y + depth / 2],
];

function directionTo(from: Point, to: Point): Point {
  const [x, y] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(x, y);
  return [x / length, y / length];
}
