import type { Part } from '@shop/contracts';
import type { Pair } from './components/typing-test';
import { switchRecording } from './recording';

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

/** What to hear on the page of a product: it stays, the other part changes. */
export function pairsWith(slug: string, parts: Part[]): Pair[] {
  const bySlug = new Map(parts.map((part) => [part.slug, part]));
  const pairOf = (kitSlug: string, switchSlug: string): Pair[] => {
    const kit = bySlug.get(kitSlug);
    const switches = bySlug.get(switchSlug);
    if (kit?.specs.kind !== 'keyboard-kit') return [];
    if (switches?.specs.kind !== 'switch') return [];
    if (switches.specs.pins > kit.specs.switchPins) return [];
    if (!switchRecording(switchSlug)) return [];
    return [
      {
        kit: {
          slug: kitSlug,
          name: kit.name,
          appearance: kit.variants[0]!.appearance,
          specs: kit.specs,
        },
        switches: {
          slug: switchSlug,
          name: switches.name,
          appearance: switches.variants[0]!.appearance,
        },
      },
    ];
  };

  return bySlug.get(slug)?.specs.kind === 'switch'
    ? kitsToTry.flatMap((kit) => pairOf(kit, slug))
    : switchesToTry.flatMap((switches) => pairOf(slug, switches));
}
