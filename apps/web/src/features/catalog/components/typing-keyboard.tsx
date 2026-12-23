'use client';

import type { Appearance, Layout } from '@shop/contracts';
import { darken } from '../art/colour';
import { KeyboardCase, Keycap } from '../art/keyboard-art';
import { keyboardLayouts } from '../art/layouts';
import { usePressedKeys } from './use-pressed-keys';

/** The keys on screen go down with the ones under the visitor's fingers. */
export function TypingKeyboard({
  layout,
  kit,
  keycaps,
}: {
  layout: Layout;
  kit: Appearance;
  keycaps: Appearance;
}) {
  const { keyProps } = usePressedKeys();

  return (
    <KeyboardCase
      layout={layout}
      colours={kit}
      plate={darken(kit.base, 38)}
      className="recolour w-full touch-manipulation select-none"
    >
      {keyboardLayouts[layout].keys.map((key) => (
        <g
          key={key.code}
          className="key"
          style={{ ['--turn' as string]: `${Math.round(key.x * 22)}ms` }}
          {...keyProps(key.code)}
        >
          <Keycap keyDef={key} colours={keycaps} />
        </g>
      ))}
    </KeyboardCase>
  );
}
