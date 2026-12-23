import type { Appearance, Layout } from '@shop/contracts';
import type { ReactNode } from 'react';
import { darken, legendOn, lighten } from './colour';
import { keyboardLayouts, type Key } from './layouts';

const UNIT = 54;
const GAP = 4;
const BEZEL = 26;
/** The front of the case, seen under its top. */
const LIP = 14;

/** In drawing units, which are the same for every layout. */
export function caseSize(layout: Layout): { width: number; height: number } {
  const { width, height } = keyboardLayouts[layout];
  return {
    width: width * UNIT + BEZEL * 2,
    height: height * UNIT + BEZEL * 2 + LIP,
  };
}

/** The case around the keys. Children are drawn in key coordinates. */
export function KeyboardCase({
  layout,
  colours,
  plate,
  className,
  children,
}: {
  layout: Layout;
  colours: Appearance;
  plate: string;
  className?: string;
  children: ReactNode;
}) {
  const { knob } = keyboardLayouts[layout];
  const size = caseSize(layout);
  const width = size.width;
  const height = size.height - LIP;
  const inset = BEZEL - 8;

  return (
    <svg
      viewBox={`0 0 ${size.width} ${size.height}`}
      className={className}
      aria-hidden="true"
    >
      <rect
        y={LIP}
        width={width}
        height={height}
        rx={24}
        fill={darken(colours.base, 28)}
      />
      <rect width={width} height={height} rx={24} fill={colours.base} />
      <rect
        x={inset}
        y={inset}
        width={width - inset * 2}
        height={height - inset * 2}
        rx={12}
        fill={plate}
      />
      <g transform={`translate(${BEZEL} ${BEZEL})`}>
        {children}
        {knob && (
          <g transform={`translate(${knob.x * UNIT} ${knob.y * UNIT})`}>
            <circle r={25} cy={3} fill={darken(colours.accent, 35)} />
            <circle r={25} fill={colours.accent} />
            <circle r={18} fill={lighten(colours.accent, 14)} />
          </g>
        )}
      </g>
      {!knob && (
        <rect
          x={width - 78}
          y={7}
          width={44}
          height={5}
          rx={2.5}
          fill={colours.accent}
        />
      )}
    </svg>
  );
}

// A zero-length line with a wide cap draws one dot, in a few bytes per key.
const dotPerKey = (keys: Key[]) =>
  keys
    .map(
      ({ x, y, width }) => `M${(x + width / 2) * UNIT} ${(y + 0.5) * UNIT}h0`,
    )
    .join('');

/** Empty hot-swap sockets. */
export function Sockets({ keys }: { keys: Key[] }) {
  const dots = dotPerKey(keys);
  return (
    <>
      <path d={dots} stroke="#1b222d" strokeWidth={38} strokeLinecap="square" />
      <g strokeLinecap="round">
        <path d={dots} stroke="#3b4655" strokeWidth={11} />
        <g stroke="#c89a4a" strokeWidth={5}>
          <path d={dots} transform="translate(-9 -7)" />
          <path d={dots} transform="translate(5 -12)" />
        </g>
      </g>
    </>
  );
}

/** Switches seen from above, without the stem that moves. */
export function SwitchHousings({
  keys,
  colours,
}: {
  keys: Key[];
  colours: Appearance;
}) {
  const dots = dotPerKey(keys);
  return (
    <g strokeLinecap="square">
      <path d={dots} stroke={darken(colours.base, 22)} strokeWidth={42} />
      <path d={dots} stroke={colours.base} strokeWidth={36} />
      <path d={dots} stroke={darken(colours.detail, 8)} strokeWidth={26} />
    </g>
  );
}

export function SwitchStem({
  keyDef,
  colours,
}: {
  keyDef: Key;
  colours: Appearance;
}) {
  const x = (keyDef.x + keyDef.width / 2) * UNIT;
  const y = (keyDef.y + 0.5) * UNIT;
  return (
    <>
      {/* Makes the whole switch react to a finger, not only the stem. */}
      <rect x={x - 24} y={y - 24} width={48} height={48} fillOpacity={0} />
      <rect
        x={x - 11}
        y={y - 11}
        width={22}
        height={22}
        rx={4}
        fill={darken(colours.accent, 14)}
      />
      <path
        d={`M${x - 8} ${y}h16M${x} ${y - 8}v16`}
        stroke={lighten(colours.accent, 12)}
        strokeWidth={5}
      />
    </>
  );
}

/** A kit ships without switches, so the empty sockets show. */
export function KitArt({
  layout,
  colours,
  className,
}: {
  layout: Layout;
  colours: Appearance;
  className?: string;
}) {
  return (
    <KeyboardCase
      layout={layout}
      colours={colours}
      plate={colours.detail}
      className={className}
    >
      <Sockets keys={keyboardLayouts[layout].keys} />
    </KeyboardCase>
  );
}

/**
 * The Enter corner of a keycap set, where all three of its colours meet.
 * Lists show many of these, so keys of one colour share a single path.
 */
export function KeycapSetArt({
  layout: layoutName,
  colours,
  className,
}: {
  layout: Layout;
  colours: Appearance;
  className?: string;
}) {
  const layout = keyboardLayouts[layoutName];
  const visibleUnits = 8;
  const left = layout.width - visibleUnits + 0.25;
  const keys = layout.keys.filter((key) => key.x + key.width > left);
  const height = (visibleUnits * 3) / 4;

  return (
    <svg
      viewBox={[
        left * UNIT,
        ((layout.height - height) / 2) * UNIT,
        visibleUnits * UNIT,
        height * UNIT,
      ].join(' ')}
      className={className}
      aria-hidden="true"
    >
      {(['base', 'detail', 'accent'] as const).map((role) => {
        const group = keys.filter((key) => keycapRole(key) === role);
        const boxes = group.map(keycapBox);
        const colour = colours[role];
        return (
          <g key={role} fill={legendOn(colour)} fontWeight={600}>
            <path
              d={boxes
                .map((box) =>
                  roundedRect(box.x, box.y, box.width, box.height, 7),
                )
                .join('')}
              fill={darken(colour, 20)}
            />
            <path
              d={boxes
                .map((box) =>
                  roundedRect(
                    box.x + 5,
                    box.y + 2,
                    box.width - 10,
                    box.height - 13,
                    6,
                  ),
                )
                .join('')}
              fill={lighten(colour, 10)}
            />
            {group.map((key) => (
              <Legend key={key.code} keyDef={key} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/** A single keycap, for keyboards whose keys move on their own. */
export function Keycap({
  keyDef,
  colours,
  blank = false,
}: {
  keyDef: Key;
  colours: Appearance;
  /** Without the legend. */
  blank?: boolean;
}) {
  const colour = colours[keycapRole(keyDef)];
  const { x, y, width, height } = keycapBox(keyDef);

  return (
    <g fill={legendOn(colour)} fontWeight={600}>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={7}
        fill={darken(colour, 20)}
      />
      <rect
        x={x + 5}
        y={y + 2}
        width={width - 10}
        height={height - 13}
        rx={6}
        fill={lighten(colour, 10)}
      />
      {!blank && <Legend keyDef={keyDef} />}
    </g>
  );
}

function Legend({ keyDef }: { keyDef: Key }) {
  if (!keyDef.label) return null;
  const { x, y } = keycapBox(keyDef);
  return (
    <text x={x + 11} y={y + 20} fontSize={keyDef.label.length > 1 ? 11.5 : 15}>
      {keyDef.label}
    </text>
  );
}

/** Letters, digits, punctuation and space share a colour; the rest are modifiers. */
function keycapRole(key: Key): keyof Appearance {
  if (key.code === 'Escape' || key.code === 'Enter') return 'accent';
  return /^(Key|Digit|Minus|Equal|Bracket|Semicolon|Quote|Comma|Period|Slash|Space)/.test(
    key.code,
  )
    ? 'base'
    : 'detail';
}

function keycapBox(key: Key) {
  return {
    x: key.x * UNIT + GAP / 2,
    y: key.y * UNIT + GAP / 2,
    width: key.width * UNIT - GAP,
    height: UNIT - GAP,
  };
}

function roundedRect(
  x: number,
  y: number,
  width: number,
  height: number,
  r: number,
): string {
  const corner = (dx: number, dy: number) => `a${r} ${r} 0 0 1 ${dx} ${dy}`;
  return (
    `M${x + r} ${y}h${width - 2 * r}${corner(r, r)}v${height - 2 * r}${corner(-r, r)}` +
    `h${2 * r - width}${corner(-r, -r)}v${2 * r - height}${corner(r, -r)}z`
  );
}
