/** In shorter words, one other letter often makes another word. */
const SHORTEST_GUESS = 4;

/**
 * The search with every unknown word replaced by a known one that is a single
 * slip away: a letter too many, too few or wrong, or two that changed places.
 */
export function correctSpelling(text: string, known: Set<string>): string {
  const all = [...known];
  return text
    .toLowerCase()
    .split(/\s+/)
    .map((word) =>
      word.length < SHORTEST_GUESS || all.some((each) => each.startsWith(word))
        ? word
        : (all.find((each) => isOneSlipAway(word, each)) ?? word),
    )
    .join(' ');
}

function isOneSlipAway(typed: string, meant: string): boolean {
  let start = 0;
  while (start < typed.length && typed[start] === meant[start]) start += 1;
  const isRestEqual = (skippedTyped: number, skippedMeant: number) =>
    typed.slice(start + skippedTyped) === meant.slice(start + skippedMeant);

  const areSwapped =
    typed[start] === meant[start + 1] && typed[start + 1] === meant[start];
  return (
    isRestEqual(1, 0) ||
    isRestEqual(0, 1) ||
    isRestEqual(1, 1) ||
    (areSwapped && isRestEqual(2, 2))
  );
}
