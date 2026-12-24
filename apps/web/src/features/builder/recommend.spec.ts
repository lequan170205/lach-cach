import { describe, expect, it } from 'vitest';
import { missingFrom, settle } from './build';
import { options, plenty } from './catalogue.fixture';
import { purposes } from './featured';
import { findHref, readNeeds, recommend, type Needs } from './recommend';

const buildsFor = (needs: Needs, stock = plenty) =>
  recommend(options, stock, needs).recommendations.map(({ picks }) =>
    settle(options, picks),
  );

describe('recommend', () => {
  it('suggests three different keyboards that can be built', () => {
    const builds = buildsFor({});
    expect(builds).toHaveLength(3);
    for (const build of builds) {
      expect(build.leftOut).toEqual([]);
      expect(missingFrom(build)).toEqual([]);
    }
    for (const part of ['kit', 'switches', 'keycaps'] as const) {
      expect(new Set(builds.map((build) => build[part]?.slug)).size).toBe(3);
    }
  });

  it('gives different switches to different people', () => {
    const answers: Needs[] = [
      ...([{}, { size: '60' }, { size: 'tkl' }, { size: '96' }] as const),
      ...([
        { look: 'light' },
        { look: 'dark' },
        { look: 'colourful' },
      ] as const),
      ...([{ feel: 'smooth' }, { room: 'own' }] as const),
    ];
    const first = answers.map((needs) => buildsFor(needs)[0]?.switches?.slug);
    expect(new Set(first).size).toBeGreaterThan(3);
  });

  it('follows the answers', () => {
    for (const { kit, switches } of buildsFor({ size: 'tkl', feel: 'bump' })) {
      expect(kit?.specs.layout).toBe('tkl');
      expect(switches?.specs.feel).toBe('tactile');
    }
    for (const { switches } of buildsFor({ room: 'shared' })) {
      expect(switches?.specs.silent).toBe(true);
    }
  });

  it('stays within the budget', () => {
    const { recommendations, isOverBudget } = recommend(options, plenty, {
      budgetVnd: 4_000_000,
    });
    expect(isOverBudget).toBe(false);
    for (const { totalVnd } of recommendations) {
      expect(totalVnd).toBeLessThanOrEqual(4_000_000);
    }
  });

  it('says so when nothing costs that little', () => {
    const advice = recommend(options, plenty, {
      ...{ size: '60', budgetVnd: 3_000_000 },
    });
    expect(advice.isOverBudget).toBe(true);
    expect(advice.recommendations.length).toBeGreaterThan(0);
  });

  it('only suggests what is in stock', () => {
    const [first] = buildsFor({});
    const without = { ...plenty, [first!.kit!.id]: 0 };
    expect(buildsFor({}, without).map(({ kit }) => kit?.id)).not.toContain(
      first!.kit!.id,
    );
    expect(buildsFor({}, {})).toEqual([]);
  });
});

describe('the address of the answers', () => {
  it('comes back as the same answers', () => {
    const needs: Needs = { size: '75', look: 'dark', budgetVnd: 6_000_000 };
    const { searchParams } = new URL(findHref(needs), 'https://shop.test');
    expect(readNeeds((name) => searchParams.get(name))).toEqual(needs);
  });

  it('ignores what nobody could have answered', () => {
    expect(readNeeds(() => 'nonsense')).toEqual({});
  });
});

describe('purposes', () => {
  it.each(purposes)('$name: fits together', ({ picks }) => {
    const build = settle(options, picks);
    expect(build.leftOut).toEqual([]);
    expect(missingFrom(build)).toEqual([]);
  });
});
