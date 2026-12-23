import { describe, expect, it } from 'vitest';
import { options } from './catalogue.fixture';
import { filters, narrow } from './filters';

const kits = (...chosen: string[]) =>
  narrow(options['keyboard-kit'], 'keyboard-kit', new Set(chosen));

describe('narrow', () => {
  it('shows everything without a filter', () => {
    expect(kits()).toEqual(options['keyboard-kit']);
  });

  it('adds up answers to the same question', () => {
    expect(kits('60', 'tkl').length).toBe(
      kits('60').length + kits('tkl').length,
    );
  });

  it('asks for all of the different ones', () => {
    for (const { specs } of kits('75', 'aluminium', 'wireless')) {
      expect(specs).toMatchObject({
        ...{ layout: '75', caseMaterial: 'aluminium', wireless: true },
      });
    }
  });

  it('has no filter that leaves nothing', () => {
    for (const [kind, all] of Object.entries(filters)) {
      for (const { id } of all) {
        const left = narrow(
          options[kind as keyof typeof options] as never[],
          kind as keyof typeof options,
          new Set([id]),
        );
        expect(left.length, id).toBeGreaterThan(0);
      }
    }
  });
});
