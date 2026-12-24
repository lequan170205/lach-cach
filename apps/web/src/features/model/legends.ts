import type { Appearance } from '@shop/contracts';
import { legendOn, toOklch } from '@/shared/colour';
import { keycapRole, type Key, type KeyboardLayout } from './layouts';

/** Loaded by the page before anything is printed. */
export const LEGEND_FONT = 'Open Gorton';

/** Two characters on one key: with and without shift. */
const pairs: Record<string, [upper: string, lower: string]> = {
  Backquote: ['~', '`'],
  Digit1: ['!', '1'],
  Digit2: ['@', '2'],
  Digit3: ['#', '3'],
  Digit4: ['$', '4'],
  Digit5: ['%', '5'],
  Digit6: ['^', '6'],
  Digit7: ['&', '7'],
  Digit8: ['*', '8'],
  Digit9: ['(', '9'],
  Digit0: [')', '0'],
  Minus: ['_', '-'],
  Equal: ['+', '='],
  BracketLeft: ['{', '['],
  BracketRight: ['}', ']'],
  Backslash: ['|', '\\'],
  Semicolon: [':', ';'],
  Quote: ['"', "'"],
  Comma: ['<', ','],
  Period: ['>', '.'],
  Slash: ['?', '/'],
};

const words: Record<string, string> = {
  Escape: 'Esc',
  Backspace: 'Backspace',
  CapsLock: 'Caps Lock',
  PageUp: 'PgUp',
  PageDown: 'PgDn',
  Insert: 'Ins',
  Delete: 'Del',
  PrintScreen: 'PrtSc',
  ScrollLock: 'ScrLk',
  Pause: 'Pause',
  NumLock: 'Num',
  MetaLeft: 'Win',
  MetaRight: 'Win',
};

const arrows: Record<string, number> = {
  ArrowUp: 0,
  ArrowRight: 90,
  ArrowDown: 180,
  ArrowLeft: 270,
};

/** In real sets, the print has the colour of the other keys. */
export function printOn(colour: string, { base, detail, accent }: Appearance) {
  const { lightness } = toOklch(colour);
  const [best] = [detail, base, accent]
    .map((each) => ({
      each,
      contrast: Math.abs(toOklch(each).lightness - lightness),
    }))
    .filter(({ contrast }) => contrast > 0.32);
  return best?.each ?? legendOn(colour);
}

/**
 * The colours and the print of a keycap set, seen from above. `scale` is the
 * number of pixels per key.
 */
export function printKeycaps(
  context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  { keys }: KeyboardLayout,
  colours: Appearance,
  scale: number,
): void {
  context.save();
  context.scale(scale, scale);
  // First a little beyond each key, so that nothing shines through at its edge,
  // then exactly, or a key would colour the foot of the one next to it.
  for (const margin of [0.1, 0]) {
    for (const key of keys) {
      context.fillStyle = colours[keycapRole(key)];
      context.fillRect(
        key.x - margin,
        key.y - margin,
        key.width + margin * 2,
        (key.height ?? 1) + margin * 2,
      );
    }
  }
  context.textBaseline = 'alphabetic';
  for (const key of keys) {
    const colour = colours[keycapRole(key)];
    context.fillStyle = printOn(colour, colours);
    context.strokeStyle = context.fillStyle;
    printKey(context, key);
  }
  context.restore();
}

function printKey(
  context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  key: Key,
): void {
  const { code, label, x, y } = key;
  const left = x + 0.23;
  const write = (text: string, size: number, baseline: number) => {
    context.font = `${size}px "${LEGEND_FONT}"`;
    context.fillText(text, left, y + baseline);
  };

  const turn = arrows[code];
  if (turn !== undefined) {
    context.save();
    context.translate(x + 0.34, y + 0.3);
    context.rotate((turn * Math.PI) / 180);
    context.lineWidth = 0.032;
    context.lineCap = context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(0, 0.11);
    context.lineTo(0, -0.11);
    context.moveTo(-0.075, -0.035);
    context.lineTo(0, -0.11);
    context.lineTo(0.075, -0.035);
    context.stroke();
    context.restore();
    return;
  }
  const pair = pairs[code];
  if (pair) {
    write(pair[0], 0.2, 0.34);
    write(pair[1], 0.2, 0.62);
    return;
  }
  const text = words[code] ?? label;
  if (/^(Key|Numpad(\d|D|A|M|S))/.test(code)) write(text, 0.3, 0.43);
  else write(text, 0.165, 0.38);
}
