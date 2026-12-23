import type { Appearance } from '../../modules/catalog/domain/product.js';
import type { ProductSpecs } from '../../modules/catalog/domain/product-specs.js';

export interface SeedProduct {
  slug: string;
  name: string;
  brand: string;
  description: string;
  specs: ProductSpecs;
  variants: [
    sku: string,
    name: string,
    priceVnd: number,
    colours: Appearance,
    /** For switches, which come in boxes. */
    packSize?: number,
  ][];
}

const colours = (base: string, detail: string, accent: string): Appearance => ({
  base,
  detail,
  accent,
});

/** Invented brands and products. Listed oldest first. */
export const seedProducts: SeedProduct[] = [
  {
    slug: 'canoe-60',
    name: 'Canoe 60',
    brand: 'Cloudworks',
    description:
      'The most compact 60% kit from Cloudworks: no function row, no arrow keys. The light ABS case is easy to carry around and makes a good first build.',
    specs: {
      kind: 'keyboard-kit',
      layout: '60',
      mount: 'tray',
      caseMaterial: 'abs',
      switchPins: 3,
      wireless: false,
    },
    variants: [
      [
        'CANOE60-WHITE',
        'Porcelain white',
        890_000,
        colours('#eceff2', '#c9d0d8', '#17233a'),
      ],
      [
        'CANOE60-BLACK',
        'Charcoal black',
        890_000,
        colours('#2a2f38', '#464e5b', '#f0462b'),
      ],
    ],
  },
  {
    slug: 'steady-red',
    name: 'Steady Red',
    brand: 'Tempo',
    description:
      'A linear switch with a 45 g spring that goes straight down without a bump. The safe choice if you do not know yet what you like.',
    specs: {
      kind: 'switch',
      feel: 'linear',
      pins: 3,
      actuationGrams: 45,
      travelMm: 4,
      silent: false,
    },
    variants: [
      [
        'STEADYRED-35',
        'Box of 35',
        175_000,
        colours('#23262d', '#dfe4ea', '#e2382c'),
        35,
      ],
    ],
  },
  {
    slug: 'snappy-blue',
    name: 'Snappy Blue',
    brand: 'Tempo',
    description:
      'A clicky switch with a crisp click on every press. Great fun when you are alone, worth a second thought in a shared office.',
    specs: {
      kind: 'switch',
      feel: 'clicky',
      pins: 3,
      actuationGrams: 50,
      travelMm: 4,
      silent: false,
    },
    variants: [
      [
        'SNAPPYBLUE-35',
        'Box of 35',
        175_000,
        colours('#23262d', '#dfe4ea', '#2873d9'),
        35,
      ],
    ],
  },
  {
    slug: 'white-paper',
    name: 'White Paper',
    brand: 'Kiln',
    description:
      'PBT keycaps in Cherry profile, in two tones of grey and white. The slightly rough surface does not turn shiny after years of typing.',
    specs: {
      kind: 'keycap-set',
      profile: 'cherry',
      material: 'pbt',
      layouts: ['60', '65', '75', 'tkl'],
    },
    variants: [
      [
        'WHITEPAPER-CHERRY',
        'Full set',
        690_000,
        colours('#f4f5f6', '#b9c1ca', '#5d6b7c'),
      ],
    ],
  },
  {
    slug: 'mist-65',
    name: 'Mist 65',
    brand: 'Cloudworks',
    description:
      'A 65% kit that keeps the arrow keys. The CNC-milled aluminium case holds the plate in gaskets for a soft feel and a deep sound. Connects over USB-C, Bluetooth and 2.4 GHz.',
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
        'MIST65-NAVY',
        'Night blue',
        2_890_000,
        colours('#25365a', '#c4cbd6', '#f2b233'),
      ],
      [
        'MIST65-SILVER',
        'Silver',
        2_790_000,
        colours('#c3c9d1', '#eef0f3', '#25365a'),
      ],
      [
        'MIST65-CORAL',
        'Coral',
        2_990_000,
        colours('#ea6a55', '#f6d9d2', '#25365a'),
      ],
    ],
  },
  {
    slug: 'timber-brown',
    name: 'Timber Brown',
    brand: 'Tempo',
    description:
      'A tactile switch with a round bump right at the top and no click. A balance between feedback for your fingers and quiet for everyone else.',
    specs: {
      kind: 'switch',
      feel: 'tactile',
      pins: 5,
      actuationGrams: 55,
      travelMm: 3.8,
      silent: false,
    },
    variants: [
      [
        'TIMBERBROWN-35',
        'Box of 35',
        245_000,
        colours('#ded3c3', '#f1ece3', '#7d4e2d'),
        35,
      ],
      [
        'TIMBERBROWN-70',
        'Box of 70',
        469_000,
        colours('#ded3c3', '#f1ece3', '#7d4e2d'),
        70,
      ],
    ],
  },
  {
    slug: 'lighthouse',
    name: 'Lighthouse',
    brand: 'Kiln',
    description:
      'PBT keycaps in Cherry profile, in navy and white with an Enter key as red as a signal lamp. Has every key for every layout in the shop.',
    specs: {
      kind: 'keycap-set',
      profile: 'cherry',
      material: 'pbt',
      layouts: ['60', '65', '75', 'tkl'],
    },
    variants: [
      [
        'LIGHTHOUSE-CHERRY',
        'Full set',
        850_000,
        colours('#eef1f4', '#274067', '#e5432f'),
      ],
    ],
  },
  {
    slug: 'sky-75',
    name: 'Sky 75',
    brand: 'Cloudworks',
    description:
      'A 75% kit with a function row and a knob for the volume. Aluminium case, gasket mount, and Bluetooth for three devices.',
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
        'SKY75-SKY',
        'Sky blue',
        3_490_000,
        colours('#8fb8de', '#e6eff8', '#f0462b'),
      ],
      [
        'SKY75-GRAPHITE',
        'Graphite',
        3_390_000,
        colours('#3a414c', '#6a7381', '#f2b233'),
      ],
    ],
  },
  {
    slug: 'pebble',
    name: 'Pebble',
    brand: 'Kiln',
    description:
      'PBT keycaps in XDA profile: every row has the same height and every key a wide, flat top. Easy to rearrange if you use a layout of your own.',
    specs: {
      kind: 'keycap-set',
      profile: 'xda',
      material: 'pbt',
      layouts: ['60', '65'],
    },
    variants: [
      [
        'PEBBLE-SAGE',
        'Moss',
        590_000,
        colours('#dfe5dc', '#8aa08a', '#3f5a4a'),
      ],
      [
        'PEBBLE-LILAC',
        'Taro purple',
        590_000,
        colours('#ebe5f2', '#a895c9', '#5a4589'),
      ],
    ],
  },
  {
    slug: 'clear-brook',
    name: 'Clear Brook',
    brand: 'Tempo',
    description:
      'A linear switch with a clear housing and a 50 g spring, lubed at the factory. Sounds tidy and keeps the ringing down in aluminium cases.',
    specs: {
      kind: 'switch',
      feel: 'linear',
      pins: 5,
      actuationGrams: 50,
      travelMm: 3.6,
      silent: false,
    },
    variants: [
      [
        'CLEARBROOK-35',
        'Box of 35',
        315_000,
        colours('#b9dbe6', '#e3f1f6', '#2b8fa8'),
        35,
      ],
      [
        'CLEARBROOK-70',
        'Box of 70',
        599_000,
        colours('#b9dbe6', '#e3f1f6', '#2b8fa8'),
        70,
      ],
    ],
  },
  {
    slug: 'whistle-stop-tkl',
    name: 'Whistle Stop TKL',
    brand: 'Keysmith',
    description:
      'A TKL kit with the full navigation cluster and no number pad. The plate is screwed to the top of a polycarbonate case, and it is wired only to keep the delay as low as possible.',
    specs: {
      kind: 'keyboard-kit',
      layout: 'tkl',
      mount: 'top',
      caseMaterial: 'polycarbonate',
      switchPins: 5,
      wireless: false,
    },
    variants: [
      [
        'WHISTLESTOP-FROST',
        'Frosted',
        2_190_000,
        colours('#d9e2e8', '#f3f6f8', '#3d7f86'),
      ],
      [
        'WHISTLESTOP-AMBER',
        'Amber',
        2_290_000,
        colours('#eeb45c', '#fbe7c4', '#6b3b16'),
      ],
    ],
  },
  {
    slug: 'flea-market',
    name: 'Flea Market',
    brand: 'Keysmith',
    description:
      'Double-shot ABS keycaps in the tall, curved SA profile, coloured like the computers of the eighties. They sound deep and full.',
    specs: {
      kind: 'keycap-set',
      profile: 'sa',
      material: 'abs',
      layouts: ['60', '65', '75', 'tkl'],
    },
    variants: [
      [
        'FLEAMARKET-SA',
        'Full set',
        1_250_000,
        colours('#e3dccb', '#6f7f78', '#d9772b'),
      ],
    ],
  },
  {
    slug: 'hush',
    name: 'Hush',
    brand: 'Keysmith',
    description:
      'A linear switch with silicone pads at both ends of its travel, which take away most of the noise. Made for offices and late nights.',
    specs: {
      kind: 'switch',
      feel: 'linear',
      pins: 5,
      actuationGrams: 45,
      travelMm: 3.5,
      silent: true,
    },
    variants: [
      [
        'HUSH-35',
        'Box of 35',
        385_000,
        colours('#54467a', '#cbc2e0', '#f3f0fa'),
        35,
      ],
    ],
  },
  {
    slug: 'cloud-65-lite',
    name: 'Cloud 65 Lite',
    brand: 'Cloudworks',
    description:
      'The light version of a 65% board: an ABS case, still with a gasket mount and Bluetooth. The easiest way to try a 65% layout.',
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
        'CLOUD65L-MINT',
        'Mint',
        1_390_000,
        colours('#a9d8c6', '#e9f6f0', '#1f5a4a'),
      ],
      [
        'CLOUD65L-ROSE',
        'Blush pink',
        1_390_000,
        colours('#f0b9c3', '#fbe9ec', '#8c2f45'),
      ],
      [
        'CLOUD65L-INK',
        'Ink',
        1_390_000,
        colours('#1e2430', '#3b4557', '#8fb8de'),
      ],
    ],
  },
  {
    slug: 'post-office',
    name: 'Post Office',
    brand: 'Kiln',
    description:
      'PBT keycaps in OEM profile with the colours of a letter box: yellow, red and ivory. The slope between the rows feels familiar if you come from an office keyboard.',
    specs: {
      kind: 'keycap-set',
      profile: 'oem',
      material: 'pbt',
      layouts: ['65', '75', 'tkl'],
    },
    variants: [
      [
        'POSTOFFICE-OEM',
        'Full set',
        720_000,
        colours('#f7f3e9', '#f2b92f', '#cf3a2b'),
      ],
    ],
  },
  {
    slug: 'chestnut',
    name: 'Chestnut',
    brand: 'Keysmith',
    description:
      'A tactile switch with a big bump and a 63 g spring. Every press has a clear point where it gives way, good for long texts and heavy hands.',
    specs: {
      kind: 'switch',
      feel: 'tactile',
      pins: 5,
      actuationGrams: 63,
      travelMm: 3.4,
      silent: false,
    },
    variants: [
      [
        'CHESTNUT-35',
        'Box of 35',
        355_000,
        colours('#5b3a29', '#d8b48f', '#f0d9b5'),
        35,
      ],
    ],
  },
  {
    slug: 'night-tkl',
    name: 'Night TKL',
    brand: 'Keysmith',
    description:
      'The top TKL kit from Keysmith: solid aluminium case, gasket mount, wireless. At almost two kilos it stays exactly where you put it.',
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
        'NIGHTTKL-MIDNIGHT',
        'Midnight',
        4_290_000,
        colours('#1b2340', '#3c4875', '#f0462b'),
      ],
      [
        'NIGHTTKL-PEARL',
        'Pearl',
        4_490_000,
        colours('#e4e1ea', '#f7f6fa', '#6d5bb0'),
      ],
    ],
  },
  {
    slug: 'floating-market',
    name: 'Floating Market',
    brand: 'Kiln',
    description:
      'PBT keycaps in Cherry profile, in mango, banana leaf and ripe plum. The most colourful set from Kiln, best on a neutral case.',
    specs: {
      kind: 'keycap-set',
      profile: 'cherry',
      material: 'pbt',
      layouts: ['60', '65', '75', 'tkl'],
    },
    variants: [
      [
        'FLOATINGMARKET-CHERRY',
        'Full set',
        890_000,
        colours('#fbd36b', '#3f8f5f', '#8e2f5c'),
      ],
    ],
  },
];
