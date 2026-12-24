import type { Appearance } from '@shop/contracts';
import { describe, expect, it } from 'vitest';
import { keyboardLayouts, keycapRole } from './layouts';
import { printKeycaps } from './legends';

const colours: Appearance = {
  base: '#f4efe2',
  detail: '#cfc8b8',
  accent: '#f2623a',
};

describe('printKeycaps', () => {
  it.each(['65', '96'] as const)(
    'gives every key its own colour up to the edge, in layout %s',
    (name) => {
      const layout = keyboardLayouts[name];
      const painted: { colour: string; area: number[] }[] = [];
      const context = new Proxy(
        { fillStyle: '' },
        {
          get: (target, property) => {
            if (property === 'fillStyle') return target.fillStyle;
            if (property !== 'fillRect') return () => {};
            return (...area: number[]) =>
              painted.push({ colour: target.fillStyle, area });
          },
        },
      ) as unknown as OffscreenCanvasRenderingContext2D;
      printKeycaps(context, layout, colours, 1);

      const colourAt = (x: number, y: number) =>
        painted.findLast(
          ({ area: [left = 0, top = 0, width = 0, height = 0] }) =>
            x > left && x < left + width && y > top && y < top + height,
        )?.colour;
      for (const key of layout.keys) {
        const [right, bottom] = [key.x + key.width, key.y + (key.height ?? 1)];
        for (const x of [key.x + 0.02, right - 0.02]) {
          for (const y of [key.y + 0.02, bottom - 0.02]) {
            expect(colourAt(x, y), key.code).toBe(colours[keycapRole(key)]);
          }
        }
      }
    },
  );
});
