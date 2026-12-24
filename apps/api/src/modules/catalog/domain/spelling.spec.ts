import { describe, expect, it } from 'vitest';
import { correctSpelling } from './spelling.js';

const known = new Set(['cherry', 'gateron', 'kailh', 'reaper', 'red', 'rose']);

describe('correctSpelling', () => {
  it.each([
    ['chery', 'cherry'],
    ['cherrry', 'cherry'],
    ['gatoron', 'gateron'],
    ['gaetron', 'gateron'],
    ['Kalih RED', 'kailh red'],
  ])('reads "%s" as "%s"', (typed, meant) => {
    expect(correctSpelling(typed, known)).toBe(meant);
  });

  it.each(['razer', 'rad', 'cher', 'cherry'])('leaves "%s" alone', (word) => {
    expect(correctSpelling(word, known)).toBe(word);
  });
});
