import type { Appearance, ProductSpecs } from '@shop/contracts';
import {
  type BufferGeometry,
  CanvasTexture,
  Group,
  type Mesh,
  type MeshPhysicalMaterial,
  Plane,
  Raycaster,
  Vector2,
  Vector3,
  type Texture,
} from 'three';
import type { View } from './camera';
import {
  buildKeycaps,
  buildKit,
  buildSwitches,
  disposeOf,
  standing,
  type Layer,
} from './keyboard';
import {
  BUILT_HEIGHT,
  LARGEST_KIT,
  shapeOf,
  stemOf,
  UNIT,
  type KitShape,
  type KitSpecs,
} from './kits';
import { LEGEND_FONT, printKeycaps } from './legends';
import { createStudio, shadowOf } from './studio';

type SpecsOf<Kind> = Extract<ProductSpecs, { kind: Kind }>;

/** What is on the desk. */
export interface Build {
  kit: { slug: string; specs: KitSpecs; appearance: Appearance };
  switches?: {
    slug: string;
    specs: SpecsOf<'switch'>;
    appearance: Appearance;
  } | null;
  keycaps?: { specs: SpecsOf<'keycap-set'>; appearance: Appearance } | null;
}

/** With all its parts. */
export type WholeBuild = {
  [Part in keyof Build]-?: NonNullable<Build[Part]>;
};

export interface SceneOptions {
  view: View;
  /** Always the same distance, so that a small keyboard looks small. */
  sameScale?: boolean;
  isCalm: boolean;
}

const LEGEND_PIXELS = 112;
/** Of the way that is left, per 60th of a second. */
const EASE = 0.16;
const KEY_EASE = 0.5;
const DROP = 46;
/** How far the layers are lifted when the keyboard is taken apart. */
const LIFTED: Record<string, number> = { switches: 62, keycaps: 126 };

type Moving = { now: number; aim: number };

/** Draws a keyboard, and draws it again only when something moves. */
export async function openScene(
  canvas: HTMLCanvasElement,
  { view, sameScale, isCalm }: SceneOptions,
) {
  // Throws where there is no graphics card, so that the picture stays.
  const studio = createStudio(canvas);
  await loadLegends();

  let shape: KitShape | null = null;
  let frame: Group | null = null;
  let shadow: Mesh | null = null;
  const layers = new Map<string, { id: string; layer: Layer }>();
  const keys = new Map<string, Moving>();
  /** Since when a layer has been falling into its place. */
  const falling = new Map<string, number>();
  const turn: Moving = { now: view.turn, aim: view.turn };
  const height: Moving = { now: view.height, aim: view.height };
  const apart: Moving = { now: 0, aim: 0 };
  let hasKeycaps = false;
  let request = 0;
  let last = 0;

  function draw(time: number) {
    request = 0;
    // Slow devices take larger steps.
    const steps = last ? Math.min((time - last) / (1000 / 60), 6) : 1;
    let isMoving = false;
    const follow = (each: Moving, ease: number, near: number) => {
      const rest = each.aim - each.now;
      if (rest === 0) return false;
      each.now =
        isCalm || Math.abs(rest) < near
          ? each.aim
          : each.now + rest * (1 - (1 - ease) ** steps);
      isMoving = true;
      return true;
    };

    follow(turn, EASE, 0.05);
    follow(height, EASE, 0.05);
    if (follow(apart, EASE * 0.7, 0.003)) {
      studio.renderer.shadowMap.needsUpdate = true;
    }
    layers.forEach(({ layer }, name) => {
      layer.object.position.y = (LIFTED[name] ?? 0) * apart.now;
    });
    for (const [code, key] of keys) {
      if (!follow(key, KEY_EASE, 0.02)) continue;
      layers.forEach(({ layer }) => layer.setKey?.(code, key.now));
      studio.renderer.shadowMap.needsUpdate = true;
    }
    cover(
      layers,
      layers.has('keycaps') && !falling.has('keycaps') && apart.now === 0,
    );
    for (const [name, since] of falling) {
      const isDone = settle(layers.get(name)?.layer, time - since);
      if (isDone) falling.delete(name);
      isMoving = true;
      studio.renderer.shadowMap.needsUpdate = true;
    }

    const size = shape && (sameScale ? LARGEST_KIT : shape);
    if (size) {
      studio.look(
        { turn: turn.now, height: height.now },
        {
          width: size.width,
          depth: size.depth,
          height: BUILT_HEIGHT + LIFTED.keycaps! * apart.now,
        },
      );
    }
    studio.render();
    last = isMoving ? time : 0;
    if (isMoving) redraw();
  }
  const redraw = () => {
    request ||= requestAnimationFrame(draw);
  };

  function replace(name: string, id: string | null, build: () => Layer) {
    const before = layers.get(name);
    if ((before?.id ?? null) === id) return;
    if (before) {
      frame?.remove(before.layer.object);
      disposeOf(before.layer.object);
      layers.delete(name);
    }
    if (id === null) return;
    const layer = build();
    layers.set(name, { id, layer });
    frame!.add(layer.object);
    if (name !== 'kit' && !isCalm && hasShown) {
      falling.set(name, performance.now());
      settle(layer, 0);
    }
  }
  let hasShown = false;
  const light = () =>
    shade(layers, hasKeycaps && apart.aim === 0, studio.scene.environment);

  return {
    show({ kit, switches, keycaps }: Build) {
      const kitId = JSON.stringify([kit.slug, kit.specs, kit.appearance]);
      if (layers.get('kit')?.id !== kitId) {
        const next = shapeOf(kit.slug, kit.specs);
        // Other keys are somewhere else, so nothing of the old one fits.
        if (!shape || next.layout !== shape.layout) {
          layers.forEach(({ layer }) => disposeOf(layer.object));
          layers.clear();
          keys.clear();
        }
        if (frame) studio.scene.remove(frame);
        if (shadow) studio.scene.remove(shadow);
        const old = [...layers.values()].map(({ layer }) => layer.object);
        shape = next;
        frame = standing(next);
        if (old.length > 0) frame.add(...old);
        shadow = shadowOf(next.width, next.depth);
        studio.scene.add(frame, shadow);
      }
      const on = shape!;
      replace('kit', kitId, () =>
        buildKit(on, {
          appearance: kit.appearance,
          material: kit.specs.caseMaterial,
        }),
      );
      replace('switches', switches ? JSON.stringify(switches) : null, () =>
        buildSwitches(on, {
          appearance: switches!.appearance,
          stem: stemOf(switches!.slug),
        }),
      );
      replace('keycaps', keycaps ? JSON.stringify(keycaps) : null, () =>
        buildKeycaps(on, {
          profile: keycaps!.specs.profile,
          picture: legendsOf(on, keycaps!.appearance),
          isFine: false,
        }),
      );
      hasKeycaps = Boolean(keycaps);
      light();
      hasShown = true;
      studio.renderer.shadowMap.needsUpdate = true;
      redraw();
    },

    setPressed(pressed: ReadonlySet<string>) {
      for (const { code } of shape?.layout.keys ?? []) {
        const aim = pressed.has(code) ? 1 : 0;
        const key = keys.get(code);
        if (key) key.aim = aim;
        else if (aim) keys.set(code, { now: 0, aim });
      }
      redraw();
    },

    /** The key at this place of the canvas, from 0 to 1. */
    keyAt(x: number, y: number): string | null {
      if (!shape || !frame) return null;
      const ray = new Raycaster();
      ray.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), studio.camera);
      const top = layers.has('keycaps') ? 'keycaps' : 'switches';
      const up = (top === 'keycaps' ? 14 : 8) + (LIFTED[top] ?? 0) * apart.now;
      const plane = new Plane(new Vector3(0, 1, 0), -up);
      const spot = new Vector3();
      frame.updateMatrixWorld();
      ray.ray.applyMatrix4(frame.matrixWorld.clone().invert());
      if (!ray.ray.intersectPlane(plane, spot)) return null;
      const { layout } = shape;
      const across = spot.x / UNIT + layout.width / 2;
      const down = spot.z / UNIT + layout.height / 2;
      const key = layout.keys.find(
        (each) =>
          across >= each.x &&
          across < each.x + each.width &&
          down >= each.y &&
          down < each.y + (each.height ?? 1),
      );
      return key?.code ?? null;
    },

    turnBy(degrees: number, up: number) {
      turn.aim += degrees;
      height.aim = Math.min(Math.max(height.aim + up, 8), 89);
      redraw();
    },

    /** Lifts the keycaps and the switches off, or puts them back. */
    takeApart(isApart: boolean) {
      apart.aim = isApart ? 1 : 0;
      light();
      redraw();
    },

    turnTo(next: View) {
      // The short way round.
      const rounds = Math.round((turn.aim - next.turn) / 360) * 360;
      turn.aim = next.turn + rounds;
      height.aim = next.height;
      redraw();
    },

    resize(width: number, tall: number) {
      studio.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      studio.renderer.setSize(width, tall, false);
      studio.camera.aspect = width / tall;
      // At once, or the empty canvas would flash.
      cancelAnimationFrame(request);
      if (shape) draw(performance.now());
    },

    close() {
      cancelAnimationFrame(request);
      layers.forEach(({ layer }) => disposeOf(layer.object));
      studio.dispose();
    },
  };
}

export type KeyboardScene = Awaited<ReturnType<typeof openScene>>;

/** Little of the light around gets into holes and under keycaps. */
function shade(
  layers: Map<string, { layer: Layer }>,
  hasKeycaps: boolean,
  light: Texture | null,
) {
  const inside = /^(board|foam|contacts|holes|lights)$/;
  const below = /^(plate|switches|stems|stabilisers|stabiliser stems|wires)$/;
  layers.forEach(({ layer }) =>
    layer.object.children.forEach((part) => {
      const { material } = part as Mesh<BufferGeometry, MeshPhysicalMaterial>;
      if (!inside.test(part.name) && !below.test(part.name)) return;
      material.envMap = light;
      material.envMapIntensity = inside.test(part.name) ? 0.45 : 0.95;
      if (hasKeycaps) material.envMapIntensity = 0.18;
    }),
  );
}

/** Leaves out the small parts that nobody can see under keycaps. */
function cover(layers: Map<string, { layer: Layer }>, isCovered: boolean) {
  const hidden = /^(stems|contacts|holes|lights|stabiliser stems|wires)$/;
  layers.forEach(({ layer }) =>
    layer.object.children.forEach((part) => {
      if (hidden.test(part.name)) part.visible = !isCovered;
    }),
  );
}

const FALL_MS = 380;

/** Parts land as a wave from the left. */
function settle(layer: Layer | undefined, time: number): boolean {
  let isDone = true;
  const parts = layer?.object.children ?? [];
  for (const part of parts) {
    const delay = Math.max(part.position.x + 180, 0) * 1.1;
    const share = Math.min(Math.max((time - delay) / FALL_MS, 0), 1);
    const rest = (1 - share) ** 3 * DROP;
    part.userData.rest ??= part.position.y;
    part.position.y = part.userData.rest + rest;
    part.visible = share > 0;
    if (share < 1) isDone = false;
  }
  return isDone;
}

function legendsOf({ layout }: KitShape, appearance: Appearance): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = layout.width * LEGEND_PIXELS;
  canvas.height = layout.height * LEGEND_PIXELS;
  const context = canvas.getContext('2d')!;
  printKeycaps(context, layout, appearance, LEGEND_PIXELS);
  const picture = new CanvasTexture(canvas);
  picture.anisotropy = 8;
  return picture;
}

let legends: Promise<unknown> | undefined;
/** Without its font, a keyboard is still better than none. */
const loadLegends = () =>
  (legends ??= new FontFace(LEGEND_FONT, 'url(/fonts/open-gorton-bold.otf)')
    .load()
    .then((face) => document.fonts.add(face))
    .catch(() => {}));
