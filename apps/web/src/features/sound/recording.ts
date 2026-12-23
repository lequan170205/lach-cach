import all from './clips.json';

/** Where a clip starts in its file and how long it is, both in seconds. */
export type Clip = readonly [start: number, length: number];
export type KeySize = 'letter' | 'wide' | 'space';
export type Movement = 'press' | 'release';

type Clips = Record<Movement, { [Size in KeySize]?: Clip[] }>;

interface Author {
  name: string;
  href: string;
  licence: string;
  /** Said on the page if switches with the same name may have changed since. */
  year?: number;
}

export interface Recording {
  slug: string;
  /** What was really in front of the microphone. */
  of: string;
  author: Author;
  clips: Clips;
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

/** Everyone whose recordings the shop plays. */
export const authors = [thomasLai, joshComeau, mechvibes];

/** By the address of the switch in the shop. See public/sounds/CREDITS.md. */
const sources: Record<string, [of: string, author: Author]> = {
  'cherry-mx-red': ['Cherry MX Red switches', mechvibes],
  'cherry-mx-brown': ['Cherry MX Brown switches', thomasLai],
  'cherry-mx-blue': ['Cherry MX Blue switches', thomasLai],
  'cherry-mx-black': ['Cherry MX Black switches', thomasLai],
  'gateron-ink-black-v2': ['Gateron Ink Black switches', thomasLai],
  'gateron-ink-red-v2': ['Gateron Ink Red switches', thomasLai],
  'novelkeys-cream': ['NovelKeys Cream switches', thomasLai],
  'drop-holy-panda-x': ['Holy Panda switches from before the X', thomasLai],
  'kailh-box-navy': ['Kailh BOX Navy switches', thomasLai],
  'zealpc-turquoise-tealios': ['Turquoise Tealios switches', thomasLai],
  'everglide-oreo': ['Everglide Oreo switches', mechvibes],
  'leobog-reaper': ['Reaper switches in a LEOBOG Hi75', joshComeau],
  'nuphy-raspberry': ['Raspberry switches in a NuPhy Halo75 V2', joshComeau],
  'kailh-box-silent-pink': ['Silent Pink switches in a UHK 60', joshComeau],
};

const clips = all as unknown as Record<string, Clips>;

export const recordedSlugs = Object.keys(sources);

/** @returns null for a switch that nobody has recorded for us yet. */
export function recordingOf(slug: string): Recording | null {
  const source = sources[slug];
  if (!source) return null;
  const [of, author] = source;
  return { slug, of, author, clips: clips[slug]! };
}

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
