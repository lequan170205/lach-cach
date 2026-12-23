import type { SpecsOf } from './build';

/**
 * How one key press sounds. Made up from the specs, not measured: heavier
 * springs hit harder, metal cases ring longer, gaskets take the edge off.
 */
export interface Voice {
  /** The note of the case when the key lands, in Hz. */
  body: number;
  bodySeconds: number;
  /** Centre of the short noise of plastic on plastic, in Hz. */
  tap: number;
  volume: number;
  /** The extra click before the key lands, 0 for none. */
  click: number;
  /** The softer bump of a tactile switch, 0 for none. */
  bump: number;
}

const cases = {
  aluminium: { body: 196, bodySeconds: 0.09, tap: 1900 },
  polycarbonate: { body: 165, bodySeconds: 0.07, tap: 1500 },
  abs: { body: 262, bodySeconds: 0.045, tap: 2600 },
};
const mounts = {
  gasket: { tone: 0.85, volume: 0.85 },
  top: { tone: 1, volume: 1 },
  tray: { tone: 1.2, volume: 1.1 },
};

export function voiceOf(
  kit: SpecsOf<'keyboard-kit'>,
  { feel, actuationGrams, silent }: SpecsOf<'switch'>,
): Voice {
  const { body, bodySeconds, tap } = cases[kit.caseMaterial];
  const mount = mounts[kit.mount];
  return {
    body: body * mount.tone,
    bodySeconds: silent ? bodySeconds / 2 : bodySeconds,
    tap: silent ? 600 : tap * mount.tone,
    volume: mount.volume * (actuationGrams / 50) * (silent ? 0.2 : 1),
    click: feel === 'clicky' && !silent ? 0.7 : 0,
    bump: feel === 'tactile' && !silent ? 0.35 : 0,
  };
}
