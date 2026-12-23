import { describe, expect, it } from 'vitest';
import { fromOklch, toOklch } from '@/shared/colour';
import { matOf } from './mat';

const navy = { base: '#25365a', detail: '#c4cbd6', accent: '#f2b233' };
const black = { base: '#23262d', detail: '#dfe4ea', accent: '#e2382c' };
const white = { base: '#eef1f4', detail: '#c3cad2', accent: '#8e98a4' };

const turn = (a: number, b: number) => {
  const difference = Math.abs(a - b) % 360;
  return Math.min(difference, 360 - difference);
};

describe('matOf', () => {
  it('takes the hue of the colour that stands out from the product', () => {
    const mat = toOklch(matOf(navy));
    expect(turn(mat.hue, toOklch(navy.accent).hue)).toBeLessThan(8);
  });

  it('is always light enough for dark text', () => {
    for (const each of [navy, black, white]) {
      expect(toOklch(matOf(each)).lightness).toBeGreaterThan(0.75);
    }
  });

  it('holds red back, so a red button still shows on it', () => {
    expect(toOklch(matOf(black)).chroma).toBeLessThan(0.1);
  });

  it('is grey for a product without a colour', () => {
    expect(toOklch(matOf(white)).chroma).toBeLessThan(0.04);
  });
});

describe('oklch', () => {
  it('comes back as the same colour', () => {
    for (const hex of ['#cf3820', '#17233a', '#f3f6f9', '#58a07a']) {
      expect(fromOklch(toOklch(hex))).toBe(hex);
    }
  });

  it('gives up colour, not lightness, for what no screen can show', () => {
    const { lightness, hue } = toOklch(
      fromOklch({ lightness: 0.9, chroma: 0.4, hue: 260 }),
    );
    expect(lightness).toBeCloseTo(0.9, 1);
    expect(turn(hue, 260)).toBeLessThan(8);
  });
});
