import type { ProductSpecs } from '@shop/contracts';
import { layoutOf, type KeyboardLayout } from './layouts';

export type KitSpecs = Extract<ProductSpecs, { kind: 'keyboard-kit' }>;

/** From the middle of one key to the middle of the next. */
export const UNIT = 19.05;

/** From the desk to the highest keycap, a little more than any of them. */
export const BUILT_HEIGHT = 46;
/** The largest kit in the shop, for those that are shown at the same scale. */
export const LARGEST_KIT = { width: 408, depth: 149 };

/** A keyboard without switches and keycaps, in millimetres. */
export interface KitShape {
  layout: KeyboardLayout;
  width: number;
  depth: number;
  /** From the desk to the top of the case, at the front. */
  front: number;
  /** How much the keys lean towards the typist, in degrees. */
  angle: number;
  /** Of the corners, seen from above. */
  corner: number;
  /** Of the edge between top and sides. */
  edge: number;
  /** How far the case rises above the plate. */
  rim: number;
  /** Below the top, where the two halves of the case meet. */
  seam?: number;
  knob?: { radius: number; height: number; ring?: boolean };
  /** A plate for a logo, in keyboard units from the top left key. */
  badge?: {
    x: number;
    y: number;
    width: number;
    height: number;
    isScreen?: boolean;
  };
  /** In the case. Its place is in keyboard units, its size in millimetres. */
  light?: { x: number; y: number; width?: number; depth?: number };
  /** Where the USB-C socket is, from the middle (0) to the edges (±0.5). */
  port?: number;
  /** Colours of what is inside, where they are the same in every colour. */
  inside?: { plate?: string; board?: string; stabilisers?: string };
}

type Measures = Omit<KitShape, 'layout'>;

const knob = { radius: 9, height: 12 };

/**
 * By the address in the shop. Sizes are the ones that the makers and shops
 * publish. Corners and edges are taken from photos.
 */
const measures: Record<string, Measures> = {
  'keychron-q1-max': {
    ...{ width: 327.5, depth: 145, front: 20.7, angle: 5.2 },
    ...{ corner: 5, edge: 0.9, rim: 8, seam: 11, knob },
  },
  'keychron-q3-max': {
    ...{ width: 365.5, depth: 137, front: 20.7, angle: 5.2 },
    ...{ corner: 5, edge: 0.9, rim: 8, seam: 11, knob },
  },
  'keychron-v1-max': {
    ...{ width: 328.5, depth: 148.7, front: 18.7, angle: 5.2 },
    ...{ corner: 7, edge: 1.6, rim: 7.5, seam: 9, knob },
  },
  'monsgeek-m1-v5': {
    ...{ width: 333.3, depth: 147.4, front: 20.5, angle: 6 },
    ...{ corner: 3, edge: 0.8, rim: 8, knob: { radius: 9.6, height: 10 } },
    port: 0.04,
    inside: { plate: '#f0efe9', board: '#dedcd5', stabilisers: '#e6dcc6' },
  },
  'leobog-hi75': {
    ...{ width: 330, depth: 135, front: 18, angle: 6 },
    ...{ corner: 8, edge: 1.4, rim: 7.5, seam: 10, knob },
  },
  'aula-f75': {
    ...{ width: 322.7, depth: 143.2, front: 16, angle: 6 },
    ...{ corner: 11, edge: 2, rim: 7, seam: 9 },
    knob: { radius: 9.5, height: 11, ring: true },
    light: { x: 1.5, y: 0.5 },
  },
  'zuoya-gmk67': {
    ...{ width: 320, depth: 118, front: 18, angle: 6.5 },
    ...{ corner: 9, edge: 1.8, rim: 7, seam: 9, knob },
  },
  'qwertykeys-neo65': {
    ...{ width: 310.35, depth: 107.8, front: 17, angle: 8 },
    ...{ corner: 2.5, edge: 0.7, rim: 9.5, seam: 12.5 },
  },
  'qwertykeys-neo80-v2': {
    ...{ width: 353.5, depth: 131.8, front: 17.7, angle: 7 },
    ...{ corner: 3, edge: 0.7, rim: 9, seam: 12.5 },
  },
  'qwertykeys-qk65-v2': {
    ...{ width: 312.7, depth: 116.5, front: 19.8, angle: 6.5 },
    ...{ corner: 3.5, edge: 0.9, rim: 8.5, seam: 13 },
    badge: { x: 15, y: 2, width: 1, height: 1 },
  },
  'qwertykeys-neo60-core': {
    ...{ width: 292.9, depth: 108.8, front: 18.2, angle: 8 },
    ...{ corner: 2.5, edge: 0.7, rim: 9, seam: 12.5 },
  },
  'qwertykeys-neo75': {
    ...{ width: 317.4, depth: 133.8, front: 17.6, angle: 7 },
    ...{ corner: 2.5, edge: 0.7, rim: 9, seam: 12.5 },
  },
  'qwertykeys-neo98': {
    ...{ width: 398.4, depth: 133.8, front: 17.6, angle: 7 },
    ...{ corner: 2.5, edge: 0.7, rim: 9, seam: 12.5 },
  },
  'qwertykeys-qk80-mk2': {
    ...{ width: 362, depth: 137, front: 19, angle: 7 },
    ...{ corner: 6, edge: 1.2, rim: 9, seam: 13 },
    badge: { x: 15.25, y: 2.5, width: 1.9, height: 1.15, isScreen: true },
  },
  'keychron-q2-max': {
    ...{ width: 327, depth: 121, front: 21, angle: 6.5 },
    ...{ corner: 5, edge: 0.9, rim: 8, seam: 11, knob },
  },
  'keychron-q5-max': {
    ...{ width: 408, depth: 145, front: 22.6, angle: 5.2 },
    ...{ corner: 5, edge: 0.9, rim: 8, seam: 11, knob },
  },
  'keychron-v3-max': {
    ...{ width: 367.8, depth: 149, front: 23.6, angle: 4 },
    ...{ corner: 7, edge: 1.6, rim: 7.5, seam: 9, knob },
  },
  'keychron-v5-max': {
    ...{ width: 391.5, depth: 148.7, front: 21.7, angle: 3.5 },
    ...{ corner: 7, edge: 1.6, rim: 7.5, seam: 9, knob },
  },
  'weikav-lucky65-v2': {
    ...{ width: 326, depth: 115, front: 20.5, angle: 6 },
    ...{ corner: 4, edge: 1, rim: 9, seam: 12 },
  },
  'rainy-75': {
    ...{ width: 317.5, depth: 139.7, front: 18, angle: 7 },
    ...{ corner: 9, edge: 1.6, rim: 8.5, seam: 12 },
  },
  'aula-f87-pro': {
    ...{ width: 365.9, depth: 139, front: 18, angle: 6 },
    ...{ corner: 9, edge: 1.8, rim: 7, seam: 9 },
    light: { x: 16.75, y: 3.7, width: 54, depth: 4 },
  },
  'aula-f99-pro': {
    ...{ width: 406.8, depth: 139.3, front: 18, angle: 6 },
    ...{ corner: 9, edge: 1.8, rim: 7, seam: 9 },
    knob: { radius: 9.5, height: 11, ring: true },
    light: { x: 1.5, y: 0.5 },
  },
  'kbdfans-athena-75': {
    ...{ width: 314, depth: 138.5, front: 19, angle: 9 },
    ...{ corner: 3, edge: 1, rim: 8.5, seam: 12 },
    badge: { x: 13.85, y: 0, width: 1.05, height: 1, isScreen: true },
  },
  'kbdfans-class60-v2': {
    ...{ width: 316.7, depth: 141.2, front: 19.5, angle: 7 },
    ...{ corner: 3, edge: 1.2, rim: 8.5, seam: 12 },
    light: { x: 7.5, y: -0.72, width: 288, depth: 9 },
  },
  'kbdfans-holy60': {
    ...{ width: 304, depth: 109, front: 18.6, angle: 7 },
    ...{ corner: 4, edge: 1, rim: 7.5 },
  },
  'kbdfans-tofu60-redux': {
    ...{ width: 294.8, depth: 109.3, front: 18.6, angle: 7 },
    ...{ corner: 2, edge: 0.6, rim: 7.5 },
  },
  'cannonkeys-bakeneko65-cnc': {
    ...{ width: 315, depth: 109.2, front: 18, angle: 6 },
    ...{ corner: 3, edge: 0.9, rim: 7.5 },
  },
  'drop-ctrl-v2': {
    // The keys stand on top of the case instead of in it.
    ...{ width: 368.3, depth: 139.5, front: 14, angle: 4 },
    ...{ corner: 5, edge: 0.4, rim: 0.6, seam: 4 },
  },
  'akko-spr67': {
    ...{ width: 326, depth: 116.5, front: 19, angle: 7 },
    ...{ corner: 5, edge: 1.2, rim: 8, seam: 11 },
  },
  'wind-x80': {
    ...{ width: 364.6, depth: 140, front: 18, angle: 7 },
    ...{ corner: 5, edge: 1, rim: 8.5, seam: 12 },
    light: { x: 17.6, y: 3.55, width: 15, depth: 4 },
  },
};

/** The shape of a kit, or a common one for its specs if nobody measured it. */
export function shapeOf(
  slug: string,
  specs: Pick<KitSpecs, 'layout' | 'caseMaterial'>,
): KitShape {
  const layout = layoutOf(slug, specs.layout);
  const isMetal = specs.caseMaterial === 'aluminium';
  return {
    layout,
    ...(measures[slug] ?? {
      width: layout.width * UNIT + 14,
      depth: layout.height * UNIT + 18,
      front: 19,
      angle: 6,
      corner: isMetal ? 4 : 8,
      edge: isMetal ? 0.9 : 1.8,
      rim: 8,
      seam: 10,
      ...(layout.knob && { knob }),
    }),
  };
}

/** The kits of this maker have a light and dust box around the cross. */
export const stemOf = (slug: string) =>
  slug.startsWith('kailh-box') ? 'box' : 'cross';
