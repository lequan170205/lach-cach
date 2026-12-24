import { describe, expect, it } from 'vitest';
import { billOf, OWN, settle, type Picks } from './build';
import { options, plenty } from './catalogue.fixture';
import { checksOf } from './checks';

const checksFor = (picks: Picks) => {
  const build = settle(options, picks);
  return Object.fromEntries(
    checksOf(build, billOf(build, plenty)).map((check) => [check.id, check]),
  );
};

describe('checksOf', () => {
  it('has nothing to say without a kit', () => {
    expect(checksFor({ switch: 'RASPBERRY-36' })).toEqual({});
  });

  it('counts the spare switches', () => {
    const { count } = checksFor({
      ...{ 'keyboard-kit': 'Q1MAX-BLACK', switch: 'RASPBERRY-36' },
    });
    expect(count).toMatchObject({
      state: 'fine',
      detail: 'You get 90, so 9 are spare in case a pin bends.',
    });
  });

  it('names the sizes that somebody else’s keycaps need to have', () => {
    const { keys, pins } = checksFor({
      ...{ 'keyboard-kit': 'NEO65-NAVY', switch: OWN, 'keycap-set': OWN },
    });
    expect(keys).toMatchObject({ state: 'look' });
    expect(keys?.detail).toContain('6.25u space bar');
    expect(keys?.detail).toContain('1.75u right Shift');
    expect(pins).toMatchObject({ state: 'look' });
  });

  it('only promises stabilisers where the maker does', () => {
    const stateFor = (kit: string) =>
      checksFor({ 'keyboard-kit': kit }).stabilisers?.state;
    expect(stateFor('Q1MAX-BLACK')).toBe('fine');
    expect(stateFor('NEO65-NAVY')).toBe('look');
    expect(stateFor('F75-BLUE')).toBe('look');
  });

  it('says so when the kit has to be mounted another way', () => {
    const kit = { 'keyboard-kit': 'NEO65-NAVY' };
    expect(checksFor(kit).mount).toBeUndefined();
    expect(checksFor({ ...kit, tuning: 'o-ring' }).mount).toMatchObject({
      state: 'look',
      title: 'You chose the O-ring mount',
    });
  });

  it('says nothing about lights that nobody has confirmed', () => {
    const lightsOn = (kit: string) =>
      checksFor({ 'keyboard-kit': kit, 'keycap-set': 'GMK-OLIVIA' }).lights;
    expect(lightsOn('Q1MAX-BLACK')).toBeDefined();
    expect(lightsOn('NEO65-NAVY')).toBeUndefined();
  });
});
