import type { Layout, ProductSpecs } from '@shop/contracts';
import { firmMounts } from '@/features/mounts/mounts';
import { gainFor } from './loudness';
import {
  boardRecording,
  recordedSwitches,
  switchRecording,
  type BoardId,
  type BoardRecording,
  type SwitchRecording,
} from './recording';
import {
  add,
  filtersBetween,
  lubedTone,
  minus,
  pitchesOfRows,
  ringsIn,
  toneBetween,
  toneOfBoard,
  toneOfKeycaps,
  type Board,
  type SwitchBuild,
  type Tone,
  type ToneFilter,
} from './tone';
import { stock, type Tuning } from './tuning';
import { voiceOf } from './voices';

type SpecsOf<Kind> = Extract<ProductSpecs, { kind: Kind }>;

export interface Parts {
  kit: { slug: string; specs: SpecsOf<'keyboard-kit'> };
  switches: { slug: string; specs: SpecsOf<'switch'> };
  /** PBT in Cherry profile if there are none yet, as in the recordings. */
  keycaps?: SpecsOf<'keycap-set'> | undefined;
  tuning?: Tuning | undefined;
}

/** Which recordings are played together, and how they are changed. */
export interface Setup {
  /** The same for everything that sounds the same. */
  id: string;
  board: BoardRecording;
  /** The recorded keyboard is the kit itself, not one that is built like it. */
  isKitItself: boolean;
  switches: SwitchRecording;
  /** The switches were recorded, not others that are built like them. */
  areSwitchesThemselves: boolean;
  /** Someone recorded exactly these switches in exactly this keyboard. */
  isComplete: boolean;
  hasAbsKeycaps: boolean;
  /** What the details of this build change. */
  filters: ToneFilter[];
  /** How much higher than in the recording, by row: 1 is the same. */
  pitches: number[];
  /** In decibels, so that no build seems better only because it is louder. */
  gain: number;
  /** Long keys rattle after they land. */
  hasDryStabilisers: boolean;
}

interface Recorded extends Board {
  switches?: string;
}

const isBuilt = (
  slug: BoardId,
  specs: Board['specs'],
  tuning: Partial<Tuning> = {},
): Board => ({ slug, specs, tuning: { ...stock, ...tuning } });

/**
 * What was in front of the microphone. Nobody wrote down the plate of the
 * Rainy 75 and of the Aurora: those are the ones that they mostly come with.
 */
const recordedBoards: Record<BoardId, Recorded> = {
  'rainy-75': isBuilt('rainy-75', {
    ...{ layout: '75', mount: 'gasket' },
    ...{ caseMaterial: 'aluminium', plate: 'fr4' },
  }),
  'ikki68-aurora': isBuilt('ikki68-aurora', {
    ...{ layout: '65', mount: 'gasket' },
    ...{ caseMaterial: 'polycarbonate', plate: 'polycarbonate' },
  }),
  whitefox: isBuilt(
    'whitefox',
    {
      ...{ layout: '65', mount: 'tray' },
      ...{ caseMaterial: 'aluminium', plate: 'aluminium' },
    },
    { foam: 'case' },
  ),
  'leobog-hi75': {
    ...isBuilt('leobog-hi75', {
      ...{ layout: '75', mount: 'gasket' },
      ...{ caseMaterial: 'aluminium', plate: 'polycarbonate' },
    }),
    switches: 'leobog-reaper',
  },
};

const of = (
  feel: SwitchBuild['feel'],
  actuationGrams: number,
  travelMm: number,
  [top, bottom, stem]: [
    SwitchBuild['top']?,
    SwitchBuild['bottom']?,
    SwitchBuild['stem']?,
  ] = [],
  silent = false,
): SwitchBuild => ({
  ...{ feel, actuationGrams, travelMm, top, bottom, stem, silent },
});

/** How the recorded switches are built, as far as the makers say. */
export const recordedBuilds: Record<string, SwitchBuild> = {
  'cherry-mx-red': of('linear', 45, 4, ['nylon', 'nylon', 'pom']),
  'cherry-mx-black': of('linear', 60, 4, ['nylon', 'nylon', 'pom']),
  'cherry-mx-brown': of('tactile', 55, 4, ['nylon', 'nylon', 'pom']),
  'cherry-mx-clear': of('tactile', 65, 4, ['nylon', 'nylon', 'pom']),
  'cherry-mx-silent-red': of(
    'linear',
    ...([45, 3.7] as const),
    ['nylon', 'nylon', 'pom'],
    true,
  ),
  'cherry-mx-blue': of('clicky', 60, 4, ['nylon', 'nylon', 'pom']),
  'gateron-ink-black-v2': of('linear', 60, 4, ['blend', 'blend', 'pom']),
  'gateron-ink-red-v2': of('linear', 45, 4, ['blend', 'blend', 'pom']),
  'gateron-pro-black': of('linear', 60, 4, ['pc', 'nylon', 'pom']),
  'novelkeys-cream': of('linear', 55, 4, ['pom', 'pom', 'pom']),
  'alpaca-v2': of('linear', 41, 3.9, ['pc', 'nylon', 'pom']),
  'zealpc-turquoise-tealios': of('linear', 65, 4),
  'leobog-reaper': of('linear', 45, 3.6),
  'nuphy-raspberry': of('linear', 46, 3.4),
  'drop-holy-panda-x': of('tactile', 60, 3.5, ['pc', 'nylon', 'pom']),
  'everglide-oreo': of('tactile', 45, 4),
  'everglide-crystal-purple': of('tactile', 55, 4, ['pc', 'pc']),
  'kailh-box-jade': of('clicky', 50, 3.6, ['pc', 'nylon', 'pom']),
  'kailh-box-navy': of('clicky', 75, 3.6, ['pc', 'nylon', 'pom']),
  'kailh-box-silent-pink': of(
    'linear',
    ...([35, 3.6] as const),
    ['pc', 'nylon', 'pom'],
    true,
  ),
};

/** A larger plate sounds a little lower. */
const pitches: Record<Layout, number> = {
  '60': 1.02,
  '65': 1.01,
  '75': 1,
  tkl: 0.975,
  '96': 0.965,
};

const isRecorded = (slug: string): slug is BoardId =>
  Object.hasOwn(recordedBoards, slug);

/**
 * The kit itself, or else the recorded keyboard that is built most like it. It stays
 * the same when somebody mounts the kit another way, so that they hear only
 * what that changes.
 */
function closestBoard({ slug, specs }: Parts['kit']): BoardId {
  if (isRecorded(slug)) return slug;
  if (specs.caseMaterial !== 'aluminium') return 'ikki68-aurora';
  return firmMounts.includes(specs.mount) ? 'whitefox' : 'rainy-75';
}

/** How little two switches have in common. */
function distance(a: SwitchBuild, b: SwitchBuild): number {
  const plastics = (['top', 'bottom', 'stem'] as const).filter(
    (part) => a[part] !== b[part],
  ).length;
  return (
    // Dampers are heard more than a bump, and a bump more than the rest.
    (a.silent === b.silent ? 0 : 1000) +
    (a.feel === b.feel ? 0 : 100) +
    Math.abs(a.actuationGrams - b.actuationGrams) / 8 +
    Math.abs(a.travelMm - b.travelMm) * 4 +
    plastics * 1.5
  );
}

/** The switch itself, or else the recorded one that is built most like it. */
function closestSwitch({ slug, specs }: Parts['switches']): string {
  if (recordedSwitches.includes(slug)) return slug;
  return recordedSwitches
    .map((each) => ({ each, by: distance(specs, recordedBuilds[each]!) }))
    .reduce((best, next) => (next.by < best.by ? next : best)).each;
}

export function setupOf({
  kit,
  switches,
  keycaps,
  tuning = stock,
}: Parts): Setup {
  const boardId = closestBoard(kit);
  const recorded = recordedBoards[boardId];
  const isKitItself = boardId === kit.slug;
  // Its own box is no change, whatever the shop writes about it.
  const own = {
    slug: kit.slug,
    specs: isKitItself ? recorded.specs : kit.specs,
    tuning,
  };

  const switchId = closestSwitch(switches);
  const areSwitchesThemselves = switchId === switches.slug;
  const hasAbsKeycaps = keycaps?.material === 'abs';
  const [ownTone, recordedTone] = [toneOfBoard(own), toneOfBoard(recorded)];
  const parts = add(
    minus(toneOfKeycaps(keycaps), toneOfKeycaps()),
    areSwitchesThemselves
      ? noChange
      : add(
          toneBetween(switches.specs, recordedBuilds[switchId]!),
          voiceOf(switches.slug),
        ),
    tuning.lubed ? lubedTone : noChange,
  );
  const filters = filtersBetween(
    add(minus(ownTone, recordedTone), parts),
    ringsIn(own, add(ownTone, parts)),
    ringsIn(recorded, recordedTone),
  );

  const size = pitches[own.specs.layout] / pitches[recorded.specs.layout];
  const rows = pitchesOfRows(keycaps);
  // The recordings have rows of their own, so only what differs from them.
  const recordedRows = pitchesOfRows();
  const hasDryStabilisers = tuning.stabilisers === 'dry';
  const rowPitches = rows.map(
    (pitch, i) => Math.round((size * pitch * 1000) / recordedRows[i]!) / 1000,
  );

  const mix = {
    board: boardRecording(boardId),
    switches: switchRecording(switchId),
    isComplete: areSwitchesThemselves && recorded.switches === switchId,
    ...{ hasAbsKeycaps, filters },
  };

  return {
    ...mix,
    id: [
      ...[boardId, switchId, hasAbsKeycaps, hasDryStabilisers],
      ...filters.map(({ hz, gain }) => `${hz}:${gain}`),
      rowPitches,
    ].join(' '),
    ...{ isKitItself, areSwitchesThemselves, hasDryStabilisers },
    gain: gainFor(mix, switches.specs.silent),
    pitches: rowPitches,
  };
}

const noChange: Tone = toneOfKeycaps().map(() => 0);
