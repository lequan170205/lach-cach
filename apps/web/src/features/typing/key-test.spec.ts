import { describe, expect, it } from 'vitest';
import { layoutOf } from '@/features/model/layouts';
import { nameOfKey, untested } from './key-test';

describe('untested', () => {
  const layout = layoutOf('keychron-q1-max', '75');

  it('asks for every key but Fn', () => {
    const keys = untested(layout, new Set());
    expect(keys).toHaveLength(layout.keys.length - 1);
    expect(untested(layout, new Set(keys.map(({ code }) => code)))).toEqual([]);
  });

  it('has another name for each of them', () => {
    const names = untested(layout, new Set()).map(nameOfKey);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toEqual(
      expect.arrayContaining(['left Shift', 'Up arrow', 'Space']),
    );
  });
});
