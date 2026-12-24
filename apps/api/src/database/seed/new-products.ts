import type {
  KeyboardKitSpecs,
  KeycapSetSpecs,
  SwitchSpecs,
} from '../../modules/catalog/domain/product-specs.js';
import {
  allLayouts,
  boxes,
  colours,
  withoutNumberPad,
  type SeedProduct,
} from './seed-product.js';

/** Hot-swap, for five pins, wireless and in gaskets, like most of them. */
const kit = (
  layout: KeyboardKitSpecs['layout'],
  caseMaterial: KeyboardKitSpecs['caseMaterial'],
  plate: NonNullable<KeyboardKitSpecs['plate']>,
  others: Partial<KeyboardKitSpecs> = {},
): KeyboardKitSpecs => ({
  kind: 'keyboard-kit',
  layout,
  mount: 'gasket',
  caseMaterial,
  plate,
  switchPins: 5,
  wireless: true,
  ...others,
});

type Plastic = NonNullable<SwitchSpecs['top']>;

const switchOf = (
  feel: SwitchSpecs['feel'],
  actuationGrams: number,
  travelMm: number,
  /** Top, bottom and stem. */
  [top, bottom, stem]: [Plastic, Plastic, Plastic?],
  others: Partial<SwitchSpecs> = {},
): SwitchSpecs => ({
  kind: 'switch',
  feel,
  pins: 5,
  actuationGrams,
  travelMm,
  silent: false,
  top,
  bottom,
  ...(stem && { stem }),
  ...others,
});

const keycaps = (
  profile: KeycapSetSpecs['profile'],
  material: KeycapSetSpecs['material'],
  layouts: KeycapSetSpecs['layouts'],
  thicknessMm?: number,
): KeycapSetSpecs => ({
  kind: 'keycap-set',
  profile,
  material,
  layouts,
  ...(thicknessMm && { thicknessMm }),
});

const kits: SeedProduct[] = [
  {
    slug: 'kbdfans-holy60',
    name: 'Holy60',
    brand: 'KBDfans',
    description:
      'A 60% board in a clear polycarbonate case, so you see everything inside. Light goes right through it, and a plastic case sounds softer than a metal one.',
    specs: kit('60', 'polycarbonate', 'aluminium', {
      mount: 'tray',
      wireless: false,
    }),
    variants: [
      [
        'HOLY60-CLEAR',
        'Clear',
        4_960_000,
        colours('#dfe5e8', '#33353a', '#8d929b'),
      ],
    ],
  },
  {
    slug: 'keychron-v3-max',
    name: 'Keychron V3 Max',
    brand: 'Keychron',
    description:
      'A TKL board without switches and keycaps. An ABS case instead of metal keeps it light and the price low, and QMK and VIA remap every key.',
    specs: kit('tkl', 'abs', 'polycarbonate'),
    variants: [
      [
        'V3MAX-BLACK',
        'Carbon Black',
        2_490_000,
        colours('#303136', '#1f2024', '#55585f'),
      ],
    ],
  },
  {
    slug: 'aula-f87-pro',
    name: 'AULA F87 Pro',
    brand: 'AULA',
    description:
      'The TKL sibling of the F75, here as a kit for your own switches and keycaps. Gasket mount, foam already inside, and a light bar over the arrow keys.',
    specs: kit('tkl', 'abs', 'polycarbonate'),
    variants: [
      [
        'F87PRO-WHITE',
        'White',
        1_190_000,
        colours('#f0f1f2', '#d5d9de', '#9aa1ab'),
      ],
      [
        'F87PRO-BLACK',
        'Black',
        1_190_000,
        colours('#292a2f', '#404249', '#8b9099'),
      ],
    ],
  },
  {
    slug: 'weikav-lucky65-v2',
    name: 'Lucky65 V2',
    brand: 'Weikav',
    description:
      'An aluminium 65% kit for little more than a plastic one costs. FR4 plate, gasket mount, wireless, and a plain case without a knob.',
    specs: kit('65', 'aluminium', 'fr4', { mount: 'pcb-gasket' }),
    variants: [
      [
        'LUCKY65-SILVER',
        'Silver',
        2_190_000,
        colours('#c6c9cd', '#3a3d43', '#8d929b'),
      ],
      [
        'LUCKY65-BLACK',
        'Black',
        2_190_000,
        colours('#28292d', '#3b3d43', '#85898f'),
      ],
      [
        'LUCKY65-GREEN',
        'Green',
        2_190_000,
        colours('#4f6f5c', '#3a3d43', '#a9bfae'),
      ],
      [
        'LUCKY65-PURPLE',
        'Purple',
        2_190_000,
        colours('#8b7bb0', '#3a3d43', '#cfc5e0'),
      ],
    ],
  },
  {
    slug: 'keychron-v5-max',
    name: 'Keychron V5 Max',
    brand: 'Keychron',
    description:
      'All the keys of a full-size keyboard, number pad included, moved together into 96%. ABS case, gasket mount, a knob, and QMK and VIA to remap it.',
    specs: kit('96', 'abs', 'polycarbonate'),
    variants: [
      [
        'V5MAX-BLACK',
        'Carbon Black',
        2_610_000,
        colours('#303136', '#1f2024', '#55585f'),
      ],
    ],
  },
  {
    slug: 'kbdfans-class60-v2',
    name: 'Class60 V2',
    brand: 'KBDfans',
    description:
      'A classic 60% board with a brass weight in the bottom and a strip of light along the back. The plate is screwed to the top case, which gives it a firm, clear sound.',
    specs: kit('60', 'aluminium', 'aluminium', {
      mount: 'isolated-top',
      otherMounts: ['gasket'],
      wireless: false,
    }),
    variants: [
      [
        'CLASS60-NAVY',
        'Navy',
        6_960_000,
        colours('#263450', '#b9bec6', '#c9a85c'),
      ],
      [
        'CLASS60-GREEN',
        'Retro Green',
        6_960_000,
        colours('#5f7a66', '#b9bec6', '#c9a85c'),
      ],
      [
        'CLASS60-ORANGE',
        'Pumpkin Orange',
        6_960_000,
        colours('#d2692e', '#b9bec6', '#c9a85c'),
      ],
      [
        'CLASS60-SILVER',
        'Silver',
        6_960_000,
        colours('#c6c9cd', '#8e949c', '#c9a85c'),
      ],
    ],
  },
  {
    slug: 'aula-f99-pro',
    name: 'AULA F99 Pro',
    brand: 'AULA',
    description:
      'The F75 with a number pad. A 96% board with a gasket mount, a knob and a battery of 8,000 mAh, here as a kit for your own switches and keycaps.',
    specs: kit('96', 'abs', 'polycarbonate'),
    variants: [
      [
        'F99PRO-WHITE',
        'White',
        1_390_000,
        colours('#f0f1f2', '#d5d9de', '#9aa1ab'),
      ],
      [
        'F99PRO-BLACK',
        'Black',
        1_390_000,
        colours('#292a2f', '#404249', '#8b9099'),
      ],
      [
        'F99PRO-BLUE',
        'Blue',
        1_390_000,
        colours('#8fb4d6', '#e4ecf3', '#f4f6f8'),
      ],
    ],
  },
  {
    slug: 'keychron-q2-max',
    name: 'Keychron Q2 Max',
    brand: 'Keychron',
    description:
      'The 65% board of the Q series: a full-metal case with a knob, a double gasket design, and arrow keys that stand on their own.',
    specs: kit('65', 'aluminium', 'polycarbonate'),
    variants: [
      [
        'Q2MAX-BLACK',
        'Carbon Black',
        5_450_000,
        colours('#2c2d31', '#1d1e21', '#6a6d74'),
      ],
      [
        'Q2MAX-WHITE',
        'Shell White',
        5_450_000,
        colours('#ebe9e3', '#cfcdc6', '#a9a79f'),
      ],
    ],
  },
  {
    slug: 'qwertykeys-neo60-core',
    name: 'Neo60 Core',
    brand: 'Qwertykeys',
    description:
      'The smallest of the Neo family. A milled 60% case, gasket mount, and a choice of plates from its maker. It comes to us with the one in PP.',
    specs: kit('60', 'aluminium', 'pp', {
      mount: 'pcb-gasket',
      otherMounts: ['o-ring'],
    }),
    variants: [
      [
        'NEO60-TEAL',
        'Teal',
        2_610_000,
        colours('#2f6c70', '#e6e8e6', '#a8c9c6'),
      ],
      ['NEO60-RED', 'Red', 2_610_000, colours('#a3282c', '#e6e8e6', '#dba7a4')],
      [
        'NEO60-RETRO',
        'Retro White',
        2_730_000,
        colours('#e5ddcb', '#d9d5c9', '#8c8371'),
      ],
      [
        'NEO60-BLACK',
        'Black',
        2_610_000,
        colours('#27282c', '#d9dbde', '#85898f'),
      ],
    ],
  },
  {
    slug: 'kbdfans-athena-75',
    name: 'Athena 75',
    brand: 'KBDfans',
    description:
      'A 75% board with a small screen next to the function keys. Top mount, a steep nine degrees, and stabilisers that are already lubed.',
    specs: kit('75', 'aluminium', 'aluminium', {
      mount: 'top',
      otherMounts: ['pcb-gasket'],
      wireless: false,
    }),
    variants: [
      [
        'ATHENA75-BLUE',
        'Light Blue',
        4_610_000,
        colours('#7fa3c7', '#33353a', '#dfe6ee'),
      ],
      [
        'ATHENA75-PURPLE',
        'Light Purple',
        4_610_000,
        colours('#a593c9', '#33353a', '#e2dcec'),
      ],
      [
        'ATHENA75-GREEN',
        'Pine Green',
        4_610_000,
        colours('#2f5a48', '#33353a', '#9fbcae'),
      ],
      [
        'ATHENA75-BLACK',
        'Black',
        4_610_000,
        colours('#26272b', '#33353a', '#85898f'),
      ],
    ],
  },
  {
    slug: 'keychron-q5-max',
    name: 'Keychron Q5 Max',
    brand: 'Keychron',
    description:
      'More than two kilograms of aluminium, with a number pad and a knob. The 96% board for people who type numbers all day and want it to stay in place.',
    specs: kit('96', 'aluminium', 'polycarbonate'),
    variants: [
      [
        'Q5MAX-BLACK',
        'Carbon Black',
        5_680_000,
        colours('#2c2d31', '#1d1e21', '#6a6d74'),
      ],
      [
        'Q5MAX-WHITE',
        'Shell White',
        5_680_000,
        colours('#ebe9e3', '#cfcdc6', '#a9a79f'),
      ],
    ],
  },
  {
    slug: 'qwertykeys-qk80-mk2',
    name: 'QK80 MK2',
    brand: 'Qwertykeys',
    description:
      'A TKL board whose plate rests on leaf springs, so it gives way a little under your fingers. A screen takes the place of three navigation keys.',
    specs: kit('tkl', 'aluminium', 'aluminium', { mount: 'leaf-spring' }),
    variants: [
      [
        'QK80-ICE',
        'Ice Blue',
        6_060_000,
        colours('#a9c4d8', '#e8edf1', '#dfe8ee'),
      ],
      [
        'QK80-PINK',
        'Pink',
        6_060_000,
        colours('#e9bcc4', '#f3e8ea', '#f7eef0'),
      ],
      [
        'QK80-TEA',
        'Bubble Tea',
        6_060_000,
        colours('#b79a7c', '#e9e0d2', '#efe6d8'),
      ],
      ['QK80-RED', 'Red', 6_060_000, colours('#a3282c', '#d9dbde', '#e3bdb8')],
    ],
  },
  {
    slug: 'qwertykeys-neo98',
    name: 'Neo98',
    brand: 'Qwertykeys',
    description:
      'The Neo75 with a number pad beside it. A slim milled case with a narrow frame, gasket mount, and three ways to connect.',
    specs: kit('96', 'aluminium', 'aluminium', { otherMounts: ['top'] }),
    variants: [
      [
        'NEO98-ROSE',
        'Dusty Rose',
        4_320_000,
        colours('#c08a8f', '#e9e0e0', '#e6cdcf'),
      ],
      [
        'NEO98-SAGE',
        'Sage',
        4_320_000,
        colours('#a3b39a', '#e4e8df', '#6d7f66'),
      ],
      [
        'NEO98-SILVER',
        'Silver',
        4_320_000,
        colours('#c3c7cc', '#8e949c', '#5d636c'),
      ],
      [
        'NEO98-BLACK',
        'Black',
        4_320_000,
        colours('#27282c', '#3e4047', '#85898f'),
      ],
    ],
  },
  {
    slug: 'rainy-75',
    name: 'Rainy 75',
    brand: 'WOBKEY',
    description:
      'The keyboard that made “rain drops” a word for a sound. An aluminium 75% case with a lot of foam and an FR4 plate. You hear this very board all over our shop, because it was recorded.',
    specs: kit('75', 'aluminium', 'fr4'),
    variants: [
      [
        'RAINY75-SILVER',
        'Silver',
        2_890_000,
        colours('#c9ccd0', '#e4e6e8', '#8d929b'),
      ],
      [
        'RAINY75-WHITE',
        'White',
        2_890_000,
        colours('#f0f0ee', '#d8dadd', '#a7adb6'),
      ],
      [
        'RAINY75-BLUE',
        'Blue',
        2_890_000,
        colours('#6f94bd', '#dfe6ee', '#c7d5e4'),
      ],
    ],
  },
  {
    slug: 'qwertykeys-neo75',
    name: 'Neo75',
    brand: 'Qwertykeys',
    description:
      'The 75% board of the Neo family, with the arrow keys set apart and no knob. Milled aluminium, gasket mount, and colours that are hard to choose from.',
    specs: kit('75', 'aluminium', 'aluminium', { otherMounts: ['top'] }),
    variants: [
      [
        'NEO75-ORANGE',
        'Orange',
        4_030_000,
        colours('#d9743a', '#e9e4dc', '#f0d3bf'),
      ],
      [
        'NEO75-TEAL',
        'Teal',
        4_030_000,
        colours('#2f6c70', '#d5dedd', '#a8c9c6'),
      ],
      [
        'NEO75-SLATE',
        'Slate Blue',
        4_030_000,
        colours('#5c6f8a', '#d8dee5', '#c7ced7'),
      ],
      [
        'NEO75-BLACK',
        'Black',
        4_030_000,
        colours('#27282c', '#3e4047', '#85898f'),
      ],
    ],
  },
  {
    slug: 'cannonkeys-bakeneko65-cnc',
    name: 'Bakeneko65 CNC',
    brand: 'CannonKeys',
    description:
      'One silicone ring holds the whole keyboard in a case milled from a single block. No screws inside, a lot of bounce, and an open-source design by kkatano that made this mount famous.',
    specs: kit('65', 'aluminium', 'fr4', { mount: 'o-ring', wireless: false }),
    variants: [
      [
        'BAKE65-LILAC',
        'Lilac',
        5_660_000,
        colours('#b3a6cf', '#26272b', '#8d80ad'),
      ],
      [
        'BAKE65-NAVY',
        'Navy',
        5_660_000,
        colours('#454a72', '#26272b', '#30345a'),
      ],
      [
        'BAKE65-SILVER',
        'Silver',
        5_660_000,
        colours('#c6c8cc', '#26272b', '#9a9da3'),
      ],
      [
        'BAKE65-BLACK',
        'Black',
        5_660_000,
        colours('#35363a', '#26272b', '#55565b'),
      ],
    ],
  },
  {
    slug: 'drop-ctrl-v2',
    name: 'CTRL V2',
    brand: 'Drop',
    description:
      'The top of the case is the plate. The switches click straight into one solid piece of aluminium, so nothing gives and every key ends firmly. A tenkeyless classic, now with foam inside and sockets for 5-pin switches.',
    specs: kit('tkl', 'aluminium', 'aluminium', {
      mount: 'integrated-plate',
      wireless: false,
    }),
    variants: [
      [
        'CTRL2-BLACK',
        'Black',
        4_350_000,
        colours('#232427', '#232427', '#3a3b40'),
      ],
      [
        'CTRL2-GREY',
        'Space Gray',
        4_350_000,
        colours('#6d7076', '#6d7076', '#8d9096'),
      ],
    ],
  },
  {
    slug: 'akko-spr67',
    name: 'SPR67',
    brand: 'Akko',
    description:
      'The plate stands on seven coil springs and nothing else, so every key bounces. Three sets of springs are in the box, from soft to firm, and so are an FR4 and a POM plate.',
    specs: kit('65', 'aluminium', 'fr4', { mount: 'spring', wireless: false }),
    variants: [
      [
        'SPR67-BLUE',
        'Blue',
        3_190_000,
        colours('#8fc7f5', '#1b1c1f', '#b8995a'),
      ],
      [
        'SPR67-LILAC',
        'Lilac',
        3_190_000,
        colours('#d6bff0', '#1b1c1f', '#b8995a'),
      ],
      [
        'SPR67-WHITE',
        'White',
        3_190_000,
        colours('#eeeeec', '#1b1c1f', '#b8995a'),
      ],
      [
        'SPR67-GREY',
        'Space Gray',
        3_190_000,
        colours('#55575d', '#1b1c1f', '#b8995a'),
      ],
    ],
  },
  {
    slug: 'wind-x80',
    name: 'WIND X80',
    brand: 'Wind Studio',
    description:
      'A heavy tenkeyless board with F13 and a split right Shift. It comes with gaskets, for the plate or for the circuit board, and we add the thick aluminium plate that turns it into a sandwich mount.',
    specs: kit('tkl', 'aluminium', 'aluminium', {
      otherMounts: ['pcb-gasket', 'sandwich'],
      wireless: false,
    }),
    variants: [
      [
        'WINDX80-VIOLET',
        'Violet',
        9_720_000,
        colours('#6b3f5c', '#8a8b90', '#4bbfc0'),
      ],
      [
        'WINDX80-GOLD',
        'Dark Gold',
        9_720_000,
        colours('#665c50', '#8a8b90', '#4bbfc0'),
      ],
      [
        'WINDX80-SILVER',
        'Silver',
        9_720_000,
        colours('#d3d4da', '#8a8b90', '#4bbfc0'),
      ],
      [
        'WINDX80-BLACK',
        'Black',
        9_720_000,
        colours('#2b2d33', '#8a8b90', '#4bbfc0'),
      ],
    ],
  },
];

const switches: SeedProduct[] = [
  {
    slug: 'cherry-mx-clear',
    name: 'Cherry MX Clear',
    brand: 'Cherry',
    description:
      'The firm brother of the MX Brown. The same idea with a much clearer bump and a 65 g spring that pushes back, for people who find a Brown too shy.',
    specs: switchOf('tactile', 65, 4, ['nylon', 'nylon', 'pom'], { pins: 3 }),
    variants: boxes('MXCLEAR', colours('#1f2023', '#2b2c30', '#eceef0'), {
      10: 230_000,
    }),
  },
  {
    slug: 'gateron-milky-yellow-pro',
    name: 'Gateron Milky Yellow Pro',
    brand: 'Gateron',
    description:
      'The switch that everybody recommends when money is tight. Milky nylon housings and factory lube give it a deeper, rounder sound than its price suggests.',
    specs: switchOf('linear', 50, 4, ['nylon', 'nylon', 'pom']),
    variants: boxes('MILKYPRO', colours('#ebe5d6', '#f3efe4', '#f2cf2f'), {
      45: 350_000,
      110: 700_000,
    }),
  },
  {
    slug: 'gateron-pro-black',
    name: 'Gateron G Pro 3.0 Black',
    brand: 'Gateron',
    description:
      'A firm linear switch, lubed at the factory. The clear top lets the light through, and the 60 g spring keeps you from pressing a key by accident.',
    specs: switchOf('linear', 60, 4, ['pc', 'nylon', 'pom'], { pins: 3 }),
    variants: boxes('GPROBLACK', colours('#ece8e0', '#eef1f3', '#26272b'), {
      45: 300_000,
      110: 700_000,
    }),
  },
  {
    slug: 'kailh-box-red-v2',
    name: 'Kailh BOX Red V2',
    brand: 'Kailh',
    description:
      'A light linear switch whose stem runs in a box of its own. That keeps dust and water off the contact and stops the keycap from wobbling.',
    specs: switchOf('linear', 40, 3.6, ['pc', 'nylon', 'pom']),
    variants: boxes('BOXREDV2', colours('#2a2b2f', '#dfe4e8', '#dc3a2c'), {
      45: 420_000,
      110: 930_000,
    }),
  },
  {
    slug: 'kailh-box-white-v2',
    name: 'Kailh BOX White V2',
    brand: 'Kailh',
    description:
      'A click bar makes the sound here, not a loose slider. That gives a short, crisp click that is thinner and lighter than the one of a BOX Navy.',
    specs: switchOf('clicky', 45, 3.6, ['pc', 'nylon', 'pom']),
    variants: boxes('BOXWHITEV2', colours('#2a2b2f', '#dfe4e8', '#f2f3f4'), {
      45: 420_000,
      110: 930_000,
    }),
  },
  {
    slug: 'kailh-box-jade',
    name: 'Kailh BOX Jade',
    brand: 'Kailh',
    description:
      'The thick click bar of the BOX Navy with a lighter spring. Loud, sharp, and one of the most satisfying clicks there is.',
    specs: switchOf('clicky', 50, 3.6, ['pc', 'nylon', 'pom'], { pins: 3 }),
    variants: boxes('BOXJADE', colours('#e9e6da', '#eef1ee', '#9fd3a4'), {
      45: 350_000,
      110: 700_000,
    }),
  },
  {
    slug: 'haimu-sea-salt',
    name: 'Haimu Sea Salt',
    brand: 'Haimu',
    description:
      'A colourful linear switch with a short travel, for next to nothing. A good first set to try out before you spend more.',
    specs: switchOf('linear', 47, 3.6, ['pc', 'nylon', 'pom']),
    variants: boxes('SEASALT', colours('#58b0b4', '#cfe9ea', '#efb866'), {
      45: 190_000,
      110: 460_000,
    }),
  },
  {
    slug: 'everglide-crystal-purple',
    name: 'Everglide Crystal Purple',
    brand: 'Everglide',
    description:
      'A tactile switch in a housing that is clear from top to bottom, with a purple stem inside. Made for keyboards that glow.',
    specs: switchOf('tactile', 55, 4, ['pc', 'pc']),
    variants: boxes('CRYSTAL', colours('#e6e4ee', '#eeedf4', '#8f6fc4'), {
      10: 220_000,
    }),
  },
  {
    slug: 'akko-v3-cream-yellow-pro',
    name: 'Akko V3 Cream Yellow Pro',
    brand: 'Akko',
    description:
      'A long stem hits the bottom after 3.3 mm. That shortens the way down and makes the sound cleaner and brighter than on a classic linear switch.',
    specs: switchOf('linear', 50, 3.3, ['pc', 'nylon', 'pom']),
    variants: boxes('CREAMYELLOW', colours('#efe6c8', '#f3efdf', '#f0c93a'), {
      45: 290_000,
    }),
  },
  {
    slug: 'epomaker-wisteria',
    name: 'Epomaker Wisteria',
    brand: 'Epomaker',
    description:
      'A light linear switch in lilac with a pale green stem. Lubed at the factory, with a short travel and a soft landing.',
    specs: switchOf('linear', 45, 3.6, ['pc', 'nylon', 'pom']),
    variants: boxes('WISTERIA', colours('#b3a9d6', '#e6e3f0', '#cfe3b4'), {
      35: 250_000,
      100: 620_000,
    }),
  },
  {
    slug: 'gateron-smoothie',
    name: 'Gateron Smoothie',
    brand: 'Gateron',
    description:
      'All of it is POM, a slippery plastic that needs hardly any grease. It moves without a scratch and sounds soft and low.',
    specs: switchOf('linear', 40, 3.6, ['pom', 'pom', 'pom']),
    variants: boxes('SMOOTHIE', colours('#ecebe0', '#f3f2ea', '#f7f7f1'), {
      10: 90_000,
    }),
  },
  {
    slug: 'gateron-jupiter-banana',
    name: 'Gateron Jupiter Banana',
    brand: 'Gateron',
    description:
      'A strong bump at the very top, followed by a spring in two stages. More to feel than on a Brown, without a click.',
    specs: switchOf('tactile', 59, 3.4, ['pc', 'nylon', 'pom']),
    variants: boxes('BANANA', colours('#e9e6d6', '#f0efe6', '#efe27a'), {
      110: 700_000,
    }),
  },
  {
    slug: 'kailh-box-winter',
    name: 'Kailh BOX Winter',
    brand: 'Kailh',
    description:
      'Icy blue all over. A tactile switch that starts light, with its bump right at the top and the steady stem of all BOX switches.',
    specs: switchOf('tactile', 38, 3.6, ['pc', 'nylon', 'pom']),
    variants: boxes('BOXWINTER', colours('#8ec5e2', '#b5dbee', '#a5d2e9'), {
      45: 580_000,
      110: 1_280_000,
    }),
  },
  {
    slug: 'gateron-melodic',
    name: 'Gateron Melodic',
    brand: 'Gateron',
    description:
      'A clicky switch without a loose slider inside. Its click comes from a small leaf, which gives a clear, high note without the rattle.',
    specs: switchOf('clicky', 60, 4, ['pc', 'nylon', 'pom']),
    variants: boxes('MELODIC', colours('#8db8e3', '#dde8f3', '#f2b9b8'), {
      10: 190_000,
    }),
  },
  {
    slug: 'epomaker-sea-salt-silent-v3',
    name: 'Epomaker Sea Salt Silent V3',
    brand: 'Epomaker',
    description:
      'A quiet linear switch for shared rooms. Small dampers on the stem take the noise out of both ends of the travel.',
    specs: switchOf('linear', 45, 3.5, ['pc', 'nylon', 'pom'], {
      silent: true,
    }),
    variants: boxes('SILENTSALT', colours('#a5d6da', '#e6f1f2', '#f0d07a'), {
      35: 440_000,
    }),
  },
  {
    slug: 'sillyworks-waverider-v2',
    name: 'Waverider V2',
    brand: 'HMX',
    description:
      'A tactile switch by Sillyworks, made by HMX. A round bump and a short travel, in a housing as dark as the sea at night.',
    specs: switchOf('tactile', 50, 3.8, ['pc', 'nylon', 'pom']),
    variants: boxes('WAVERIDER', colours('#1d2f5e', '#2b4378', '#d8dce2'), {
      10: 70_000,
    }),
  },
  {
    slug: 'kailh-midnight-pro-silent',
    name: 'Kailh Midnight Pro Silent',
    brand: 'Kailh',
    description:
      'A silent linear switch in smoky black, with a full 4 mm of travel. What is left of the sound is a soft, low thud.',
    specs: switchOf('linear', 45, 4, ['pc', 'nylon', 'pom'], { silent: true }),
    variants: boxes('MIDNIGHT', colours('#2b2c31', '#55575e', '#3b3d43'), {
      45: 580_000,
      110: 1_350_000,
    }),
  },
  {
    slug: 'gateron-aliaz',
    name: 'Gateron Aliaz',
    brand: 'Gateron',
    description:
      'Silent and tactile at once, which few switches are. You feel every press, and nobody else has to know about it.',
    specs: switchOf('tactile', 60, 4, ['pc', 'pc', 'pom'], { silent: true }),
    variants: boxes('ALIAZ', colours('#efdcdc', '#f3e8e8', '#e2417f'), {
      45: 880_000,
      110: 2_060_000,
    }),
  },
  {
    slug: 'cherry-mx2a-silent-red',
    name: 'Cherry MX2A Silent Red',
    brand: 'Cherry',
    description:
      'The MX Red with dampers in the stem, in the new version that Cherry lubes at the factory. A classic for offices.',
    specs: switchOf('linear', 45, 3.7, ['pc', 'nylon', 'pom'], {
      silent: true,
      pins: 5,
    }),
    variants: boxes('MX2ASILENT', colours('#e4e4d8', '#eef0ea', '#e26a5e'), {
      45: 700_000,
      110: 1_460_000,
    }),
  },
  {
    slug: 'gateron-baby-kangaroo-2',
    name: 'Gateron Baby Kangaroo 2.0',
    brand: 'Gateron',
    description:
      'One of the strongest bumps you can buy ready-made. It starts at once and ends with a loud, bright landing after 3.4 mm.',
    specs: switchOf('tactile', 59, 3.4, ['pc', 'nylon', 'pom']),
    variants: boxes('KANGAROO', colours('#ebe5d3', '#f0efe6', '#7fdc9e'), {
      45: 650_000,
      110: 1_510_000,
    }),
  },
  {
    slug: 'hmx-saru-v2',
    name: 'HMX Saru V2',
    brand: 'HMX',
    description:
      'A tactile switch in the brown and orange of a monkey, which is what its name means. It lands after only 2.9 mm, with a full, dry sound.',
    specs: switchOf('tactile', 48, 2.9, ['nylon', 'nylon', 'pom']),
    variants: boxes('SARU', colours('#8a5a3a', '#efe9df', '#e2703a'), {
      10: 160_000,
    }),
  },
  {
    slug: 'gazzew-boba-u4t',
    name: 'Gazzew Boba U4T',
    brand: 'Gazzew',
    description:
      'The tactile switch people name first when they talk about “thock”. A big, round bump and a deep landing, in a tight housing that hardly wobbles.',
    specs: {
      kind: 'switch',
      feel: 'tactile',
      pins: 5,
      actuationGrams: 62,
      travelMm: 3.6,
      silent: false,
    },
    variants: boxes('BOBAU4T', colours('#d9d6cd', '#e6e4dc', '#b9a68c'), {
      10: 310_000,
    }),
  },
  {
    slug: 'epomaker-creamy-jade',
    name: 'Epomaker Creamy Jade',
    brand: 'Epomaker',
    description:
      'The stem is made of POK, a hard plastic that slides very well. Light, smooth from the first press, and with the creamy sound it is named after.',
    specs: switchOf('linear', 45, 3.6, ['pc', 'nylon', 'pok']),
    variants: boxes('CREAMYJADE', colours('#c3d6da', '#bfe0e6', '#cfe6ea'), {
      100: 490_000,
    }),
  },
  {
    slug: 'gateron-oil-king',
    name: 'Gateron Oil King',
    brand: 'Gateron',
    description:
      'Black from top to bottom, with the plastic of the Ink switches in the lower half. Generously lubed at the factory, and one of the deepest linear switches.',
    specs: switchOf('linear', 55, 4, ['nylon', 'blend', 'pom']),
    variants: boxes('OILKING', colours('#1d1e21', '#26272b', '#2f3035'), {
      45: 700_000,
      110: 1_510_000,
    }),
  },
];

const keycapSets: SeedProduct[] = [
  {
    slug: 'keychron-black-transparent',
    name: 'Keychron Black Transparent',
    brand: 'Keychron',
    description:
      'Smoky, see-through keycaps that let the light of the keyboard shine out of every key. Polycarbonate in OSA profile, 136 keys.',
    specs: keycaps('osa', 'pc', allLayouts),
    variants: [
      [
        'KCSMOKE-BLACK',
        'Full set',
        460_000,
        colours('#33343a', '#33343a', '#33343a'),
      ],
    ],
  },
  {
    slug: 'keychron-osa-double-shot',
    name: 'Keychron OSA Double-Shot',
    brand: 'Keychron',
    description:
      'As low as OEM keycaps, but with round, dished tops like SA. Double-shot PBT, 141 keys, in the shape that Keychron puts on its own keyboards.',
    specs: keycaps('osa', 'pbt', allLayouts),
    variants: [
      [
        'KCOSA-BLUE',
        'Blue and White',
        790_000,
        colours('#f1f2f4', '#3f56a3', '#d83a3e'),
      ],
      [
        'KCOSA-BLACK',
        'White on Black',
        790_000,
        colours('#2b2c30', '#2b2c30', '#d1484a'),
      ],
      ['KCOSA-GREY', 'Grey', 790_000, colours('#73767c', '#45474d', '#e8702a')],
      [
        'KCOSA-YELLOW',
        'Grey and Yellow',
        790_000,
        colours('#8a8d92', '#6e7177', '#dcc637'),
      ],
    ],
  },
  {
    slug: 'keychron-ksa-double-shot',
    name: 'Keychron KSA Double-Shot',
    brand: 'Keychron',
    description:
      'Tall, sculpted keycaps with round tops, a little lower than SA. The large hollow under each key gives a deeper sound. Double-shot PBT.',
    specs: keycaps('ksa', 'pbt', allLayouts),
    variants: [
      [
        'KCKSA-BLUE',
        'Dark Blue',
        810_000,
        colours('#2c4450', '#1c2531', '#2c9bd8'),
      ],
      [
        'KCKSA-WHITE',
        'White and Grey',
        810_000,
        colours('#f0efea', '#c4c6ca', '#cf2f36'),
      ],
      [
        'KCKSA-BLACK',
        'White on Black',
        810_000,
        colours('#33353a', '#26272b', '#45474d'),
      ],
    ],
  },
  {
    slug: 'keychron-cherry-colours',
    name: 'Keychron Cherry Two-Tone',
    brand: 'Keychron',
    description:
      'Double-shot PBT in Cherry profile, with enough extra keys and space bars for nearly every keyboard. In sand and caramel, or in black and mint.',
    specs: keycaps('cherry', 'pbt', allLayouts),
    variants: [
      [
        'KCTWOTONE-CAMEL',
        'Camel',
        930_000,
        colours('#f3f1ea', '#d8cfb9', '#cf9a5a'),
      ],
      [
        'KCTWOTONE-MINT',
        'Hacker Mint',
        930_000,
        colours('#2b2c30', '#6c6f74', '#45cda4'),
      ],
    ],
  },
  {
    slug: 'pbtfans-classic',
    name: 'PBTfans Classic',
    brand: 'KBDfans',
    description:
      'Two shades of warm beige, like the keyboards of the eighties. PBT in Cherry profile with a number pad, for a fraction of what a GMK set costs.',
    specs: keycaps('cherry', 'pbt', allLayouts),
    variants: [
      [
        'PBTF-CLASSIC',
        'Base kit',
        1_130_000,
        colours('#ebe6d6', '#c9c3ab', '#c9c3ab'),
      ],
    ],
  },
  {
    slug: 'pbtfans-basic-weeb',
    name: 'PBTfans Basic Weeb',
    brand: 'KBDfans',
    description:
      'Black on white and white on black, with Japanese characters next to the letters. PBT in Cherry profile, without a number pad.',
    specs: keycaps('cherry', 'pbt', withoutNumberPad),
    variants: [
      [
        'PBTF-WEEB',
        'Base kit',
        2_180_000,
        colours('#e9eaec', '#1f2023', '#1f2023'),
      ],
    ],
  },
  {
    slug: 'pbtfans-antelope-canyon',
    name: 'PBTfans Antelope Canyon',
    brand: 'KBDfans',
    description:
      'Sand, stone and the orange that the sun leaves on the canyon walls. PBT in Cherry profile, 1.3 mm thick, number pad included.',
    specs: keycaps('cherry', 'pbt', allLayouts, 1.3),
    variants: [
      [
        'PBTF-CANYON',
        'Base kit',
        2_000_000,
        colours('#dad5c8', '#aaa38f', '#d9702f'),
      ],
    ],
  },
  {
    slug: 'pbtfans-solch',
    name: 'PBTfans Solch',
    brand: 'KBDfans',
    description:
      'The greys of a Dolch computer with a splash of turquoise. Double-shot ABS in Cherry profile, which gets a soft shine with use.',
    specs: keycaps('cherry', 'abs', withoutNumberPad),
    variants: [
      [
        'PBTF-SOLCH',
        'Base kit',
        2_000_000,
        colours('#8b8178', '#3b3d41', '#25b7b7'),
      ],
    ],
  },
  {
    slug: 'cerakey-v2',
    name: 'Cerakey V2',
    brand: 'Cerakey',
    description:
      'Keycaps made of real ceramic, fired like a teacup. Cool to the touch, three times as heavy as plastic, and with a hard, clear sound that nothing else makes. 114 keys.',
    specs: keycaps('cherry', 'ceramic', allLayouts),
    variants: [
      [
        'CERAKEY-WHITE',
        'White',
        4_060_000,
        colours('#f5f5f2', '#f5f5f2', '#f5f5f2'),
      ],
      [
        'CERAKEY-BLACK',
        'Black',
        4_060_000,
        colours('#1d1e20', '#1d1e20', '#1d1e20'),
      ],
    ],
  },
  {
    slug: 'gmk-arcade',
    name: 'GMK CYL Arcade',
    brand: 'GMK',
    description:
      'Neon letters on nearly black keys, with hot pink in between, like the carpet of an arcade. Double-shot ABS in Cherry profile, without a number pad.',
    specs: keycaps('cherry', 'abs', withoutNumberPad, 1.5),
    variants: [
      [
        'GMK-ARCADE',
        'Base kit',
        3_920_000,
        colours('#26242b', '#1b1a20', '#ec3a6d'),
      ],
    ],
  },
  {
    slug: 'gmk-burgundy',
    name: 'GMK CYL Burgundy',
    brand: 'GMK',
    description:
      'Wine red letters with black all around. Double-shot ABS in Cherry profile, made in Germany, with a number pad.',
    specs: keycaps('cherry', 'abs', allLayouts, 1.5),
    variants: [
      [
        'GMK-BURGUNDY',
        'Base kit',
        4_060_000,
        colours('#8f1f2e', '#26272a', '#26272a'),
      ],
    ],
  },
  {
    slug: 'gmk-orange-alert',
    name: 'GMK CYL Orange Alert',
    brand: 'GMK',
    description:
      'Cream and warm grey with a bright orange that you cannot miss. Double-shot ABS in Cherry profile, without a number pad.',
    specs: keycaps('cherry', 'abs', withoutNumberPad, 1.5),
    variants: [
      [
        'GMK-ORANGE',
        'Base kit',
        3_990_000,
        colours('#eee6d5', '#bdb5a2', '#ee7a2c'),
      ],
    ],
  },
  {
    slug: 'gmk-just-mtnu',
    name: 'GMK Just MTNU',
    brand: 'GMK',
    description:
      'One grey, a little red, and the new MTNU shape: tall, with a round hollow in every key that catches the fingertip. Dyed PBT, 1.5 mm thick.',
    specs: keycaps('mtnu', 'pbt', allLayouts, 1.5),
    variants: [
      [
        'MTNU-VINTAGE',
        'Vintage',
        4_790_000,
        colours('#827d72', '#827d72', '#d8504a'),
      ],
      [
        'MTNU-MODERN',
        'Modern',
        4_790_000,
        colours('#8b8d90', '#8b8d90', '#ee4a4c'),
      ],
    ],
  },
  {
    slug: 'gmk-rainy-day-3',
    name: 'GMK CYL Rainy Day R3',
    brand: 'GMK',
    description:
      'Light grey, dark grey and a pale blue, like a window on a wet afternoon. Double-shot ABS in Cherry profile, with a number pad.',
    specs: keycaps('cherry', 'abs', allLayouts, 1.5),
    variants: [
      [
        'GMK-RAINYDAY',
        'Base kit',
        4_210_000,
        colours('#c3c5c7', '#45484d', '#bfe0e6'),
      ],
    ],
  },
  {
    slug: 'gmk-noire',
    name: 'GMK CYL Noire',
    brand: 'GMK',
    description:
      'Black with cream accents, and nothing else. Double-shot ABS in Cherry profile, made in Germany, with a number pad.',
    specs: keycaps('cherry', 'abs', allLayouts, 1.5),
    variants: [
      [
        'GMK-NOIRE',
        'Base kit',
        4_610_000,
        colours('#2b2b2c', '#2b2b2c', '#efe9d3'),
      ],
    ],
  },
  {
    slug: 'gmk-solarized-reborn',
    name: 'GMK CYL Solarized Reborn',
    brand: 'GMK',
    description:
      'The dark teal that programmers know from their editor, with letters in the colours of its syntax. Double-shot ABS in Cherry profile.',
    specs: keycaps('cherry', 'abs', allLayouts, 1.5),
    variants: [
      [
        'GMK-SOLARIZED',
        'Base kit',
        4_350_000,
        colours('#1f5564', '#15404d', '#15404d'),
      ],
    ],
  },
  {
    slug: 'gmk-greg-2',
    name: 'GMK CYL Greg 2',
    brand: 'GMK',
    description:
      'Greg is a dog, and this is his fur: yellow, white and black. A cheerful set in double-shot ABS and Cherry profile.',
    specs: keycaps('cherry', 'abs', allLayouts, 1.5),
    variants: [
      [
        'GMK-GREG',
        'Base kit',
        4_210_000,
        colours('#f3c613', '#f3f1ea', '#2b2c2e'),
      ],
    ],
  },
  {
    slug: 'gmk-mtnu-oblivion',
    name: 'GMK MTNU Oblivion',
    brand: 'GMK',
    description:
      'One of the best-known colourways for programmers, in PBT and the tall MTNU shape. In the original greys, or as Hagoromo with chalk white letters.',
    specs: keycaps('mtnu', 'pbt', allLayouts, 1.5),
    variants: [
      [
        'MTNU-HAGOROMO',
        'Hagoromo',
        4_790_000,
        colours('#eceae3', '#54585e', '#54585e'),
      ],
      [
        'MTNU-OBLIVION',
        'Base',
        4_790_000,
        colours('#6a7177', '#484c52', '#484c52'),
      ],
    ],
  },
];

/** One of each kind after the other, so that no page is all the same. */
const takeTurns = (groups: SeedProduct[][]): SeedProduct[] =>
  Array.from({ length: Math.max(...groups.map(({ length }) => length)) })
    .flatMap((_, turn) => groups.map((group) => group.at(-1 - turn)))
    .filter((product) => product !== undefined)
    .reverse();

/** Added in December 2026. Listed oldest first, like the others. */
export const newProducts = takeTurns([kits, switches, keycapSets]);
