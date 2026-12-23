import type { Appearance, Layout } from '@shop/contracts';
import type { SVGProps } from 'react';
import {
  Keycap,
  KeyboardCase,
  Sockets,
  SwitchHousings,
  SwitchStem,
} from './keyboard-art';
import { keyboardLayouts, type Key } from './layouts';

/** A part to draw. A new id makes it land on the board again. */
interface Layer {
  id: string;
  appearance: Appearance;
}

/** A keyboard as far as it has been put together. */
export function BuildArt({
  layout,
  kit,
  switches,
  keycaps,
  blank,
  keyProps,
  className,
}: {
  layout: Layout;
  kit: Appearance;
  switches: Layer | null;
  keycaps: Layer | null;
  /** Leaves out the legends. */
  blank?: boolean;
  /** Makes the keys move. */
  keyProps?: (key: Key) => SVGProps<SVGGElement>;
  className?: string;
}) {
  const { keys } = keyboardLayouts[layout];

  return (
    <KeyboardCase
      layout={layout}
      colours={kit}
      plate={kit.detail}
      className={className}
    >
      <Sockets keys={keys} />
      {switches && (
        <g key={switches.id} className="drop-in">
          <SwitchHousings keys={keys} colours={switches.appearance} />
        </g>
      )}
      {(switches ?? keycaps) &&
        keys.map((key) => (
          <g key={key.code} className="key" {...keyProps?.(key)}>
            {switches && (
              <g key={`switch ${switches.id}`} className="drop-in">
                <SwitchStem keyDef={key} colours={switches.appearance} />
              </g>
            )}
            {keycaps && (
              <g
                key={`keycap ${keycaps.id}`}
                className="drop-in"
                style={{ animationDelay: `${landingDelay(key)}ms` }}
              >
                <Keycap
                  keyDef={key}
                  colours={keycaps.appearance}
                  blank={blank}
                />
              </g>
            )}
          </g>
        ))}
    </KeyboardCase>
  );
}

/** Keycaps land after the switches, as a wave from the top left. */
const landingDelay = ({ x, y }: Key) => Math.round(120 + x * 16 + y * 28);
