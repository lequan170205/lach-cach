import type { Part } from '@shop/contracts';
import type { Pair } from './components/typing-test';

/** One of each construction, after the kit that was recorded with the switch. */
const kitsToTry = [
  'leobog-hi75',
  'qwertykeys-neo65',
  'aula-f75',
  'kbdfans-tofu60-redux',
];
/** One of each feel, after the switch that was recorded with the kit. */
const switchesToTry = [
  'leobog-reaper',
  'cherry-mx-red',
  'drop-holy-panda-x',
  'kailh-box-navy',
];

/** What keycaps are heard with: an ordinary switch, so that they stand out. */
const SWITCH_FOR_KEYCAPS = 'gateron-pro-black';

const lookOf = <Specs extends Part['specs']>(part: Part, specs: Specs) => ({
  slug: part.slug,
  name: part.name,
  appearance: part.variants[0]!.appearance,
  specs,
});

/** What to hear on the page of a product: it stays, another part changes. */
export function pairsWith(slug: string, parts: Part[]): Pair[] {
  const bySlug = new Map(parts.map((part) => [part.slug, part]));
  const pairOf = (
    kitSlug: string,
    switchSlug: string,
    keycapSlug?: string,
  ): Pair[] => {
    const kit = bySlug.get(kitSlug);
    const switches = bySlug.get(switchSlug);
    const keycaps = keycapSlug ? bySlug.get(keycapSlug) : undefined;
    if (kit?.specs.kind !== 'keyboard-kit') return [];
    if (switches?.specs.kind !== 'switch') return [];
    if (switches.specs.pins > kit.specs.switchPins) return [];
    const pair = {
      kit: lookOf(kit, kit.specs),
      switches: lookOf(switches, switches.specs),
    };
    if (keycaps?.specs.kind !== 'keycap-set') return [pair];
    return keycaps.specs.layouts.includes(kit.specs.layout)
      ? [{ ...pair, keycaps: lookOf(keycaps, keycaps.specs) }]
      : [];
  };

  switch (bySlug.get(slug)?.specs.kind) {
    case 'switch':
      return kitsToTry.flatMap((kit) => pairOf(kit, slug));
    case 'keycap-set':
      return kitsToTry.flatMap((kit) => pairOf(kit, SWITCH_FOR_KEYCAPS, slug));
    default:
      return switchesToTry.flatMap((switches) => pairOf(slug, switches));
  }
}
