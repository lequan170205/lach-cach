import type {
  Mount,
  Plate,
  ProductSpecs,
  SwitchPlastic,
} from '@shop/contracts';
import { shapeOf } from '@/features/model/kits';
import { heightsOf, profiles } from '@/features/model/profiles';
import { stock, type Tuning } from './tuning';
import { changeBetween, lossOf, pitches, pitchOf } from './vibration';

/*
 * What each detail of a keyboard does to its sound.
 *
 * Foam, grease and ABS keycaps were measured: scripts/measured.json has
 * recordings of the same keyboard with and without them. Plates and mounts are
 * calculated from their materials, see vibration.ts. The other numbers are
 * estimates that follow from what builders agree on when they swap that one
 * part. Only differences count: what a recorded keyboard has too cancels out,
 * and a recorded combination stays as it was recorded.
 */

type SpecsOf<Kind> = Extract<ProductSpecs, { kind: Kind }>;
type KitSpecs = SpecsOf<'keyboard-kit'>;
type KeycapSpecs = SpecsOf<'keycap-set'>;

interface Band {
  type: BiquadFilterType;
  hz: number;
  q: number;
}
/** Something that makes one range of pitches louder or quieter. */
export interface ToneFilter extends Band {
  gain: number;
}

/**
 * Seven wide ranges, then two narrow ones that ring like a bell. Where those
 * two are depends on the keyboard, see `ringsIn`: these are for a common one.
 */
export const bands = [
  { type: 'lowshelf', hz: 140, q: 0.7 },
  { type: 'peaking', hz: 280, q: 0.9 },
  { type: 'peaking', hz: 600, q: 1 },
  { type: 'peaking', hz: 1250, q: 1 },
  { type: 'peaking', hz: 2500, q: 1 },
  { type: 'peaking', hz: 4600, q: 1.1 },
  { type: 'highshelf', hz: 8000, q: 0.7 },
  { type: 'peaking', hz: 660, q: 14 },
  { type: 'peaking', hz: 3400, q: 18 },
] as const satisfies Band[];

/** In decibels, one for each band. */
export type Tone = readonly number[];

const WIDE = 7;
const [HOLLOW, PING] = [WIDE, WIDE + 1];
export const silence: Tone = bands.map(() => 0);

export const add = (...tones: Tone[]): Tone =>
  bands.map((_, i) => tones.reduce((sum, tone) => sum + tone[i]!, 0));
export const minus = (a: Tone, b: Tone): Tone => a.map((db, i) => db - b[i]!);
const times = (tone: Tone, by: number): Tone => tone.map((db) => db * by);

/** Louder or quieter around one pitch, `octaves` wide to each side. */
export const around = (hz: number, db: number, octaves = 0.9): Tone =>
  bands.map((band, i) =>
    i < WIDE ? db * Math.exp(-((Math.log2(band.hz / hz) / octaves) ** 2)) : 0,
  );
/** How much the empty space in the case, or a metal plate, rings after a key. */
const hollow = (db: number): Tone => silence.with(HOLLOW, db);
const ping = (db: number): Tone => silence.with(PING, db);

// ---- The keyboard

/** Where a plate of aluminium rings in a common case. */
const PLATE_HZ = 3400;

const cases: Record<KitSpecs['caseMaterial'], Tone> = {
  aluminium: silence,
  polycarbonate: add(around(380, 2.5), around(5200, -2.5), hollow(1)),
  abs: add(around(750, 2.5), around(140, -2), around(6500, -1.5), hollow(2)),
};

/** In mm³. Of a Rainy 75, which the others are compared with. */
const USUAL_CASE = 318 * 140 * 18;
/** The more air there is in a case, the deeper it sounds. */
function toneOfSize(board: Pick<Board, 'slug' | 'specs'>): Tone {
  const { width, depth, front } = shapeOf(board.slug, board.specs);
  return around(150, 3 * Math.log2((width * depth * front) / USUAL_CASE));
}

/**
 * Two measurements say the same: one keyboard before and after it was filled
 * with foam, and 24 keyboards without any next to 28 that have it. Without
 * foam there is less bass, not more, and everything rings longer.
 */
const foams: Record<Tuning['foam'], Tone> = {
  all: silence,
  case: add(around(1700, 1.5), around(4600, 1.5), ping(3)),
  none: add(
    ...[around(280, -4), around(1300, 3), around(2300, -2), around(6000, 4)],
    ...[hollow(9), ping(5)],
  ),
};

export interface Board {
  /** Its address in the shop, which its size is known by. */
  slug: string;
  specs: Pick<KitSpecs, 'layout' | 'mount' | 'caseMaterial' | 'plate'>;
  tuning: Tuning;
}

const tape: Tone = add(around(330, 3), around(5500, -4), ping(-2));
const bareDesk: Tone = add(around(170, 3), around(950, 2));

/** Where a maker does not say, most kits of today have this one. */
const COMMON_PLATE: Plate = 'polycarbonate';
export const plateIn = ({ specs, tuning }: Board): Plate =>
  tuning.plate ?? specs.plate ?? COMMON_PLATE;

export const mountIn = ({ specs, tuning }: Board): Mount =>
  tuning.mount ?? specs.mount;

const sheetIn = (board: Board) => {
  const { width, depth } = shapeOf(board.slug, board.specs);
  return {
    ...{ plate: plateIn(board), mount: mountIn(board) },
    ...{ caseMaterial: board.specs.caseMaterial, width, depth },
  };
};

/**
 * What the plate and its mount do in this case, compared with an aluminium
 * plate between gaskets.
 */
function toneOfSheet(board: Board): Tone {
  const own = sheetIn(board);
  const usual = { ...own, plate: 'aluminium', mount: 'gasket' } as const;
  const [loss, usualLoss] = [own, usual].map((each) => lossOf(each, PLATE_HZ));
  // Half as much loss is a filter that is twice as narrow, which is 12 dB.
  const longer = 40 * Math.log10(usualLoss! / loss!);
  return add(closestTone(changeBetween(own, usual)), ping(longer));
}

export const toneOfBoard = (board: Board): Tone => {
  const { specs, tuning } = board;
  return add(
    toneOfSheet(board),
    cases[specs.caseMaterial],
    toneOfSize(board),
    foams[tuning.foam],
    tuning.tape ? tape : silence,
    tuning.desk === 'bare' ? bareDesk : silence,
  );
};

// ---- What rings

/** Of sound in air, in millimetres a second. */
const SPEED = 343_000;
/** How far it is from the outside to the inside of a case, on both sides. */
const WALLS = 6;

/** How much a full case and an aluminium plate ring anyway, in decibels. */
const usualRings = { hollow: 1.5, ping: 4.5 };

/**
 * The air in a case swings between its walls, and a plate like a bell. How high
 * follows from the size of the case and from what the plate is made of. How long
 * follows from recordings of keyboards with and without foam.
 */
export function ringsIn(board: Board, tone: Tone): ToneFilter[] {
  const { width, depth } = shapeOf(board.slug, board.specs);
  const across = SPEED / 2 / (width - WALLS);
  const deep = SPEED / 2 / (depth - WALLS);
  const plate = PLATE_HZ * pitchOf(plateIn(board)) * (318 / width);
  const air = Math.max(0, usualRings.hollow + tone[HOLLOW]!);
  const metal = Math.max(0, usualRings.ping + tone[PING]!);
  return [
    { hz: across, q: 9, gain: air },
    { hz: 2 * across, q: 11, gain: air * 0.5 },
    { hz: deep, q: 11, gain: air * 0.7 },
    { hz: plate, q: 20, gain: metal },
    { hz: plate * 1.47, q: 24, gain: metal * 0.6 },
  ].map((ring) => ({ type: 'peaking', ...ring }));
}

// ---- The keycaps

/** Grams per cubic centimetre, and how thick the walls mostly are. */
const plasticsOfKeycaps: Record<
  KeycapSpecs['material'],
  { density: number; thicknessMm: number; tone: Tone }
> = {
  pbt: { density: 1.35, thicknessMm: 1.4, tone: silence },
  // Its own tone was measured, see `abs` in the recordings.
  abs: { density: 1.05, thicknessMm: 1.4, tone: silence },
  pc: {
    ...{ density: 1.2, thicknessMm: 1.3 },
    tone: add(around(5200, 2.5), around(320, -1)),
  },
  ceramic: {
    ...{ density: 3.6, thicknessMm: 1.6 },
    tone: add(around(3000, 4), around(6800, 6), ping(4)),
  },
};

const mean = (numbers: number[]) =>
  numbers.reduce((sum, each) => sum + each, 0) / numbers.length;

/** In square millimetres. */
const topOf = (profile: KeycapSpecs['profile']) =>
  profiles[profile].top.width * profiles[profile].top.depth;

/** Of a letter key: a top and four walls. */
export function gramsOf({ profile, material, thicknessMm }: KeycapSpecs) {
  const plastic = plasticsOfKeycaps[material];
  const area = topOf(profile) + 4 * 15.5 * mean(heightsOf(profile));
  const volume = area * (thicknessMm ?? plastic.thicknessMm);
  return (volume * plastic.density) / 1000;
}

/** What the recorded keyboards had on them. */
const recordedKeycaps: KeycapSpecs = {
  ...{ kind: 'keycap-set', profile: 'cherry', material: 'pbt' },
  layouts: ['65'],
};

export function toneOfKeycaps(specs: KeycapSpecs = recordedKeycaps): Tone {
  const weight = gramsOf(specs) / gramsOf(recordedKeycaps);
  const height = mean(heightsOf(specs.profile));
  return add(
    plasticsOfKeycaps[specs.material].tone,
    // A heavy cap on the same stem swings slower, so its knock is deeper.
    around(3000 / Math.sqrt(weight), 7, 0.8),
    around(8000, -4 * Math.log2(weight)),
    around(260, 2.5 * Math.log2(weight)),
    // Under a tall cap is more air, which sounds like an empty box.
    around(6200 / height, 0.7 * (height - 8.6), 0.8),
    // A wide, flat top is a larger drum.
    around(1300, 8 * (topOf(specs.profile) / topOf('cherry') - 1)),
  );
}

/** The rows of a sculpted set differ in height, and so in pitch. */
export function pitchesOfRows(specs: KeycapSpecs = recordedKeycaps): number[] {
  const heights = heightsOf(specs.profile);
  const middle = mean(heights);
  return heights.map((height) => 1 - (height - middle) * 0.018);
}

// ---- The switches

export type SwitchBuild = Pick<
  SpecsOf<'switch'>,
  'feel' | 'silent' | 'actuationGrams' | 'travelMm' | 'top' | 'bottom' | 'stem'
>;

/**
 * Recordings of the same switches in the same room do not confirm the most of
 * these, so only half of what builders say is used. Those for a blend do fit.
 */
const plasticsOfSwitches: Record<SwitchPlastic, Tone> = {
  pc: add(around(4600, 1.3), around(300, -0.8)),
  nylon: add(around(500, 0.8), around(4600, -0.8)),
  pom: add(around(1000, 1), around(6000, -1.5)),
  pok: add(around(2300, 1), around(7000, -0.5)),
  pe: add(around(320, 1.3), around(5000, -2)),
  // The makers do not say what is in theirs. They sound deep.
  blend: add(around(380, 2.5), around(4600, -2.5)),
};
/** The stem hits the bottom, so that part is heard most. */
const shares = { top: 0.5, bottom: 0.8, stem: 0.6 } as const;

/** What sets a switch apart from the recorded one that takes its place. */
export function toneBetween(own: SwitchBuild, recorded: SwitchBuild): Tone {
  const differences = (['top', 'bottom', 'stem'] as const).map((part) => {
    const [mine, theirs] = [own[part], recorded[part]];
    // Nothing is known about one of them, so nothing is changed.
    if (!mine || !theirs) return silence;
    return times(
      minus(plasticsOfSwitches[mine], plasticsOfSwitches[theirs]),
      shares[part],
    );
  });
  const shorter = recorded.travelMm - own.travelMm;
  const heavier = own.actuationGrams - recorded.actuationGrams;
  return add(
    ...differences,
    // A long pole stops the stem early, with a sharper knock.
    around(2700, 4 * shorter),
    // Whoever has to press harder also lands harder.
    around(1000, 0.05 * heavier, 2),
  );
}

/**
 * Grease between the stem and the rails takes the scratching away. Measured on
 * switches that were recorded before and after.
 */
export const lubedTone: Tone = add(
  ...[around(8500, -5), around(3500, -1.5), around(230, 1.5)],
);

// ---- The result

/** Beyond this it would no longer sound like a keyboard. */
const MOST = 14;
const atMost = (db: number) =>
  Math.round(Math.max(-MOST, Math.min(MOST, db)) * 10) / 10;
export const limited = (tone: Tone): Tone => tone.map(atMost);

/** To play a tone on a common keyboard. */
export const filtersOf = (tone: Tone): ToneFilter[] =>
  bands.map((band, i) => ({ ...band, gain: tone[i]! }));

/**
 * To make one keyboard sound like another.
 *
 * @param tone everything that differs but the rings of the two
 */
export function filtersBetween(
  tone: Tone,
  own: ToneFilter[],
  recorded: ToneFilter[],
): ToneFilter[] {
  const rings = own.flatMap((ring, i) => {
    const { hz, q, gain } = recorded[i]!;
    return hz === ring.hz
      ? [{ ...ring, gain: ring.gain - gain }]
      : // Where the recorded one rings is worked out too, not measured. So it is
        // taken out less, but in a wider range.
        [ring, { ...ring, hz, q: q / 3, gain: -gain / 2 }];
  });
  return [...filtersOf(tone).slice(0, WIDE), ...rings]
    .map((each) => ({
      ...each,
      hz: Math.round(each.hz),
      gain: atMost(each.gain),
    }))
    .filter(({ gain }) => gain !== 0);
}

/**
 * How much louder these filters make one pitch, in decibels. The same formulas
 * as in the browser, from the Audio EQ Cookbook.
 */
export function responseAt(
  filters: readonly ToneFilter[],
  hz: number,
  rate = 44_100,
): number {
  return filters.reduce((sum, { type, hz: middle, q, gain }) => {
    const a = 10 ** (gain / 40);
    const w = (2 * Math.PI * middle) / rate;
    const cos = Math.cos(w);
    // Shelves in the browser have a fixed slope and ignore q.
    const alpha = Math.sin(w) / (type === 'peaking' ? 2 * q : Math.SQRT2);
    const root = 2 * Math.sqrt(a) * alpha;
    const side = type === 'highshelf' ? -1 : 1;
    const [over, under] =
      type === 'peaking'
        ? [
            [1 + alpha * a, -2 * cos, 1 - alpha * a],
            [1 + alpha / a, -2 * cos, 1 - alpha / a],
          ]
        : [
            [
              a * (a + 1 - side * (a - 1) * cos + root),
              side * 2 * a * (a - 1 - side * (a + 1) * cos),
              a * (a + 1 - side * (a - 1) * cos - root),
            ],
            [
              a + 1 + side * (a - 1) * cos + root,
              -side * 2 * (a - 1 + side * (a + 1) * cos),
              a + 1 + side * (a - 1) * cos - root,
            ],
          ];
    return sum + size(over!, hz, rate) - size(under!, hz, rate);
  }, 0);
}

/** Of a polynomial in z⁻¹ at one pitch, in decibels. */
function size([b0, b1, b2]: number[], hz: number, rate: number): number {
  const w = (2 * Math.PI * hz) / rate;
  const real = b0! + b1! * Math.cos(w) + b2! * Math.cos(2 * w);
  const imaginary = b1! * Math.sin(w) + b2! * Math.sin(2 * w);
  return 10 * Math.log10(real ** 2 + imaginary ** 2);
}

/**
 * The wide ranges that come closest to a curve. How loud it is as a whole does
 * not matter, because every build is played equally loud.
 *
 * @param curve decibels at each of `pitches`
 */
function closestTone(curve: number[]): Tone {
  const level = (all: number[]) => all.map((each) => each - mean(all));
  const steps = bands
    .slice(0, WIDE)
    .map((band) =>
      level(pitches.map((hz) => responseAt([{ ...band, gain: 1 }], hz))),
    );
  const wanted = level(curve);
  const dot = (a: number[], b: number[]) =>
    a.reduce((sum, each, i) => sum + each * b[i]!, 0);
  // Least squares. The little extra keeps two ranges from fighting each other.
  const rows = steps.map((step, i) => [
    ...steps.map((other, k) => dot(step, other) + (i === k ? 0.3 : 0)),
    dot(step, wanted),
  ]);
  rows.forEach((row, i) => {
    const by = row[i]!;
    rows[i] = row.map((each) => each / by);
    rows.forEach((other, k) => {
      if (k === i) return;
      const share = other[i]!;
      rows[k] = other.map((each, column) => each - share * rows[i]![column]!);
    });
  });
  return silence.map((_, i) => rows[i]?.at(-1) ?? 0);
}

// ---- In words

/** What ABS keycaps do in the recordings, to describe it. */
const measuredAbs: Tone = [0, 0, 0, 0, 0, 1, 5, 0, 0];
/** As a switch is mostly built, to compare others with. */
const plainSwitch: SwitchBuild = {
  ...{ feel: 'linear', silent: false, actuationGrams: 50, travelMm: 4 },
  ...{ top: 'nylon', bottom: 'nylon', stem: 'pom' },
};

/** Every detail of a kit on its own, compared with the most common one. */
export const tonesOfKit = (kit: Pick<Board, 'slug' | 'specs'>) => ({
  mount: minus(
    toneOfSheet({ ...kit, tuning: stock }),
    toneOfSheet({ ...kit, tuning: { ...stock, mount: 'gasket' } }),
  ),
  case: cases[kit.specs.caseMaterial],
  size: toneOfSize(kit),
});
export const heardToneOfKeycaps = (specs: KeycapSpecs): Tone =>
  add(
    minus(toneOfKeycaps(specs), toneOfKeycaps()),
    specs.material === 'abs' ? measuredAbs : silence,
  );
export const toneOfSwitch = (specs: SwitchBuild): Tone =>
  toneBetween(specs, plainSwitch);

const middle = (tone: Tone, from: number) =>
  (tone[from]! + tone[from + 1]! + tone[from + 2]!) / 3;

export interface Character {
  /** Decibels between the highs and the lows. */
  bright: number;
  /** How much longer or shorter it rings, also in decibels. */
  ringing: number;
}

export const characterOf = (tone: Tone): Character => ({
  bright: middle(tone, 4) - middle(tone, 0),
  ringing: (tone[HOLLOW]! + tone[PING]!) / 2,
});

/** For example "deeper, stops sooner". */
export function describe(tone: Tone): string {
  const { bright, ringing } = characterOf(tone);
  const words = [
    Math.abs(bright) >= 0.8 &&
      `${Math.abs(bright) >= 4.5 ? 'much ' : Math.abs(bright) < 2 ? 'a little ' : ''}${bright > 0 ? 'brighter' : 'deeper'}`,
    Math.abs(ringing) >= 1 && (ringing > 0 ? 'rings longer' : 'stops sooner'),
  ].filter(Boolean);
  return words.join(', ') || 'hardly changes';
}
