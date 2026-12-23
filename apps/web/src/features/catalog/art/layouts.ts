import type { Layout } from '@shop/contracts';

/** Positions and widths are in keyboard units: one letter key is 1 × 1. */
export interface Key {
  /** `KeyboardEvent.code`, so a real key press can find its drawing. */
  code: string;
  label: string;
  x: number;
  y: number;
  width: number;
}

export interface KeyboardLayout {
  width: number;
  height: number;
  keys: Key[];
  knob?: { x: number; y: number };
}

type KeyDef = [code: string, label?: string, width?: number];

function row(x: number, y: number, defs: KeyDef[]): Key[] {
  return defs.map(([code, label = '', width = 1]) => {
    const key = { code, label, x, y, width };
    x += width;
    return key;
  });
}

const letters = (text: string): KeyDef[] =>
  [...text].map((char) => [`Key${char}`, char]);
const digits: KeyDef[] = [...'1234567890'].map((d) => [`Digit${d}`, d]);
const functionKeys = (from: number, to: number): KeyDef[] =>
  Array.from({ length: to - from + 1 }, (_, i) => [
    `F${from + i}`,
    `F${from + i}`,
  ]);

const numberRow = (first: KeyDef): KeyDef[] => [
  first,
  ...digits,
  ['Minus', '-'],
  ['Equal', '='],
  ['Backspace', '←', 2],
];
const topRow: KeyDef[] = [
  ['Tab', 'Tab', 1.5],
  ...letters('QWERTYUIOP'),
  ['BracketLeft', '['],
  ['BracketRight', ']'],
  ['Backslash', '\\', 1.5],
];
const homeRow: KeyDef[] = [
  ['CapsLock', 'Caps', 1.75],
  ...letters('ASDFGHJKL'),
  ['Semicolon', ';'],
  ['Quote', "'"],
  ['Enter', 'Enter', 2.25],
];
const bottomRow = (rightShift: number): KeyDef[] => [
  ['ShiftLeft', 'Shift', 2.25],
  ...letters('ZXCVBNM'),
  ['Comma', ','],
  ['Period', '.'],
  ['Slash', '/'],
  ['ShiftRight', 'Shift', rightShift],
];
const spaceRow: KeyDef[] = [
  ['ControlLeft', 'Ctrl', 1.25],
  ['MetaLeft', '◆', 1.25],
  ['AltLeft', 'Alt', 1.25],
  ['Space', '', 6.25],
];
const fullSpaceRow: KeyDef[] = [
  ...spaceRow,
  ['AltRight', 'Alt', 1.25],
  ['MetaRight', '◆', 1.25],
  ['ContextMenu', 'Fn', 1.25],
  ['ControlRight', 'Ctrl', 1.25],
];

const escape: KeyDef = ['Escape', 'Esc'];
const backquote: KeyDef = ['Backquote', '`'];

/** The five rows of a 65%, also used below the function row of a 75%. */
const compactRows = (y: number, first: KeyDef): Key[] => [
  ...row(0, y, [...numberRow(first), ['Delete', 'Del']]),
  ...row(0, y + 1, [...topRow, ['PageUp', 'PgU']]),
  ...row(0, y + 2, [...homeRow, ['PageDown', 'PgD']]),
  ...row(0, y + 3, [...bottomRow(1.75), ['ArrowUp', '↑'], ['End', 'End']]),
  ...row(0, y + 4, [
    ...spaceRow,
    ['AltRight', 'Alt'],
    ['ContextMenu', 'Fn'],
    ['ControlRight', 'Ctrl'],
    ['ArrowLeft', '←'],
    ['ArrowDown', '↓'],
    ['ArrowRight', '→'],
  ]),
];

export const keyboardLayouts: Record<Layout, KeyboardLayout> = {
  '60': {
    width: 15,
    height: 5,
    keys: [
      ...row(0, 0, numberRow(escape)),
      ...row(0, 1, topRow),
      ...row(0, 2, homeRow),
      ...row(0, 3, bottomRow(2.75)),
      ...row(0, 4, fullSpaceRow),
    ],
  },
  '65': { width: 16, height: 5, keys: compactRows(0, escape) },
  '75': {
    width: 16,
    height: 6.25,
    keys: [
      ...row(0, 0, [escape, ...functionKeys(1, 12), ['Insert', 'Ins']]),
      ...compactRows(1.25, backquote),
    ],
    knob: { x: 15.1, y: 0.5 },
  },
  tkl: {
    width: 18.25,
    height: 6.25,
    keys: [
      ...row(0, 0, [escape]),
      ...row(2, 0, functionKeys(1, 4)),
      ...row(6.5, 0, functionKeys(5, 8)),
      ...row(11, 0, functionKeys(9, 12)),
      ...row(15.25, 0, [
        ['PrintScreen', 'Prt'],
        ['ScrollLock', 'Scr'],
        ['Pause', 'Pau'],
      ]),
      ...row(0, 1.25, numberRow(backquote)),
      ...row(15.25, 1.25, [
        ['Insert', 'Ins'],
        ['Home', 'Hom'],
        ['PageUp', 'PgU'],
      ]),
      ...row(0, 2.25, topRow),
      ...row(15.25, 2.25, [
        ['Delete', 'Del'],
        ['End', 'End'],
        ['PageDown', 'PgD'],
      ]),
      ...row(0, 3.25, homeRow),
      ...row(0, 4.25, bottomRow(2.75)),
      ...row(16.25, 4.25, [['ArrowUp', '↑']]),
      ...row(0, 5.25, fullSpaceRow),
      ...row(15.25, 5.25, [
        ['ArrowLeft', '←'],
        ['ArrowDown', '↓'],
        ['ArrowRight', '→'],
      ]),
    ],
  },
};
