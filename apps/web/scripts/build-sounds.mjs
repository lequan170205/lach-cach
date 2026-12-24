/**
 * Cuts recordings of real keyboards and of real switches into single key
 * presses, and measures what a switch and a case do to the sound:
 *
 *   node scripts/build-sounds.mjs [folder for the downloads]
 *
 * Needs git and ffmpeg. The results are committed, so this only runs again when
 * a recording is added. Who recorded what is in public/sounds/CREDITS.md, and
 * why it works like this in docs/adr/0013-real-products-and-sounds.md.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  agreedOn,
  byRecorder,
  centred,
  mostLikely,
  mostLikelyRings,
  sourcesOfDifference,
  thatRing,
  usual,
} from './calibration.mjs';

const RATE = 44_100;
/** How loud the loudest 30 ms of a press are, for every switch. */
const PRESS_DB = -23;
/** Louder than this and a clip would be distorted. */
const PEAK = 0.9;
/** The recordings do not say how much quieter a silent switch is. */
const SILENT_DB = -9;
/** Length of a filter, long enough for the lowest note of a case. */
const TAPS = 512;
/** Samples per spectrum. */
const FRAME = 4096;
/** What keeps its place between two clips of the same file. */
const GAP = seconds(0.02);

const downloads = process.argv[2] ?? mkdtempSync(join(tmpdir(), 'sounds-'));
const web = join(import.meta.dirname, '..');
/** What was measured in many recordings, see calibration.mjs. */
const measured = JSON.parse(
  readFileSync(join(import.meta.dirname, 'measured.json'), 'utf8'),
);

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
  // Both carry recordings that their authors gave away on freesound.org (CC0).
  tippytap: {
    repository: 'https://github.com/OS-KB/TippyTap',
    commit: '781fd64319a36bc7240c81502fceb3727b1db690',
  },
  patter: {
    repository: 'https://github.com/SupernovaIa/patter',
    commit: '62dc1457a4d37d6020ef7e6cca45b1ff15f586ca',
  },
  mechanify: {
    repository: 'https://github.com/abraraltaf92/mechanify',
    commit: '502e480431dd6bde12821eabfc38acd5b1d35491',
  },
};

/**
 * Complete keyboards: case, plate, foam, keycaps and the desk below them.
 * The numbers are milliseconds: a key goes down, comes up, the next one starts.
 */
const boards = {
  'rainy-75': () =>
    typing('815614', {
      letter: [
        [9690, 9772, 9812],
        [12012, 12087, 12163],
        [18213, 18306, 18436],
        [35207, 35288, 35418],
        [48067, 48153, 48241],
        [56679, 56778, 56908],
        [57807, 57910, 58040],
        [28704, 28814, 28881],
        [31731, 31832, 31921],
        [47639, 47728, 47858],
      ],
      space: [
        [30678, 30798, 30928],
        [29411, 29527, 29657],
        [19856, 19960, 20090],
      ],
    }),
  'ikki68-aurora': () =>
    typing('709460', {
      letter: [
        [4127, 4301, 4431],
        [4781, 4957, 5087],
        [5405, 5550, 5680],
        [6169, 6308, 6438],
        [6772, 6902, 7032],
        [7327, 7497, 7627],
        [7967, 8120, 8250],
        [8502, 8655, 8785],
        [9060, 9172, 9302],
        [9644, 9785, 9915],
      ],
      // Its way up has the same thud as its way down, only quieter.
      space: [
        [36977, 37074, 37180],
        [19299, 19394, 19530],
        [26180, 26270, 26340],
        [26879, 26961, 27036],
      ],
    }),
  // None of its keys is a space bar for certain, so one is borrowed below.
  whitefox: () => patter('whitefox', [1, 4, 7, 10, 13, 16, 19, 22, 25, 28]),
  'leobog-hi75': () =>
    onDesk(
      buttonSounds({ letter: ['hi75-medium', 6], space: ['hi75-space', 2] }),
    ),
};

/** Who recorded them, and whether there is foam in them. */
const recorders = {
  'rainy-75': { by: 'Techrul', foam: ['yes'] },
  'ikki68-aurora': { by: 'Reina0613', foam: ['yes'] },
  whitefox: { by: 'grcekh', foam: ['yes', 'no'] },
  'leobog-hi75': { by: 'joshwcomeau', foam: ['yes'] },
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
  'alpaca-v2': () => kbsim('alpaca'),
  'everglide-crystal-purple': () =>
    mechvibes('eg-crystal-purple', 'purple.ogg'),
  'gateron-pro-black': () => mechanify('Gateron Black'),
  'cherry-mx-clear': () => mechanify('Cherry MX Clear'),
  'kailh-box-jade': () => cutBefore('kailh-box-jade', 8),
  'cherry-mx-silent-red': () => cutBefore('cherry-mx-silent-red', 8),
  'kailh-box-silent-pink': () =>
    buttonSounds({
      letter: ['uhk-medium', 6],
      // The bar touches down twice, 8 ms apart, which sounds like two keys next
      // to another keyboard. So these begin where it reaches the bottom.
      space: ['uhk-space', 4, [0.0087, 0.0087, 0.0099, 0.011]],
    }),
};

/**
 * How loud the keyboard and the switch are in the mix, in dB, and how long
 * after the click of a clicky switch the key hits the bottom, in seconds.
 */
const MIX = { board: 0, switch: -5, bottom: 0 };
const mixes = {
  'cherry-mx-blue': { board: -3, switch: 0, bottom: 0.006 },
  'kailh-box-navy': { board: -3, switch: 0, bottom: 0.012 },
  // Dampers take the hard hit away, which is most of what a board adds.
  'kailh-box-silent-pink': { board: -6, switch: 0, bottom: 0 },
  'cherry-mx-silent-red': { board: -6, switch: 0, bottom: 0 },
  'kailh-box-jade': { board: -3, switch: 0, bottom: 0 },
};
const silent = new Set(['kailh-box-silent-pink', 'cherry-mx-silent-red']);
/** The click and the end of the way are two sounds, so they only seem to ring. */
const clicky = new Set(['cherry-mx-blue', 'kailh-box-navy', 'kailh-box-jade']);

/**
 * Nobody recorded the long keys of these. The first has them in another
 * series, the others are closest to a switch of the same maker or kind.
 */
const longKeysOf = {
  'cherry-mx-blue': 'cherrymx-blue-pbt',
  'cherry-mx-clear': 'cherry-mx-brown',
  'gateron-pro-black': 'gateron-ink-black-v2',
  'kailh-box-jade': 'kailh-box-navy',
  'cherry-mx-silent-red': 'kailh-box-silent-pink',
};

for (const [name, { repository, commit }] of Object.entries(sources)) {
  const folder = join(downloads, name);
  if (existsSync(folder)) continue;
  const git = (...args) => execFileSync('git', ['-C', folder, ...args]);
  mkdirSync(folder, { recursive: true });
  git('init', '--quiet');
  git('fetch', '--quiet', '--depth=1', repository, commit);
  git('checkout', '--quiet', 'FETCH_HEAD');
}

const recorded = mapValues(switches, (read, slug) =>
  clicky.has(slug) ? read() : calmed(read()),
);
const complete = mapValues(boards, (read, name) => calibrated(read(), name));
const heard = {
  ...mapValues(recorded, ({ press }) => spectrum(press.letter)),
  ...mapValues(complete, ({ press }) => spectrum(press.letter)),
};
const room = roomOfSwitches();
/** The switches as if all of them had been recorded in the same room. */
const neutral = mapValues(recorded, (sides, slug) =>
  filterAll(sides, minus(room.neutral, room[slug].from)),
);
for (const [slug, from] of Object.entries(longKeysOf)) {
  const lender = neutral[from] ?? packInNeutralRoom(from);
  const sizes = ['wide', 'space'].filter((size) => lender.press[size]);
  borrow(neutral[slug], lender, sizes);
}
// A real space bar in an aluminium case, with the tone of the other keyboard.
borrow(
  complete.whitefox,
  filterAll(complete['rainy-75'], minus(heard.whitefox, heard['rainy-75'])),
  ['space'],
);

mkdirSync(join(web, 'public/sounds'), { recursive: true });
const contents = createHash('sha256');
const lists = {
  switches: mapValues(neutral, (sides, slug) => {
    const { character } = room[slug];
    const { board, switch: own, bottom } = mixes[slug] ?? MIX;
    const quieter = silent.has(slug) ? SILENT_DB : 0;
    return save(slug, level(sides), {
      filter: character && filterFor(character, Object.values(complete)),
      mix: { board: board + quieter, switch: own + quieter, bottom },
    });
  }),
  boards: mapValues(complete, (sides, name) =>
    save(name, level(sides), {
      filter: filterFor(
        limit(minus(heard[name], room.neutral), 15),
        Object.values(recorded),
      ),
      abs: filterFor(limit(absKeycaps()), [sides]),
    }),
  ),
};
writeFileSync(
  join(web, 'src/features/sound/clips.json'),
  `${JSON.stringify({ version: contents.digest('hex').slice(0, 8), ...lists }, null, 2)}\n`,
);

/**
 * What is the sound of a switch, and what the sound of the place where it was
 * recorded? Switches from the same place differ only by themselves, so the
 * average of them stands for the place.
 */
function roomOfSwitches() {
  const linears = ['cream', 'blackink', 'redink', 'mxblack', 'turquoise'];
  const neutral = average(
    linears.map((name) => spectrum(kbsim(name).press.letter)),
  );
  const known = (character, slug) => ({
    from: minus(heard[slug], character),
    character,
  });
  const kbsimSwitch = (slug) =>
    known(limit(minus(heard[slug], neutral), 12, 0.8), slug);

  // Nothing else was recorded in the same place, so less of what they sound
  // like can be the switch. Other people's recordings tell how much.
  const elsewhere = (slug, by) =>
    known(
      limit(likelyCharacter(minus(heard[slug], neutral), slug, by), 12),
      slug,
    );

  // Mechvibes and kbsim both recorded a Cherry MX Black and a Brown.
  const mechvibesPlace = average(
    ['cherrymx-black-abs', 'cherrymx-brown-abs'].map(packSpectrum),
  );
  const cherry = average([heard['cherry-mx-black'], heard['cherry-mx-brown']]);
  const mechvibesSwitch = (slug) => {
    const place = minus(mechvibesPlace, minus(cherry, neutral));
    const character = minus(heard[slug], place);
    return known(
      limit(likelyCharacter(character, slug, 'mechvibes'), 12),
      slug,
    );
  };

  // These three were recorded in their own keyboards, in the same room.
  const aluminium = average([heard['leobog-reaper'], heard['nuphy-raspberry']]);
  return {
    neutral,
    ...Object.fromEntries(
      Object.keys(switches).map((slug) => [slug, kbsimSwitch(slug)]),
    ),
    'cherry-mx-red': mechvibesSwitch('cherry-mx-red'),
    'everglide-oreo': mechvibesSwitch('everglide-oreo'),
    'everglide-crystal-purple': mechvibesSwitch('everglide-crystal-purple'),
    'gateron-pro-black': elsewhere('gateron-pro-black', 'el_boss'),
    'cherry-mx-clear': elsewhere('cherry-mx-clear', 'humi74'),
    'leobog-reaper': { from: heard['leobog-reaper'], character: null },
    'nuphy-raspberry': known(
      limit(minus(heard['nuphy-raspberry'], heard['leobog-reaper']), 12, 0.5),
      'nuphy-raspberry',
    ),
    'kailh-box-jade': elsewhere('kailh-box-jade', 'el_boss'),
    'cherry-mx-silent-red': elsewhere('cherry-mx-silent-red', 'bonesawmgraw'),
    'kailh-box-silent-pink': known(
      limit(minus(heard['kailh-box-silent-pink'], aluminium)),
      'kailh-box-silent-pink',
    ),
  };
}

/** Mechvibes recorded three switches with PBT keycaps in the same place. */
function packInNeutralRoom(pack) {
  const place = average(
    ['cherrymx-black-pbt', 'cherrymx-brown-pbt'].map(packSpectrum),
  );
  const cherry = average([heard['cherry-mx-black'], heard['cherry-mx-brown']]);
  return filterAll(readPack(pack), minus(cherry, place));
}

/**
 * One microphone, one room and one desk are heard in a recording too. This
 * takes out what other people who recorded such keyboards do not hear.
 */
function calibrated(sides, name) {
  const { recordings } = measured;
  const { by, foam } = recorders[name];
  const own = spectrumInThirds(sides.press.letter);
  const others = byRecorder(
    recordings.filter((each) => each.model === name && each.by !== by),
  );
  const likely = mostLikely(
    [own, ...others.map(({ spectrum }) => spectrum)],
    average(foam.map((each) => usual(recordings, each))),
    sourcesOfDifference(recordings),
  );
  const heardLong = thatRing(recordings);
  const rings = mostLikelyRings(
    [
      ringsOf(sides.press.letter).map(Math.log2),
      ...byRecorder(
        heardLong.filter((each) => each.model === name && each.by !== by),
      ).map((each) => each.rings),
    ],
    average(foam.map((each) => usual(heardLong, each, 'rings'))),
    sourcesOfDifference(heardLong, 'rings'),
  );
  const wanted = rings.map((steps) => 2 ** steps);
  // Damping one range also makes it quieter, so the second time is for the rest.
  return [1, 2].reduce((before) => {
    const damped = ringingFor(before, wanted);
    const now = spectrumInThirds(damped.press.letter);
    return filterAll(damped, inBins(minus(likely, now)));
  }, sides);
}

/**
 * What rings in the recording of a switch is the keyboard that it was in. It
 * is heard together with another one here, so it never makes that ring longer.
 */
function calmed(sides) {
  const all = thatRing(measured.recordings);
  const own = ringsOf(sides.press.letter);
  const rings = mostLikelyRings(
    [own.map(Math.log2)],
    usual(all, 'yes', 'rings'),
    sourcesOfDifference(all, 'rings'),
  );
  return ringingFor(
    sides,
    own.map((ms, i) => Math.min(ms, 2 ** rings[i])),
    0,
  );
}

/** Milliseconds until each range is 15 dB quieter, for a usual clip. */
function ringsOf(clips) {
  const all = clips.map((clip) =>
    inRanges(clip).map((range) => timeToFade(range)),
  );
  return measured.ranges.map((_, i) => median(all.map((each) => each[i])));
}

/** Counted from the loudest moment, as in the measurements. */
function timeToFade(samples) {
  const span = seconds(0.003);
  const heard = new Float64Array(samples.length);
  let sum = 0;
  let loudest = 0;
  for (let i = 0; i < samples.length + span / 2; i += 1) {
    sum += (samples[i] ?? 0) ** 2 - (samples[i - span] ?? 0) ** 2;
    const middle = i - Math.floor(span / 2);
    if (middle < 0 || middle >= samples.length) continue;
    heard[middle] = sum;
    if (sum > heard[loudest]) loudest = middle;
  }
  const last = heard.findLastIndex((each) => each > heard[loudest] / 10 ** 1.5);
  return Math.max(1, ((last - loudest) / RATE) * 1000);
}

/**
 * A clip as four, one for each range of pitches that was measured. Together
 * they are exactly the clip again.
 */
function inRanges(clip) {
  const middles = measured.ranges.map(([from, to]) => Math.sqrt(from * to));
  const size = 2 ** Math.ceil(Math.log2(clip.length * 2));
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  re.set(clip);
  fourier(re, im);
  return middles.map((_, range) => {
    const share = (hertz) => {
      const next = middles.findIndex((middle) => middle > hertz);
      if (next <= 0) return Number(range === (next === 0 ? 0 : 3));
      const [low, high] = [middles[next - 1], middles[next]];
      const over = Math.log(hertz / low) / Math.log(high / low);
      if (range === next) return Math.sin((over * Math.PI) / 2) ** 2;
      return range === next - 1 ? Math.cos((over * Math.PI) / 2) ** 2 : 0;
    };
    const [real, imaginary] = [re, im].map((part) =>
      part.map(
        (each, i) => each * share((Math.min(i, size - i) * RATE) / size || 1),
      ),
    );
    // Backwards is the same with the imaginary part turned around.
    imaginary.forEach((each, i) => (imaginary[i] = -each));
    fourier(real, imaginary);
    return Float32Array.from(clip, (_, i) => real[i] / size);
  });
}

/**
 * Makes every range of a keyboard fade as fast as it should. More or less
 * damping is so many decibels in every millisecond after the hit, for all of
 * its keys alike.
 *
 * @param gentlest below 0, a range may also fade slower than it did
 */
function ringingFor(sides, wanted, gentlest = -0.5) {
  const letters = sides.press.letter.map((clip) => ({
    ranges: inRanges(clip),
    hit: hitOf(clip),
  }));
  const faster = wanted.map((ms, i) => {
    const isOver = (decibels) =>
      median(
        letters.map(({ ranges, hit }) =>
          timeToFade(fading(ranges[i], hit, decibels)),
        ),
      ) <= ms;
    if (isOver(gentlest)) return gentlest;
    // The more damping, the sooner it is over: halve the range where it is.
    let [least, most] = [gentlest, 3];
    for (let step = 0; step < 14; step += 1) {
      const middle = (least + most) / 2;
      if (isOver(middle)) most = middle;
      else least = middle;
    }
    // Rather a little too short than ringing until a second, later sound.
    return most;
  });
  return eachClip(sides, (clip) => {
    const hit = hitOf(clip);
    const ranges = inRanges(clip).map((range, i) =>
      fading(range, hit, faster[i]),
    );
    return trim(
      clip.map((_, i) => ranges.reduce((sum, range) => sum + range[i], 0)),
    );
  });
}

/** Never much louder than it was, because that would be noise. */
function fading(samples, hit, decibels) {
  return samples.map((each, i) => {
    const ms = Math.max(0, ((i - hit) / RATE) * 1000);
    return each * 10 ** (Math.min(6, -decibels * ms) / 20);
  });
}

/** The same for what sets a switch apart from others. */
function likelyCharacter(character, model, by) {
  const { recordings } = measured;
  const everything = average(byRecorder(recordings).map((x) => x.spectrum));
  const own = centred(inThirds(character));
  const others = byRecorder(
    recordings.filter((each) => each.model === model && each.by !== by),
  ).map(({ spectrum }) => minus(spectrum, everything));
  const likely = mostLikely(
    [own, ...others],
    own.map(() => 0),
    sourcesOfDifference(recordings),
  );
  return add(character, inBins(minus(likely, own)));
}

/** The keyboards above have PBT keycaps. Four switches were recorded in both. */
function absKeycaps() {
  return inBins(agreedOn(measured.changes.abs));
}

function packSpectrum(pack) {
  return spectrum(readPack(pack).press.letter);
}

function readPack(pack) {
  const folder = join(downloads, 'mechvibes/soundpacks/keyboard', pack);
  const { audio_file: file } = JSON.parse(
    readFileSync(join(folder, 'config.json'), 'utf8'),
  );
  return mechvibes(pack, file);
}

/** Presses of one recording, already cut: see recordings/README.md. */
function cutBefore(name, count) {
  const samples = decode(
    join(import.meta.dirname, 'recordings', `${name}.flac`),
  );
  const cut = (from) =>
    Array.from({ length: count }, (_, i) =>
      trim(
        samples.subarray(
          seconds(i * 0.6 + from),
          seconds(i * 0.6 + from + 0.3),
        ),
        0.035,
      ),
    );
  return { press: { letter: cut(0) }, release: { letter: cut(0.3) } };
}

/** Someone typing on a keyboard, with the times of the keys that stand alone. */
function typing(name, sizes) {
  const samples = decode(
    join(downloads, `tippytap/Recordings/freeaudio/${name}.mp3`),
    ['-af', 'highpass=f=50'],
  );
  const cut = (from, to) =>
    trim(
      samples.subarray(
        seconds(from / 1000 - 0.003),
        seconds(to / 1000 - 0.004),
      ),
      0.035,
    );
  return {
    press: mapValues(sizes, (all) => all.map(([down, up]) => cut(down, up))),
    release: mapValues(sizes, (all) =>
      all.map(([, up, next]) => cut(up, next)),
    ),
  };
}

/** One file per press, and a list of which release belongs to it. */
function patter(name, takes) {
  const folder = join(downloads, 'patter/Resources/Packs', name);
  const { takes: pairs } = JSON.parse(
    readFileSync(join(folder, 'pack.json'), 'utf8'),
  );
  const read = (side) =>
    takes.map((take) => trim(decode(join(folder, pairs[take][side]))));
  return { press: { letter: read('down') }, release: { letter: read('up') } };
}

/**
 * The Hi75 was recorded in a room without any echo, the other keyboards on a
 * desk. This gives it as much of a desk and a room as they have.
 */
function onDesk(sides) {
  const echo = new Float32Array(seconds(0.12));
  let random = 1;
  let smooth = 0;
  for (let i = seconds(0.002); i < echo.length; i += 1) {
    random = (random * 48271) % 2147483647; // The same on every run.
    smooth += 0.2 * (random / 1073741823.5 - 1 - smooth);
    echo[i] = smooth * Math.exp(-i / seconds(0.022));
  }
  const size = Math.sqrt(echo.reduce((sum, each) => sum + each * each, 0));
  const response = echo.map((each) => (each / size) * 0.3);
  response[0] = 1;
  return eachClip(sides, (clip) =>
    trim(convolve(clip, response, clip.length + response.length), 0.035),
  );
}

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
  const cut = (offset, length, isPress) =>
    Object.fromEntries(
      Object.entries(files).map(([size, [name, count, late = []]]) => {
        const file = join(
          downloads,
          'button-sounds/package/audio',
          `${name}.wav`,
        );
        const samples = decode(file);
        return [
          size,
          Array.from({ length: count }, (_, index) => {
            const skipped = isPress ? (late[index] ?? 0) : 0;
            const start = seconds(index + 1 + offset + skipped);
            return trim(samples.subarray(start, start + seconds(length)));
          }),
        ];
      }),
    );
  return { press: cut(0, 0.19, true), release: cut(0.2, 0.3, false) };
}

/** One file per press and per release. */
function mechanify(name) {
  const folder = join(downloads, 'mechanify/Resources/Profiles', name);
  const read = (side) =>
    readdirSync(join(folder, side))
      // The others are copies of these, played higher or lower.
      .filter((file) => /^[a-z]+-\d+\.wav$/.test(file))
      .sort()
      .slice(0, 8)
      .map((file) => trim(decode(join(folder, side, file))));
  return { press: { letter: read('down') }, release: { letter: read('up') } };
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
function trim(samples, fade = 0.015) {
  const start = Math.max(0, onset(samples) - seconds(0.001));
  const peak = peakOf(samples);
  let end = samples.length;
  while (end > start && Math.abs(samples[end - 1]) < peak * 0.004) end -= 1;

  const clip = samples.slice(start, end);
  const fadeIn = seconds(0.0005);
  const fadeOut = Math.min(seconds(fade), clip.length);
  for (let i = 0; i < fadeIn; i += 1) clip[i] *= i / fadeIn;
  for (let i = 0; i < fadeOut; i += 1) clip[clip.length - 1 - i] *= i / fadeOut;
  return clip;
}

/**
 * The recordings come from different rooms, so how loud they are says nothing
 * about the switches. All get the same level. What stays is how much quieter
 * the way up is, and a little of the difference from key to key.
 */
function level({ press, release }) {
  const middle = (group) => median(group.letter.map(loudness));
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
    press: adjust(press, pressDb, PRESS_DB),
    release: adjust(release, middle(release), PRESS_DB + upDb),
  };
}

/**
 * When the key lands, or is back at the top: the loudest moment, without the
 * low notes that follow. Some switches are heard on their way down before it.
 */
function hitOf(clip) {
  const span = seconds(0.002);
  const edges = clip.map((each, i) => (each - (clip[i - 1] ?? 0)) ** 2);
  let energy = 0;
  let most = 0;
  let hit = 0;
  edges.forEach((each, i) => {
    energy += each - (edges[i - span] ?? 0);
    if (energy > most) [most, hit] = [energy, i];
  });
  return Math.max(0, hit - span / 2);
}

/**
 * Writes one file, and returns where to find each clip in it, how long it is
 * and when its key lands, in seconds.
 */
function save(name, sides, { mix, ...filters }) {
  const spectra = { letters: thirdsOf(sides.press.letter, true) };
  const all = [];
  let position = GAP;
  const place = (clip) => {
    const start = position;
    all.push([start, clip]);
    position += clip.length + GAP;
    return [round(start / RATE), round(clip.length / RATE)];
  };
  const list = mapValues(sides, (group) =>
    mapValues(
      Object.fromEntries(Object.entries(group).filter(([, all]) => all.length)),
      (each) => each.map((clip) => [...place(clip), round(hitOf(clip) / RATE)]),
    ),
  );
  for (const [kind, taps] of Object.entries(filters)) {
    if (!taps) continue;
    spectra[kind] = thirdsOf([taps]);
    const peak = peakOf(taps) / PEAK;
    list[kind] = [...place(taps.map((each) => each / peak)), round(peak)];
  }
  const file = new Float32Array(position);
  for (const [start, clip] of all) file.set(clip, start);
  contents.update(name).update(file);
  encode(file, join(web, `public/sounds/${name}.flac`));
  return { ...list, ...(mix && { mix }), spectra };
}

function decode(file, effects = []) {
  const format = [...effects, '-ac', '1', '-ar', `${RATE}`, '-f', 'f32le', '-'];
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

/** Takes over long keys. They stay as loud as they were next to a letter. */
function borrow(sides, lender, sizes) {
  const usual = (group) => median(group.letter.map(loudness));
  for (const side of ['press', 'release']) {
    const gain = 10 ** ((usual(sides[side]) - usual(lender[side])) / 20);
    for (const size of sizes) {
      sides[side][size] = lender[side][size].map((clip) =>
        clip.map((each) => each * gain),
      );
    }
  }
}

function mapValues(object, change) {
  return Object.fromEntries(
    Object.entries(object).map(([key, value]) => [key, change(value, key)]),
  );
}

function eachClip(sides, change) {
  return mapValues(sides, (group) =>
    mapValues(group, (clips) => clips.map(change)),
  );
}

function filterAll(sides, decibels) {
  const taps = minimumPhase(limit(decibels, 15));
  return eachClip(sides, (clip) => trim(convolve(clip, taps, clip.length)));
}

/** A filter that changes the tone of these recordings, but not their level. */
function filterFor(decibels, recordings) {
  const taps = minimumPhase(decibels);
  const louder = median(
    recordings
      .flatMap(({ press }) => press.letter)
      .map(
        (clip) => loudness(convolve(clip, taps, clip.length)) - loudness(clip),
      ),
  );
  return taps.map((each) => each * 10 ** (-louder / 20));
}

/** The tone of a group of clips: decibels per frequency, a third octave wide. */
function spectrum(clips) {
  const bins = FRAME / 2 + 1;
  const power = new Float64Array(bins);
  for (const clip of clips) {
    const re = new Float64Array(FRAME);
    const im = new Float64Array(FRAME);
    re.set(clip.subarray(0, seconds(0.06)));
    fourier(re, im);
    const each = power.map((_, i) => re[i] ** 2 + im[i] ** 2);
    const sum = each.reduce((a, b) => a + b, 0);
    each.forEach((value, i) => (power[i] += value / sum / clips.length));
  }
  const total = [0];
  power.forEach((value, i) => total.push(total[i] + value));
  return power.map((_, i) => {
    const from = Math.floor(i / 2 ** (1 / 6));
    const to = Math.min(bins, Math.ceil(i * 2 ** (1 / 6)) + 1);
    return 10 * Math.log10((total[to] - total[from]) / (to - from) + 1e-12);
  });
}

/** The same as was measured in the other recordings: see measured.json. */
function spectrumInThirds(clips) {
  const all = clips.map((clip) => {
    const re = new Float64Array(FRAME);
    const im = new Float64Array(FRAME);
    re.set(clip.subarray(0, seconds(0.06)));
    fourier(re, im);
    return measured.thirds.map((hertz) => {
      const bin = (octaves) => (hertz * 2 ** octaves * FRAME) / RATE;
      let sum = 1e-15;
      for (let i = Math.ceil(bin(-1 / 6)); i < bin(1 / 6); i += 1) {
        sum += re[i] ** 2 + im[i] ** 2;
      }
      return 10 * Math.log10(sum);
    });
  });
  return centred(measured.thirds.map((_, i) => median(all.map((x) => x[i]))));
}

/** From decibels for each bin to decibels for each third of an octave. */
function inThirds(decibels) {
  return measured.thirds.map((hertz) => {
    const bin = (octaves) => Math.round((hertz * 2 ** octaves * FRAME) / RATE);
    const all = decibels.slice(bin(-1 / 6), bin(1 / 6) + 1);
    return all.reduce((sum, each) => sum + each, 0) / all.length;
  });
}

/** From decibels for each third of an octave to decibels for each bin. */
function inBins(thirds) {
  return new Float64Array(FRAME / 2 + 1).map((_, i) => {
    const place = 3 * Math.log2(Math.max(1, i) * (RATE / FRAME / 100));
    const at = clamp(place, 0, thirds.length - 1);
    const [low, share] = [Math.floor(at), at % 1];
    return thirds[low] * (1 - share) + (thirds[low + 1] ?? 0) * share;
  });
}

/**
 * How loud these clips, or what a filter does, are in each third of an octave,
 * in decibels. The page adds them up to play all keyboards equally loud.
 *
 * @param isHeard as loud as people hear each pitch (A-weighted)
 */
function thirdsOf(clips, isHeard = false) {
  const power = new Float64Array(FRAME / 2);
  for (const clip of clips) {
    const re = new Float64Array(FRAME);
    const im = new Float64Array(FRAME);
    re.set(clip.subarray(0, FRAME));
    fourier(re, im);
    power.forEach((_, i) => (power[i] += re[i] ** 2 + im[i] ** 2));
  }
  return Array.from({ length: 25 }, (_, third) => {
    const hertz = 50 * 2 ** (third / 3);
    const from = Math.round((hertz * 2 ** (-1 / 6) * FRAME) / RATE);
    const to = Math.max(
      from + 1,
      Math.round((hertz * 2 ** (1 / 6) * FRAME) / RATE),
    );
    const bins = power.subarray(from, to);
    const sum = bins.reduce((all, each) => all + each, 0) / clips.length;
    // A filter has one number for each pitch, however wide the band is.
    const level = isHeard ? sum : sum / bins.length;
    const decibels =
      10 * Math.log10(level + 1e-9) + (isHeard ? aWeight(hertz) : 0);
    return Math.round(decibels * 10) / 10;
  });
}

/** The standard curve of IEC 61672: people hear low notes as less loud. */
function aWeight(hertz) {
  const f = hertz ** 2;
  const part =
    (12_194 ** 2 * f ** 2) /
    ((f + 20.6 ** 2) *
      Math.sqrt((f + 107.7 ** 2) * (f + 737.9 ** 2)) *
      (f + 12_194 ** 2));
  return 20 * Math.log10(part) + 2;
}

function add(a, b) {
  return a.map((each, i) => each + b[i]);
}

function minus(a, b) {
  return a.map((each, i) => each - b[i]);
}

function average(all) {
  return all[0].map(
    (_, i) => all.reduce((sum, each) => sum + each[i], 0) / all.length,
  );
}

/** Only what can be heard, around 0 dB, and never more than `most`. */
function limit(decibels, most = 12, share = 1) {
  const bin = (hertz) => Math.round((hertz * FRAME) / RATE);
  const [low, high] = [bin(70), bin(14_000)];
  let sum = 0;
  let weights = 0;
  for (let i = low; i <= high; i += 1) {
    sum += decibels[i] / i; // Every octave counts the same.
    weights += 1 / i;
  }
  return decibels.map((_, i) => {
    const value = decibels[clamp(i, low, high)] - sum / weights;
    return most * Math.tanh((value * share) / most);
  });
}

/** The shortest filter with this tone. It does not delay the hit. */
function minimumPhase(decibels) {
  const re = new Float64Array(FRAME);
  const im = new Float64Array(FRAME);
  for (let i = 0; i < FRAME; i += 1) {
    re[i] = (decibels[Math.min(i, FRAME - i)] * Math.LN10) / 20;
  }
  fourier(re, im);
  for (let i = 0; i < FRAME; i += 1) {
    const folded = i === 0 || i === FRAME / 2 ? 1 : i < FRAME / 2 ? 2 : 0;
    re[i] *= folded / FRAME;
    im[i] = 0;
  }
  fourier(re, im);
  // Back again: the inverse is the same with the imaginary part turned around.
  for (let i = 0; i < FRAME; i += 1) {
    const size = Math.exp(re[i]) / FRAME;
    [re[i], im[i]] = [size * Math.cos(im[i]), -size * Math.sin(im[i])];
  }
  fourier(re, im);
  return Float32Array.from(re.subarray(0, TAPS), (each, i) => {
    const end = Math.max(0, (2 * i) / TAPS - 1);
    return each * Math.cos((end * Math.PI) / 2) ** 2;
  });
}

function convolve(samples, taps, length) {
  const result = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    let sum = 0;
    const last = Math.min(i, taps.length - 1);
    for (let k = Math.max(0, i - samples.length + 1); k <= last; k += 1) {
      sum += taps[k] * samples[i - k];
    }
    result[i] = sum;
  }
  return result;
}

/** The fast Fourier transform, in place. The length is a power of two. */
function fourier(re, im) {
  const { length } = re;
  for (let i = 1, j = 0; i < length; i += 1) {
    let bit = length >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= length; size *= 2) {
    const angle = (-2 * Math.PI) / size;
    for (let start = 0; start < length; start += size) {
      for (let k = 0; k < size / 2; k += 1) {
        const [cos, sin] = [Math.cos(angle * k), Math.sin(angle * k)];
        const [a, b] = [start + k, start + k + size / 2];
        const x = re[b] * cos - im[b] * sin;
        const y = re[b] * sin + im[b] * cos;
        [re[b], im[b]] = [re[a] - x, im[a] - y];
        re[a] += x;
        im[a] += y;
      }
    }
  }
}
