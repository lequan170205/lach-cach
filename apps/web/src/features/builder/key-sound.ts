import type { Voice } from './voice';

/** Plays key presses. Create it in a click, or the browser keeps it silent. */
export class KeySound {
  private readonly noise: AudioBuffer;
  private readonly output: AudioNode;

  constructor(private readonly audio = new AudioContext()) {
    this.noise = audio.createBuffer(1, audio.sampleRate / 5, audio.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    // Ten fingers at once must not distort.
    const compressor = audio.createDynamicsCompressor();
    const headroom = audio.createGain();
    headroom.gain.value = 0.7;
    compressor.connect(headroom).connect(audio.destination);
    this.output = compressor;
  }

  /** @param width of the key in units. Wide keys sound lower. */
  press(voice: Voice, width: number): void {
    // No two presses are quite alike.
    const vary = 0.94 + Math.random() * 0.12;
    const tone = vary * (width >= 2 ? 0.8 : 1);
    const now = this.audio.currentTime;
    const landing = now + 0.012;

    if (voice.click > 0) {
      this.burst(now, 5200 * vary, 6, 0.006, voice.click);
    }
    if (voice.bump > 0) this.burst(now, 1100 * vary, 2, 0.01, voice.bump);
    this.burst(landing, voice.tap * tone, 1.2, 0.022, voice.volume);
    this.thud(landing, voice.body * tone, voice.bodySeconds, voice.volume);
  }

  release(voice: Voice): void {
    this.burst(
      this.audio.currentTime,
      voice.tap * 1.35,
      1.5,
      0.012,
      voice.volume * 0.35,
    );
  }

  close(): void {
    void this.audio.close();
  }

  /** Filtered noise that dies away within `seconds`. */
  private burst(
    at: number,
    frequency: number,
    sharpness: number,
    seconds: number,
    volume: number,
  ): void {
    const source = this.audio.createBufferSource();
    source.buffer = this.noise;
    const filter = this.audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = sharpness;
    source.connect(filter).connect(this.fadeOut(at, seconds, volume));
    source.start(at, Math.random() * 0.1);
    source.stop(at + seconds * 4);
  }

  private thud(
    at: number,
    frequency: number,
    seconds: number,
    volume: number,
  ): void {
    const source = this.audio.createOscillator();
    source.type = 'triangle';
    source.frequency.setValueAtTime(frequency * 1.6, at);
    source.frequency.exponentialRampToValueAtTime(frequency, at + 0.015);
    source.connect(this.fadeOut(at, seconds, volume * 0.55));
    source.start(at);
    source.stop(at + seconds * 4);
  }

  private fadeOut(at: number, seconds: number, volume: number): AudioNode {
    const gain = this.audio.createGain();
    gain.gain.setValueAtTime(0, this.audio.currentTime);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.setTargetAtTime(0, at + 0.001, seconds / 3);
    gain.connect(this.output);
    return gain;
  }
}
