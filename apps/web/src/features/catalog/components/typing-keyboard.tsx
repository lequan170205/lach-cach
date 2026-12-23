'use client';

import { darken } from '../art/colour';
import { KeyboardCase, Keycap } from '../art/keyboard-art';
import { keyboardLayouts } from '../art/layouts';
import { showcase } from '../art/showcase';
import { usePressedKeys } from './use-pressed-keys';

/** The keys on screen go down with the ones under the visitor's fingers. */
export function TypingKeyboard({ className }: { className?: string }) {
  const { keyProps } = usePressedKeys();
  const { layout, body, keycaps } = showcase;

  return (
    <KeyboardCase
      layout={layout}
      colours={body}
      plate={darken(body.base, 38)}
      className={className}
    >
      {keyboardLayouts[layout].keys.map((key) => (
        <g key={key.code} className="key" {...keyProps(key.code)}>
          <Keycap keyDef={key} colours={keycaps} />
        </g>
      ))}
    </KeyboardCase>
  );
}
