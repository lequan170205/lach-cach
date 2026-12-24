/**
 * What many recordings say about a keyboard, instead of only the one that is
 * played.
 *
 * A recording is a keyboard, and also a microphone, a room and a desk. How much
 * is which can be measured where different people recorded the same model. So
 * what sets one recording apart is only kept as far as other people would hear
 * it too, and the rest is taken from the average of such keyboards. The
 * measurements are in measured.json, and what follows from them is in
 * docs/adr/0018-calibrated-with-recordings.md.
 */

/** Of the thirds of an octave that every recording has: 160 Hz to 8 kHz. */
export const USED = Array.from({ length: 18 }, (_, i) => i + 2);

const mean = (numbers) =>
  numbers.reduce((sum, each) => sum + each, 0) / numbers.length;
const variance = (numbers) => {
  const middle = mean(numbers);
  return (
    numbers.reduce((sum, each) => sum + (each - middle) ** 2, 0) /
    (numbers.length - 1)
  );
};
const byThird = (spectra, reduce) =>
  spectra[0].map((_, i) => reduce(spectra.map((each) => each[i])));

/** How loud a recording is says nothing, so all are compared around 0 dB. */
export function centred(spectrum) {
  const middle = mean(USED.map((i) => spectrum[i]));
  return spectrum.map((each) => each - middle);
}

/** Decibels between two spectra. */
export const distance = (a, b) =>
  Math.sqrt(mean(USED.map((i) => (centred(a)[i] - centred(b)[i]) ** 2)));

/** How long a recording rings, so that twice as long is always one step. */
const steps = (rings) => rings.map((ms) => Math.log2(Math.max(1, ms)));

/**
 * One spectrum for each person who recorded a model, however often, and how
 * long it rings: in steps, each of them twice as long as the one before.
 */
export function byRecorder(recordings) {
  const groups = Map.groupBy(
    recordings,
    ({ model, by, link }) => `${model ?? link} ${by}`,
  );
  return [...groups.values()].map((group) => ({
    ...group[0],
    spectrum: byThird(
      group.map(({ spectrum }) => centred(spectrum)),
      mean,
    ),
    rings: byThird(
      group.map(({ rings }) => steps(rings)),
      mean,
    ),
  }));
}

/** The recordings in which it can be heard how long every range rings. */
export const thatRing = (recordings) =>
  recordings.filter(({ rings }) => !rings.includes(null));

/**
 * How much of what differs between recordings is the place where they were
 * made, and how much is the keyboard, for every third of an octave.
 *
 * @param of 'spectrum', or 'rings' for how long every range rings
 */
export function sourcesOfDifference(recordings, of = 'spectrum') {
  const all = byRecorder(recordings);
  const models = [
    ...Map.groupBy(
      all.filter(({ model }) => model),
      ({ model }) => model,
    ).values(),
  ].filter((group) => group.length > 1);
  const place = byThird(
    models.map((group) =>
      byThird(
        group.map((each) => each[of]),
        variance,
      ),
    ),
    mean,
  );
  const everything = byThird(
    all.map((each) => each[of]),
    variance,
  );
  const keyboard = everything.map((each, i) =>
    Math.max(each - place[i], each * 0.05),
  );
  return { place, keyboard };
}

/** The average of keyboards that have foam in them, or that have none. */
export const usual = (recordings, foam, of = 'spectrum') =>
  byThird(
    byRecorder(recordings.filter((each) => each.foam === foam)).map(
      (each) => each[of],
    ),
    mean,
  );

/**
 * What a keyboard most likely sounds like, wherever it is heard: the more
 * people recorded it, the more of the difference from the average is its own.
 *
 * @param spectra of this model, one for each person who recorded it
 */
export const mostLikely = (spectra, average, sources) =>
  likely(spectra.map(centred), average, sources);

/** The same for how long it rings, in the steps of `byRecorder`. */
export const mostLikelyRings = (rings, average, sources) =>
  likely(rings, average, sources);

function likely(recordings, average, { place, keyboard }) {
  const own = byThird(recordings, mean);
  return own.map((each, i) => {
    const kept =
      (recordings.length * keyboard[i]) /
      (recordings.length * keyboard[i] + place[i]);
    return average[i] + kept * (each - average[i]);
  });
}

/**
 * The same change measured on several pairs. What they do not agree about is
 * chance, and is left out.
 */
export function agreedOn(changes) {
  return byThird(changes, (numbers) => {
    const middle = mean(numbers);
    const chance = variance(numbers) / numbers.length;
    return middle === 0 ? 0 : middle * Math.max(0, 1 - chance / middle ** 2);
  });
}
