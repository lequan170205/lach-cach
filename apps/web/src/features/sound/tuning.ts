import { MOUNTS, PLATES, type Mount, type Plate } from '@shop/contracts';

/**
 * What can be different about a keyboard with the same parts. The shop sells
 * none of it but the lubing, so it is only for listening.
 */
export interface Tuning {
  /** Another one than in the box of the kit. */
  plate?: Plate | undefined;
  /** Another one that the kit has everything for. */
  mount?: Mount | undefined;
  foam: 'all' | 'case' | 'none';
  /** Strips of tape on the back of the circuit board. */
  tape: boolean;
  lubed: boolean;
  stabilisers: 'lubed' | 'dry';
  desk: 'mat' | 'bare';
}

/** As a kit comes, on a desk mat. */
export const stock: Tuning = {
  foam: 'all',
  tape: false,
  lubed: false,
  stabilisers: 'lubed',
  desk: 'mat',
};

/** The words in the address, without those for what a kit has anyway. */
const words = {
  'case-foam': { foam: 'case' },
  'no-foam': { foam: 'none' },
  tape: { tape: true },
  lubed: { lubed: true },
  'dry-stabs': { stabilisers: 'dry' },
  'bare-desk': { desk: 'bare' },
} as const satisfies Record<string, Partial<Tuning>>;

const isPlate = (word: string): word is Plate =>
  (PLATES as readonly string[]).includes(word);

const isMount = (word: string): word is Mount =>
  (MOUNTS as readonly string[]).includes(word);

/** Ignores what it does not know: the address may be from anywhere. */
export function readTuning(text: string | null | undefined): Tuning {
  const tuning = { ...stock };
  for (const word of (text ?? '').split('.').slice(0, 12)) {
    if (isPlate(word)) tuning.plate = word;
    else if (isMount(word)) tuning.mount = word;
    else if (Object.hasOwn(words, word)) {
      Object.assign(tuning, words[word as keyof typeof words]);
    }
  }
  return tuning;
}

/** @returns undefined if everything is as it comes. */
export function writeTuning(tuning: Tuning): string | undefined {
  const written = Object.entries(words)
    .filter(([, change]) =>
      Object.entries(change).every(
        ([detail, value]) => tuning[detail as keyof Tuning] === value,
      ),
    )
    .map(([word]) => word);
  return (
    [tuning.plate, tuning.mount, ...written].filter(Boolean).join('.') ||
    undefined
  );
}
