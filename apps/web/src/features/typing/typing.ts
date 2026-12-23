/** Short enough for a phone, with all kinds of keys in them. */
export const lines = [
  'Good keyboards make long days shorter.',
  'Pack my box with five dozen liquor jugs.',
  'Every key has a sound of its own.',
  'Quick fingers, quiet office, happy team.',
  'The space bar gets more work than you think.',
];

export interface Attempt {
  typed: string;
  startedAt: number | null;
  finishedAt: number | null;
  /** Everything that was typed, also what was corrected later. */
  strokes: number;
  mistakes: number;
}

export const newAttempt: Attempt = {
  typed: '',
  startedAt: null,
  finishedAt: null,
  strokes: 0,
  mistakes: 0,
};

/** @param now in milliseconds. The clock starts with the first letter. */
export function type(
  attempt: Attempt,
  line: string,
  value: string,
  now: number,
): Attempt {
  if (attempt.finishedAt !== null) return attempt;
  const typed = value.slice(0, line.length);
  let { strokes, mistakes } = attempt;
  for (let i = attempt.typed.length; i < typed.length; i += 1) {
    strokes += 1;
    if (typed[i] !== line[i]) mistakes += 1;
  }
  return {
    typed,
    strokes,
    mistakes,
    startedAt: attempt.startedAt ?? (typed ? now : null),
    finishedAt: typed.length === line.length ? now : null,
  };
}

/** A word is five characters, as in every typing test. */
export function resultOf({
  typed,
  startedAt,
  finishedAt,
  strokes,
  mistakes,
}: Attempt): { wordsPerMinute: number; accuracy: number } | null {
  if (startedAt === null || finishedAt === null) return null;
  const minutes = Math.max(finishedAt - startedAt, 1) / 60_000;
  return {
    wordsPerMinute: Math.round(typed.length / 5 / minutes),
    accuracy: Math.round((1 - mistakes / strokes) * 100),
  };
}

const punctuation: Record<string, string> = {
  ' ': 'Space',
  '.': 'Period',
  ',': 'Comma',
  '-': 'Minus',
  "'": 'Quote',
  '’': 'Quote',
};

/** The key a character comes from, for phones, which do not say. */
export function codeOf(character: string): string | null {
  if (/^[a-z]$/i.test(character)) return `Key${character.toUpperCase()}`;
  if (/^\d$/.test(character)) return `Digit${character}`;
  return punctuation[character] ?? null;
}
