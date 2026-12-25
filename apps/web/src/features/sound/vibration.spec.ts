import { MOUNTS, PLATES, type Mount } from '@shop/contracts';
import { describe, expect, it } from 'vitest';
import {
  changeBetween,
  lossOf,
  pitches,
  pitchOf,
  type Sheet,
} from './vibration';

const usual: Sheet = {
  ...{ plate: 'aluminium', mount: 'gasket', caseMaterial: 'aluminium' },
  ...{ width: 318, depth: 140 },
};
/** Average change between two pitches, in decibels. */
function change(own: Partial<Sheet>, from: number, to: number, base = usual) {
  const all = changeBetween({ ...base, ...own }, base).filter(
    (_, i) => pitches[i]! >= from && pitches[i]! <= to,
  );
  return all.reduce((sum, each) => sum + each, 0) / all.length;
}

describe('a sheet of plate, circuit board and switches', () => {
  it('sounds higher the stiffer and lighter its plate is', () => {
    const order = PLATES.toSorted((a, b) => pitchOf(b) - pitchOf(a));
    expect(order[0]).toBe('steel');
    // Brass is stiffer than FR4, but so much heavier that it hardly matters.
    expect(Math.abs(pitchOf('brass') / pitchOf('fr4') - 1)).toBeLessThan(0.15);
    // The circuit board is most of the stiffness next to a plastic plate.
    expect(pitchOf('pp')).toBeGreaterThan(0.7);
  });

  it('is quieter with a heavy plate', () => {
    expect(change({ plate: 'brass' }, 500, 8000)).toBeLessThan(-1.5);
    expect(change({ plate: 'steel' }, 500, 8000)).toBeLessThan(-1);
  });

  it('has less of the highs with a soft plate', () => {
    for (const plate of ['polycarbonate', 'pom', 'pp'] as const) {
      expect(change({ plate }, 6000, 8000)).toBeLessThan(
        change({ plate }, 200, 4000) - 1.5,
      );
    }
  });

  it('rings longer if the plate is of metal', () => {
    const loss = (plate: Sheet['plate']) => lossOf({ ...usual, plate }, 3400);
    expect(loss('steel')).toBeLessThan(loss('fr4'));
    expect(loss('fr4')).toBeLessThan(loss('pp'));
  });
});

describe('the mount', () => {
  const mids = (mount: Mount) => change({ mount }, 1000, 4000);

  it('lets more into the case the firmer it is', () => {
    expect(mids('top')).toBeGreaterThan(2);
    expect(mids('isolated-top')).toBeLessThan(mids('top'));
    expect(Math.abs(mids('o-ring'))).toBeLessThan(1);
    expect(Math.abs(mids('pcb-gasket'))).toBeLessThan(1);
  });

  it('lets the plate bounce as a whole on springs', () => {
    expect(change({ mount: 'leaf-spring' }, 125, 200)).toBeGreaterThan(3);
    expect(change({ mount: 'top' }, 300, 500)).toBeLessThan(0);
  });

  it('never changes more than keyboards differ in recordings', () => {
    // Two different keyboards are 2 to 5 dB apart in most thirds of an octave.
    for (const caseMaterial of ['aluminium', 'polycarbonate', 'abs'] as const) {
      for (const mount of MOUNTS) {
        const base = { ...usual, caseMaterial };
        const all = changeBetween({ ...base, mount }, base);
        const middle = all.reduce((sum, each) => sum + each, 0) / all.length;
        const spread = Math.sqrt(
          all.reduce((sum, each) => sum + (each - middle) ** 2, 0) / all.length,
        );
        expect(spread, `${mount} in ${caseMaterial}`).toBeLessThan(3.5);
      }
    }
  });
});
