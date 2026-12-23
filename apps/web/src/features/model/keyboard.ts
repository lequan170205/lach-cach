import type { Appearance } from '@shop/contracts';
import {
  BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  SRGBColorSpace,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three';
import { UNIT, type KitShape, type KitSpecs } from './kits';
import { at as ringAt, loft } from './loft';
import { dark, gold, metal, plastic } from './materials';
import { grow, rectangle, rounded } from './outline';
import {
  boardOf,
  caseOf,
  feetOf,
  foamOf,
  KEYCAP_HEIGHT,
  keycapOf,
  knobOf,
  place,
  plateOf,
  portOf,
  socketsOf,
  stabilisersOf,
  switchOf,
  type KeycapProfile,
  type StemKind,
} from './parts';

/** How far a key goes down. */
export const TRAVEL = 3.6;

export interface KitLook {
  appearance: Appearance;
  material: KitSpecs['caseMaterial'];
}
export interface SwitchLook {
  appearance: Appearance;
  stem: StemKind;
}
export interface KeycapLook {
  profile: KeycapProfile;
  /** The colours and the print of all keys, seen from above. */
  picture: Texture;
  /** With so many triangles that it is smooth from close by. */
  isFine: boolean;
}

/** One layer of a keyboard, with the plate at height 0. */
export interface Layer {
  object: Group;
  /** From 0 (up) to 1 (all the way down). */
  setKey?: (code: string, down: number) => void;
}

export function buildKit(shape: KitShape, look: KitLook): Layer {
  const object = new Group();
  const { base, detail, accent } = look.appearance;
  const isMetal = look.material === 'aluminium';
  const add = (
    name: string,
    geometry: BufferGeometry | null,
    material: Material,
    [x, y, z] = [0, 0, 0],
  ) => {
    if (!geometry) return;
    const mesh = solid(name, geometry, material);
    mesh.position.set(x!, y!, z!);
    object.add(mesh);
  };

  const {
    plate = detail,
    board = '#1c1d21',
    stabilisers = '#1b1c1f',
  } = shape.inside ?? {};
  const black = plastic('holes', '#050506', 1);
  const brass = metal('brass', gold, 0.28);

  add('case', caseOf(shape), (isMetal ? metal : plastic)('case', base, 0.45));
  add('feet', feetOf(shape), plastic('rubber', dark, 0.9));
  add('plate', plateOf(shape), plastic('plate', plate, 0.55));
  add(
    'foam',
    foamOf(shape),
    plastic('foam', shape.inside?.board ?? '#26272b', 1),
  );
  add('board', boardOf(shape), plastic('board', board, 0.45));
  const sockets = socketsOf(shape);
  add('contacts', sockets.contacts, brass);
  add('holes', sockets.holes, black);
  add('lights', sockets.lights, plastic('lights', '#f1ead2', 0.3));
  const holders = stabilisersOf(shape);
  add('stabilisers', holders.housings, plastic('nylon', stabilisers, 0.5));
  add('stabiliser stems', holders.stems, plastic('nylon', '#e4e2dc', 0.45));
  add('wires', holders.wires, brass);
  const port = portOf(shape);
  add('port', port.hole, black);
  add('port', port.metal, metal('steel', '#c4c7cc', 0.3));
  add('port', port.tongue, plastic('rubber', dark, 0.6));

  const { knob, badge, light, rim } = shape;
  if (knob) {
    const [x, z] = place(shape, shape.layout.knob!.x, shape.layout.knob!.y);
    const parts = knobOf(knob);
    const grip = metal('knob', knob.ring ? '#b9bcc2' : base, 0.32);
    const cap = knob.ring ? plastic('knob cap', dark, 0.5) : grip;
    add('knob', parts.foot, black, [x, rim, z]);
    add('knob', parts.grip, grip, [x, rim, z]);
    add('knob', parts.cap, cap, [x, rim, z]);
  }
  if (badge) {
    const [x, z] = place(
      shape,
      badge.x + badge.width / 2,
      badge.y + badge.height / 2,
    );
    add(
      'badge',
      plaque(badge.width * UNIT - 3, badge.height * UNIT - 3),
      metal('badge', accent, 0.12),
      [x, rim, z],
    );
  }
  if (light) {
    const [x, z] = place(shape, light.x, light.y);
    add('light', plaque(2.2, 11), plastic('light', '#f4f5f6', 0.3), [
      x,
      rim,
      z,
    ]);
  }
  return { object };
}

export function buildSwitches(shape: KitShape, look: SwitchLook): Layer {
  const object = new Group();
  const { keys } = shape.layout;
  const spots = keys.map((key) => middleOf(shape, key));
  const repeat = (
    name: string,
    geometry: BufferGeometry,
    material: Material,
  ) => {
    const mesh = new InstancedMesh(geometry, material, keys.length);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    spots.forEach(([x, z], i) => mesh.setMatrixAt(i, moved(x, 0, z)));
    object.add(mesh);
    return mesh;
  };

  const parts = switchOf(look.stem);
  const { bottom, top, stem } = switchMaterials(look.appearance);
  repeat('switches', parts.bottom, bottom);
  repeat('switches', parts.top, top);
  const stems = repeat('stems', parts.stem, stem);
  const indexOf = new Map(keys.map(({ code }, i) => [code, i]));
  return {
    object,
    setKey(code, down) {
      const i = indexOf.get(code);
      if (i === undefined) return;
      const [x, z] = spots[i]!;
      stems.setMatrixAt(i, moved(x, -down * TRAVEL, z));
      stems.instanceMatrix.needsUpdate = true;
    },
  };
}

export function buildKeycaps(shape: KitShape, look: KeycapLook): Layer {
  const object = new Group();
  const { layout } = shape;
  look.picture.colorSpace = SRGBColorSpace;
  const material = plastic('keycaps', '#ffffff', 0.62);
  material.map = look.picture;

  const shapes = new Map<string, BufferGeometry>();
  const caps = new Map<string, Mesh>();
  for (const key of layout.keys) {
    const row = rowOf(shape, key.y);
    const id = `${row} ${key.width}`;
    const cap =
      shapes.get(id) ?? keycapOf(look.profile, row, key.width, look.isFine);
    shapes.set(id, cap);
    const [x, z] = middleOf(shape, key);
    const mesh = solid(key.code, printed(cap, shape, [x, z]), material);
    mesh.position.set(x, KEYCAP_HEIGHT, z);
    object.add(mesh);
    caps.set(key.code, mesh);
  }
  shapes.forEach((each) => each.dispose());
  return {
    object,
    setKey(code, down) {
      const cap = caps.get(code);
      if (cap) cap.position.y = KEYCAP_HEIGHT - down * TRAVEL;
    },
  };
}

/** From the function row (0) down to the space bar (5). */
const rowOf = ({ layout }: KitShape, y: number) =>
  Math.min(Math.floor(y) + (layout.height > 5.5 ? 0 : 1), 5);

/** Leans a keyboard as its case does, so that it stands on a desk at height 0. */
export function standing(shape: KitShape): Group {
  const angle = (shape.angle * Math.PI) / 180;
  const group = new Group();
  group.rotation.x = angle;
  group.position.y =
    (shape.depth / 2) * Math.sin(angle) -
    (shape.rim - shape.front) * Math.cos(angle);
  return group;
}

/** One switch on its own, standing in the plate at height 0. */
export function buildSwitch(look: SwitchLook, down = 0): Group {
  const parts = switchOf(look.stem);
  const { bottom, top, stem } = switchMaterials(look.appearance);
  const moving = solid('stem', parts.stem, stem);
  moving.position.y = -down * TRAVEL;
  const one = new Group();
  one.add(
    solid('bottom', parts.bottom, bottom),
    solid('top', parts.top, top),
    solid('pins', parts.pins, metal('brass', gold, 0.28)),
    moving,
  );
  return one;
}

/** Three loose switches, to see them from all sides. */
export function buildSwitchTrio(look: SwitchLook): Group {
  const trio = new Group();
  for (const [turn, lean, x, y, z] of [
    [0.45, 0, 8, 8.1, 4],
    [-0.45, Math.PI / 2, -15, 7.8, -5],
    [-0.3, -Math.PI / 2, 26, 7.8, -14],
  ] as const) {
    const one = buildSwitch(look);
    one.rotation.order = 'YXZ';
    one.rotation.set(lean, turn, 0);
    one.position.set(x, y, z);
    trio.add(one);
  }
  return trio;
}

export function disposeOf(object: Group): void {
  object.traverse((each) => {
    if (!(each instanceof Mesh)) return;
    each.geometry.dispose();
    (each.material as Material).dispose();
    if (each instanceof InstancedMesh) each.dispose();
  });
}

const switchMaterials = ({ base, detail, accent }: Appearance) => ({
  bottom: plastic('switch', base, 0.42),
  top: plastic('switch', detail, 0.38),
  stem: plastic('switch', accent, 0.35),
});

function solid(name: string, geometry: BufferGeometry, material: Material) {
  const mesh = new Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

const middleOf = (
  shape: KitShape,
  { x, y, width }: { x: number; y: number; width: number },
) => place(shape, x + width / 2, y + 0.5);

const moved = (x: number, y: number, z: number) =>
  new Matrix4().makeTranslation(x, y, z);

/** A thin, flat piece with rounded corners. */
function plaque(width: number, depth: number) {
  const outline = rectangle(width, depth);
  const corner = Math.min(width, depth) * 0.18;
  return loft(
    [
      ringAt(rounded(outline, corner), 0),
      ringAt(rounded(outline, corner), 0.25),
      ringAt(rounded(grow(outline, -0.25), corner), 0.45),
    ],
    { closed: true },
  );
}

/** The same shape, with its own part of the picture that all keys share. */
function printed(
  cap: BufferGeometry,
  { layout }: KitShape,
  [x, z]: readonly [number, number],
): BufferGeometry {
  const geometry = cap.clone();
  const position = cap.getAttribute('position');
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 1) {
    const across = (position.getX(i) + x) / UNIT + layout.width / 2;
    const down = (position.getZ(i) + z) / UNIT + layout.height / 2;
    uv[i * 2] = across / layout.width;
    uv[i * 2 + 1] = 1 - down / layout.height;
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  return geometry;
}
