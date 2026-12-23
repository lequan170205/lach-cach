/**
 * Cuts the recordings of real switches into one small file per switch:
 *
 *   node scripts/build-sounds.mjs [folder for the downloads]
 *
 * Needs git and ffmpeg. The results are committed, so this only runs again when
 * a switch is added. Who recorded what is in public/sounds/CREDITS.md.
 */
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const RATE = 44_100;
/** How loud the loudest 30 ms of a press are, for every switch. */
const PRESS_DB = -23;
/** Louder than this and a clip would be distorted. */
const PEAK = 0.9;
/** The recordings do not say how much quieter a silent switch is. */
const SILENT_DB = -9;
/** What keeps its place between two clips of the same file. */
const GAP = seconds(0.02);

const downloads = process.argv[2] ?? mkdtempSync(join(tmpdir(), 'sounds-'));
const web = join(import.meta.dirname, '..');

const sources = {
  kbsim: {
    repository: 'https://github.com/tplai/kbsim',
    commit: 'ba103f3b0afa9dab80447aa2e7e2ed80b6bd80e4',
  },
  'button-sounds': {
    repository: 'https://github.com/joshwcomeau/button-sounds',
    commit: '0bd72bd34e58ad6a7f2c1d4f2e42102b6bc62802',
  },
  mechvibes: {
    repository: 'https://github.com/hainguyents13/mechvibes',
    commit: '7074575c7af03f9ea644e8fee3cdbd564b453a0f',
  },
};

/** The key is the address of the switch in the shop. */
const switches = {
  'cherry-mx-red': () => mechvibes('cherrymx-red-abs', 'sound.ogg'),
  'cherry-mx-brown': () => kbsim('mxbrown'),
  'cherry-mx-blue': () => kbsim('mxblue'),
  'cherry-mx-black': () => kbsim('mxblack'),
  'gateron-ink-black-v2': () => kbsim('blackink'),
  'gateron-ink-red-v2': () => kbsim('redink'),
  'novelkeys-cream': () => kbsim('cream'),
  'drop-holy-panda-x': () => kbsim('holypanda'),
  'kailh-box-navy': () => kbsim('boxnavy'),
  'zealpc-turquoise-tealios': () => kbsim('turquoise'),
  'everglide-oreo': () => mechvibes('eg-oreo', 'oreo.ogg'),
  'leobog-reaper': () =>
    buttonSounds({ letter: ['hi75-medium', 6], space: ['hi75-space', 2] }),
  'nuphy-raspberry': () =>
    buttonSounds({
      letter: ['halo-hard', 6],
      wide: ['halo-shift', 2],
      space: ['halo-space', 2],
    }),
  'kailh-box-silent-pink': () =>
    buttonSounds({ letter: ['uhk-medium', 6], space: ['uhk-space', 2] }),
};
const silent = new Set(['kailh-box-silent-pink']);

for (const [name, { repository, commit }] of Object.entries(sources)) {
  const folder = join(downloads, name);
  if (existsSync(folder)) continue;
  const git = (...args) => execFileSync('git', ['-C', folder, ...args]);
  mkdirSync(folder, { recursive: true });
  git('init', '--quiet');
  git('fetch', '--quiet', '--depth=1', repository, commit);
  git('checkout', '--quiet', 'FETCH_HEAD');
}

mkdirSync(join(web, 'public/sounds'), { recursive: true });
const clips = {};
for (const [slug, read] of Object.entries(switches)) {
  const { file, ...times } = assemble(level(read(), silent.has(slug)));
  encode(file, join(web, `public/sounds/${slug}.flac`));
  clips[slug] = times;
}
writeFileSync(
  join(web, 'src/features/sound/clips.json'),
  `${JSON.stringify(clips, null, 2)}\n`,
);

/** One file per key and row, already cut. */
function kbsim(name) {
  const read = (path) => {
    const file = join(downloads, 'kbsim/src/assets/audio', name, `${path}.mp3`);
    return existsSync(file) ? [trim(decode(file))] : [];
  };
  return {
    press: {
      letter: [0, 1, 2, 3, 4].flatMap((row) => read(`press/GENERIC_R${row}`)),
      wide: [...read('press/ENTER'), ...read('press/BACKSPACE')],
      space: read('press/SPACE'),
    },
    release: {
      letter: read('release/GENERIC'),
      wide: [...read('release/ENTER'), ...read('release/BACKSPACE')],
      space: read('release/SPACE'),
    },
  };
}

/** One press every second, with its release 0.2 seconds later. */
function buttonSounds(files) {
  const cut = (offset, length) =>
    Object.fromEntries(
      Object.entries(files).map(([size, [name, count]]) => {
        const file = join(
          downloads,
          'button-sounds/package/audio',
          `${name}.wav`,
        );
        const samples = decode(file);
        return [
          size,
          Array.from({ length: count }, (_, index) => {
            const start = seconds(index + 1 + offset);
            return trim(samples.subarray(start, start + seconds(length)));
          }),
        ];
      }),
    );
  return { press: cut(0, 0.19), release: cut(0.2, 0.3) };
}

/** One long file with a list of when each key was pressed. */
function mechvibes(pack, fileName) {
  const folder = join(downloads, 'mechvibes/soundpacks/keyboard', pack);
  const { definitions } = JSON.parse(
    readFileSync(join(folder, 'config.json'), 'utf8'),
  );
  const samples = decode(join(folder, fileName));
  const starts = Object.values(definitions)
    .map(({ timing }) => timing[0][0])
    .sort((a, b) => a - b);

  const cut = (code) => {
    const [[start, middle], [, end]] = definitions[code].timing;
    // Its last sound goes on after the end that is on the list.
    const next = starts.find((each) => each > end) ?? Infinity;
    const part = samples.subarray(
      seconds(start / 1000),
      seconds(Math.min(end + 100, next - 5) / 1000),
    );
    const half = seconds((middle - start) / 1000);
    const release = half + onset(part.subarray(half));
    return [
      trim(part.subarray(0, release - seconds(0.003))),
      trim(part.subarray(release - seconds(0.002))),
    ];
  };
  const letters = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyJ', 'KeyK'].map(cut);
  const wide = ['Enter', 'Backspace'].map(cut);
  const space = ['Space'].map(cut);
  const side = (index) => ({
    letter: letters.map((pair) => pair[index]),
    wide: wide.map((pair) => pair[index]),
    space: space.map((pair) => pair[index]),
  });
  return { press: side(0), release: side(1) };
}

/** Where the sound begins, or every key would seem to lag. */
function onset(samples) {
  const peak = peakOf(samples);
  return samples.findIndex((each) => Math.abs(each) > peak * 0.1);
}

/** From just before the sound until it has died away. */
function trim(samples) {
  const start = Math.max(0, onset(samples) - seconds(0.001));
  const peak = peakOf(samples);
  let end = samples.length;
  while (end > start && Math.abs(samples[end - 1]) < peak * 0.004) end -= 1;

  const clip = samples.slice(start, end);
  const fadeIn = seconds(0.0005);
  const fadeOut = Math.min(seconds(0.015), clip.length);
  for (let i = 0; i < fadeIn; i += 1) clip[i] *= i / fadeIn;
  for (let i = 0; i < fadeOut; i += 1) clip[clip.length - 1 - i] *= i / fadeOut;
  return clip;
}

/**
 * The recordings come from different rooms, so how loud they are says nothing
 * about the switches. All get the same level. What stays is how much quieter
 * the way up is, and a little of the difference from key to key.
 */
function level({ press, release }, isSilent) {
  const middle = (group) => median(Object.values(group).flat().map(loudness));
  const target = PRESS_DB + (isSilent ? SILENT_DB : 0);
  const pressDb = middle(press);
  const upDb = clamp(middle(release) - pressDb, -12, -3);
  const adjust = (group, normal, wanted) =>
    Object.fromEntries(
      Object.entries(group).map(([size, all]) => [
        size,
        all.map((clip) => {
          const own = clamp((loudness(clip) - normal) * 0.4, -2.5, 2.5);
          const gain = Math.min(
            10 ** ((wanted + own - loudness(clip)) / 20),
            PEAK / peakOf(clip),
          );
          return clip.map((each) => each * gain);
        }),
      ]),
    );
  return {
    press: adjust(press, pressDb, target),
    release: adjust(release, middle(release), target + upDb),
  };
}

/** Everything in one file, and where to find each clip in it, in seconds. */
function assemble(sides) {
  const all = [];
  let position = GAP;
  const place = (clip) => {
    const start = position;
    all.push([start, clip]);
    position += clip.length + GAP;
    return [round(start / RATE), round(clip.length / RATE)];
  };
  const times = Object.fromEntries(
    Object.entries(sides).map(([side, group]) => [
      side,
      Object.fromEntries(
        Object.entries(group)
          .filter(([, each]) => each.length > 0)
          .map(([size, each]) => [size, each.map(place)]),
      ),
    ]),
  );
  const file = new Float32Array(position);
  for (const [start, clip] of all) file.set(clip, start);
  return { ...times, file };
}

function decode(file) {
  const format = ['-ac', '1', '-ar', `${RATE}`, '-f', 'f32le', '-'];
  const bytes = execFileSync('ffmpeg', ['-v', 'error', '-i', file, ...format], {
    maxBuffer: 2 ** 28,
  });
  return new Float32Array(new Uint8Array(bytes).buffer);
}

/** FLAC, because MP3 and AAC add a silence that browsers do not agree on. */
function encode(samples, file) {
  execFileSync(
    'ffmpeg',
    [
      ...['-v', 'error', '-y', '-f', 'f32le', '-ar', `${RATE}`, '-ac', '1'],
      ...['-i', '-', '-sample_fmt', 's16', '-compression_level', '12'],
      ...['-fflags', '+bitexact', '-map_metadata', '-1', file],
    ],
    { input: Buffer.from(samples.buffer) },
  );
}

function loudness(clip) {
  const span = seconds(0.03);
  let energy = 0;
  let most = 0;
  clip.forEach((each, i) => {
    energy += each * each - (clip[i - span] ?? 0) ** 2;
    most = Math.max(most, energy);
  });
  return 10 * Math.log10(most / span);
}

function peakOf(samples) {
  return samples.reduce((max, each) => Math.max(max, Math.abs(each)), 0);
}

function median(values) {
  return values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round(value) {
  return Number(value.toFixed(5));
}

function seconds(value) {
  return Math.round(value * RATE);
}
