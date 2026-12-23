import type { Layout, ProductKind, ProductSpecs } from '@shop/contracts';

export const kindLabels: Record<ProductKind, string> = {
  'keyboard-kit': 'Kit bàn phím',
  switch: 'Switch',
  'keycap-set': 'Keycap',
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
  aluminium: 'Nhôm',
  polycarbonate: 'Polycarbonate',
  abs: 'Nhựa ABS',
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
        specs.wireless ? 'Không dây' : 'Có dây',
      ].join(', ');
    case 'switch':
      return `${feelLabels[specs.feel]}, ${specs.actuationGrams} g${specs.silent ? ', giảm âm' : ''}`;
    case 'keycap-set':
      return `Profile ${profileLabels[specs.profile]}, ${specs.material.toUpperCase()}`;
  }
}

export function specRows(
  specs: ProductSpecs,
): [label: string, value: string][] {
  switch (specs.kind) {
    case 'keyboard-kit':
      return [
        ['Layout', layoutLabels[specs.layout]],
        ['Kiểu treo', mountLabels[specs.mount]],
        ['Chất liệu case', caseMaterialLabels[specs.caseMaterial]],
        [
          'Switch lắp được',
          specs.switchPins === 5 ? 'Loại 3 chân và 5 chân' : 'Chỉ loại 3 chân',
        ],
        ['Kết nối', specs.wireless ? 'USB-C, Bluetooth, 2.4 GHz' : 'USB-C'],
      ];
    case 'switch':
      return [
        ['Cảm giác', feelLabels[specs.feel]],
        ['Lực nhấn', `${specs.actuationGrams} g`],
        ['Hành trình', `${specs.travelMm.toLocaleString('vi-VN')} mm`],
        ['Số chân', `${specs.pins} chân`],
        ['Giảm âm', specs.silent ? 'Có' : 'Không'],
      ];
    case 'keycap-set':
      return [
        ['Profile', profileLabels[specs.profile]],
        ['Chất liệu', `Nhựa ${specs.material.toUpperCase()}`],
        [
          'Layout hỗ trợ',
          specs.layouts.map((layout) => layoutLabels[layout]).join(', '),
        ],
      ];
  }
}
