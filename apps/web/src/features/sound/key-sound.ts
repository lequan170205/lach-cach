import {
  clipOf,
  type KeySize,
  type Movement,
  type Recording,
} from './recording';

/** The rate of the files, so that nothing has to be converted while playing. */
const RATE = 44_100;
/** A key that had to wait longer than this for its file stays silent. */
const TOO_LATE_MS = 1000;

const files = new Map<string, AudioBuffer>();
const loading = new Map<string, Promise<AudioBuffer>>();

/** Loads each file once. Works before the visitor has clicked anywhere. */
export function loadRecording({ slug }: Recording): Promise<AudioBuffer> {
  const known = loading.get(slug);
  if (known) return known;

  const file = fetch(`/sounds/${slug}.flac`)
    .then((response) => {
      if (!response.ok) throw new Error(`No recording of ${slug}`);
      return response.arrayBuffer();
    })
    .then((bytes) => new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes))
    .then((decoded) => {
      files.set(slug, decoded);
      return decoded;
    });
  loading.set(slug, file);
  // The next key tries again.
  file.catch(() => loading.delete(slug));
  return file;
}

export interface Key {
  size: KeySize;
  /** Decides which of the recorded presses it is. */
  take: number;
}

/** Plays recorded switches. Browsers allow that only after a click. */
export class KeySound {
  private readonly audio = new AudioContext({ sampleRate: RATE });
  private readonly output = this.audio.createDynamicsCompressor();
  private waiting: { askedAt: number; start: (delay: number) => void }[] = [];

  constructor() {
    // Ten fingers at once must not distort. One key alone passes unchanged.
    this.output.threshold.value = -6;
    this.output.connect(this.audio.destination);
  }

  press(recording: Recording, key: Key): void {
    this.play(recording, 'press', key);
  }

  release(recording: Recording, key: Key): void {
    this.play(recording, 'release', key);
  }

  close(): void {
    this.waiting = [];
    void this.audio.close();
  }

  private play(recording: Recording, movement: Movement, key: Key): void {
    this.waiting.push({
      askedAt: performance.now(),
      start: (delay) => {
        const source = this.audio.createBufferSource();
        source.buffer = files.get(recording.slug)!;
        source.connect(this.output);
        source.start(
          this.audio.currentTime + delay,
          ...clipOf(recording, movement, key.size, key.take),
        );
      },
    });
    if (files.has(recording.slug) && this.audio.state === 'running') {
      this.flush();
      return;
    }
    // Only for the first key: the file is on its way, or the browser is still
    // waiting for the finger to come up before it allows any sound.
    Promise.all([loadRecording(recording), this.audio.resume()]).then(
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
}
