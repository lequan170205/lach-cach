import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import clips from './clips.json';
import {
  boardRecording,
  clipOf,
  recordedBoards,
  recordedSwitches,
  sizeOf,
  switchRecording,
  urlOf,
} from './recording';

const red = switchRecording('cherry-mx-red');

const fileOf = (id: string) =>
  `${import.meta.dirname}/../../../public/sounds/${id}.flac`;

describe('recordings', () => {
  it('have an author, clips and a file for every switch', () => {
    expect(Object.keys(clips.switches).sort()).toEqual(
      recordedSwitches.toSorted(),
    );
    for (const slug of recordedSwitches) {
      expect(existsSync(fileOf(slug)), slug).toBe(true);
    }
  });

  it('have an author, clips and a file for every keyboard', () => {
    expect(Object.keys(clips.boards).sort()).toEqual(recordedBoards.toSorted());
    for (const id of recordedBoards) {
      expect(existsSync(fileOf(id)), id).toBe(true);
      expect(boardRecording(id).filter).toHaveLength(3);
    }
  });

  it('have a space bar for every keyboard', () => {
    for (const id of recordedBoards) {
      const { press, release } = boardRecording(id).clips;
      expect(press.space?.length, id).toBeGreaterThan(1);
      expect(release.space?.length, id).toBeGreaterThan(1);
    }
  });

  it('get a new address when they are cut again', () => {
    expect(urlOf(red)).toBe(`/sounds/cherry-mx-red.flac?v=${clips.version}`);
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
    const reaper = switchRecording('leobog-reaper');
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
