import { describe, expect, it } from 'vitest';
import { codeOf, lines, newAttempt, resultOf, type } from './typing';

const LINE = 'abcde fghi';
const typeAll = (values: [value: string, now: number][]) =>
  values.reduce(
    (attempt, [value, now]) => type(attempt, LINE, value, now),
    newAttempt,
  );

describe('typing', () => {
  it('starts the clock with the first letter', () => {
    const attempt = typeAll([
      ['a', 5_000],
      ...[...LINE.slice(1)].map(
        (_, i) => [LINE.slice(0, i + 2), 8_000] as [string, number],
      ),
    ]);
    // Two words of five characters in three seconds.
    expect(resultOf(attempt)).toEqual({ wordsPerMinute: 40, accuracy: 100 });
  });

  it('remembers mistakes that were corrected', () => {
    const attempt = typeAll([
      ['x', 0],
      ['', 100],
      ['a', 200],
      [LINE, 6_000],
    ]);
    expect(resultOf(attempt)?.accuracy).toBe(91);
  });

  it('has no result before the end, and none changes after it', () => {
    expect(resultOf(typeAll([['abc', 0]]))).toBeNull();
    const done = typeAll([[LINE, 0]]);
    expect(type(done, LINE, '', 100)).toBe(done);
  });

  it('knows the key of every character it asks for', () => {
    for (const character of lines.join('')) {
      expect(codeOf(character), character).not.toBeNull();
    }
  });
});
