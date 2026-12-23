import type { Layout, ProductKind, ProductSpecs } from '@shop/contracts';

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
};

export const mountLabels = {
  gasket: 'Gasket',
  top: 'Top mount',
  tray: 'Tray mount',
};
export const caseMaterialLabels = {
  aluminium: 'Aluminium',
  polycarbonate: 'Polycarbonate',
  abs: 'ABS plastic',
};
export const feelLabels = {
  linear: 'Linear',
  tactile: 'Tactile',
  clicky: 'Clicky',
};
export const profileLabels = {
  cherry: 'Cherry',
  oem: 'OEM',
  sa: 'SA',
  xda: 'XDA',
};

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
      return `${profileLabels[specs.profile]} profile, ${specs.material.toUpperCase()}`;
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
        ['Mount', mountLabels[specs.mount]],
        ['Case', caseMaterialLabels[specs.caseMaterial]],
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
      ];
    case 'keycap-set':
      return [
        ['Profile', profileLabels[specs.profile]],
        ['Material', `${specs.material.toUpperCase()} plastic`],
        [
          'Layouts',
          specs.layouts.map((layout) => layoutLabels[layout]).join(', '),
        ],
      ];
    case 'service':
      return [];
  }
}
