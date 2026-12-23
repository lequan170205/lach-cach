import type { ProductSpecs } from '@shop/contracts';
import { describe, expect, it } from 'vitest';
import { setupOf } from './setup';

type KitSpecs = Extract<ProductSpecs, { kind: 'keyboard-kit' }>;

const kit = (specs: Partial<KitSpecs> = {}, slug = 'some-kit') => ({
  slug,
  specs: {
    kind: 'keyboard-kit',
    layout: '75',
    mount: 'gasket',
    caseMaterial: 'aluminium',
    switchPins: 5,
    wireless: false,
    ...specs,
  } as KitSpecs,
});
const keycaps = (material: 'abs' | 'pbt') =>
  ({ kind: 'keycap-set', material }) as Extract<
    ProductSpecs,
    { kind: 'keycap-set' }
  >;

describe('setupOf', () => {
  it.each([
    [{ caseMaterial: 'aluminium', mount: 'gasket' }, 'rainy-75'],
    [{ caseMaterial: 'aluminium', mount: 'tray' }, 'whitefox'],
    [{ caseMaterial: 'aluminium', mount: 'top' }, 'whitefox'],
    [{ caseMaterial: 'abs', mount: 'gasket' }, 'ikki68-aurora'],
    [{ caseMaterial: 'polycarbonate', mount: 'tray' }, 'ikki68-aurora'],
  ] as const)('plays %o in a keyboard built like it', (specs, board) => {
    const setup = setupOf(kit(specs), 'cherry-mx-red')!;
    expect(setup.board.id).toBe(board);
    expect(setup.isKitItself).toBe(false);
  });

  it('knows a kit that was recorded itself, with the same switches', () => {
    const hi75 = kit({}, 'leobog-hi75');
    expect(setupOf(hi75, 'leobog-reaper')).toMatchObject({
      isKitItself: true,
      isComplete: true,
      pitch: 1,
    });
    expect(setupOf(hi75, 'cherry-mx-red')).toMatchObject({
      isKitItself: true,
      isComplete: false,
    });
  });

  it('sounds lower in a larger kit', () => {
    const pitchOf = (layout: KitSpecs['layout']) =>
      setupOf(kit({ layout }), 'cherry-mx-red')!.pitch;
    expect(pitchOf('75')).toBe(1);
    expect(pitchOf('tkl')).toBeLessThan(1);
    expect(pitchOf('60')).toBeGreaterThan(pitchOf('65'));
  });

  it('hears ABS keycaps, and takes PBT where there are none', () => {
    const of = (...caps: Parameters<typeof keycaps> | []) =>
      setupOf(kit(), 'cherry-mx-red', caps[0] && keycaps(caps[0]))!;
    expect(of('abs').hasAbsKeycaps).toBe(true);
    expect(of('pbt').hasAbsKeycaps).toBe(false);
    expect(of().id).toBe(of('pbt').id);
    expect(of('abs').id).not.toBe(of('pbt').id);
  });

  it('is silent with switches nobody recorded', () => {
    expect(setupOf(kit(), 'a-new-switch')).toBeNull();
  });
});
