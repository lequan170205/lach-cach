import type { ProductSpecs } from '@shop/contracts';
import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { UNIT, type KitShape } from './kits';
import { at, loft, sheet, type Vertex } from './loft';
import {
  grow,
  openingsAround,
  rectangle,
  rounded,
  type Point,
} from './outline';

/*
 * All parts in millimetres, with the plate at height 0: x to the right, y up,
 * z towards the typist. The middle of the keys is at x = z = 0.
 */

export type KeycapProfile = Extract<
  ProductSpecs,
  { kind: 'keycap-set' }
>['profile'];

const merge = (parts: BufferGeometry[]) =>
  mergeGeometries(
    parts.map((part) => {
      const plain = part.index ? part.toNonIndexed() : part;
      plain.deleteAttribute('uv');
      return plain;
    }),
  );

/** From keyboard units to the middle of the keyboard. */
export const place = ({ layout }: KitShape, x: number, y: number): Point => [
  (x - layout.width / 2) * UNIT,
  (y - layout.height / 2) * UNIT,
];

/** How far the openings of the case stay away from the keys. */
const CLEARANCE = 0.9;

export function openingsOf(shape: KitShape): Point[][] {
  return openingsAround(shape.layout.keys).map((outline) =>
    grow(
      outline.map(([x, y]) => place(shape, x, y)),
      CLEARANCE,
    ),
  );
}

/** The case, without the plate. Its bottom stands on the desk. */
export function caseOf(shape: KitShape): BufferGeometry {
  const { width, depth, corner, edge, rim, seam } = shape;
  const outline = rectangle(width, depth);
  const inset = (by: number) =>
    rounded(grow(outline, -by), Math.max(corner - by, 0.2), 10);

  // The desk is level and the keyboard is not, so the case gets thicker
  // towards the back.
  const rise = Math.tan((shape.angle * Math.PI) / 180);
  const desk = (_: number, z: number) =>
    rim - shape.front - (depth / 2 - z) * rise;
  const over = (by: number) => (x: number, z: number) => desk(x, z) + by;

  const rings: Vertex[][] = [
    at(inset(4), over(1.6)),
    at(inset(1.6), over(1.6)),
    at(inset(0.4), over(2)),
    at(inset(0), over(3)),
  ];
  if (seam) {
    // A thin shadow all around, where the top half sits on the bottom half.
    for (const [below, by] of [
      ...[
        [seam + 0.5, 0],
        [seam + 0.42, 0.35],
      ],
      ...[
        [seam + 0.08, 0.35],
        [seam, 0],
      ],
    ] as [number, number][]) {
      rings.push(at(inset(by), rim - below));
    }
  }
  for (const angle of [0, 15, 30, 45, 60, 75, 90]) {
    const turn = (angle * Math.PI) / 180;
    const by = edge * (1 - Math.cos(turn));
    rings.push(at(inset(by), rim - edge * (1 - Math.sin(turn))));
  }

  const openings = openingsOf(shape);
  const LIP = 0.5;
  return merge([
    loft(rings),
    sheet(
      inset(edge),
      openings.map((each) => rounded(grow(each, LIP), 1.4 + LIP)),
      rim,
    ),
    ...openings.map((each) =>
      loft([
        ...[0, 30, 60, 90].map((angle) => {
          const turn = (angle * Math.PI) / 180;
          const by = LIP * (1 - Math.sin(turn));
          return at(
            rounded(grow(each, by), 1.4 + by),
            rim - LIP * (1 - Math.cos(turn)),
          );
        }),
        at(rounded(each, 1.4), 0.3),
      ]),
    ),
    // The bottom, which only shows from below.
    loft([
      at(rounded(rectangle(1, 1), 0.2, 10), desk).map(([x, y, z]): Vertex => [
        x * 0.01,
        y + 1.6,
        z * 0.01,
      ]),
      at(inset(4), over(1.6)),
    ]),
  ]);
}

/** Rubber feet, so that the case does not lie flat on the desk. */
export function feetOf(shape: KitShape): BufferGeometry {
  const { width, depth, rim, front, angle } = shape;
  const rise = Math.tan((angle * Math.PI) / 180);
  return merge(
    [-1, 1].flatMap((side) =>
      [-1, 1].map((end) => {
        const z = end * (depth / 2 - 14);
        const foot = new CylinderGeometry(5, 5, 2, 24);
        foot.rotateX((-angle * Math.PI) / 180);
        foot.translate(
          side * (width / 2 - 20),
          rim - front - (depth / 2 - z) * rise + 1,
          z,
        );
        return foot;
      }),
    ),
  );
}

/** Keys from this width on are held by a stabiliser. */
const stabiliserReach = (width: number) =>
  width >= 6 ? 50 : width >= 2 ? 11.938 : null;

const HOLE = 14;
const PLATE = 1.5;
/** Between the plate and the circuit board. */
const FOAM = 3.5;
export const BOARD_HEIGHT = -PLATE - FOAM;

function keySpots(shape: KitShape) {
  return shape.layout.keys.map(({ x, y, width }) => ({
    spot: place(shape, x + width / 2, y + 0.5),
    reach: stabiliserReach(width),
  }));
}

/** The plate that holds the switches. */
export function plateOf(shape: KitShape): BufferGeometry {
  const spots = keySpots(shape);
  const holes = spots.flatMap(({ spot: [x, z], reach }) => [
    rounded(rectangle(HOLE, HOLE, [x, z]), 0.4, 2),
    ...(reach
      ? [-reach, reach].map((side) =>
          rounded(rectangle(7, 14.5, [x + side, z + 0.6]), 0.4, 2),
        )
      : []),
  ]);
  const { layout } = shape;
  const outline = rectangle(layout.width * UNIT + 6, layout.height * UNIT + 6);
  return merge([
    sheet(outline, holes, 0),
    ...holes.map((hole) => loft([at(hole, 0), at(hole, -PLATE)])),
  ]);
}

/** What shows through the holes of the plate: foam walls. */
export function foamOf(shape: KitShape): BufferGeometry {
  return merge(
    keySpots(shape).flatMap(({ spot: [x, z], reach }) => {
      const hole = rounded(rectangle(HOLE + 1, HOLE + 1, [x, z]), 0.4, 2);
      const walls = [loft([at(hole, -PLATE), at(hole, BOARD_HEIGHT)])];
      for (const side of reach ? [-reach, reach] : []) {
        const slot = rounded(rectangle(8, 15.5, [x + side, z + 0.6]), 0.4, 2);
        walls.push(loft([at(slot, -PLATE), at(slot, BOARD_HEIGHT)]));
      }
      return walls;
    }),
  );
}

export function boardOf({ layout }: KitShape): BufferGeometry {
  return sheet(
    rectangle(layout.width * UNIT + 6, layout.height * UNIT + 6),
    [],
    BOARD_HEIGHT,
  );
}

/** Everything on the circuit board that repeats for each switch. */
export function socketsOf(shape: KitShape) {
  const disc = (x: number, z: number, radius: number, over = 0.02) => {
    const each = new CircleGeometry(radius, radius > 1.5 ? 24 : 12);
    each.rotateX(-Math.PI / 2);
    each.translate(x, BOARD_HEIGHT + over, z);
    return each;
  };
  const box = (
    [width, height, depth]: Vertex,
    [x, over, z]: Vertex,
  ): BufferGeometry => {
    const each = new BoxGeometry(width, height, depth);
    each.translate(x, BOARD_HEIGHT + over, z);
    return each;
  };
  const repeat = (of: () => BufferGeometry[]) => {
    const one = merge(of());
    return merge(
      keySpots(shape).map(({ spot: [x, z] }) => {
        const each = one.clone();
        each.translate(x, 0, z);
        return each;
      }),
    );
  };

  return {
    holes: repeat(() => [
      disc(0, 0, 2, 0.03),
      disc(-5.08, 0, 0.87, 0.03),
      disc(5.08, 0, 0.87, 0.03),
      disc(-3.81, -2.54, 0.8, 0.05),
      disc(2.54, -5.08, 0.8, 0.05),
    ]),
    contacts: repeat(() => [
      disc(-3.81, -2.54, 1.45),
      disc(2.54, -5.08, 1.45),
      box([0.5, 0.4, 0.9], [-1.95, 0.5, 5.1]),
      box([0.5, 0.4, 0.9], [1.95, 0.5, 5.1]),
    ]),
    lights: repeat(() => [box([3.4, 0.9, 2.8], [0, 0.45, 5.1])]),
  };
}

/** The guides under the ends of large keys, and the wires between them. */
export function stabilisersOf(shape: KitShape) {
  const housings: BufferGeometry[] = [];
  const stems: BufferGeometry[] = [];
  const wires: BufferGeometry[] = [];
  const box = (size: Vertex, [x, y, z]: Vertex) => {
    const each = new BoxGeometry(...size);
    each.translate(x, y, z);
    return each;
  };
  for (const {
    spot: [x, z],
    reach,
  } of keySpots(shape)) {
    if (!reach) continue;
    for (const side of [-reach, reach]) {
      const middle = x + side;
      housings.push(
        ...[-1, 1].map((edge) =>
          box([0.9, 11.5, 7], [middle + edge * 2.85, 1.2, z]),
        ),
        box([6.6, 11.5, 0.9], [middle, 1.2, z - 3.1]),
        box([6.6, 4.5, 0.9], [middle, -2.3, z + 3.4]),
        box([6.6, 1.8, 4.5], [middle, -3.4, z + 5.6]),
      );
      stems.push(
        box([4.4, 8, 5], [middle, 1.6, z]),
        box([4, 3.4, 1.25], [middle, 7.2, z]),
        box([1.1, 3.4, 4], [middle, 7.2, z]),
      );
    }
    const wire = new CylinderGeometry(0.8, 0.8, reach * 2 + 6, 10);
    wire.rotateZ(Math.PI / 2);
    wire.translate(x, -2.2, z + 6.6);
    wires.push(wire);
    for (const side of [-1, 1]) {
      const arm = new CylinderGeometry(0.8, 0.8, 7, 10);
      arm.rotateX(Math.PI / 2);
      arm.translate(x + side * (reach + 3), -2.2, z + 3.3);
      wires.push(arm);
    }
  }
  const all = (parts: BufferGeometry[]) =>
    parts.length > 0 ? merge(parts) : null;
  return { housings: all(housings), stems: all(stems), wires: all(wires) };
}

/** A turning knob. Stands at height 0. */
export function knobOf({
  radius,
  height,
  ring,
}: NonNullable<KitShape['knob']>) {
  const RIDGES = 90;
  const around = (r: number, y: number, ridged = 0): Vertex[] =>
    Array.from({ length: RIDGES * 2 }, (_, i) => {
      const angle = (i / RIDGES) * Math.PI;
      const size = r - (i % 2) * ridged;
      return [size * Math.cos(angle), y, size * Math.sin(angle)];
    });
  const top = height;
  return {
    /** Dark, because it stands in its own shadow. */
    foot: loft([around(radius - 1.6, 0), around(radius - 1.6, 1.2)]),
    grip: loft([
      around(radius - 1.6, 1),
      around(radius - 0.3, 1),
      around(radius, 1.3, 0.22),
      around(radius, top - 0.9, 0.22),
      around(radius - 0.25, top - 0.5),
      ...(ring ? [around(radius - 1.3, top - 0.1)] : []),
    ]),
    cap: loft(
      ring
        ? [
            around(radius - 1.3, top - 0.1),
            around(radius - 1.6, top - 0.5),
            around(radius - 2, top - 0.5),
          ]
        : [
            around(radius - 0.25, top - 0.5),
            around(radius - 0.75, top),
            around(radius - 1.6, top - 0.15),
          ],
      { closed: true },
    ),
  };
}

const tilt = (degrees: number) => Math.tan((degrees * Math.PI) / 180);

/** How high a key of each row is, and how much its top leans. */
interface Row {
  height: number;
  lean: number;
}

/** From the function row down to the space bar. */
const profiles: Record<
  KeycapProfile,
  {
    rows: [Row, Row, Row, Row, Row, Row];
    /** The top of a key that is one unit wide. */
    top: { width: number; depth: number; back: number; corner: number };
    dish: number;
    round?: boolean;
    edge: number;
  }
> = {
  cherry: {
    rows: [
      ...[
        { height: 9.6, lean: 7 },
        { height: 9.6, lean: 7 },
      ],
      ...[
        { height: 8.3, lean: 5 },
        { height: 7.7, lean: -1 },
      ],
      ...[
        { height: 8.2, lean: -7 },
        { height: 8.2, lean: -7 },
      ],
    ] as [Row, Row, Row, Row, Row, Row],
    top: { width: 12.2, depth: 14.2, back: 1.2, corner: 2 },
    ...{ dish: 0.75, edge: 0.55 },
  },
  oem: {
    rows: [
      ...[
        { height: 11.4, lean: 8 },
        { height: 11.4, lean: 8 },
      ],
      ...[
        { height: 9.9, lean: 5 },
        { height: 9.4, lean: -1 },
      ],
      ...[
        { height: 9.8, lean: -6 },
        { height: 9.8, lean: -6 },
      ],
    ] as [Row, Row, Row, Row, Row, Row],
    top: { width: 12.4, depth: 14.2, back: 1, corner: 2 },
    ...{ dish: 0.8, edge: 0.5 },
  },
  sa: {
    rows: [
      ...[
        { height: 14.6, lean: 12 },
        { height: 14.6, lean: 12 },
      ],
      ...[
        { height: 12.9, lean: 6 },
        { height: 12.4, lean: 0 },
      ],
      ...[
        { height: 13.2, lean: -7 },
        { height: 12.6, lean: 0 },
      ],
    ] as [Row, Row, Row, Row, Row, Row],
    top: { width: 12.6, depth: 12.8, back: 0, corner: 3 },
    ...{ dish: 1, round: true, edge: 0.7 },
  },
  xda: {
    rows: Array.from({ length: 6 }, () => ({
      height: 9.1,
      lean: 0,
    })) as unknown as [Row, Row, Row, Row, Row, Row],
    top: { width: 14.4, depth: 14.4, back: 0, corner: 3.2 },
    ...{ dish: 0.75, round: true, edge: 0.8 },
  },
};

/** The bottom edge of a keycap on a switch that is not pressed. */
export const KEYCAP_HEIGHT = 6.2;
/** Between two keycaps, 0.9 mm remain free. */
const GAP = 0.95;

/** One keycap. Stands at height 0, with its middle at x = z = 0. */
export function keycapOf(
  profile: KeycapProfile,
  row: number,
  width: number,
  isFine = true,
): BufferGeometry {
  const { rows, top, dish, round, edge } = profiles[profile];
  const { height, lean } = rows[row]!;
  const isSpace = width > 3;
  const extra = (width - 1) * UNIT;
  const base = { width: UNIT + extra - GAP, depth: UNIT - GAP };
  const face = { width: top.width + extra, depth: top.depth };

  const CORNER = isFine ? 4 : 3;
  const SIDE = isFine ? 7 : 2;
  // Between the bottom (0) and the edge of the top (1).
  const ring = (share: number, by = 0): Point[] => {
    const mix = (from: number, to: number) => from + (to - from) * share;
    return rounded(
      rectangle(
        mix(base.width, face.width) - by * 2,
        mix(base.depth, face.depth) - by * 2,
        [0, -top.back * share],
      ),
      Math.max(mix(0.9, top.corner) - by * 0.4, 0.3),
      CORNER,
      SIDE,
    );
  };
  const surface = (x: number, z: number) => {
    const across = x / (face.width / 2);
    const along = (z + top.back) / (face.depth / 2);
    const hollow = isSpace
      ? -0.5 * (1 - along ** 2)
      : dish * (1 - (round ? (across ** 2 + along ** 2) / 2 : across ** 2));
    return height - (z + top.back) * tilt(lean) - Math.max(hollow, -0.6);
  };
  // The sides bulge out a little.
  const wall = (share: number) =>
    Math.min(share + share * (1 - share) * 0.12, 1);

  const rings: Vertex[][] = [
    at(ring(0, 1.4), 0.4),
    at(ring(0, 0.25), 0),
    at(ring(0), 0.25),
  ];
  const SIDES = isFine ? 6 : 2;
  for (let i = 1; i <= SIDES; i += 1) {
    const share = (i / SIDES) * 0.94;
    rings.push(
      ring(share).map(([x, z]) => [x, wall(share) * (surface(x, z) - edge), z]),
    );
  }
  for (const angle of isFine ? [15, 35, 55, 75, 90] : [25, 60, 90]) {
    const turn = (angle * Math.PI) / 180;
    rings.push(
      ring(1, edge * (1 - Math.cos(turn)) * 0.9).map(([x, z]) => [
        x,
        surface(x, z) - edge * (1 - Math.sin(turn)),
        z,
      ]),
    );
  }
  const rim = ring(1, edge * 0.9);
  for (const size of isFine ? [0.85, 0.66, 0.45, 0.24, 0.08] : [0.6]) {
    rings.push(
      rim.map(([x, z]) => {
        const [px, pz] = [x * size, (z + top.back) * size - top.back];
        return [px, surface(px, pz), pz];
      }),
    );
  }
  return loft(rings, { closed: true });
}

export type StemKind = 'cross' | 'box';

/** One switch, standing in the plate at height 0. */
export function switchOf(stem: StemKind) {
  const ring = (width: number, depth: number, corner: number, z = 0) =>
    rounded(rectangle(width, depth, [0, z]), corner, 4);
  const pole = (radius: number, from: number, to: number, x = 0, z = 0) => {
    const each = new CylinderGeometry(radius, radius * 0.86, from - to, 20);
    each.translate(x, (from + to) / 2, z);
    return each;
  };
  const both = [-1, 1];
  const hole = ring(7.7, 6.1, 0.8);

  return {
    bottom: merge([
      loft([
        at(ring(1, 1, 0.3), -5),
        at(ring(12.2, 12.2, 0.8), -5),
        at(ring(12.8, 12.8, 0.8), -4.7),
        at(ring(13.7, 13.7, 0.8), -1.6),
        at(ring(13.8, 13.8, 0.8), 0),
        at(ring(15.3, 15.3, 0.9), 0),
        at(ring(15.6, 15.6, 0.9), 0.2),
        at(ring(15.6, 15.6, 0.9), 0.8),
        at(ring(15.4, 15.4, 0.9), 1),
        at(ring(13.8, 13.8, 0.9), 1),
      ]),
      // Snap into the plate and hold the switch there.
      ...both.map((side) => block([4.6, 0.9, 0.7], [0, -1.9, side * 6.95])),
      ...both.map((side) => block([0.5, 2.2, 3.4], [side * 6.9, -2.2, 0])),
      pole(1.95, -5, -8.1),
      pole(0.82, -5, -7.9, -5.08),
      pole(0.82, -5, -7.9, 5.08),
    ]),
    pins: merge([
      block([1.3, 3.2, 0.25], [-3.81, -6.5, -2.54]),
      block([1.3, 3.2, 0.25], [2.54, -6.5, -5.08]),
    ]),
    top: merge([
      loft([
        at(ring(14.2, 14.2, 1), 1),
        at(ring(14.2, 14.2, 1), 2.1),
        at(ring(12.1, 11.6, 1.2, -0.3), 5.9),
        at(ring(11.7, 11.2, 1.2, -0.3), 6.35),
        at(ring(11, 10.5, 1.1, -0.3), 6.6),
        at(ring(8.9, 7.3, 1.1), 6.6),
        at(ring(8.6, 7, 1), 6.75),
        at(ring(8, 6.4, 0.9), 6.75),
        at(hole, 6.5),
        at(hole, 2.5),
      ]),
      // The clips that hold both halves together.
      ...both.flatMap((side) =>
        both.map((end) =>
          block([0.8, 2.6, 2.4], [side * 6.95, 1.5, end * 4.1], 0.2),
        ),
      ),
      // Where the light of the keyboard comes through.
      ...both.map((side) => block([0.5, 1, 1.9], [side * 3.3, 4.5, 5.4])),
      block([6.6, 0.45, 1.2], [0, 5.2, 5]),
    ]),
    stem: merge([
      loft(
        [
          at(ring(7.1, 5.5, 0.6), 2),
          at(ring(7.1, 5.5, 0.6), 7.6),
          at(ring(6.7, 5.1, 0.5), 7.95),
        ],
        { closed: true },
      ),
      ...(stem === 'box'
        ? [
            loft([
              at(ring(6.6, 6.6, 1), 7.4),
              at(ring(6.6, 6.6, 1), 11.3),
              at(ring(6.4, 6.4, 1), 11.45),
              at(ring(5.8, 5.8, 0.8), 11.45),
              at(ring(5.7, 5.7, 0.8), 11.3),
              at(ring(5.7, 5.7, 0.8), 7.9),
            ]),
          ]
        : []),
      block([4, 3.8, 1.27], [0, 9.65, 0], 0.18),
      block([1.1, 3.8, 4], [0, 9.65, 0], 0.18),
    ]),
  };
}

/** A box whose upper edges are not razor sharp. */
function block(
  [width, height, depth]: Vertex,
  [x, y, z]: Vertex,
  edge = 0.12,
): BufferGeometry {
  const outline = rectangle(width, depth, [x, z]);
  const ring = (by: number) => rounded(grow(outline, -by), edge, 1);
  return loft(
    [
      at(ring(edge), y - height / 2),
      at(ring(0), y - height / 2 + edge),
      at(ring(0), y + height / 2 - edge),
      at(ring(edge), y + height / 2),
    ],
    { closed: true },
  );
}

/** Around the USB-C socket in the back of the case. */
export function portOf(shape: KitShape) {
  const { width, depth, rim, front, angle, port = -0.32 } = shape;
  const back = front + depth * Math.tan((angle * Math.PI) / 180);
  const ring = (wide: number, tall: number, out: number): Vertex[] =>
    rounded(rectangle(wide, tall), tall / 2 - 0.01, 8).map(([x, y]) => [
      port * width - x,
      rim - back * 0.52 + y,
      -depth / 2 - out,
    ]);
  return {
    hole: loft([ring(9.9, 4.1, 0.02), ring(9.5, 3.7, 0.03)], { closed: true }),
    metal: loft([
      ring(9, 3.2, 0.05),
      ring(8.9, 3.1, 0.3),
      ring(8.3, 2.5, 0.3),
      ring(8.3, 2.5, 0.04),
    ]),
    tongue: loft([ring(6.6, 0.8, 0.04), ring(6.6, 0.8, 0.2)], { closed: true }),
  };
}
