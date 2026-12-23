import {
  BackSide,
  BoxGeometry,
  CanvasTexture,
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
  type Object3D,
} from 'three';
import { cameraFor, type Size, type View } from './camera';

/** A lit table with nothing on it. The background stays transparent. */
export function createStudio(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({
    ...{ canvas, antialias: true, alpha: true },
    failIfMajorPerformanceCaveat: true,
  });
  // A picture is better than a keyboard that a processor has to draw, and some
  // browsers do not count that as a caveat.
  if (isProcessor(renderer.getContext())) {
    renderer.forceContextLoss();
    throw new Error('There is no graphics card');
  }
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const scene = new Scene();
  const generator = new PMREMGenerator(renderer);
  const room = softboxes();
  scene.environment = generator.fromScene(room, 0.015).texture;
  scene.environmentIntensity = 0.95;
  generator.dispose();

  const sun = new DirectionalLight('#fffaf2', 1.1);
  sun.position.set(-110, 360, -130);
  sun.shadow.intensity = 0.6;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 7;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.25;
  Object.assign(sun.shadow.camera, {
    ...{ left: -230, right: 230, top: 170, bottom: -170 },
    ...{ near: 100, far: 700 },
  });
  scene.add(sun);

  const camera = new PerspectiveCamera(20, 1, 50, 5000);

  return {
    renderer,
    scene,
    camera,
    /** Shows all of an object of this size, from this side. */
    look(view: View, size: Size, zoom?: number) {
      const { position, target, angle } = cameraFor(
        view,
        size,
        camera.aspect,
        zoom,
      );
      camera.fov = angle;
      camera.position.set(...position);
      camera.lookAt(...target);
      camera.updateProjectionMatrix();
    },
    render: () => renderer.render(scene, camera),
    dispose() {
      scene.traverse((each: Object3D) => {
        if (each instanceof Mesh && each.geometry) each.geometry.dispose();
      });
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

function isProcessor(context: WebGLRenderingContext | WebGL2RenderingContext) {
  const details = context.getExtension('WEBGL_debug_renderer_info');
  const name = String(
    context.getParameter(
      details ? details.UNMASKED_RENDERER_WEBGL : context.RENDERER,
    ),
  );
  return /swiftshader|llvmpipe|basic render|software/i.test(name);
}

export type Studio = ReturnType<typeof createStudio>;

/**
 * The soft shadow of a box on the desk. Painted, because a shadow this soft
 * would take a graphics card many times the work of the whole keyboard.
 */
export function shadowOf(width: number, depth: number): Mesh {
  const ROOM = 70;
  const canvas = document.createElement('canvas');
  canvas.width = (width + ROOM * 2) / 2;
  canvas.height = (depth + ROOM * 2) / 2;
  const pixels = canvas.getContext('2d')!;
  // Darkest and sharpest where the case touches the desk.
  for (const [blur, strength, grow, x, y] of [
    ...[[26, 0.3, 0, 12, 14]],
    ...[[9, 0.35, -2, 5, 5]],
    ...[[2.5, 0.5, -5, 1, 1]],
  ] as number[][]) {
    // Paints only the shadow: the box itself is outside the picture.
    pixels.shadowColor = `rgb(12 18 34 / ${strength})`;
    pixels.shadowBlur = blur!;
    pixels.shadowOffsetX = 2000 + x! / 2;
    pixels.shadowOffsetY = y! / 2;
    pixels.fillRect(
      (ROOM - grow!) / 2 - 2000,
      (ROOM - grow!) / 2,
      width / 2 + grow!,
      depth / 2 + grow!,
    );
  }
  const picture = new CanvasTexture(canvas);
  picture.colorSpace = SRGBColorSpace;
  const material = new MeshBasicMaterial({
    ...{ map: picture, transparent: true },
    ...{ depthWrite: false, toneMapped: false },
  });
  const mesh = new Mesh(
    new PlaneGeometry(width + ROOM * 2, depth + ROOM * 2),
    material,
  );
  // Gone at the edges of the canvas, where it would end in a straight line.
  const size = { value: new Vector2(1, 1) };
  mesh.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(size.value);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.canvasSize = size;
    shader.fragmentShader =
      `uniform vec2 canvasSize;\n${shader.fragmentShader}`.replace(
        '#include <opaque_fragment>',
        `vec2 spot = gl_FragCoord.xy / canvasSize;
        vec2 inwards = smoothstep(0.0, 0.1, min(spot, 1.0 - spot));
        diffuseColor.a *= inwards.x * inwards.y;
        #include <opaque_fragment>`,
      );
  };
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.05;
  return mesh;
}

/** What shines on the product and shows in its reflections. */
function softboxes(): Scene {
  const scene = new Scene();
  const wall = new Mesh(
    new BoxGeometry(20, 12, 20),
    new MeshBasicMaterial({ color: '#a3a9b3', side: BackSide }),
  );
  scene.add(wall);
  const box = (
    [width, height]: [number, number],
    position: [number, number, number],
    brightness: number,
  ) => {
    const material = new MeshBasicMaterial();
    material.color.setScalar(brightness);
    const mesh = new Mesh(new PlaneGeometry(width, height), material);
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  box([10, 6], [-1, 5.8, -3], 6.5);
  box([3, 6], [-9, 2.5, 1], 4);
  box([2, 5], [9, 2, -2], 3);
  box([10, 1.2], [0, 1.6, -9.6], 5);
  box([14, 3.4], [1, 2.4, 9.6], 4.5);
  return scene;
}
