import type { WholeBuild } from '@/features/model/scene';
import { pictureOfBuild } from './pictures';

/** The keyboard that stands for the shop, also while the real ones load. */
export const showcase: WholeBuild = {
  kit: {
    slug: 'qwertykeys-neo65',
    specs: {
      ...{ kind: 'keyboard-kit', layout: '65', mount: 'gasket' },
      ...{ caseMaterial: 'aluminium', switchPins: 5, wireless: true },
    },
    appearance: { base: '#2a3b5e', detail: '#c4cbd6', accent: '#dfe4ec' },
  },
  switches: {
    slug: 'drop-holy-panda-x',
    specs: {
      ...{ kind: 'switch', feel: 'tactile', pins: 5, silent: false },
      ...{ actuationGrams: 60, travelMm: 3.5 },
    },
    appearance: { base: '#27272b', detail: '#f0ece6', accent: '#e58f79' },
  },
  keycaps: {
    specs: {
      ...{ kind: 'keycap-set', profile: 'xda', material: 'pbt' },
      layouts: ['65'],
    },
    appearance: { base: '#ece7da', detail: '#aaa597', accent: '#e0592f' },
  },
};

export const showcasePicture = pictureOfBuild([
  ...['NEO65-NAVY', 'HOLYPANDA-35', 'MITO-CANVAS'],
]);

/** The first letter of the shop's name, where it stands on its own. */
export const spark = '#f2b233';
