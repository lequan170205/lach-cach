import type { Mount, Plate, ProductSpecs } from '@shop/contracts';

/*
 * What a plate and the way it is mounted do to the sound, calculated.
 *
 * Nobody has published measurements of the same keyboard with another plate or
 * mount, so this is worked out from what is known about the materials. The
 * plate and the circuit board are one sheet with switches in it, which bends in
 * waves when a key lands. It is held at its edge by something stiff or soft. A
 * part of the vibration gets through to the case, which sounds along. The
 * formulas are those for sheets in general, as in L. Cremer, M. Heckl and
 * B. Petersson, Structure-Borne Sound. See docs/adr/0019-calculated-plates.md
 * for what is known, what is assumed and what this leaves out.
 */

type CaseMaterial = Extract<
  ProductSpecs,
  { kind: 'keyboard-kit' }
>['caseMaterial'];

export interface Sheet {
  plate: Plate;
  mount: Mount;
  caseMaterial: CaseMaterial;
  /** Of the case, in millimetres. */
  width: number;
  depth: number;
}

interface Material {
  /** How hard it is to stretch, in pascals. */
  stiffness: number;
  /** Kilograms per cubic metre. */
  density: number;
  /** The part of its energy that a vibration turns into heat in each swing. */
  loss: number;
}

const GPA = 1e9;
const materials: Record<Plate, Material> = {
  aluminium: { stiffness: 70 * GPA, density: 2700, loss: 0.002 },
  brass: { stiffness: 100 * GPA, density: 8500, loss: 0.002 },
  steel: { stiffness: 200 * GPA, density: 7850, loss: 0.002 },
  'carbon-fibre': { stiffness: 55 * GPA, density: 1550, loss: 0.01 },
  fr4: { stiffness: 20 * GPA, density: 1850, loss: 0.02 },
  polycarbonate: { stiffness: 2.4 * GPA, density: 1200, loss: 0.02 },
  pom: { stiffness: 2.9 * GPA, density: 1410, loss: 0.04 },
  pp: { stiffness: 1.5 * GPA, density: 905, loss: 0.08 },
};

/** Metres. */
const PLATE_THICKNESS = 0.0015;
const BOARD_THICKNESS = 0.0016;
/** From one key to the next, and the side of the hole for its switch. */
const UNIT = 0.01905;
const HOLE = 0.014;
/** With this much cut out of it, a plate is about a third as stiff. */
const STIFF_IN_SPITE_OF_HOLES = 0.3;
/** Kilograms of a switch without what moves in it, and of its socket. */
const HOUSING = 0.0015;
const SOCKET = 0.0003;

/**
 * What is around the edge.
 *
 * `stiffness` is in newtons for every metre that it gives, for each metre of
 * edge. It follows from what usually is there: eight to ten tabs with a screw,
 * or with pads of 20 by 6 mm in foam or silicone. `loss` is as in a material.
 * `isEdge` is false if it is not the edge that is held, but points inside.
 */
const holds: Record<
  Mount,
  { stiffness: number; loss: number; points?: number; isEdge?: false }
> = {
  'integrated-plate': { stiffness: 1e9, loss: 0.002 },
  // Six posts, and the board gives between them.
  tray: { stiffness: 7e6, loss: 0.01, points: 6, isEdge: false },
  top: { stiffness: 1e8, loss: 0.01, points: 8 },
  sandwich: { stiffness: 4e8, loss: 0.02 },
  bottom: { stiffness: 8e7, loss: 0.01, points: 8 },
  'isolated-top': { stiffness: 7.5e6, loss: 0.1, points: 8 },
  gasket: { stiffness: 7e5, loss: 0.2, points: 10 },
  'pcb-gasket': { stiffness: 4e5, loss: 0.2, points: 10 },
  'leaf-spring': { stiffness: 1e5, loss: 0.01, points: 8 },
  'o-ring': { stiffness: 1e6, loss: 0.3 },
  spring: { stiffness: 2.5e4, loss: 0.005, points: 10 },
};

/** The walls of a case. */
const walls: Record<CaseMaterial, Material & { thickness: number }> = {
  aluminium: { ...materials.aluminium, loss: 0.02, thickness: 0.006 },
  polycarbonate: { ...materials.polycarbonate, thickness: 0.005 },
  abs: { stiffness: 2.3 * GPA, density: 1050, loss: 0.03, thickness: 0.0025 },
};

/** Of sound in air, in metres a second. */
const SPEED = 343;

/** How hard a sheet is to bend. */
const bending = ({ stiffness }: Material, thickness: number) =>
  (stiffness * thickness ** 3) / 12 / (1 - 0.3 ** 2);

/** Plate, circuit board and switches, for each square metre. */
function sheetOf(plate: Plate) {
  const material = materials[plate];
  const ofPlate = bending(material, PLATE_THICKNESS) * STIFF_IN_SPITE_OF_HOLES;
  const ofBoard = bending(materials.fr4, BOARD_THICKNESS);
  const stiffness = ofPlate + ofBoard;
  return {
    stiffness,
    mass:
      material.density * PLATE_THICKNESS * (1 - (HOLE / UNIT) ** 2) +
      materials.fr4.density * BOARD_THICKNESS +
      (HOUSING + SOCKET) / UNIT ** 2,
    loss: (ofPlate * material.loss + ofBoard * materials.fr4.loss) / stiffness,
  };
}

/**
 * Recordings of keyboards with foam say how long they ring: 27 ms until they
 * are 15 dB quieter at 250 Hz, 9 at 630, 4 at 1700 and 3 at 5200 Hz. The loss
 * that belongs to that is most of it switches, foam and fingers.
 */
const measuredLoss = (hz: number) => 0.09 * (hz / 1000) ** -0.35;

/**
 * How a strip between two edges can swing: with n - 1 points at rest. The soft
 * edge comes first, which lets the strip jump and rock as a whole.
 *
 * @returns squares of angular frequencies, for a sheet of 1 m²/s
 */
const swings = (length: number, count: number) =>
  Array.from({ length: count }, (_, i) => ({
    free: i < 2 ? 0 : (((i - 0.5) * Math.PI) / length) ** 4,
    held: (((i + 1) * Math.PI) / length) ** 4,
    // How much an edge moves, compared with the average of the strip.
    atEdge: [1, 3][i] ?? 4,
  }));

/** Newtons per metre: the lips of a housing, and its pins in the board. */
const LIPS = 1e7;
const PINS = 2e6;

/**
 * Around its hole, the plate gives a little under a switch. Quick movements are
 * over before the plate has followed, so a soft one keeps the highs back.
 */
function throughHole(hz: number, plate: Plate): number {
  const bar = ((UNIT - HOLE) * PLATE_THICKNESS ** 3) / 12;
  const sides = (4 * 384 * materials[plate].stiffness * bar) / HOLE ** 3;
  const holdsIt = 1 / (1 / sides + 1 / LIPS) + PINS;
  const square = ((2 * Math.PI * hz) ** 2 * HOUSING) / holdsIt;
  // A switch sits in there with some play, so it hardly rings by itself.
  return 1 / ((1 - square) ** 2 + square);
}

/** How well a sheet pushes air, which it does badly below its own pitch. */
function radiation(
  hz: number,
  { stiffness, mass }: { stiffness: number; mass: number },
  [width, depth]: readonly [number, number],
) {
  const critical = (SPEED ** 2 / (2 * Math.PI)) * Math.sqrt(mass / stiffness);
  // Next to that pitch the formula goes up without end.
  const mu = Math.sqrt(Math.max(critical / hz, 1.15));
  const wave = (2 * Math.PI * hz) / SPEED;
  const edge = 2 * (width + depth);
  const below =
    (edge /
      (2 * Math.PI * mu * wave * width * depth * Math.sqrt(mu ** 2 - 1))) *
    (Math.log((mu + 1) / (mu - 1)) + (2 * mu) / (mu ** 2 - 1));
  return Math.min(1, below);
}

/** The rim of a case around the sheet, in millimetres on each side. */
const RIM = 14;
/** In how many ways it swings to each side, which is enough up to 10 kHz. */
const ACROSS = 26;
const ALONG = 11;

/** Everything about a sheet that is the same at every pitch. */
function measuresOf(own: Sheet) {
  const sheet = sheetOf(own.plate);
  const hold = holds[own.mount];
  const width = (own.width - 2 * RIM) / 1000;
  const depth = (own.depth - 2 * RIM) / 1000;
  /** Of 1 m²/s, how fast this sheet lets a wave travel. */
  const waves = sheet.stiffness / sheet.mass;
  const wall = walls[own.caseMaterial];
  const shell = {
    stiffness: bending(wall, wall.thickness),
    mass: wall.density * wall.thickness,
  };

  /** One strip from edge to edge, in all the ways that it swings. */
  const strip = (length: number, count: number) =>
    swings(length, count).map(({ free, held, atEdge }) => {
      const sheetGives = waves * (held - free);
      const edgeGives =
        ((hold.stiffness * 2) / (sheet.mass * length)) *
        (hold.isEdge === false ? 1 : atEdge);
      // One gives after the other, so the softer one counts.
      const byEdge = 1 / (1 / sheetGives + 1 / edgeGives);
      return { root: Math.sqrt(waves * free + byEdge), byEdge };
    });
  const along = strip(depth, ALONG);
  /** Squares of angular frequencies: of all of it, and of its edge alone. */
  const modes = strip(width, ACROSS).flatMap((x) =>
    along.map((y) => ({
      all: (x.root + y.root) ** 2,
      byEdge: x.byEdge + y.byEdge,
    })),
  );
  return {
    ...{ sheet, hold, width, depth, waves, wall, shell, modes },
    weight: sheet.mass * width * depth,
    gives: 1 / (8 * Math.sqrt(shell.stiffness * shell.mass)),
    extraLoss: sheet.loss - sheetOf('fr4').loss,
  };
}

/** The strength of the sound at one pitch, and how fast it fades there. */
function at(hz: number, own: Sheet, measures = measuresOf(own)) {
  const { sheet, hold, width, depth, waves, wall, shell } = measures;
  const { modes, weight, gives, extraLoss } = measures;
  const angular = 2 * Math.PI * hz;
  const square = angular ** 2;

  // Points far from each other push in turns, and so does an edge that is longer
  // than half a wave. So their strengths add up, and not their forces.
  const halfWaves =
    (2 * (width + depth) * Math.sqrt(angular / Math.sqrt(waves))) / Math.PI;
  const apart = hold.points ?? Math.max(1, halfWaves);
  // Nothing gets out faster than waves arrive at the parts that hold the edge.
  const mostToCase =
    (Math.min(1, apart / halfWaves) *
      (4 * (width + depth) * Math.sqrt(angular * Math.sqrt(waves)))) /
    (Math.PI * angular * width * depth);
  const usualLoss = measuredLoss(hz) + extraLoss;

  let moving = 0;
  let leaving = 0;
  let fading = 0;
  for (const { all, byEdge } of modes) {
    const pull = (byEdge * byEdge * weight * gives) / apart / angular / square;
    const toCase = 1 / (1 / pull + 1 / mostToCase);
    const heat = usualLoss + (hold.loss * byEdge) / all;
    const [away, slowed] = [all - square, all * (heat + toCase)];
    const speed = square / (away * away + slowed * slowed) / (weight * weight);
    moving += speed;
    leaving += speed * toCase;
    // What the case takes is not gone, because the case sounds along.
    fading += speed * heat;
  }
  // Only the upper half of a case is heard, the other one faces the desk.
  const ofCase =
    (leaving * weight) / (2 * shell.mass * (wall.loss + measuredLoss(hz)));
  return {
    strength:
      throughHole(hz, own.plate) *
      (moving * width * depth * radiation(hz, sheet, [width, depth]) +
        ofCase * radiation(hz, shell, [own.width / 1000, own.depth / 1000])),
    loss: fading / moving,
  };
}

/** Thirds of an octave from 125 Hz to 8 kHz. */
export const pitches = Array.from({ length: 19 }, (_, i) => 125 * 2 ** (i / 3));

const known = new Map<string, number[]>();
/** How loud each third of an octave is, in decibels. Only to compare. */
function loudnessOf(sheet: Sheet): number[] {
  const key = Object.values(sheet).join(' ');
  const before = known.get(key);
  if (before) return before;
  const measures = measuresOf(sheet);
  const own = pitches.map((hz) => {
    const around = [-2, -1, 0, 1, 2].map(
      (i) => at(hz * 2 ** (i / 15), sheet, measures).strength,
    );
    return 10 * Math.log10(around.reduce((sum, each) => sum + each, 0));
  });
  known.set(key, own);
  return own;
}

/** What another plate and mount change in the same case, for each pitch. */
export function changeBetween(own: Sheet, other: Sheet): number[] {
  const from = loudnessOf(other);
  return loudnessOf(own).map((db, i) => db - from[i]!);
}

/** How high a plate sounds, next to an aluminium one of the same size. */
export function pitchOf(plate: Plate): number {
  const [own, usual] = [plate, 'aluminium' as const].map(sheetOf);
  const speed = (sheet: typeof own) =>
    Math.sqrt(sheet!.stiffness / sheet!.mass);
  return speed(own) / speed(usual);
}

/** The part of its energy that turns into heat in each swing, at one pitch. */
export const lossOf = (sheet: Sheet, hz: number): number => at(hz, sheet).loss;
