import type { Appearance } from '../../modules/catalog/domain/product.js';
import type { ProductSpecs } from '../../modules/catalog/domain/product-specs.js';

export interface SeedProduct {
  slug: string;
  name: string;
  brand: string;
  description: string;
  specs: ProductSpecs;
  variants: Variant[];
}

type Variant = [
  sku: string,
  name: string,
  priceVnd: number,
  colours: Appearance,
  /** For switches, which come in boxes. */
  packSize?: number,
];

/**
 * For a kit: case, plate, knob. For a switch: bottom, top, stem. For keycaps:
 * letters, the keys around them, the keys that stand out.
 */
const colours = (base: string, detail: string, accent: string): Appearance => ({
  base,
  detail,
  accent,
});

/** The same switch, however many come in a box. */
const boxes = (
  sku: string,
  looks: Appearance,
  prices: Record<number, number>,
): Variant[] =>
  Object.entries(prices).map(([size, priceVnd]) => [
    `${sku}-${size}`,
    `Box of ${size}`,
    priceVnd,
    looks,
    Number(size),
  ]);

/** What the sets on sale here have in common: every key of every layout. */
const allLayouts: ['60', '65', '75', 'tkl'] = ['60', '65', '75', 'tkl'];

/**
 * Real products, with the specs their makers give. The prices follow what they
 * cost in December 2026 and are rounded. Listed oldest first.
 */
export const seedProducts: SeedProduct[] = [
  {
    slug: 'everglide-oreo',
    name: 'Everglide Oreo',
    brand: 'Everglide',
    description:
      'A tactile switch that looks like the biscuit: a smoky black housing with a clear stem. The bump is light and does not get in the way of fast typing.',
    specs: {
      kind: 'switch',
      feel: 'tactile',
      pins: 5,
      actuationGrams: 45,
      travelMm: 4,
      silent: false,
    },
    variants: boxes('OREO', colours('#34343a', '#4b4c54', '#e9edf0'), {
      10: 109_000,
    }),
  },
  {
    slug: 'zealpc-turquoise-tealios',
    name: 'Turquoise Tealios',
    brand: 'ZealPC',
    description:
      'The linear switch from Canada that made people pay attention to how smooth a switch can be. Turquoise from top to bottom, with a 65 g spring.',
    specs: {
      kind: 'switch',
      feel: 'linear',
      pins: 5,
      actuationGrams: 65,
      travelMm: 4,
      silent: false,
    },
    variants: boxes('TEALIOS', colours('#1f8f93', '#6ed3cc', '#f0f4f2'), {
      70: 1_490_000,
      90: 1_890_000,
    }),
  },
  {
    slug: 'cherry-mx-black',
    name: 'Cherry MX Black',
    brand: 'Cherry',
    description:
      'The original linear switch from Germany, in production since the eighties. The 60 g spring is firm enough that you never press a key by accident.',
    specs: {
      kind: 'switch',
      feel: 'linear',
      pins: 3,
      actuationGrams: 60,
      travelMm: 4,
      silent: false,
    },
    variants: boxes('MXBLACK', colours('#1f2023', '#2b2c30', '#4a4c52'), {
      110: 1_170_000,
    }),
  },
  {
    slug: 'cherry-mx-blue',
    name: 'Cherry MX Blue',
    brand: 'Cherry',
    description:
      'The sound most people think of when they hear “mechanical keyboard”. A small slider inside the stem snaps down with a click on every press.',
    specs: {
      kind: 'switch',
      feel: 'clicky',
      pins: 3,
      actuationGrams: 60,
      travelMm: 4,
      silent: false,
    },
    variants: boxes('MXBLUE', colours('#1f2023', '#2b2c30', '#2f7fd1'), {
      45: 590_000,
      110: 1_170_000,
    }),
  },
  {
    slug: 'cherry-mx-brown',
    name: 'Cherry MX Brown',
    brand: 'Cherry',
    description:
      'A tactile switch with a gentle bump and no click. The classic middle way between typing and gaming, and quiet enough for an office.',
    specs: {
      kind: 'switch',
      feel: 'tactile',
      pins: 3,
      actuationGrams: 55,
      travelMm: 4,
      silent: false,
    },
    variants: boxes('MXBROWN', colours('#1f2023', '#2b2c30', '#8a5a35'), {
      45: 590_000,
      110: 1_170_000,
    }),
  },
  {
    slug: 'cherry-mx-red',
    name: 'Cherry MX Red',
    brand: 'Cherry',
    description:
      'The linear switch most people start with. A light 45 g spring that goes straight down without a bump, popular for games and long texts alike.',
    specs: {
      kind: 'switch',
      feel: 'linear',
      pins: 3,
      actuationGrams: 45,
      travelMm: 4,
      silent: false,
    },
    variants: boxes('MXRED', colours('#1f2023', '#2b2c30', '#d8332a'), {
      45: 590_000,
      110: 1_170_000,
    }),
  },
  {
    slug: 'keychron-double-shot-pbt',
    name: 'Keychron Double-Shot PBT',
    brand: 'Keychron',
    description:
      'A full set of 218 keys in Cherry profile. The legends are a second layer of plastic, so they cannot wear off, and the thick PBT stays matt.',
    specs: {
      kind: 'keycap-set',
      profile: 'cherry',
      material: 'pbt',
      layouts: allLayouts,
    },
    variants: [
      [
        'KCDOUBLESHOT-WHITE',
        'Black on White',
        1_040_000,
        colours('#f3f3f0', '#f3f3f0', '#dfe1e3'),
      ],
      [
        'KCDOUBLESHOT-BLACK',
        'White on Black',
        1_040_000,
        colours('#2a2b2f', '#2a2b2f', '#3d3f45'),
      ],
      [
        'KCDOUBLESHOT-DOLCH',
        'Dolch Red',
        1_040_000,
        colours('#6c6f76', '#3a3c42', '#c8342d'),
      ],
    ],
  },
  {
    slug: 'kbdfans-tofu60-redux',
    name: 'Tofu60 Redux',
    brand: 'KBDfans',
    description:
      'The new edition of the case that got many people into building keyboards. A plain aluminium case for a 60% board, now with sockets that let you change switches without soldering.',
    specs: {
      kind: 'keyboard-kit',
      layout: '60',
      mount: 'tray',
      caseMaterial: 'aluminium',
      switchPins: 5,
      wireless: false,
    },
    variants: [
      [
        'TOFU60-BLACK',
        'Black',
        2_890_000,
        colours('#27282c', '#3b3d43', '#8d929b'),
      ],
      [
        'TOFU60-WHITE',
        'E-white',
        2_890_000,
        colours('#eeeeea', '#c9ccd0', '#8d929b'),
      ],
      [
        'TOFU60-GREY',
        'Grey',
        2_890_000,
        colours('#7b7f86', '#4a4d54', '#d5d8dc'),
      ],
    ],
  },
  {
    slug: 'kailh-box-navy',
    name: 'Kailh BOX Navy',
    brand: 'Kailh',
    description:
      'One of the loudest and sharpest clicks you can buy. A thick click bar snaps on the way down and again on the way up. Not for shared rooms.',
    specs: {
      kind: 'switch',
      feel: 'clicky',
      pins: 3,
      actuationGrams: 75,
      travelMm: 3.6,
      silent: false,
    },
    variants: boxes('BOXNAVY', colours('#26272b', '#d9dee3', '#23386b'), {
      35: 490_000,
    }),
  },
  {
    slug: 'domikey-dolch',
    name: 'Domikey Dolch',
    brand: 'Domikey',
    description:
      'Tall, curved SA keycaps in the greys of the Dolch computers of the nineties, with a red Escape key. Double-shot ABS, 159 keys, and a deep sound.',
    specs: {
      kind: 'keycap-set',
      profile: 'sa',
      material: 'abs',
      layouts: allLayouts,
    },
    variants: [
      [
        'DOMIKEY-DOLCH',
        'Full set',
        2_590_000,
        colours('#686b72', '#3b3d43', '#c9342b'),
      ],
    ],
  },
  {
    slug: 'novelkeys-cream',
    name: 'NovelKeys Cream',
    brand: 'NovelKeys',
    description:
      'A linear switch made of POM from the housing to the stem. The plastic slides on itself and gets smoother the more you type. Among the most played on Mechvibes in 2026.',
    specs: {
      kind: 'switch',
      feel: 'linear',
      pins: 5,
      actuationGrams: 55,
      travelMm: 4,
      silent: false,
    },
    variants: boxes('NKCREAM', colours('#e6dcc3', '#efe7d2', '#f7f1e2'), {
      35: 590_000,
    }),
  },
  {
    slug: 'zuoya-gmk67',
    name: 'Zuoya GMK67',
    brand: 'Zuoya',
    description:
      'The kit that made custom keyboards cheap: gasket mount, a knob, foam already inside and three ways to connect. The usual answer to “which kit should I start with?”.',
    specs: {
      kind: 'keyboard-kit',
      layout: '65',
      mount: 'gasket',
      caseMaterial: 'abs',
      switchPins: 5,
      wireless: true,
    },
    variants: [
      [
        'GMK67-WHITE',
        'White',
        890_000,
        colours('#eff0f1', '#d3d7dc', '#aeb4bc'),
      ],
      [
        'GMK67-BLACK',
        'Black',
        890_000,
        colours('#2b2c31', '#43454c', '#6c7079'),
      ],
      ['GMK67-BLUE', 'Blue', 890_000, colours('#7fa6cf', '#dde6ee', '#f2f4f6')],
      ['GMK67-PINK', 'Pink', 890_000, colours('#efbcc6', '#f7e6ea', '#ffffff')],
    ],
  },
  {
    slug: 'keychron-oem-dye-sub',
    name: 'Keychron OEM Dye-Sub',
    brand: 'Keychron',
    description:
      'PBT keycaps in OEM profile, the shape most office and gaming keyboards come with. The legends are dyed into the plastic: black and a cool blue on white.',
    specs: {
      kind: 'keycap-set',
      profile: 'oem',
      material: 'pbt',
      layouts: allLayouts,
    },
    variants: [
      [
        'KCOEM-BLUISH',
        'Bluish Black White',
        1_290_000,
        colours('#f1f3f5', '#2c3848', '#6c8fb3'),
      ],
    ],
  },
  {
    slug: 'gateron-ink-red-v2',
    name: 'Gateron Ink Red V2',
    brand: 'Gateron',
    description:
      'The light one of the Ink family: the same smoky, see-through housing in red, with a 45 g spring. Smooth from the first press and easy on the fingers.',
    specs: {
      kind: 'switch',
      feel: 'linear',
      pins: 5,
      actuationGrams: 45,
      travelMm: 4,
      silent: false,
    },
    variants: boxes('INKRED', colours('#7d1f28', '#a8303a', '#d9463f'), {
      35: 909_000,
    }),
  },
  {
    slug: 'keychron-v1-max',
    name: 'Keychron V1 Max',
    brand: 'Keychron',
    description:
      'A 75% board without switches and keycaps, ready for your own. The case is ABS, the plate sits in gaskets, and every key can be remapped in the browser with QMK and VIA.',
    specs: {
      kind: 'keyboard-kit',
      layout: '75',
      mount: 'gasket',
      caseMaterial: 'abs',
      switchPins: 5,
      wireless: true,
    },
    variants: [
      [
        'V1MAX-BLACK',
        'Carbon Black',
        2_590_000,
        colours('#303136', '#1f2024', '#55585f'),
      ],
    ],
  },
  {
    slug: 'akko-9009-retro',
    name: 'Akko 9009 Retro',
    brand: 'Akko',
    description:
      'The colours of the old IBM 9009 computer: warm beige and grey, with a dusty green and a faded red. Double-shot PBT in Cherry profile, 177 keys.',
    specs: {
      kind: 'keycap-set',
      profile: 'cherry',
      material: 'pbt',
      layouts: allLayouts,
    },
    variants: [
      [
        'AKKO-9009',
        'Full set',
        1_560_000,
        colours('#e2dac4', '#b5ab94', '#7f9c84'),
      ],
    ],
  },
  {
    slug: 'leobog-hi75',
    name: 'LEOBOG Hi75',
    brand: 'LEOBOG',
    description:
      'An aluminium 75% kit with a knob for the price of a plastic one. Gasket mount, layers of foam inside, and a plain USB-C cable.',
    specs: {
      kind: 'keyboard-kit',
      layout: '75',
      mount: 'gasket',
      caseMaterial: 'aluminium',
      switchPins: 5,
      wireless: false,
    },
    variants: [
      [
        'HI75-BLACK',
        'Black',
        2_050_000,
        colours('#2a2b2f', '#3f4148', '#b8bcc3'),
      ],
      [
        'HI75-WHITE',
        'White',
        2_050_000,
        colours('#f0f0ee', '#d2d5d9', '#b8bcc3'),
      ],
      [
        'HI75-GREEN',
        'Green',
        2_050_000,
        colours('#5c7a68', '#d9ded6', '#d8c9a3'),
      ],
    ],
  },
  {
    slug: 'keychron-xda-retro',
    name: 'Keychron XDA Retro',
    brand: 'Keychron',
    description:
      'Every row of an XDA set has the same height and every key a wide, flat top. PBT in the beige and grey of the first Macintosh, with dyed italic legends. For 65% and 75% boards.',
    specs: {
      kind: 'keycap-set',
      profile: 'xda',
      material: 'pbt',
      layouts: ['65', '75'],
    },
    variants: [
      [
        'KCXDA-RETRO',
        'Retro',
        1_190_000,
        colours('#e6e0d1', '#b7b0a1', '#8c867a'),
      ],
    ],
  },
  {
    slug: 'monsgeek-m1-v5',
    name: 'MonsGeek M1 V5',
    brand: 'MonsGeek',
    description:
      'A CNC-milled aluminium 75% kit from the maker of Akko. Gasket mount, a knob, VIA for remapping, and a wireless connection for three devices.',
    specs: {
      kind: 'keyboard-kit',
      layout: '75',
      mount: 'gasket',
      caseMaterial: 'aluminium',
      switchPins: 5,
      wireless: true,
    },
    variants: [
      [
        'M1V5-DARK',
        'Dark Night',
        2_350_000,
        colours('#25272c', '#3a3d44', '#7a7f88'),
      ],
      [
        'M1V5-WHITE',
        'Moonlight White',
        2_350_000,
        colours('#edeeef', '#cfd3d8', '#a7adb6'),
      ],
    ],
  },
  {
    slug: 'kailh-box-silent-pink',
    name: 'Kailh BOX Silent Pink',
    brand: 'Kailh',
    description:
      'A linear switch with dampers that catch the stem at both ends of its travel. With a spring of only 35 g, it is about as quiet and light as a mechanical switch gets.',
    specs: {
      kind: 'switch',
      feel: 'linear',
      pins: 3,
      actuationGrams: 35,
      travelMm: 3.6,
      silent: true,
    },
    variants: boxes('SILENTPINK', colours('#ece8ea', '#f4f0f2', '#eea5b8'), {
      35: 459_000,
    }),
  },
  {
    slug: 'keychron-q3-max',
    name: 'Keychron Q3 Max',
    brand: 'Keychron',
    description:
      'The full-metal TKL from Keychron: arrow keys and navigation cluster, a double gasket design, and a heavy CNC-milled case that stays where you put it.',
    specs: {
      kind: 'keyboard-kit',
      layout: 'tkl',
      mount: 'gasket',
      caseMaterial: 'aluminium',
      switchPins: 5,
      wireless: true,
    },
    variants: [
      [
        'Q3MAX-BLACK',
        'Carbon Black',
        5_450_000,
        colours('#2c2d31', '#1d1e21', '#6a6d74'),
      ],
      [
        'Q3MAX-WHITE',
        'Shell White',
        5_450_000,
        colours('#ebe9e3', '#cfcdc6', '#a9a79f'),
      ],
    ],
  },
  {
    slug: 'nuphy-raspberry',
    name: 'NuPhy Raspberry',
    brand: 'NuPhy',
    description:
      'A linear switch that Gateron makes for NuPhy. It bottoms out after only 3.4 mm, which gives it a bright, quick tap.',
    specs: {
      kind: 'switch',
      feel: 'linear',
      pins: 5,
      actuationGrams: 46,
      travelMm: 3.4,
      silent: false,
    },
    variants: boxes('RASPBERRY', colours('#d8577e', '#f0a9bf', '#b52f5b'), {
      36: 329_000,
      90: 819_000,
    }),
  },
  {
    slug: 'mito-xda-canvas',
    name: 'MiTo XDA Canvas',
    brand: 'Drop',
    description:
      'Designed by MiTo with Dieter Rams in mind: a calm, even surface with a small splash of colour. Dye-sublimated PBT in XDA profile, where every key has the same height.',
    specs: {
      kind: 'keycap-set',
      profile: 'xda',
      material: 'pbt',
      layouts: allLayouts,
    },
    variants: [
      [
        'MITO-CANVAS',
        'Full set',
        1_990_000,
        colours('#ece7da', '#aaa597', '#e0592f'),
      ],
    ],
  },
  {
    slug: 'qwertykeys-neo80-v2',
    name: 'Neo80 V2',
    brand: 'Qwertykeys',
    description:
      'A TKL kit in aluminium, with the arrow keys and the navigation cluster of a big keyboard. The plate sits in gaskets, and the switches go in without soldering.',
    specs: {
      kind: 'keyboard-kit',
      layout: 'tkl',
      mount: 'gasket',
      caseMaterial: 'aluminium',
      switchPins: 5,
      wireless: true,
    },
    variants: [
      [
        'NEO80-BLUE',
        'Storm Blue',
        3_390_000,
        colours('#4a617c', '#d8dee5', '#c7ced7'),
      ],
      [
        'NEO80-SAGE',
        'Sage',
        3_390_000,
        colours('#a3b39a', '#e4e8df', '#6d7f66'),
      ],
      [
        'NEO80-SILVER',
        'Silver',
        3_390_000,
        colours('#c3c7cc', '#8e949c', '#5d636c'),
      ],
      [
        'NEO80-PURPLE',
        'Purple',
        3_390_000,
        colours('#8877ad', '#e2dcec', '#cfc5e0'),
      ],
    ],
  },
  {
    slug: 'gateron-ink-black-v2',
    name: 'Gateron Ink Black V2',
    brand: 'Gateron',
    description:
      'The switch behind the word “thock”. A smoky housing made of a plastic blend of its own, a 60 g spring, and a deep, round sound.',
    specs: {
      kind: 'switch',
      feel: 'linear',
      pins: 5,
      actuationGrams: 60,
      travelMm: 4,
      silent: false,
    },
    variants: boxes('INKBLACK', colours('#26262d', '#3d3d47', '#15151a'), {
      36: 799_000,
    }),
  },
  {
    slug: 'gmk-botanical-2',
    name: 'GMK Botanical 2',
    brand: 'GMK',
    description:
      'Greenhouse colours by the designer omnitype: off-white keys with leaf green all around. Double-shot ABS in Cherry profile, made in Germany.',
    specs: {
      kind: 'keycap-set',
      profile: 'cherry',
      material: 'abs',
      layouts: allLayouts,
    },
    variants: [
      [
        'GMK-BOTANICAL',
        'Base kit',
        3_550_000,
        colours('#eff0e6', '#47705a', '#9dbf9a'),
      ],
    ],
  },
  {
    slug: 'qwertykeys-qk65-v2',
    name: 'QK65 V2 Classic',
    brand: 'Qwertykeys',
    description:
      'The second version of the 65% board that made Qwertykeys known: an aluminium case in soft colours, gasket mount, and wireless.',
    specs: {
      kind: 'keyboard-kit',
      layout: '65',
      mount: 'gasket',
      caseMaterial: 'aluminium',
      switchPins: 5,
      wireless: true,
    },
    variants: [
      [
        'QK65-PINK',
        'Pink',
        3_990_000,
        colours('#ecc3c6', '#f6e4e4', '#d99aa0'),
      ],
      [
        'QK65-LILAC',
        'Lilac',
        3_990_000,
        colours('#c3b5dc', '#ece6f4', '#9f8cc2'),
      ],
      ['QK65-RED', 'Red', 3_990_000, colours('#a92f31', '#2f2f33', '#e0b0a9')],
      [
        'QK65-BLACK',
        'Black',
        3_990_000,
        colours('#28292d', '#3e4047', '#85898f'),
      ],
    ],
  },
  {
    slug: 'leobog-reaper',
    name: 'LEOBOG Reaper',
    brand: 'LEOBOG',
    description:
      'The linear switch that comes in the AULA F75 and the Hi75. A cream housing with a lime green stem, lubed at the factory, with a full and creamy sound.',
    specs: {
      kind: 'switch',
      feel: 'linear',
      pins: 5,
      actuationGrams: 45,
      travelMm: 3.6,
      silent: false,
    },
    variants: boxes('REAPER', colours('#ede6d2', '#f5efdf', '#a9cf45'), {
      100: 699_000,
    }),
  },
  {
    slug: 'keychron-q1-max',
    name: 'Keychron Q1 Max',
    brand: 'Keychron',
    description:
      'A 75% board milled from solid aluminium, with a knob and a double gasket design. Wireless at 1,000 reports a second, and open for QMK and VIA.',
    specs: {
      kind: 'keyboard-kit',
      layout: '75',
      mount: 'gasket',
      caseMaterial: 'aluminium',
      switchPins: 5,
      wireless: true,
    },
    variants: [
      [
        'Q1MAX-WHITE',
        'Shell White',
        5_450_000,
        colours('#ebe9e3', '#cfcdc6', '#8f8c84'),
      ],
      [
        'Q1MAX-BLACK',
        'Carbon Black',
        5_450_000,
        colours('#2c2d31', '#1d1e21', '#6a6d74'),
      ],
    ],
  },
  {
    slug: 'drop-holy-panda-x',
    name: 'Holy Panda X',
    brand: 'Drop',
    description:
      'It began with people putting the stem of one switch into the housing of another. Drop now makes the result as one switch: a big, round bump right at the top.',
    specs: {
      kind: 'switch',
      feel: 'tactile',
      pins: 5,
      actuationGrams: 60,
      travelMm: 3.5,
      silent: false,
    },
    variants: boxes('HOLYPANDA', colours('#27272b', '#f0ece6', '#e58f79'), {
      35: 909_000,
    }),
  },
  {
    slug: 'gmk-olivia-3',
    name: 'GMK Olivia No. 3',
    brand: 'GMK',
    description:
      'Black, cream and rose gold: one of the most copied colourways of all. This is the original, in double-shot ABS and Cherry profile, made in Germany.',
    specs: {
      kind: 'keycap-set',
      profile: 'cherry',
      material: 'abs',
      layouts: allLayouts,
    },
    variants: [
      [
        'GMK-OLIVIA',
        'Light base',
        3_640_000,
        colours('#f0e7e1', '#2b292a', '#e3aea6'),
      ],
    ],
  },
  {
    slug: 'qwertykeys-neo65',
    name: 'Neo65',
    brand: 'Qwertykeys',
    description:
      'One of the best-known first aluminium boards. A CNC-milled 65% case with a weight in the bottom, gasket mount, and three ways to connect.',
    specs: {
      kind: 'keyboard-kit',
      layout: '65',
      mount: 'gasket',
      caseMaterial: 'aluminium',
      switchPins: 5,
      wireless: true,
    },
    variants: [
      [
        'NEO65-NAVY',
        'Navy',
        3_210_000,
        colours('#2a3b5e', '#c4cbd6', '#dfe4ec'),
      ],
      [
        'NEO65-TEAL',
        'Teal',
        3_210_000,
        colours('#2f6c70', '#d5dedd', '#a8c9c6'),
      ],
      [
        'NEO65-RETRO',
        'Retro White',
        3_210_000,
        colours('#e5ddcb', '#b9b09c', '#8c8371'),
      ],
      [
        'NEO65-BURGUNDY',
        'Burgundy',
        3_210_000,
        colours('#6b2434', '#d9ccce', '#c88f98'),
      ],
    ],
  },
  {
    slug: 'aula-f75',
    name: 'AULA F75',
    brand: 'AULA',
    description:
      'One of the best-selling keyboards in Vietnam, here as a kit for your own switches and keycaps. A 75% board with gasket mount, a knob, and three ways to connect.',
    specs: {
      kind: 'keyboard-kit',
      layout: '75',
      mount: 'gasket',
      caseMaterial: 'abs',
      switchPins: 5,
      wireless: true,
    },
    variants: [
      [
        'F75-BLUE',
        'Sea Salt Blue',
        800_000,
        colours('#8fb4d6', '#e4ecf3', '#f4f6f8'),
      ],
      ['F75-WHITE', 'White', 800_000, colours('#f0f1f2', '#d5d9de', '#9aa1ab')],
      ['F75-BLACK', 'Black', 800_000, colours('#292a2f', '#404249', '#8b9099')],
      [
        'F75-GREEN',
        'Cedar Green',
        800_000,
        colours('#7d9c86', '#e3eae2', '#f1f3ee'),
      ],
    ],
  },
  {
    slug: 'keyboard-assembly',
    name: 'Keyboard assembly',
    brand: 'Lach Cach',
    description:
      'We put your parts together, test every key and send you a keyboard that is ready to type on.',
    specs: { kind: 'service' },
    variants: [
      [
        'ASSEMBLY',
        'Built and tested',
        250_000,
        colours('#c5ceda', '#4f5d75', '#bf311b'),
      ],
      [
        'ASSEMBLY-LUBED',
        'Switches lubed by hand, built and tested',
        690_000,
        colours('#c5ceda', '#4f5d75', '#d99a2b'),
      ],
    ],
  },
];
