import type { Layout, ProductSpecs } from '@shop/contracts';
import {
  boardRecording,
  switchRecording,
  type BoardId,
  type BoardRecording,
  type SwitchRecording,
} from './recording';

type SpecsOf<Kind> = Extract<ProductSpecs, { kind: Kind }>;

interface Kit {
  slug: string;
  specs: SpecsOf<'keyboard-kit'>;
}

/** Which recordings are played together, for one combination of parts. */
export interface Setup {
  id: string;
  board: BoardRecording;
  /** The recorded keyboard is the kit itself, not one that is built like it. */
  isKitItself: boolean;
  switches: SwitchRecording;
  /** Someone recorded exactly these switches in exactly this keyboard. */
  isComplete: boolean;
  hasAbsKeycaps: boolean;
  /** How much higher than in the recording: 1 is the same. */
  pitch: number;
}

const recordedIn: Record<BoardId, { layout: Layout; switches?: string }> = {
  'rainy-75': { layout: '75' },
  'ikki68-aurora': { layout: '65' },
  whitefox: { layout: '65' },
  'leobog-hi75': { layout: '75', switches: 'leobog-reaper' },
};

/** A larger plate sounds a little lower. Estimated, not measured. */
const pitches: Record<Layout, number> = {
  '60': 1.02,
  '65': 1.01,
  '75': 1,
  tkl: 0.975,
};

const isRecorded = (slug: string): slug is BoardId => slug in recordedIn;

/** The kit itself, or else the recorded keyboard that is built most like it. */
function closestBoard({ slug, specs }: Kit): BoardId {
  if (isRecorded(slug)) return slug;
  if (specs.caseMaterial !== 'aluminium') return 'ikki68-aurora';
  return specs.mount === 'gasket' ? 'rainy-75' : 'whitefox';
}

/** @returns null if there is no recording of the switch. */
export function setupOf(
  kit: Kit,
  switchSlug: string,
  keycaps?: SpecsOf<'keycap-set'>,
): Setup | null {
  const switches = switchRecording(switchSlug);
  if (!switches) return null;

  const id = closestBoard(kit);
  const recorded = recordedIn[id];
  const hasAbsKeycaps = keycaps?.material === 'abs';
  const pitch = pitches[kit.specs.layout] / pitches[recorded.layout];
  return {
    id: [id, switchSlug, hasAbsKeycaps].join(' '),
    board: boardRecording(id),
    isKitItself: id === kit.slug,
    switches,
    isComplete: recorded.switches === switchSlug,
    hasAbsKeycaps,
    pitch,
  };
}
