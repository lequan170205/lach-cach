import { MOUNTS, PLATES } from '@shop/contracts';
import { describe, expect, it } from 'vitest';
import { readTuning, stock, writeTuning, type Tuning } from './tuning';

describe('the tuning in an address', () => {
  it('is left out for a kit as it comes', () => {
    expect(writeTuning(stock)).toBeUndefined();
    expect(readTuning(null)).toEqual(stock);
    expect(readTuning('')).toEqual(stock);
  });

  it('comes back as it was written', () => {
    for (const plate of [undefined, ...PLATES]) {
      for (const foam of ['all', 'case', 'none'] as const) {
        const tuning: Tuning = {
          foam,
          tape: true,
          lubed: true,
          stabilisers: 'dry',
          desk: 'bare',
          ...(plate && { plate }),
        };
        expect(readTuning(writeTuning(tuning))).toEqual(tuning);
      }
    }
  });

  it.each(MOUNTS)('remembers a %s', (mount) => {
    const tuning = { ...stock, mount };
    expect(writeTuning(tuning)).toBe(mount);
    expect(readTuning(mount)).toEqual(tuning);
  });

  it('ignores words that it does not know', () => {
    expect(readTuning('gold.toString.no-foam.<b>')).toEqual({
      ...stock,
      foam: 'none',
    });
  });
});
