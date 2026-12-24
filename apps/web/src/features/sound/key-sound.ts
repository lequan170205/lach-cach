import {
  clipOf,
  urlOf,
  type Filter,
  type KeySize,
  type Movement,
  type Recording,
} from './recording';
import type { Setup } from './setup';
import { bands, type Tone } from './tone';

/** The rate of the files, so that nothing has to be converted while playing. */
const RATE = 44_100;
/** A key that had to wait longer than this for its files stays silent. */
const TOO_LATE_MS = 1000;
/** No one hits a key twice in the same way: decibels up or down. */
const UNEVEN_DB = 1.5;
/** Where nobody recorded a large key, a letter played lower takes its place. */
const lower: Record<KeySize, number> = { letter: 1, wide: 0.94, space: 0.88 };
/** Without grease, the wire of a long key ticks right after the key lands. */
const RATTLE = { after: 0.011, decibels: -7, pitch: 1.7 };
/** More than anyone compares at a time. */
const MOST_MIXERS = 24;

const files = new Map<string, AudioBuffer>();
const loading = new Map<string, Promise<AudioBuffer>>();

/** Loads each file once. Works before the visitor has clicked anywhere. */
function loadFile(recording: Recording): Promise<AudioBuffer> {
  const { id } = recording;
  const known = loading.get(id);
  if (known) return known;

  const file = fetch(urlOf(recording))
    .then((response) => {
      if (!response.ok) throw new Error(`No recording of ${id}`);
      return response.arrayBuffer();
    })
    .then((bytes) => new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes))
    .then((decoded) => {
      files.set(id, decoded);
      return decoded;
    });
  loading.set(id, file);
  // The next key tries again.
  file.catch(() => loading.delete(id));
  return file;
}

export const loadSetup = ({ board, switches }: Setup) =>
  Promise.all([loadFile(board), loadFile(switches)]);

export interface Key {
  size: KeySize;
  /** Decides which of the recorded presses it is. */
  take: number;
  /** From the function row (0) down to the space bar (5). */
  row: number;
  /** From -1 on the left of the keyboard to 1 on the right. */
  side: number;
}

/** Where the two recordings of a setup go in. They come out mixed. */
interface Mixer {
  board: AudioNode;
  switches: AudioNode;
  close(): void;
}

/** One clip, on its way to one input of a mixer. */
interface Strike {
  movement: Movement;
  key: Key;
  pitch: number;
  uneven: number;
}

/**
 * Plays a recorded keyboard with recorded switches in it. Browsers allow that
 * only after a click.
 */
export class KeySound {
  private readonly audio = new AudioContext({ sampleRate: RATE });
  private readonly output: AudioNode;
  private readonly mixers = new Map<string, Mixer>();
  private waiting: { askedAt: number; start: (delay: number) => void }[] = [];

  constructor() {
    // Ten fingers at once must not distort. One key alone passes unchanged.
    const limiter = new DynamicsCompressorNode(this.audio, {
      threshold: -3,
      knee: 0,
      ratio: 20,
      attack: 0.001,
      release: 0.05,
    });
    this.output = new GainNode(this.audio, { gain: 0.7 });
    this.output.connect(limiter).connect(this.audio.destination);
  }

  press(setup: Setup, key: Key): void {
    this.play(setup, 'press', key);
  }

  release(setup: Setup, key: Key): void {
    this.play(setup, 'release', key);
  }

  close(): void {
    this.waiting = [];
    void this.audio.close();
  }

  private play(setup: Setup, movement: Movement, key: Key): void {
    this.waiting.push({
      askedAt: performance.now(),
      start: (delay) => this.start(setup, movement, key, delay),
    });
    const { board, switches } = setup;
    const isLoaded = files.has(board.id) && files.has(switches.id);
    if (isLoaded && this.audio.state === 'running') {
      this.flush();
      return;
    }
    // Only for the first key: the files are on their way, or the browser is
    // still waiting for the finger to come up before it allows any sound.
    Promise.all([loadSetup(setup), this.audio.resume()]).then(
      () => this.flush(),
      () => (this.waiting = []),
    );
  }

  /** Keeps the time between keys that had to wait together. */
  private flush(): void {
    const now = performance.now();
    const keys = this.waiting.filter(
      ({ askedAt }) => now - askedAt < TOO_LATE_MS,
    );
    this.waiting = [];
    for (const { start, askedAt } of keys) {
      start((askedAt - keys[0]!.askedAt) / 1000);
    }
  }

  private start(
    setup: Setup,
    movement: Movement,
    key: Key,
    delay: number,
  ): void {
    const { board, switches, isComplete, pitches, hasDryStabilisers } = setup;
    const mixer = this.mixerOf(setup);
    const now = this.audio.currentTime + delay;
    const uneven = (Math.random() * 2 - 1) * UNEVEN_DB;
    const strike = { movement, key, pitch: pitches[key.row]!, uneven };

    const { mix } = switches;
    // The keyboard and the switch are one key, so both are heard to land at the
    // same time. Only a click comes before that.
    const click = isComplete ? 0 : timeToLand(switches, strike);
    const bottom = movement === 'press' && !isComplete ? mix.bottom : 0;
    const afterClick = Math.max(0, bottom - click);
    const landing =
      now + Math.max(timeToLand(board, strike), click + afterClick);

    if (hasDryStabilisers && key.size !== 'letter') {
      const rattle = { ...strike, pitch: strike.pitch * RATTLE.pitch };
      const { after, decibels } = RATTLE;
      const late = landing + after;
      this.playClip(switches, rattle, mixer.switches, late, decibels);
    }
    if (isComplete) {
      this.playClip(board, strike, mixer.board, landing, 0);
      return;
    }
    const clicked = landing - afterClick;
    this.playClip(board, strike, mixer.board, landing, mix.board);
    this.playClip(switches, strike, mixer.switches, clicked, mix.switch);
  }

  private playClip(
    recording: Recording,
    strike: Strike,
    into: AudioNode,
    landing: number,
    decibels: number,
  ): void {
    const { side } = strike.key;
    const { start, length, speed } = clipFor(recording, strike);
    const source = new AudioBufferSourceNode(this.audio, {
      buffer: files.get(recording.id)!,
      playbackRate: speed,
    });
    source
      .connect(
        new GainNode(this.audio, {
          gain: 10 ** ((decibels + strike.uneven) / 20),
        }),
      )
      .connect(new StereoPannerNode(this.audio, { pan: side * 0.3 }))
      .connect(into);
    source.start(
      Math.max(0, landing - timeToLand(recording, strike)),
      start,
      length,
    );
  }

  /**
   * The switch changes the sound of the keyboard, and the keyboard that of the
   * switch. Keycaps, plate, foam and the rest change both.
   */
  private mixerOf(setup: Setup): Mixer {
    const { id, board, switches, isComplete, hasAbsKeycaps, tone } = setup;
    const known = this.mixers.get(id);
    if (known) return known;

    const own = this.toned(tone);
    const out = hasAbsKeycaps ? this.filter(board, board.abs, own) : own;
    const mixer: Mixer = {
      board:
        switches.filter && !isComplete
          ? this.filter(switches, switches.filter, out)
          : out,
      switches: this.filter(board, board.filter, out),
      close: () => own.disconnect(),
    };
    if (this.mixers.size >= MOST_MIXERS) {
      const [oldest, old] = this.mixers.entries().next().value!;
      old.close();
      this.mixers.delete(oldest);
    }
    this.mixers.set(id, mixer);
    return mixer;
  }

  /** One filter for each band that is not flat, one after the other. */
  private toned(tone: Tone): AudioNode {
    const first = new GainNode(this.audio, { gain: quieterFor(tone) });
    const last = tone.reduce<AudioNode>((from, gain, i) => {
      if (gain === 0) return from;
      const { type, hz, q } = bands[i]!;
      return from.connect(
        new BiquadFilterNode(this.audio, { type, frequency: hz, Q: q, gain }),
      );
    }, first);
    last.connect(this.output);
    return first;
  }

  private filter(
    recording: Recording,
    taken: Filter,
    into: AudioNode,
  ): AudioNode {
    const [, , gain] = taken;
    const taps = samplesOf(files.get(recording.id)!, taken);
    const buffer = this.audio.createBuffer(1, taps.length, RATE);
    buffer.copyToChannel(
      taps.map((each) => each * gain),
      0,
    );
    const filter = new ConvolverNode(this.audio, {
      buffer,
      disableNormalization: true,
    });
    filter.connect(into);
    return filter;
  }
}

function clipFor(
  recording: Recording,
  { movement, key: { size, take }, pitch }: Strike,
) {
  const [start, length, hit] = clipOf(recording, movement, size, take);
  const isRecorded = recording.clips[movement][size] !== undefined;
  const speed = pitch * (isRecorded ? 1 : lower[size]);
  return { start, length, hit, speed };
}

/** Seconds from the start of a clip until its key lands. */
function timeToLand(recording: Recording, strike: Strike): number {
  const { hit, speed } = clipFor(recording, strike);
  return hit / speed;
}

/** So that a build with more of everything is fuller, and not only louder. */
const quieterFor = (tone: Tone): number => {
  const wide = tone.slice(1, 6);
  const mean = wide.reduce((sum, db) => sum + db, 0) / wide.length;
  return 10 ** ((-mean * 0.6) / 20);
};

function samplesOf(file: AudioBuffer, [start, length]: Filter) {
  const first = Math.round(start * RATE);
  return file.getChannelData(0).slice(first, first + Math.round(length * RATE));
}
