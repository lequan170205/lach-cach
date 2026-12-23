type Vertex = readonly [x: number, y: number, z: number];

/** Where the camera is, seen from the middle of the product, in degrees. */
export interface View {
  /** 0 is where the typist sits, 90 is on the right. */
  turn: number;
  /** 90 is straight from above. */
  height: number;
}

/** From the side, as products are photographed. */
export const productView: View = { turn: -24, height: 38 };
/** From where the typist sits. */
export const typingView: View = { turn: 0, height: 58 };
/** Low enough to see between the parts. */
export const explodedView: View = { turn: -24, height: 30 };

/** What has to fit in the picture: a box that stands on the desk. */
export interface Size {
  width: number;
  depth: number;
  height: number;
}

/** A long lens, or the back of a keyboard would look much smaller. */
const ACROSS = Math.tan((10 * Math.PI) / 180);
const MARGIN = 1.06;

/**
 * The live model and the pictures use the same camera, so that one can take the
 * place of the other.
 */
export function cameraFor(view: View, size: Size, aspect: number, zoom = 1) {
  const turn = (view.turn * Math.PI) / 180;
  const up = (view.height * Math.PI) / 180;
  const target: Vertex = [0, size.height / 2, 0];
  const towards: Vertex = [
    Math.cos(up) * Math.sin(turn),
    Math.sin(up),
    Math.cos(up) * Math.cos(turn),
  ];
  const right: Vertex = [Math.cos(turn), 0, -Math.sin(turn)];
  const above: Vertex = [
    -Math.sin(up) * Math.sin(turn),
    Math.cos(up),
    -Math.sin(up) * Math.cos(turn),
  ];

  const half = [size.width / 2, size.height / 2, size.depth / 2] as const;
  let distance = 0;
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      for (const z of [-1, 1]) {
        const corner: Vertex = [x * half[0], y * half[1], z * half[2]];
        distance = Math.max(
          distance,
          (dot(corner, right) / ACROSS) * MARGIN + dot(corner, towards),
          ((Math.abs(dot(corner, above)) * aspect) / ACROSS) * MARGIN +
            dot(corner, towards),
        );
      }
    }
  }
  distance /= zoom;

  return {
    position: towards.map(
      (each, axis) => each * distance + target[axis]!,
    ) as unknown as Vertex,
    target,
    /** From the top to the bottom of the picture, in degrees. */
    angle: (2 * Math.atan(ACROSS / aspect) * 180) / Math.PI,
  };
}

const dot = (a: Vertex, b: Vertex) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
