import type { BoardRecording, SwitchRecording } from './recording';
import { responseAt, type ToneFilter } from './tone';

/** In the middle of all builds, in decibels. */
const USUAL = 41;
/** How much quieter a build with silent switches may stay. */
const SILENT = -9;
/**
 * What seems better is often only louder. So most of the difference in
 * loudness is taken away, and enough stays to hear that, for example, a case
 * without foam is louder.
 */
const KEPT = 0.2;

/** The middle of each third of an octave, as in `spectra`. */
const thirds = Array.from({ length: 25 }, (_, i) => 50 * 2 ** (i / 3));
/** What rings is narrower than that, so it is looked for in between too. */
const within = [-0.13, -0.065, 0, 0.065, 0.13].map((octaves) => 2 ** octaves);

interface Mix {
  board: BoardRecording;
  switches: SwitchRecording;
  isComplete: boolean;
  hasAbsKeycaps: boolean;
  filters: ToneFilter[];
}

/** How loud people hear a letter key of this build, in decibels. */
export function loudnessOf(build: Mix): number {
  const { board, switches, isComplete, hasAbsKeycaps, filters } = build;
  const { mix, spectra } = switches;
  const power = (decibels: number) => 10 ** (decibels / 10);

  const sum = thirds.reduce((all, hz, i) => {
    const own = board.spectra.letters[i]!;
    const both = isComplete
      ? power(own)
      : power(own + (spectra.filter?.[i] ?? 0) + mix.board) +
        power(spectra.letters[i]! + board.spectra.filter![i]! + mix.switch);
    const abs = hasAbsKeycaps ? board.spectra.abs![i]! : 0;
    const changed = within.reduce(
      (total, by) => total + power(responseAt(filters, hz * by)),
      0,
    );
    return all + (both * power(abs) * changed) / within.length;
  }, 0);
  return 10 * Math.log10(sum);
}

/** How much louder to play a build, in decibels. */
export function gainFor(build: Mix, isSilent: boolean): number {
  const wanted = USUAL + (isSilent ? SILENT : 0);
  return (1 - KEPT) * (wanted - loudnessOf(build));
}
