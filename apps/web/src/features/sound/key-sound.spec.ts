import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { options } from '@/features/builder/catalogue.fixture';
import { KeySound, loadSetup } from './key-sound';
import {
  clipOf,
  recordedSwitches,
  type KeySize,
  type Movement,
} from './recording';
import { setupOf } from './setup';

/** What was started: when, from where in its file, and how fast. */
let started: { when: number; from: number; speed: number }[] = [];

class FakeNode {
  constructor(
    _context?: unknown,
    readonly options: { playbackRate?: number } = {},
  ) {}
  connect = (to: unknown) => to;
  disconnect = () => {};
  start(when: number, from: number) {
    started.push({ when, from, speed: this.options.playbackRate! });
  }
}

class FakeContext {
  currentTime = 5;
  state = 'running';
  destination = new FakeNode();
  resume = () => Promise.resolve();
  close = () => Promise.resolve();
  createBuffer = () => ({ copyToChannel: () => {} });
  decodeAudioData = () =>
    Promise.resolve({ getChannelData: () => new Float32Array(0) });
}

beforeEach(() => {
  started = [];
  for (const node of [
    ...['GainNode', 'BiquadFilterNode', 'ConvolverNode', 'StereoPannerNode'],
    ...['DynamicsCompressorNode', 'AudioBufferSourceNode'],
  ]) {
    vi.stubGlobal(node, FakeNode);
  }
  vi.stubGlobal('AudioContext', FakeContext);
  vi.stubGlobal('OfflineAudioContext', FakeContext);
  vi.stubGlobal('fetch', () =>
    Promise.resolve({ ok: true, arrayBuffer: () => new ArrayBuffer(0) }),
  );
});
afterEach(() => vi.unstubAllGlobals());

const partOf = <Kind extends 'keyboard-kit' | 'switch'>(
  kind: Kind,
  slug: string,
) => options[kind].find((each) => each.slug === slug)!;

/** One kit for each keyboard that was recorded. */
const kits = [
  ...['rainy-75', 'aula-f75', 'kbdfans-holy60'],
  ...['kbdfans-tofu60-redux', 'leobog-hi75'],
];
const soldSwitches = recordedSwitches.filter((slug) =>
  options.switch.some((each) => each.slug === slug),
);

it.each(kits)(
  'lands once in %s, whatever the switch and the key',
  async (slug) => {
    const kit = partOf('keyboard-kit', slug);
    for (const switches of soldSwitches.map((each) => partOf('switch', each))) {
      const setup = setupOf({ kit, switches });
      if (setup.isComplete) continue;
      await loadSetup(setup);

      for (const movement of ['press', 'release'] satisfies Movement[]) {
        for (const size of ['letter', 'wide', 'space'] satisfies KeySize[]) {
          for (const take of [0, 1, 2, 3]) {
            const [board, own] = play(setup, movement, size, take);
            const clip = `${switches.slug}, ${movement}, ${size} ${take}`;
            // A click comes before the bottom, and by no more than this.
            const click = movement === 'press' ? setup.switches.mix.bottom : 0;

            expect(board! - own!, clip).toBeGreaterThan(-0.0001);
            expect(board! - own!, clip).toBeLessThan(click + 0.0001);
            expect(Math.min(...started.map(({ when }) => when))).toBeCloseTo(5);
          }
        }
      }
    }
  },
);

/** @returns when the keyboard and when the switch are heard to land. */
function play(
  setup: ReturnType<typeof setupOf>,
  movement: Movement,
  size: KeySize,
  take: number,
): number[] {
  started = [];
  new KeySound()[movement](setup, { size, take, row: 3, side: 0 });
  return [setup.board, setup.switches].map((recording, i) => {
    const [from, , hit] = clipOf(recording, movement, size, take);
    expect(started[i]!.from).toBe(from);
    return started[i]!.when + hit / started[i]!.speed;
  });
}
