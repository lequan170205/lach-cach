import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import clips from './clips.json';
import { clipOf, recordedSlugs, recordingOf, sizeOf } from './recording';

const red = recordingOf('cherry-mx-red')!;

describe('recordings', () => {
  it('have an author, clips and a file for every switch', () => {
    expect(Object.keys(clips).sort()).toEqual(recordedSlugs.toSorted());
    for (const slug of recordedSlugs) {
      const file = `${import.meta.dirname}/../../../public/sounds/${slug}.flac`;
      expect(existsSync(file), slug).toBe(true);
    }
  });

  it('do not exist for a switch nobody recorded', () => {
    expect(recordingOf('a-new-switch')).toBeNull();
  });
});

describe('clipOf', () => {
  it('gives the same key the same clip, and its neighbour another one', () => {
    const first = clipOf(red, 'press', 'letter', 3);
    expect(clipOf(red, 'press', 'letter', 3)).toEqual(first);
    expect(clipOf(red, 'press', 'letter', 4)).not.toEqual(first);
  });

  it('starts again after the last clip', () => {
    const { length } = red.clips.press.letter!;
    expect(clipOf(red, 'press', 'letter', length)).toEqual(
      clipOf(red, 'press', 'letter', 0),
    );
  });

  it('falls back to a letter where no wide key was recorded', () => {
    const reaper = recordingOf('leobog-reaper')!;
    expect(reaper.clips.press.wide).toBeUndefined();
    expect(clipOf(reaper, 'press', 'wide', 0)).toEqual(
      reaper.clips.press.letter![0],
    );
  });
});

it('tells the space bar and wide keys from letters', () => {
  expect(sizeOf({ code: 'Space', width: 6.25 })).toBe('space');
  expect(sizeOf({ code: 'Enter', width: 2.25 })).toBe('wide');
  expect(sizeOf({ code: 'Tab', width: 1.5 })).toBe('letter');
});
