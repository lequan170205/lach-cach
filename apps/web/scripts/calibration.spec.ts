import { describe, expect, it } from 'vitest';
import {
  agreedOn,
  byRecorder,
  distance,
  mostLikely,
  mostLikelyRings,
  sourcesOfDifference,
  thatRing,
} from './calibration.mjs';
import measured from './measured.json';

const { recordings } = measured;
type Recording = {
  model?: string;
  by: string;
  spectrum: number[];
  rings: number[];
};
type Heard = 'spectrum' | 'rings';

const average = (numbers: number[]) =>
  numbers.reduce((sum, each) => sum + each, 0) / numbers.length;

/** What each guess about a recording is wrong by, without having heard it. */
function mistakes(
  of: Heard,
  from: typeof recordings,
  apart: (a: number[], b: number[]) => number,
) {
  const all: Recording[] = byRecorder(from);
  return all.flatMap((hidden) => {
    const others = all.filter(
      (each) => each !== hidden && each.model && each.model === hidden.model,
    );
    if (others.length === 0) return [];
    const rest = from.filter(
      (each) => !(each.model === hidden.model && each.by === hidden.by),
    );
    const everyone: number[][] = byRecorder(rest).map(
      (each: Recording) => each[of],
    );
    const usual = everyone[0]!.map((_, i) =>
      average(everyone.map((each) => each[i]!)),
    );
    const heard = others.map((each) => each[of]);
    const likely = (of === 'rings' ? mostLikelyRings : mostLikely)(
      ...([heard, usual, sourcesOfDifference(rest, of)] as const),
    );
    return [
      {
        asRecorded: average(heard.map((each) => apart(each, hidden[of]))),
        calibrated: apart(likely, hidden[of]),
      },
    ];
  });
}

describe('the calibration', () => {
  it('is closer to recordings it has not heard than another recording', () => {
    const all = mistakes('spectrum', recordings, distance);
    expect(all.length).toBeGreaterThan(50);
    const asRecorded = average(all.map((each) => each.asRecorded));
    const calibrated = average(all.map((each) => each.calibrated));
    expect(calibrated).toBeLessThan(asRecorded - 1);
  });

  it('knows better how long a keyboard rings, too', () => {
    // In steps of twice as long.
    const all = mistakes('rings', thatRing(recordings), (a, b) =>
      Math.sqrt(average(a.map((each, i) => (each - b[i]!) ** 2))),
    );
    expect(all.length).toBeGreaterThan(50);
    const asRecorded = average(all.map((each) => each.asRecorded));
    const calibrated = average(all.map((each) => each.calibrated));
    expect(calibrated).toBeLessThan(asRecorded - 0.1);
  });

  it('believes a recording more if several people made it', () => {
    const sources = { place: [4], keyboard: [4] };
    const flat = Array.from({ length: 22 }, () => 0);
    const loud = flat.map((_, i) => (i < 11 ? 5 : -5));
    const wide = {
      place: flat.map(() => sources.place[0]!),
      keyboard: flat.map(() => sources.keyboard[0]!),
    };
    const [one, three] = [[loud], [loud, loud, loud]].map(
      (spectra) => mostLikely(spectra, flat, wide)[0]!,
    );
    expect(three!).toBeGreaterThan(one!);
    expect(three!).toBeLessThan(loud[0]! + 1);
  });

  it('keeps only what the measurements agree on', () => {
    expect(agreedOn([[5], [-5], [4], [-4]])).toEqual([0]);
    expect(agreedOn([[5], [5.2], [4.8]])[0]).toBeCloseTo(5, 1);
  });

  it('says where every number comes from', () => {
    for (const { link, spectrum } of recordings) {
      expect(link).toMatch(/^https:/);
      expect(spectrum).toHaveLength(measured.thirds.length);
    }
  });
});
