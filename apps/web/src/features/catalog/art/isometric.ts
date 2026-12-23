/*
 * Drawings of boxes seen from above at an angle. Coordinates are in keyboard
 * units: x to the right, y towards the typist, z up.
 */

type Point = [x: number, y: number];

const UNIT = 48;
const TURN = (14 * Math.PI) / 180;
const TILT = (34 * Math.PI) / 180;

/** Where a point ends up on the picture. */
export function project(x: number, y: number, z: number): Point {
  return [
    (x * Math.cos(TURN) + y * Math.sin(TURN)) * UNIT,
    ((y * Math.cos(TURN) - x * Math.sin(TURN)) * Math.sin(TILT) -
      z * Math.cos(TILT)) *
      UNIT,
  ];
}

/** Lays something flat, such as a legend, on a surface at this point. */
export function flatAt(x: number, y: number, z: number): string {
  const [originX, originY] = project(0, 0, 0);
  const [rightX, rightY] = project(1, 0, 0);
  const [downX, downY] = project(0, 1, 0);
  return `matrix(${[
    ...[rightX - originX, rightY - originY, downX - originX, downY - originY],
    ...project(x, y, z),
  ]
    .map((value, index) =>
      index < 4 ? (value / UNIT).toFixed(3) : round(value),
    )
    .join(' ')})`;
}

export interface Box {
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  /** How much further in the top starts, on every side. */
  taper?: number;
}

/** The three sides that show. */
export function boxFaces({ x, y, z, width, depth, height, taper = 0 }: Box) {
  const right = x + width;
  const near = y + depth;
  const top = z + height;
  const corner = {
    farLeft: project(x + taper, y + taper, top),
    farRight: project(right - taper, y + taper, top),
    nearLeft: project(x + taper, near - taper, top),
    nearRight: project(right - taper, near - taper, top),
    footFarLeft: project(x, y, z),
    footNearLeft: project(x, near, z),
    footNearRight: project(right, near, z),
  };
  return {
    left: polygon([
      corner.footFarLeft,
      corner.footNearLeft,
      corner.nearLeft,
      corner.farLeft,
    ]),
    front: polygon([
      corner.footNearLeft,
      corner.footNearRight,
      corner.nearRight,
      corner.nearLeft,
    ]),
    top: polygon([
      corner.farLeft,
      corner.farRight,
      corner.nearRight,
      corner.nearLeft,
    ]),
  };
}

/** A box with rounded corners: its outline as a whole, and its top. */
export function roundedBox(box: Box & { radius: number }) {
  const top = outline(box, box.z + box.height);
  return {
    body: polygon(hullOf([...outline(box, box.z), ...top])),
    top: polygon(top),
  };
}

const CORNER_STEPS = 8;

function outline(
  { x, y, width, depth, radius }: Box & { radius: number },
  z: number,
): Point[] {
  const centres: Point[] = [
    [x + width - radius, y + depth - radius],
    [x + radius, y + depth - radius],
    [x + radius, y + radius],
    [x + width - radius, y + radius],
  ];
  return centres.flatMap(([centreX, centreY], quarter) =>
    Array.from({ length: CORNER_STEPS + 1 }, (_, step) => {
      const angle = ((quarter + step / CORNER_STEPS) * Math.PI) / 2;
      return project(
        centreX + radius * Math.cos(angle),
        centreY + radius * Math.sin(angle),
        z,
      );
    }),
  );
}

/** The smallest convex shape around all points. */
function hullOf(points: Point[]): Point[] {
  const sorted = [...points].sort(([ax, ay], [bx, by]) => ax - bx || ay - by);
  const half = (ordered: Point[]) => {
    const chain: Point[] = [];
    for (const point of ordered) {
      while (
        chain.length > 1 &&
        !turnsLeft(chain.at(-2)!, chain.at(-1)!, point)
      )
        chain.pop();
      chain.push(point);
    }
    return chain.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

const turnsLeft = ([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point) =>
  (bx - ax) * (cy - ay) - (by - ay) * (cx - ax) > 0;

/** A tenth of a pixel. Lists show many drawings, so every digit counts. */
const round = (value: number) => Math.round(value * 10) / 10;

const polygon = (points: Point[]) =>
  `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}z`;
