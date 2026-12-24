import type { Appearance, Layout } from '@shop/contracts';

/** Positions and sizes are in keyboard units: one letter key is 1 × 1. */
export interface Key {
  /** `KeyboardEvent.code`, so a real key press can find its drawing. */
  code: string;
  label: string;
  x: number;
  y: number;
  width: number;
  /** Two keys of a number pad are two units tall, all others one. */
  height?: number;
}

export interface KeyboardLayout {
  width: number;
  height: number;
  keys: Key[];
  knob?: { x: number; y: number } | undefined;
}

type KeyDef = [code: string, label?: string, width?: number, height?: number];

function row(x: number, y: number, defs: KeyDef[]): Key[] {
  return defs.map(([code, label = '', width = 1, height]) => {
    const key = { code, label, x, y, width, ...(height && { height }) };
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
const del: KeyDef = ['Delete', 'Del'];
const pageUp: KeyDef = ['PageUp', 'PgUp'];
const pageDown: KeyDef = ['PageDown', 'PgDn'];
const home: KeyDef = ['Home', 'Home'];
const end: KeyDef = ['End', 'End'];

/** From the number row down, without what differs between keyboards. */
const letterRows = (y: number, first: KeyDef, rightShift: number): Key[] => [
  ...row(0, y, numberRow(first)),
  ...row(0, y + 1, topRow),
  ...row(0, y + 2, homeRow),
  ...row(0, y + 3, bottomRow(rightShift)),
];

const column = (x: number, y: number, defs: KeyDef[]): Key[] =>
  defs.flatMap((def, i) => row(x, y + i, [def]));

/** Esc and three groups of four. */
const functionRow = (starts: [number, number, number]): Key[] => [
  ...row(0, 0, [escape]),
  ...starts.flatMap((x, i) => row(x, 0, functionKeys(i * 4 + 1, i * 4 + 4))),
];

/** Around an arrow key that points up. */
const arrows = (x: number, y: number): Key[] => [
  ...row(x, y, [['ArrowUp', '↑']]),
  ...row(x - 1, y + 1, [
    ['ArrowLeft', '←'],
    ['ArrowDown', '↓'],
    ['ArrowRight', '→'],
  ]),
];

/** The last row, with three narrow or two wider keys to the right of the space. */
const narrowSpaceRow = (y: number) =>
  row(0, y, [
    ...spaceRow,
    ['AltRight', 'Alt'],
    ['ContextMenu', 'Fn'],
    ['ControlRight', 'Ctrl'],
  ]);
const wideSpaceRow = (y: number) =>
  row(0, y, [
    ...spaceRow,
    ['ContextMenu', 'Fn', 1.25],
    ['ControlRight', 'Ctrl', 1.25],
  ]);

const navigation = (y: number): Key[] => [
  ...row(15.25, y, [['Insert', 'Ins'], home, pageUp]),
  ...row(15.25, y + 1, [del, end, pageDown]),
];
const systemKeys = row(15.25, 0, [
  ['PrintScreen', 'Prt'],
  ['ScrollLock', 'Scr'],
  ['Pause', 'Pau'],
]);

/** Seventeen keys. A narrow 0 leaves room for an arrow key next to it. */
const numberPad = (x: number, y: number, isZeroNarrow = false): Key[] => [
  ...row(x, y, [
    ['NumLock', 'Num'],
    ['NumpadDivide', '/'],
    ['NumpadMultiply', '*'],
    ['NumpadSubtract', '-'],
  ]),
  ...[
    [7, 8, 9],
    [4, 5, 6],
    [1, 2, 3],
  ].flatMap((digits, i) =>
    row(
      x,
      y + 1 + i,
      digits.map((digit) => [`Numpad${digit}`, `${digit}`]),
    ),
  ),
  ...row(x + 3, y + 1, [['NumpadAdd', '+', 1, 2]]),
  ...row(x + 3, y + 3, [['NumpadEnter', 'Enter', 1, 2]]),
  ...row(isZeroNarrow ? x + 1 : x, y + 4, [
    ['Numpad0', '0', isZeroNarrow ? 1 : 2],
    ['NumpadDecimal', '.'],
  ]),
];

const layout60: KeyboardLayout = {
  width: 15,
  height: 5,
  keys: [...letterRows(0, escape, 2.75), ...row(0, 4, fullSpaceRow)],
};

const layoutTkl: KeyboardLayout = {
  width: 18.25,
  height: 6.25,
  keys: [
    ...functionRow([2, 6.5, 11]),
    ...systemKeys,
    ...letterRows(1.25, backquote, 2.75),
    ...navigation(1.25),
    ...row(0, 5.25, fullSpaceRow),
    ...arrows(16.25, 4.25),
  ],
};

/** For a kit that nobody has measured yet. */
export const keyboardLayouts: Record<Layout, KeyboardLayout> = {
  '60': layout60,
  '65': {
    width: 16,
    height: 5,
    keys: [
      ...letterRows(0, escape, 1.75),
      ...column(15, 0, [del, pageUp, pageDown, end]),
      ...narrowSpaceRow(4),
      ...arrows(14, 3),
    ],
  },
  '75': {
    width: 16,
    height: 6.25,
    keys: [
      ...row(0, 0, [escape, ...functionKeys(1, 12), ['Insert', 'Ins']]),
      ...letterRows(1.25, backquote, 1.75),
      ...column(15, 1.25, [del, pageUp, pageDown, end]),
      ...narrowSpaceRow(5.25),
      ...arrows(14, 4.25),
    ],
    knob: { x: 15.5, y: 0.5 },
  },
  tkl: layoutTkl,
  '96': {
    width: 20.5,
    height: 6.25,
    keys: [
      ...functionRow([2, 6.5, 11]),
      ...row(15.25, 0, [del]),
      ...row(16.5, 0, [home, end, pageUp, pageDown]),
      ...letterRows(1.25, backquote, 1.75),
      ...column(15.25, 1.25, [
        ['Insert', 'Ins'],
        ['PrintScreen', 'Prt'],
        ['Pause', 'Pau'],
      ]),
      ...narrowSpaceRow(5.25),
      ...arrows(14, 4.25),
      ...numberPad(16.5, 1.25),
    ],
  },
};

const separatedArrows = (right: KeyDef[]): KeyboardLayout => ({
  width: 16.25,
  height: 6.5,
  keys: [
    ...functionRow([1.25, 5.5, 9.75]),
    ...row(14, 0, [del]),
    ...letterRows(1.25, backquote, 1.75),
    ...column(15.25, 1.25, right),
    ...narrowSpaceRow(5.25),
    ...arrows(14.25, 4.5),
  ],
  knob: { x: 15.75, y: 0.5 },
});

/** The Neo75, and the part of the Neo98 to the left of its number pad. */
const neoBlock: Key[] = [
  ...functionRow([2, 6.5, 11]),
  ...row(15.25, 0, [del]),
  ...letterRows(1.25, backquote, 1.75),
  ...column(15.25, 1.25, [home, pageUp, pageDown]),
  ...narrowSpaceRow(5.25),
  ...arrows(14.25, 4.5),
];
/** With a piece of the case between the last row and the arrow keys. */
const withBlocker: KeyboardLayout = {
  width: 16,
  height: 5,
  keys: [
    ...letterRows(0, escape, 1.75),
    ...column(15, 0, [del, pageUp, pageDown, end]),
    ...wideSpaceRow(4),
    ...arrows(14, 3),
  ],
};
/** Esc and the function keys closer together, and a knob after them. */
const withKnob: KeyboardLayout = {
  ...layoutTkl,
  keys: [
    ...functionRow([1.25, 5.5, 9.75]),
    ...layoutTkl.keys.filter(({ code }) => !/^(Escape|F\d+)$/.test(code)),
  ],
  knob: { x: 14.5, y: 0.5 },
};

/** Where the keys of a kit really are, by its address in the shop. */
export const kitLayouts: Record<string, KeyboardLayout & { is: Layout }> = {
  'keychron-q1-max': { is: '75', ...separatedArrows([pageUp, pageDown, home]) },
  'keychron-v1-max': { is: '75', ...separatedArrows([pageUp, pageDown, home]) },
  'monsgeek-m1-v5': {
    is: '75',
    ...separatedArrows([home, pageUp, pageDown, end]),
  },
  'leobog-hi75': {
    is: '75',
    width: 16.5,
    height: 6.5,
    keys: [
      ...functionRow([2, 6.5, 11]),
      ...letterRows(1.25, backquote, 1.75),
      ...column(15.5, 1.25, [del, end, pageUp, pageDown]),
      ...narrowSpaceRow(5.25),
      ...arrows(14.25, 4.5),
    ],
    knob: { x: 16, y: 0.5 },
  },
  'aula-f75': {
    is: '75',
    width: 16,
    height: 6.25,
    keys: [
      ...functionRow([2, 6.25, 10.5]),
      ...letterRows(1.25, backquote, 1.75),
      ...column(15, 1.25, [del, pageUp, pageDown, end]),
      ...wideSpaceRow(5.25),
      ...arrows(14, 4.25),
    ],
    knob: { x: 15.5, y: 0.5 },
  },
  'keychron-q3-max': { is: 'tkl', ...withKnob },
  'keychron-v3-max': { is: 'tkl', ...withKnob },
  'qwertykeys-qk80-mk2': {
    is: 'tkl',
    ...layoutTkl,
    // Where the other three keys would be, it has a screen.
    keys: layoutTkl.keys
      .filter(({ code }) => !/^(Insert|Home|PageUp)$/.test(code))
      .map((key) =>
        /^(Delete|End|PageDown)$/.test(key.code) ? { ...key, y: 1.25 } : key,
      ),
  },
  'keychron-q2-max': {
    is: '65',
    width: 16.25,
    height: 5.25,
    keys: [
      ...letterRows(0, escape, 1.75),
      ...column(15.25, 1, [del, home]),
      ...narrowSpaceRow(4),
      ...arrows(14.25, 3.25),
    ],
    knob: { x: 15.75, y: 0.5 },
  },
  'weikav-lucky65-v2': {
    is: '65',
    width: 16,
    height: 5,
    keys: [
      ...letterRows(0, escape, 1.75),
      ...column(15, 0, [del, pageUp, pageDown]),
      ...wideSpaceRow(4),
      ...arrows(14, 3),
    ],
  },
  'qwertykeys-neo75': { is: '75', width: 16.25, height: 6.5, keys: neoBlock },
  'rainy-75': {
    is: '75',
    ...separatedArrows([pageUp, pageDown, home]),
    knob: undefined,
  },
  'kbdfans-athena-75': {
    is: '75',
    width: 16,
    height: 6.25,
    keys: [
      ...functionRow([1.25, 5.5, 9.75]),
      ...row(15, 0, [home]),
      ...letterRows(1.25, backquote, 1.75),
      ...column(15, 1.25, [del, pageUp, pageDown]),
      ...wideSpaceRow(5.25),
      ...arrows(14, 4.25),
    ],
  },
  'qwertykeys-neo98': {
    is: '96',
    width: 20.5,
    height: 6.5,
    keys: [
      ...neoBlock,
      ...row(16.5, 0, [
        ['Insert', 'Ins'],
        end,
        ['PrintScreen', 'Prt'],
        ['Pause', 'Pau'],
      ]),
      ...numberPad(16.5, 1.25),
    ],
  },
  'keychron-q5-max': {
    is: '96',
    width: 20.5,
    height: 6.5,
    keys: [
      ...functionRow([2, 6.5, 11]),
      ...row(15.25, 0, [del]),
      ...row(16.5, 0, functionKeys(13, 15)),
      ...letterRows(1.25, backquote, 1.75),
      ...column(15.25, 1.25, [pageUp, pageDown, home]),
      ...narrowSpaceRow(5.25),
      ...arrows(14.25, 4.5),
      ...numberPad(16.5, 1.25),
    ],
    knob: { x: 20, y: 0.5 },
  },
  'keychron-v5-max': {
    is: '96',
    width: 19.5,
    height: 6.5,
    keys: [
      ...functionRow([2, 6.5, 11]),
      ...row(15.25, 0, [del, home, end]),
      ...letterRows(1.25, backquote, 1.75),
      ...narrowSpaceRow(5.25),
      ...arrows(14.25, 4.5),
      ...numberPad(15.5, 1.25, true),
    ],
    knob: { x: 19, y: 0.5 },
  },
  'aula-f99-pro': {
    is: '96',
    width: 20.5,
    height: 6.25,
    keys: [
      ...functionRow([2, 6.5, 11]),
      ...row(15.25, 0, [del]),
      ...row(16.5, 0, [
        ['ScrollLock', 'Scr'],
        ['Insert', 'Ins'],
      ]),
      ...letterRows(1.25, backquote, 1.75),
      ...column(15.25, 1.25, [home, pageUp, pageDown]),
      ...wideSpaceRow(5.25),
      ...arrows(14, 4.25),
      ...numberPad(16.5, 1.25),
    ],
    knob: { x: 20, y: 0.5 },
  },
  'qwertykeys-neo65': { is: '65', ...withBlocker },
  'cannonkeys-bakeneko65-cnc': { is: '65', ...withBlocker },
  'akko-spr67': { is: '65', ...withBlocker },
  'wind-x80': {
    is: 'tkl',
    ...layoutTkl,
    keys: [
      ...functionRow([1.25, 5.5, 9.75]),
      ...row(14, 0, [['F13', 'F13']]),
      ...systemKeys,
      // Its right Shift is cut in two.
      ...letterRows(1.25, backquote, 1.75),
      ...row(14, 4.25, [['Fn', 'Fn']]),
      ...navigation(1.25),
      ...row(0, 5.25, fullSpaceRow),
      ...arrows(16.25, 4.25),
    ],
  },
  'qwertykeys-qk65-v2': {
    is: '65',
    width: 16,
    height: 5,
    keys: [
      ...letterRows(0, escape, 1.75),
      ...column(15, 0, [home, del]),
      ...wideSpaceRow(4),
      ...arrows(14, 3),
    ],
  },
  'zuoya-gmk67': {
    is: '65',
    width: 16,
    height: 5,
    keys: [
      ...letterRows(0, escape, 1.75),
      ...column(15, 1, [del, pageUp, pageDown]),
      ...wideSpaceRow(4),
      ...arrows(14, 3),
    ],
    knob: { x: 15.5, y: 0.5 },
  },
};

export function layoutOf(slug: string, layout: Layout): KeyboardLayout {
  const own = kitLayouts[slug];
  // The shop can change a product after it has been measured.
  return own?.is === layout ? own : keyboardLayouts[layout];
}

/** The layout that shows most of a keycap set without getting too small. */
export const shownLayout = (layouts: Layout[]): Layout =>
  layouts.includes('65') ? '65' : '60';

/** From the function row (0) down to the space bar (5). */
export const rowOf = ({ height }: Pick<KeyboardLayout, 'height'>, y: number) =>
  Math.min(Math.floor(y) + (height > 5.5 ? 0 : 1), 5);

/** The middle of a key, from the top left corner. */
export const middleOf = ({
  x,
  y,
  width,
  height = 1,
}: Omit<Key, 'code' | 'label'>) => [x + width / 2, y + height / 2] as const;

/** Letters, digits, punctuation and space share a colour; the rest are modifiers. */
export function keycapRole(key: Key): keyof Appearance {
  if (/^(Escape|Enter|NumpadEnter)$/.test(key.code)) return 'accent';
  return /^(Key|Digit|Numpad[\dD]|Minus|Equal|Bracket|Semicolon|Quote|Comma|Period|Slash|Space)/.test(
    key.code,
  )
    ? 'base'
    : 'detail';
}
