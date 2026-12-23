import {
  BufferAttribute,
  BufferGeometry,
  Path,
  Shape,
  ShapeGeometry,
  Vector2,
} from 'three';
import type { Point } from './outline';

export type Vertex = readonly [x: number, y: number, z: number];

/**
 * A skin over rings that lie above each other. All rings have the same number
 * of points. Seen from above, they run clockwise from the bottom to the top.
 */
export function loft(
  rings: Vertex[][],
  { closed = false }: { closed?: boolean } = {},
): BufferGeometry {
  const size = rings[0]!.length;
  const index: number[] = [];
  for (let ring = 0; ring + 1 < rings.length; ring += 1) {
    for (let i = 0; i < size; i += 1) {
      const next = (i + 1) % size;
      const [a, b] = [ring * size + i, ring * size + next];
      const [c, d] = [a + size, b + size];
      index.push(a, c, b, b, c, d);
    }
  }
  const vertices = rings.flat();
  if (closed) {
    const last = (rings.length - 1) * size;
    const top = rings.at(-1)!;
    vertices.push(average(top));
    for (let i = 0; i < size; i += 1) {
      index.push(last + i, vertices.length - 1, last + ((i + 1) % size));
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array(vertices.flat()), 3),
  );
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const average = (ring: Vertex[]): Vertex => {
  const sum = (axis: 0 | 1 | 2) =>
    ring.reduce((total, vertex) => total + vertex[axis], 0) / ring.length;
  return [sum(0), sum(1), sum(2)];
};

/** Puts an outline at a height, which can differ from point to point. */
export const at = (
  outline: Point[],
  height: number | ((x: number, z: number) => number),
): Vertex[] =>
  outline.map(([x, z]) => [
    x,
    typeof height === 'number' ? height : height(x, z),
    z,
  ]);

/** A flat sheet with holes, facing up. */
export function sheet(
  outline: Point[],
  holes: Point[][],
  height: number,
): BufferGeometry {
  // A shape stands upright. Laid on its back, its y points away from us.
  const points = (all: Point[]) => all.map(([x, z]) => new Vector2(x, -z));
  const shape = new Shape(points(outline));
  shape.holes.push(...holes.map((hole) => new Path(points(hole))));
  const geometry = new ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, height, 0);
  return geometry;
}
