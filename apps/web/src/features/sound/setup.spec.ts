import type { ProductSpecs } from '@shop/contracts';
import { describe, expect, it } from 'vitest';
import { seedProducts } from '../../../../api/src/database/seed/products';
import { recordedSwitches } from './recording';
import { recordedBuilds, setupOf, type Parts } from './setup';
import { responseAt } from './tone';
import { stock, type Tuning } from './tuning';
import { switchesWithVoices } from './voices';

/** Decibels at some pitch that make two switches different. */
const HEARD = 1.5;

type SpecsOf<Kind> = Extract<ProductSpecs, { kind: Kind }>;

const kit = (specs: Partial<SpecsOf<'keyboard-kit'>> = {}, slug = 'a-kit') => ({
  slug,
  specs: {
    ...{ kind: 'keyboard-kit', layout: '75', mount: 'gasket' },
    ...{ caseMaterial: 'aluminium', switchPins: 5, wireless: false },
    ...specs,
  } as SpecsOf<'keyboard-kit'>,
});
const switches = (
  slug: string,
  specs: Partial<SpecsOf<'switch'>> = {},
): Parts['switches'] => ({
  slug,
  specs: { kind: 'switch', pins: 5, ...recordedBuilds[slug]!, ...specs },
});
const red = switches('cherry-mx-red');
const keycaps = (specs: Partial<SpecsOf<'keycap-set'>> = {}) =>
  ({
    ...{ kind: 'keycap-set', profile: 'cherry', material: 'pbt' },
    ...{ layouts: ['65'], ...specs },
  }) as SpecsOf<'keycap-set'>;

describe('setupOf', () => {
  it.each([
    [{ caseMaterial: 'aluminium', mount: 'gasket' }, 'rainy-75'],
    [{ caseMaterial: 'aluminium', mount: 'leaf-spring' }, 'rainy-75'],
    [{ caseMaterial: 'aluminium', mount: 'tray' }, 'whitefox'],
    [{ caseMaterial: 'aluminium', mount: 'top' }, 'whitefox'],
    [{ caseMaterial: 'aluminium', mount: 'isolated-top' }, 'rainy-75'],
    [{ caseMaterial: 'aluminium', mount: 'spring' }, 'rainy-75'],
    [{ caseMaterial: 'aluminium', mount: 'integrated-plate' }, 'whitefox'],
    [{ caseMaterial: 'abs', mount: 'gasket' }, 'ikki68-aurora'],
    [{ caseMaterial: 'polycarbonate', mount: 'tray' }, 'ikki68-aurora'],
  ] as const)('plays %o in a keyboard built like it', (specs, board) => {
    const setup = setupOf({ kit: kit(specs), switches: red });
    expect(setup.board.id).toBe(board);
    expect(setup.isKitItself).toBe(false);
  });

  it('keeps the recording when only the mount changes', () => {
    const neo75 = kit({ mount: 'gasket', otherMounts: ['top'] });
    const [own, other] = [undefined, 'top' as const].map((mount) =>
      setupOf({ kit: neo75, switches: red, tuning: { ...stock, mount } }),
    );
    expect(other!.board.id).toBe(own!.board.id);
    expect(other!.filters).not.toEqual(own!.filters);
  });

  it('plays a recorded kit with its own switches exactly as recorded', () => {
    const hi75 = kit({}, 'leobog-hi75');
    const complete = setupOf({
      kit: hi75,
      switches: switches('leobog-reaper'),
    });
    expect(complete).toMatchObject({ isKitItself: true, isComplete: true });
    expect(complete.filters).toEqual([]);
    expect(complete.pitches.every((pitch) => pitch === 1)).toBe(true);
    expect(setupOf({ kit: hi75, switches: red })).toMatchObject({
      isKitItself: true,
      isComplete: false,
    });
  });

  it('sounds lower in a larger kit', () => {
    const pitchOf = (layout: SpecsOf<'keyboard-kit'>['layout']) =>
      setupOf({ kit: kit({ layout }), switches: red }).pitches[3]!;
    expect(pitchOf('75')).toBe(1);
    expect(pitchOf('tkl')).toBeLessThan(1);
    expect(pitchOf('96')).toBeLessThan(pitchOf('tkl'));
    expect(pitchOf('60')).toBeGreaterThan(pitchOf('65'));
  });

  it('hears ABS keycaps, and takes PBT where there are none', () => {
    const of = (caps?: SpecsOf<'keycap-set'>) =>
      setupOf({ kit: kit(), switches: red, keycaps: caps });
    expect(of(keycaps({ material: 'abs' })).hasAbsKeycaps).toBe(true);
    expect(of(keycaps()).hasAbsKeycaps).toBe(false);
    expect(of().id).toBe(of(keycaps()).id);
  });

  it('gives sculpted rows different pitches, and flat ones the same', () => {
    const pitchesOf = (profile: SpecsOf<'keycap-set'>['profile']) =>
      new Set(
        setupOf({
          ...{ kit: kit(), switches: red, keycaps: keycaps({ profile }) },
        }).pitches,
      ).size;
    expect(pitchesOf('sa')).toBeGreaterThan(2);
    // Cherry is what was recorded, so its rows are in the recordings already.
    expect(pitchesOf('cherry')).toBe(1);
  });

  it('changes with everything that is done to the keyboard', () => {
    const changes: Partial<Tuning>[] = [
      ...[{}, { plate: 'brass' }, { plate: 'pom' }, { foam: 'none' }],
      ...[{ foam: 'case' }, { tape: true }, { lubed: true }],
      ...[{ stabilisers: 'dry' }, { desk: 'bare' }],
    ] as Partial<Tuning>[];
    const ids = changes.map(
      (change) =>
        setupOf({
          ...{ kit: kit(), switches: red, tuning: { ...stock, ...change } },
        }).id,
    );
    expect(new Set(ids).size).toBe(changes.length);
  });

  it('plays the switch that is built most like one nobody recorded', () => {
    const of = (specs: Partial<SpecsOf<'switch'>>) => {
      const { areSwitchesThemselves, switches: played } = setupOf({
        kit: kit(),
        switches: {
          slug: 'a-new-switch',
          specs: { ...red.specs, ...specs },
        },
      });
      expect(areSwitchesThemselves).toBe(false);
      return played.id;
    };
    expect(of({ actuationGrams: 45 })).toBe('cherry-mx-red');
    expect(of({ silent: true, actuationGrams: 35, travelMm: 3.6 })).toBe(
      'kailh-box-silent-pink',
    );
    expect(recordedBuilds[of({ silent: true, feel: 'tactile' })]!.silent).toBe(
      true,
    );
    expect(recordedBuilds[of({ feel: 'clicky' })]!.feel).toBe('clicky');
    expect(recordedBuilds[of({ feel: 'tactile' })]!.feel).toBe('tactile');
  });
});

describe('the products in the shop', () => {
  const inShop = <Kind extends ProductSpecs['kind']>(kind: Kind) =>
    seedProducts.flatMap(({ slug, specs }) =>
      specs.kind === kind ? [{ slug, specs: specs as SpecsOf<Kind> }] : [],
    );

  it('are built as the sound expects of the recorded switches', () => {
    expect(Object.keys(recordedBuilds).toSorted()).toEqual(
      recordedSwitches.toSorted(),
    );
    const shared = inShop('switch').filter(({ slug }) => recordedBuilds[slug]);
    expect(shared.length).toBeGreaterThan(15);
    for (const { slug, specs } of shared) {
      expect(specs, slug).toEqual({
        ...JSON.parse(JSON.stringify(recordedBuilds[slug])),
        ...{ kind: specs.kind, pins: 'pins' in specs && specs.pins },
      });
    }
  });

  it('all sound different on the same keyboard', () => {
    const all = inShop('switch').map((each) => ({
      slug: each.slug,
      ...setupOf({ kit: kit(), switches: each }),
    }));
    const alike = all.flatMap((one, i) =>
      all
        .slice(i + 1)
        .filter(
          (other) =>
            one.switches.id === other.switches.id &&
            [150, 300, 600, 1200, 2400, 4800, 9000].every(
              (hz) =>
                Math.abs(
                  responseAt(one.filters, hz) - responseAt(other.filters, hz),
                ) < HEARD,
            ),
        )
        .map((other) => `${one.slug} and ${other.slug}`),
    );
    expect(alike).toEqual([]);
  });

  it('are kits of which no two sound the same', () => {
    const kits = inShop('keyboard-kit');
    const ids = kits.map((each) => setupOf({ kit: each, switches: red }).id);
    expect(new Set(ids).size).toBe(kits.length);
  });

  it('have words only for switches that are sold and not recorded', () => {
    const slugs = inShop('switch').map(({ slug }) => slug);
    for (const slug of switchesWithVoices) {
      expect(slugs).toContain(slug);
      expect(recordedSwitches).not.toContain(slug);
    }
  });
});
