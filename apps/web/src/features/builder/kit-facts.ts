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
};

export const factsOf = (slug: string): KitFacts => facts[slug] ?? {};
