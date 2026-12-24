/*
 * Runs in a browser and builds the same models as the shop, for Blender.
 */
import type { Appearance } from '@shop/contracts';
import { CanvasTexture, Group } from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { EXPLODED_HEIGHT } from '@/features/catalog/art/exploded-pictures';
import { cameraFor, type Size, type View } from '@/features/model/camera';
import {
  buildKeycaps,
  buildKit,
  buildSwitch,
  buildSwitches,
  buildSwitchTrio,
  standing,
  type SwitchLook,
} from '@/features/model/keyboard';
import { BUILT_HEIGHT, shapeOf, type KitSpecs } from '@/features/model/kits';
import { LEGEND_FONT, printKeycaps } from '@/features/model/legends';
import { KEYCAP_HEIGHT, place } from '@/features/model/parts';
import type { KeycapProfile } from '@/features/model/profiles';
import { createStudio, shadowOf } from '@/features/model/studio';

export interface Scene {
  kit?: { slug: string; specs: KitSpecs; appearance: Appearance };
  switches?: SwitchLook;
  /** One switch instead of three, so far down (0 to 1). */
  pressed?: number;
  keycaps?: { appearance: Appearance; profile: KeycapProfile };
  /** Keycaps on the desk, without a keyboard. */
  loose?: boolean;
  /** One layer of the keyboard, this far above its place. */
  layer?: { part: 'kit' | 'switches' | 'keycaps'; lift: number };
  /** Looks at this key, in keyboard units. */
  focus?: [x: number, y: number];
  view: View;
  aspect: number;
  zoom?: number;
}

function build(scene: Scene, detail: number): { object: Group; size: Size } {
  const { kit, switches, pressed, keycaps, loose, layer, focus } = scene;
  if (!kit) {
    if (pressed === undefined) {
      const object = buildSwitchTrio(switches!);
      object.position.x = -6;
      return { object, size: { width: 60, depth: 34, height: 19 } };
    }
    const object = new Group();
    const one = buildSwitch(switches!, pressed);
    one.position.y = 8.1;
    object.add(one);
    return { object, size: { width: 16, depth: 16, height: 19.5 } };
  }

  const shape = shapeOf(kit.slug, kit.specs);
  const isShown = (part: string) => !layer || layer.part === part;
  const parts = new Group();
  if (isShown('kit') && !loose) {
    const { appearance, specs } = kit;
    const look = { appearance, material: specs.caseMaterial };
    parts.add(buildKit(shape, look).object);
  }
  if (switches && isShown('switches')) {
    parts.add(buildSwitches(shape, switches).object);
  }
  if (keycaps && isShown('keycaps')) {
    const canvas = document.createElement('canvas');
    canvas.width = shape.layout.width * detail;
    canvas.height = shape.layout.height * detail;
    printKeycaps(
      canvas.getContext('2d')!,
      shape.layout,
      keycaps.appearance,
      detail,
    );
    const picture = new CanvasTexture(canvas);
    picture.anisotropy = 8;
    const { profile } = keycaps;
    parts.add(buildKeycaps(shape, { profile, picture, isFine: true }).object);
  }

  const object = new Group();
  if (loose) {
    parts.position.y = -KEYCAP_HEIGHT;
    if (focus) {
      const [x, z] = place(shape, ...focus);
      parts.position.x = -x;
      parts.position.z = -z;
    }
    object.add(parts);
    const { width, height } = shape.layout;
    return {
      object,
      size: { width: width * 19.05, depth: height * 19.05, height: 10 },
    };
  }
  const frame = standing(shape);
  frame.add(parts);
  frame.position.y += layer?.lift ?? 0;
  object.add(frame);
  const { width, depth } = shape;
  const height = layer ? EXPLODED_HEIGHT : BUILT_HEIGHT;
  return { object, size: { width, depth, height } };
}

async function font(url: string) {
  const face = new FontFace(LEGEND_FONT, `url(${url})`);
  document.fonts.add(await face.load());
}

/** As in the browser of a visitor, to compare. */
function show(scene: Scene) {
  const canvas = document.querySelector('canvas')!;
  const studio = createStudio(canvas);
  studio.renderer.setSize(canvas.width, canvas.height, false);
  studio.camera.aspect = canvas.width / canvas.height;
  const { object, size } = build(scene, 128);
  studio.scene.add(object, shadowOf(size.width, size.depth));
  studio.look(scene.view, size, scene.zoom);
  studio.render();
  return studio.renderer.info.render;
}

async function pack(scene: Scene) {
  const { object, size } = build(scene, 256);
  const file = (await new GLTFExporter().parseAsync(object, {
    binary: true,
  })) as ArrayBuffer;
  let text = '';
  for (const byte of new Uint8Array(file)) text += String.fromCharCode(byte);
  const camera = cameraFor(scene.view, size, scene.aspect, scene.zoom);
  return { model: btoa(text), camera };
}

Object.assign(window, { stage: { font, show, pack } });
