import { seedProducts } from '../../../api/src/database/seed/products';
import type { Picks } from '@/features/builder/build';
import { featuredPicks, purposes } from '@/features/builder/featured';
import {
  EXPLODED_ASPECT,
  LIFT,
} from '@/features/catalog/art/exploded-pictures';
import { shownLayout } from '@/features/model/layouts';
import {
  looksOf,
  PICTURE_ASPECT,
  PICTURE_WIDTHS,
  BUILD_WIDTHS,
  BUILD_ASPECT,
  PRESSED_WIDTH,
  PRESSED_ZOOM,
} from '@/features/catalog/art/pictures';
import { showcase } from '@/features/catalog/art/showcase';
import {
  explodedView,
  productView,
  typingView,
  type View,
} from '@/features/model/camera';
import { stemOf, type KitSpecs } from '@/features/model/kits';
import type { KeycapProfile } from '@/features/model/profiles';
import type { Scene } from './stage';

export interface Job {
  file: string;
  scene: Scene;
  /** Pictures get these widths. */
  widths: number[];
  small?: boolean;
  floating?: boolean;
  /** Shows a part of something that is larger than the picture. */
  cropped?: boolean;
  /** Where the shop finds it. */
  list: 'products' | 'builds' | 'layers';
  key: [group: string, look?: string];
  /** Another picture of what the job before shows. */
  detail?: string;
}

const LARGE = PICTURE_WIDTHS;
const switchView: View = { turn: -20, height: 30 };
/** Around Enter, where all three colours of a set meet. */
const ENTER: [number, number] = [12.1, 2.1];

const variants = seedProducts.flatMap(({ slug, specs, variants }) =>
  variants.map(([sku, , , appearance]) => ({ slug, specs, sku, appearance })),
);
const find = (sku: string) => variants.find((each) => each.sku === sku)!;
type Found = ReturnType<typeof find>;
const nameOf = (sku: string) => sku.toLowerCase();

/** Stands for the board that a set of keycaps is laid out for. */
const boardFor = (
  layout: KitSpecs['layout'],
  appearance = showcase.kit.appearance,
) => ({
  slug: '',
  specs: {
    ...{ kind: 'keyboard-kit', layout, mount: 'gasket' },
    ...{ caseMaterial: 'aluminium', switchPins: 5, wireless: true },
  } as KitSpecs,
  appearance,
});

const productJobs = variants.flatMap(
  ({ slug, specs, sku, appearance }, i): Job[] => {
    const shared = {
      list: 'products' as const,
      key: [slug, looksOf(specs, appearance)] as [string, string],
    };
    switch (specs.kind) {
      case 'keyboard-kit':
        return [
          {
            ...{ ...shared, file: nameOf(sku), widths: LARGE },
            scene: {
              kit: { slug, specs, appearance },
              view: productView,
              aspect: PICTURE_ASPECT,
            },
          },
        ];
      case 'switch': {
        // Boxes of another size hold the same switches.
        if (variants[i - 1]?.slug === slug) return [];
        const switches = { appearance, stem: stemOf(slug) } as const;
        const shape = { view: switchView, small: true };
        return [
          {
            ...{ ...shared, file: slug, widths: LARGE, small: true },
            scene: { switches, view: shape.view, aspect: PICTURE_ASPECT },
          },
          ...[0, 1].map((pressed) => ({
            ...{ ...shared, small: true, widths: [PRESSED_WIDTH] },
            detail: pressed ? 'down' : 'up',
            file: `${slug}-${pressed ? 'down' : 'up'}`,
            scene: {
              // Far away, so that all of the shadow fits.
              ...{ switches, pressed, zoom: PRESSED_ZOOM },
              ...{ view: switchView, aspect: 1 },
            },
          })),
        ];
      }
      case 'keycap-set': {
        const scene = {
          kit: boardFor(shownLayout(specs.layouts)),
          keycaps: {
            appearance,
            profile: specs.profile as KeycapProfile,
          },
          ...{ loose: true, view: productView, aspect: PICTURE_ASPECT },
        };
        return [
          { ...shared, file: nameOf(sku), widths: LARGE, scene },
          {
            ...{ ...shared, widths: LARGE, detail: 'close' },
            file: `${nameOf(sku)}-close`,
            cropped: true,
            scene: { ...scene, focus: ENTER, zoom: 1.85 },
          },
        ];
      }
      case 'service':
        return [];
    }
  },
);

const partsOf = (picks: Picks) =>
  Object.values(picks).map((sku) => find(sku!)) as [Found, Found, Found];

const buildJobs = [...featuredPicks, ...purposes.map(({ picks }) => picks)].map(
  (picks): Job => {
    const [kit, switches, keycaps] = partsOf(picks);
    return {
      ...{ list: 'builds', key: [`${kit.sku} ${switches.sku} ${keycaps.sku}`] },
      file: `build-${nameOf(kit.sku)}`,
      widths: BUILD_WIDTHS,
      scene: {
        kit: { ...kit, specs: kit.specs as KitSpecs },
        switches: {
          appearance: switches.appearance,
          stem: stemOf(switches.slug),
        },
        keycaps: {
          appearance: keycaps.appearance,
          profile: (keycaps.specs as { profile: KeycapProfile }).profile,
        },
        ...{ view: typingView, aspect: BUILD_ASPECT },
      },
    };
  },
);

const [navy, panda, canvas] = partsOf(featuredPicks[0]!);
const layerJobs = (['kit', 'switches', 'keycaps'] as const).map(
  (part, storey): Job => ({
    ...{ list: 'layers', key: [part], file: `layer-${part}` },
    ...{ widths: LARGE, floating: part !== 'kit' },
    scene: {
      kit: { ...navy, specs: navy.specs as KitSpecs },
      switches: { appearance: panda.appearance, stem: 'cross' },
      keycaps: { appearance: canvas.appearance, profile: 'xda' },
      layer: { part, lift: storey * LIFT },
      ...{ view: explodedView, aspect: EXPLODED_ASPECT },
    },
  }),
);

export const jobs: Job[] = [...productJobs, ...buildJobs, ...layerJobs];
