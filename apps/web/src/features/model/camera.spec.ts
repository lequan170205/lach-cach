import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { cameraFor, explodedView, productView, typingView } from './camera';

const size = { width: 330, depth: 145, height: 46 };

describe('cameraFor', () => {
  it.each([
    ['product', productView, 4 / 3],
    ['typing', typingView, 5 / 2],
    ['exploded', explodedView, 1.2],
    ['side', { turn: 78, height: 14 }, 4 / 3],
    ['above', { turn: 0, height: 89 }, 1],
  ])(
    'shows all of the %s view, and as large as possible',
    (_, view, aspect) => {
      const { position, target, angle } = cameraFor(view, size, aspect);
      const camera = new PerspectiveCamera(angle, aspect, 1, 10_000);
      camera.position.set(...position);
      camera.lookAt(...target);
      camera.updateMatrixWorld();

      const edges = [-0.5, 0.5].flatMap((x) =>
        [0, 1].flatMap((y) =>
          [-0.5, 0.5].map((z) => {
            const corner = new Vector3(
              x * size.width,
              y * size.height,
              z * size.depth,
            ).project(camera);
            return Math.max(Math.abs(corner.x), Math.abs(corner.y));
          }),
        ),
      );
      expect(Math.max(...edges)).toBeGreaterThan(0.9);
      expect(Math.max(...edges)).toBeLessThan(1);
    },
  );
});
