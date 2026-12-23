import type { Appearance, ProductSpecs } from '@shop/contracts';
import manifest from './pictures.json';
import { shownLayout } from '@/features/model/layouts';

/** Widths of every picture, in pixels. */
export const PICTURE_WIDTHS = [360, 720, 1280];
export const PICTURE_ASPECT = 4 / 3;
/** Whole keyboards are shown larger, and are wider. */
export const BUILD_WIDTHS = [640, 1100, 1800];
export const BUILD_ASPECT = 5 / 2;

/** One switch to press, with room for its shadow in a square picture. */
export const PRESSED_WIDTH = 480;
export const PRESSED_ZOOM = 0.58;

export interface Picture {
  file: string;
  /** Changes with the picture, so that browsers can keep it for a year. */
  version: string;
  /** Versions of other pictures of the same thing. */
  details?: Record<string, string>;
}

const products: Record<string, Record<string, Picture>> = manifest.products;
const builds: Record<string, Picture> = manifest.builds;
export const layers: Record<string, Picture> = manifest.layers;

/**
 * The picture of a product, unless it looks different by now: the shop can
 * change colours and add products faster than somebody takes pictures.
 */
export const pictureOf = (
  slug: string,
  specs: ProductSpecs,
  appearance: Appearance,
): Picture | null => products[slug]?.[looksOf(specs, appearance)] ?? null;

/** Everything about a product that shows. */
export function looksOf(
  specs: ProductSpecs,
  { base, detail, accent }: Appearance,
): string {
  const colours = `${base} ${detail} ${accent}`.toLowerCase();
  switch (specs.kind) {
    case 'keyboard-kit':
      return `${specs.layout} ${specs.caseMaterial} ${colours}`;
    case 'switch':
      return colours;
    case 'keycap-set':
      return `${specs.profile} ${shownLayout(specs.layouts)} ${colours}`;
    case 'service':
      return colours;
  }
}

/** A kit with switches and keycaps, by their SKUs. */
export const pictureOfBuild = (skus: string[]): Picture | null =>
  builds[skus.join(' ')] ?? null;

export const addressOf = (
  { file, version, details }: Picture,
  width: number,
  detail?: string,
) =>
  detail
    ? `/pictures/${file}-${detail}-${width}.webp?v=${details?.[detail]}`
    : `/pictures/${file}-${width}.webp?v=${version}`;
