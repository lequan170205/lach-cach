import type { Appearance, Layout } from '@shop/contracts';
import { darken, legendOn, lighten } from './colour';
import { boxFaces, flatAt, project, roundedBox, type Box } from './isometric';
import { keyboardLayouts, type Key } from './layouts';

export const CASE_HEIGHT = 0.8;
const BEZEL = 0.45;

/** A box in one colour, with the light coming from the back right. */
export function Solid({ box, colour }: { box: Box; colour: string }) {
  const faces = boxFaces(box);
  const sides = [
    [faces.left, darken(colour, 30)],
    [faces.front, darken(colour, 18)],
    [faces.top, lighten(colour, 10)],
  ];
  return (
    // The line of the same colour rounds the corners off.
    <g strokeWidth={3} strokeLinejoin="round">
      {sides.map(([d, fill], index) => (
        <path key={index} d={d} fill={fill} stroke={fill} />
      ))}
    </g>
  );
}

/** What things standing on the mat keep the light from. */
export function Shadow({ boxes, radius }: { boxes: Box[]; radius: number }) {
  return (
    <path
      d={boxes
        .map(
          (box) =>
            roundedBox({
              ...box,
              x: box.x - box.height * 0.55,
              y: box.y + box.height * 0.45,
              height: 0,
              radius,
            }).top,
        )
        .join('')}
      fill="#17233a"
      fillOpacity={0.2}
    />
  );
}

/** The footprint of a case, for whoever needs to frame it. */
export function caseBox(layout: Layout): Box {
  const { width, height } = keyboardLayouts[layout];
  return {
    x: -BEZEL,
    y: -BEZEL,
    z: 0,
    width: width + BEZEL * 2,
    depth: height + BEZEL * 2,
    height: CASE_HEIGHT,
  };
}

/** A kit ships without switches, so the empty sockets show. */
export function Kit({
  layout,
  colours,
}: {
  layout: Layout;
  colours: Appearance;
}) {
  const { width, height, keys, knob } = keyboardLayouts[layout];
  const shape = roundedBox({ ...caseBox(layout), radius: 0.45 });
  const plate = roundedBox({
    x: -0.12,
    y: -0.12,
    z: CASE_HEIGHT,
    width: width + 0.24,
    depth: height + 0.24,
    height: 0,
    radius: 0.2,
  });
  return (
    <>
      <path d={shape.body} fill={darken(colours.base, 28)} />
      <path d={shape.top} fill={colours.base} />
      <path d={plate.top} fill={colours.detail} />
      <Sockets keys={keys} />
      {knob ? (
        <Knob {...knob} colour={colours.accent} />
      ) : (
        // The light that shows when the keyboard is on.
        <path
          d={
            roundedBox({
              x: width - 1.1,
              y: -0.34,
              z: CASE_HEIGHT,
              width: 0.9,
              depth: 0.1,
              height: 0,
              radius: 0.05,
            }).top
          }
          fill={colours.accent}
        />
      )}
    </>
  );
}

/** All in three paths: a list shows hundreds of these. */
function Sockets({ keys }: { keys: Key[] }) {
  const at = (key: Key, x: number, y: number) =>
    project(key.x + key.width / 2 + x, key.y + 0.5 + y, CASE_HEIGHT)
      .map((value) => value.toFixed(1))
      .join(' ');
  const hole = (key: Key) =>
    `M${at(key, -HOLE, -HOLE)}L${at(key, HOLE, -HOLE)}L${at(key, HOLE, HOLE)}L${at(key, -HOLE, HOLE)}z`;
  const dot = (key: Key, x: number, y: number) => `M${at(key, x, y)}h0`;

  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path
        d={keys.map(hole).join('')}
        fill="#1b222d"
        stroke="#1b222d"
        strokeWidth={4}
      />
      <path
        d={keys.map((key) => dot(key, 0, 0)).join('')}
        stroke="#3b4655"
        strokeWidth={8}
      />
      <path
        d={keys
          .map((key) => dot(key, -0.19, -0.15) + dot(key, 0.1, -0.25))
          .join('')}
        stroke="#c89a4a"
        strokeWidth={3.5}
      />
    </g>
  );
}

const HOLE = 0.31;

function Knob({ x, y, colour }: { x: number; y: number; colour: string }) {
  const round = { width: 0.86, depth: 0.86, radius: 0.43 };
  const at = { x: x - 0.43, y: y - 0.43 };
  const body = roundedBox({ ...at, z: CASE_HEIGHT, height: 0.42, ...round });
  const top = roundedBox({
    x: at.x + 0.08,
    y: at.y + 0.08,
    z: CASE_HEIGHT + 0.42,
    height: 0,
    width: 0.7,
    depth: 0.7,
    radius: 0.35,
  });
  return (
    <>
      <path d={body.body} fill={darken(colour, 28)} />
      <path d={body.top} fill={colour} />
      <path d={top.top} fill={lighten(colour, 14)} />
    </>
  );
}

/** A switch as small as it is on a keyboard, around the middle of its key. */
export function SmallSwitch({ colours }: { colours: Appearance }) {
  const centred = (size: number, z: number, height: number, taper: number) => ({
    ...{ x: -size / 2, y: -size / 2, z, height, taper },
    ...{ width: size, depth: size },
  });
  return (
    <>
      <Solid box={centred(0.66, 0, 0.26, 0)} colour={colours.base} />
      <Solid box={centred(0.72, 0.26, 0.22, 0.12)} colour={colours.detail} />
      <Solid box={centred(0.26, 0.46, 0.2, 0.02)} colour={colours.accent} />
    </>
  );
}

/** Keycaps, the far ones first, so that near ones cover them. */
export function Keycaps({
  id,
  keys,
  colours,
  blank,
}: {
  /** Different for every drawing on a page. */
  id: string;
  keys: Key[];
  colours: Appearance;
  /** Leaves out the legends. */
  blank?: boolean;
}) {
  const shapeOf = (key: Key) =>
    [id, colours[keycapRole(key)].slice(1), key.width * 100].join('-');
  const shapes = new Map(keys.map((key) => [shapeOf(key), key]));

  return (
    <>
      {/* Most keys are alike, so each shape is drawn once. */}
      <defs>
        {[...shapes].map(([shape, key]) => (
          <g key={shape} id={shape}>
            <Solid
              box={{
                ...{ x: GAP, y: GAP, z: 0, height: KEYCAP_HEIGHT },
                ...{ width: key.width - GAP * 2, depth: 1 - GAP * 2 },
                taper: 0.13,
              }}
              colour={colours[keycapRole(key)]}
            />
          </g>
        ))}
      </defs>
      {[...keys]
        .sort((a, b) => a.y - b.y || b.x - a.x)
        .map((key) => {
          const [x, y] = project(key.x, key.y, 0);
          return (
            <g key={key.code}>
              <use
                href={`#${shapeOf(key)}`}
                x={x.toFixed(1)}
                y={y.toFixed(1)}
              />
              {key.label && !blank && (
                <text
                  transform={flatAt(key.x + 0.29, key.y + 0.53, KEYCAP_HEIGHT)}
                  fontSize={key.label.length > 1 ? 10.5 : 15}
                  fontWeight={650}
                  fill={legendOn(colours[keycapRole(key)])}
                >
                  {key.label}
                </text>
              )}
            </g>
          );
        })}
    </>
  );
}

const GAP = 0.05;
const KEYCAP_HEIGHT = 0.5;

/** Letters, digits, punctuation and space share a colour; the rest are modifiers. */
export function keycapRole(key: Key): keyof Appearance {
  if (key.code === 'Escape' || key.code === 'Enter') return 'accent';
  return /^(Key|Digit|Minus|Equal|Bracket|Semicolon|Quote|Comma|Period|Slash|Space)/.test(
    key.code,
  )
    ? 'base'
    : 'detail';
}

/** The `viewBox` around these points, given in keyboard units. */
export function frame(points: [number, number, number][], pad = 8): string {
  const spots = points.map((point) => project(...point));
  const xs = spots.map(([x]) => x);
  const ys = spots.map(([, y]) => y);
  const left = Math.min(...xs) - pad;
  const top = Math.min(...ys) - pad;
  return [left, top, Math.max(...xs) + pad - left, Math.max(...ys) + pad - top]
    .map(Math.round)
    .join(' ');
}

/** All corners of a box, to frame it with. */
export const cornersOf = ({
  x,
  y,
  z,
  width,
  depth,
  height,
}: Box): [number, number, number][] =>
  [x, x + width].flatMap((cornerX) =>
    [y, y + depth].flatMap((cornerY) =>
      [z, z + height].map((cornerZ): [number, number, number] => [
        cornerX,
        cornerY,
        cornerZ,
      ]),
    ),
  );
