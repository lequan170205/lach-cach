import all from './clips.json';

/**
 * Where a clip starts in its file, how long it is, and how long after its
 * start the key lands. All in seconds.
 */
export type Clip = readonly [start: number, length: number, hit: number];
/** Something to filter clips with, and how much louder it really is. */
export type Filter = readonly [start: number, length: number, gain: number];
export type KeySize = 'letter' | 'wide' | 'space';
export type Movement = 'press' | 'release';

type Clips = Record<Movement, { [Size in KeySize]?: Clip[] }>;

interface Author {
  name: string;
  href: string;
  licence: string;
  /** Said on the page if products with the same name may have changed since. */
  year?: number;
}

/** In decibels for each third of an octave from 50 Hz up. */
type Spectrum = readonly number[];

export interface Recording {
  /** The name of the file. */
  id: string;
  /** What was really in front of the microphone. */
  of: string;
  author: Author;
  clips: Clips;
  spectra: {
    /** Of its letters, as loud as people hear each pitch. */
    letters: Spectrum;
    /** What its filters do. */
    filter?: Spectrum;
    abs?: Spectrum;
  };
}

/** Of a switch. The id is its address in the shop. */
export interface SwitchRecording extends Recording {
  /** What this switch does to the sound of a keyboard. */
  filter: Filter | null;
  mix: {
    /** In decibels: how loud the keyboard and the switch itself are. */
    board: number;
    switch: number;
    /** How many seconds after its click a switch hits the bottom. */
    bottom: number;
  };
}

/** Of a complete keyboard: case, plate, foam, keycaps and the desk below. */
export interface BoardRecording extends Recording {
  /** What this keyboard does to the sound of a switch. */
  filter: Filter;
  /** What ABS keycaps do to its sound. It was recorded with PBT. */
  abs: Filter;
}

const thomasLai: Author = {
  name: 'Thomas Lai',
  href: 'https://github.com/tplai/kbsim',
  licence: 'MIT',
  year: 2020,
};
const joshComeau: Author = {
  name: 'Josh W. Comeau',
  href: 'https://github.com/joshwcomeau/button-sounds',
  licence: 'MIT',
};
const mechvibes: Author = {
  name: 'Mechvibes',
  href: 'https://mechvibes.com',
  licence: 'CC BY 4.0',
};
const onFreesound = (name: string, sound: number): Author => ({
  name,
  href: `https://freesound.org/people/${name}/sounds/${sound}/`,
  licence: 'CC0',
});

type Sources = Record<string, [of: string, author: Author]>;

/** By the address of the switch in the shop. See public/sounds/CREDITS.md. */
const switchSources: Sources = {
  'cherry-mx-red': ['Cherry MX Red', mechvibes],
  'cherry-mx-brown': ['Cherry MX Brown', thomasLai],
  'cherry-mx-blue': ['Cherry MX Blue', thomasLai],
  'cherry-mx-black': ['Cherry MX Black', thomasLai],
  'cherry-mx-clear': ['Cherry MX Clear', onFreesound('humi74', 412926)],
  'gateron-pro-black': ['Gateron Black', onFreesound('el_boss', 643559)],
  'alpaca-v2': ['Alpaca', thomasLai],
  'everglide-crystal-purple': ['Everglide Crystal Purple', mechvibes],
  'gateron-ink-black-v2': ['Gateron Ink Black', thomasLai],
  'gateron-ink-red-v2': ['Gateron Ink Red', thomasLai],
  'novelkeys-cream': ['NovelKeys Cream', thomasLai],
  'drop-holy-panda-x': ['older Holy Panda', thomasLai],
  'cherry-mx-silent-red': [
    'Cherry MX Silent Red',
    onFreesound('bonesawmgraw', 572977),
  ],
  'kailh-box-jade': ['Kailh BOX Jade', onFreesound('el_boss', 643558)],
  'kailh-box-navy': ['Kailh BOX Navy', thomasLai],
  'zealpc-turquoise-tealios': ['Turquoise Tealios', thomasLai],
  'everglide-oreo': ['Everglide Oreo', mechvibes],
  'leobog-reaper': ['LEOBOG Reaper', joshComeau],
  'nuphy-raspberry': ['NuPhy Raspberry', joshComeau],
  'kailh-box-silent-pink': ['Silent Pink', joshComeau],
};

const boardSources = {
  'rainy-75': ['Rainy 75', onFreesound('Techrul', 815614)],
  'ikki68-aurora': ['ikki68 Aurora', onFreesound('Reina0613', 709460)],
  whitefox: ['WhiteFox', onFreesound('grcekh', 546167)],
  'leobog-hi75': ['LEOBOG Hi75', joshComeau],
} satisfies Sources;

export type BoardId = keyof typeof boardSources;

type Entry = Clips & Pick<Recording, 'spectra'> & { filter?: Filter };
const lists = all as unknown as {
  version: string;
  switches: Record<string, Entry & Pick<SwitchRecording, 'mix'>>;
  boards: Record<BoardId, Entry & Pick<BoardRecording, 'filter' | 'abs'>>;
};

export const recordedSwitches = Object.keys(switchSources);
export const recordedBoards = Object.keys(boardSources) as BoardId[];

/** Of one of the `recordedSwitches`. */
export function switchRecording(slug: string): SwitchRecording {
  const [of, author] = switchSources[slug]!;
  const { mix, spectra, filter = null, ...clips } = lists.switches[slug]!;
  return { id: slug, of, author, clips, spectra, filter, mix };
}

export function boardRecording(id: BoardId): BoardRecording {
  const [of, author] = boardSources[id];
  const { filter, abs, spectra, ...clips } = lists.boards[id];
  return { id, of, author, clips, spectra, filter, abs };
}

/** Browsers keep the files for days, so a new cut needs a new address. */
export const urlOf = ({ id }: Recording) =>
  `/sounds/${id}.flac?v=${lists.version}`;

/** @param take the same number always gives the same clip. */
export function clipOf(
  { clips }: Recording,
  movement: Movement,
  size: KeySize,
  take: number,
): Clip {
  const takes = clips[movement][size] ?? clips[movement].letter!;
  return takes[take % takes.length]!;
}

export const sizeOf = (key: { code: string; width: number }): KeySize =>
  key.code === 'Space' ? 'space' : key.width >= 1.75 ? 'wide' : 'letter';
