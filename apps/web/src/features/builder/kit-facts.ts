/** What a maker or a shop says about a kit, and the shop has no field for. */
export interface KitFacts {
  /** With switches and keycaps in it. */
  builtGrams?: number;
  bareGrams?: number;
  batteryMah?: number;
  /** Which side of the switch the light is on. */
  leds?: 'south';
  /** Whether the holders of the long keys come with the kit. */
  stabilisers?: 'included' | 'not promised';
}

/**
 * By the address in the shop. A fact is only here if somebody publishes it for
 * exactly this kit, see docs/kit-facts.md. The page leaves out what is missing.
 */
const facts: Record<string, KitFacts> = {
  'keychron-q1-max': {
    builtGrams: 1724,
    batteryMah: 4000,
    leds: 'south',
    stabilisers: 'included',
  },
  'keychron-q3-max': { builtGrams: 2045 },
  'keychron-v1-max': { leds: 'south' },
  'monsgeek-m1-v5': {
    bareGrams: 1750,
    batteryMah: 8000,
    leds: 'south',
    stabilisers: 'included',
  },
  'leobog-hi75': { bareGrams: 1230 },
  'zuoya-gmk67': { bareGrams: 710, leds: 'south', stabilisers: 'included' },
  'qwertykeys-neo65': {
    builtGrams: 1320,
    batteryMah: 4400,
    stabilisers: 'not promised',
  },
  'qwertykeys-qk65-v2': { stabilisers: 'included' },
  'kbdfans-tofu60-redux': { stabilisers: 'included' },
  'keychron-q2-max': { builtGrams: 1528, batteryMah: 4000 },
  'keychron-q5-max': { builtGrams: 2215, batteryMah: 4000 },
  'keychron-v3-max': { builtGrams: 895, batteryMah: 4000 },
  'keychron-v5-max': { builtGrams: 925, batteryMah: 4000 },
  'qwertykeys-neo60-core': { builtGrams: 1530, batteryMah: 4400 },
  'qwertykeys-neo75': { bareGrams: 1459, batteryMah: 4400 },
  'qwertykeys-neo98': { bareGrams: 1798, batteryMah: 4400 },
  'qwertykeys-qk80-mk2': { builtGrams: 2200, batteryMah: 8000 },
  'weikav-lucky65-v2': {
    ...{ bareGrams: 1200, batteryMah: 3750 },
    ...{ leds: 'south', stabilisers: 'included' },
  },
  'rainy-75': { bareGrams: 1800, leds: 'south' },
  'aula-f99-pro': { batteryMah: 8000 },
  'kbdfans-athena-75': { builtGrams: 2200, stabilisers: 'included' },
  'kbdfans-class60-v2': { builtGrams: 2450 },
  'cannonkeys-bakeneko65-cnc': { bareGrams: 942, stabilisers: 'included' },
  'drop-ctrl-v2': { bareGrams: 964 },
};

export const factsOf = (slug: string): KitFacts => facts[slug] ?? {};
