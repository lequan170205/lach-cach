import { describe, expect, it } from 'vitest';
import { layoutOf } from './layouts';
import {
  grow,
  openingsAround,
  rectangle,
  rounded,
  type Point,
} from './outline';

const key = (x: number, y: number, width = 1) => ({ x, y, width });

/** Of a polygon, positive if it runs clockwise on a screen. */
const areaOf = (outline: Point[]) =>
  outline.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = outline[(i + 1) % outline.length]!;
    return sum + (x * nextY - nextX * y) / 2;
  }, 0);

describe('openingsAround', () => {
  it('makes one opening around keys that touch', () => {
    const [opening, ...others] = openingsAround([key(0, 0), key(1, 0, 1.5)]);
    expect(others).toEqual([]);
    expect(opening).toHaveLength(4);
    expect(areaOf(opening!)).toBeCloseTo(2.5);
  });

  it('keeps keys apart that have a bar between them', () => {
    expect(openingsAround([key(0, 0), key(1.25, 0)])).toHaveLength(2);
  });

  it('follows the corners of a group', () => {
    const [opening] = openingsAround([key(0, 0), key(0, 1), key(1, 1)]);
    expect(opening).toHaveLength(6);
    expect(areaOf(opening!)).toBeCloseTo(3);
  });

  it.each([
    ['monsgeek-m1-v5', 7],
    ['aula-f75', 5],
    ['qwertykeys-neo65', 1],
  ])('gives %s %d openings', (slug, count) => {
    const { keys } = layoutOf(slug, slug.endsWith('65') ? '65' : '75');
    const openings = openingsAround(keys);
    expect(openings).toHaveLength(count);
    // Together, they are exactly as large as the keys.
    const area = openings.reduce((sum, each) => sum + areaOf(each), 0);
    const covered = keys.reduce((sum, { width }) => sum + width, 0);
    expect(area).toBeCloseTo(covered);
  });
});

describe('grow and rounded', () => {
  it('moves every side by the same distance', () => {
    expect(areaOf(grow(rectangle(10, 4), 1))).toBeCloseTo(12 * 6);
    expect(areaOf(grow(rectangle(10, 4), -1))).toBeCloseTo(8 * 2);
  });

  it('rounds corners without changing the sides', () => {
    const round = rounded(rectangle(10, 6), 2, 40);
    expect(areaOf(round)).toBeCloseTo(60 - (4 - Math.PI) * 4, 1);
    expect(Math.max(...round.map(([x]) => x))).toBeCloseTo(5);
  });

  it('gives outlines of any size the same number of points', () => {
    const count = (width: number) =>
      rounded(rectangle(width, 9), 3, 5, 4).length;
    expect(count(9)).toBe(count(120));
    expect(count(9)).toBe(4 * (6 + 4));
  });
});
