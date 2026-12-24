import type {
  Layout,
  Mount,
  Plate,
  ProductKind,
  ProductSpecs,
  SwitchPlastic,
} from '@shop/contracts';

export const kindLabels: Record<ProductKind, string> = {
  'keyboard-kit': 'Keyboard kits',
  switch: 'Switches',
  'keycap-set': 'Keycaps',
  service: 'Services',
};

export const layoutLabels: Record<Layout, string> = {
  '60': '60%',
  '65': '65%',
  '75': '75%',
  tkl: 'TKL',
  '96': '96%',
};

export const mountLabels: Record<Mount, string> = {
  'integrated-plate': 'Integrated plate',
  tray: 'Tray mount',
  top: 'Top mount',
  sandwich: 'Sandwich mount',
  bottom: 'Bottom mount',
  'isolated-top': 'Isolated top mount',
  gasket: 'Gasket mount',
  'pcb-gasket': 'PCB gasket mount',
  'leaf-spring': 'Leaf spring mount',
  'o-ring': 'O-ring mount',
  spring: 'Spring mount',
};
export const caseMaterialLabels = {
  aluminium: 'Aluminium',
  polycarbonate: 'Polycarbonate',
  abs: 'ABS plastic',
};
export const plateLabels: Record<Plate, string> = {
  aluminium: 'Aluminium',
  brass: 'Brass',
  steel: 'Steel',
  'carbon-fibre': 'Carbon fibre',
  fr4: 'FR4',
  polycarbonate: 'Polycarbonate',
  pom: 'POM',
  pp: 'PP',
};
export const switchPlasticLabels: Record<SwitchPlastic, string> = {
  pc: 'Polycarbonate',
  nylon: 'Nylon',
  pom: 'POM',
  pok: 'POK',
  pe: 'UHMWPE',
  blend: 'Own blend',
};
export const feelLabels = {
  linear: 'Linear',
  tactile: 'Tactile',
  clicky: 'Clicky',
};
export const profileLabels = {
  cherry: 'Cherry',
  oem: 'OEM',
  osa: 'OSA',
  ksa: 'KSA',
  mtnu: 'MTNU',
  sa: 'SA',
  xda: 'XDA',
};
export const keycapMaterialLabels = {
  pbt: 'PBT',
  abs: 'ABS',
  pc: 'Polycarbonate',
  ceramic: 'Ceramic',
};

/** All ways to put a kit together. The first is how it comes. */
export const mountsOf = ({
  mount,
  otherMounts = [],
}: Pick<Extract<ProductSpecs, { kind: 'keyboard-kit' }>, 'mount'> & {
  otherMounts?: Mount[] | undefined;
}): Mount[] => [...new Set([mount, ...otherMounts])];

/** The two or three facts that tell similar products apart in a list. */
export function specHeadline(specs: ProductSpecs): string {
  switch (specs.kind) {
    case 'keyboard-kit':
      return [
        layoutLabels[specs.layout],
        caseMaterialLabels[specs.caseMaterial],
        specs.wireless ? 'Wireless' : 'Wired',
      ].join(', ');
    case 'switch':
      return `${feelLabels[specs.feel]}, ${specs.actuationGrams} g${specs.silent ? ', silent' : ''}`;
    case 'keycap-set':
      return `${profileLabels[specs.profile]} profile, ${keycapMaterialLabels[specs.material]}`;
    case 'service':
      return 'Work by our own hands';
  }
}

export function specRows(
  specs: ProductSpecs,
): [label: string, value: string][] {
  switch (specs.kind) {
    case 'keyboard-kit':
      return [
        ['Layout', layoutLabels[specs.layout]],
        [
          'Mount',
          mountsOf(specs)
            .map((mount, i) =>
              i === 0 ? mountLabels[mount] : `or ${inText(mountLabels[mount])}`,
            )
            .join(', '),
        ],
        ['Case', caseMaterialLabels[specs.caseMaterial]],
        ...(specs.plate ? [row('Plate', plateLabels[specs.plate])] : []),
        ['Switches', specs.switchPins === 5 ? '3-pin and 5-pin' : '3-pin only'],
        ['Connection', specs.wireless ? 'USB-C, Bluetooth, 2.4 GHz' : 'USB-C'],
      ];
    case 'switch':
      return [
        ['Feel', feelLabels[specs.feel]],
        ['Actuation force', `${specs.actuationGrams} g`],
        ['Travel', `${specs.travelMm.toLocaleString('en-US')} mm`],
        ['Pins', `${specs.pins}`],
        ['Silent', specs.silent ? 'Yes' : 'No'],
        ...housingRows(specs),
      ];
    case 'keycap-set':
      return [
        ['Profile', profileLabels[specs.profile]],
        ['Material', keycapMaterialLabels[specs.material]],
        ...(specs.thicknessMm
          ? [row('Thickness', `${specs.thicknessMm} mm`)]
          : []),
        [
          'Layouts',
          specs.layouts.map((layout) => layoutLabels[layout]).join(', '),
        ],
      ];
    case 'service':
      return [];
  }
}

const row = (label: string, value: string): [string, string] => [label, value];

/** What a switch is made of, as far as its maker says. */
const housingRows = ({
  top,
  bottom,
  stem,
}: Extract<ProductSpecs, { kind: 'switch' }>) => [
  ...(top && bottom
    ? [
        row(
          'Housing',
          top === bottom
            ? switchPlasticLabels[top]
            : `${switchPlasticLabels[top]} on ${inText(switchPlasticLabels[bottom])}`,
        ),
      ]
    : []),
  ...(stem ? [row('Stem', switchPlasticLabels[stem])] : []),
];

/** "Top mount" becomes "top mount". "FR4" and "PCB" stay as they are. */
export const inText = (label: string) =>
  label.replace(/[A-Za-z]+/g, (word) =>
    word === word.toUpperCase() ? word : word.toLowerCase(),
  );
