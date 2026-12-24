import { describe, expect, it } from 'vitest';
import { OWN, settle, type Picks } from './build';
import { options } from './catalogue.fixture';
import { stepsFor, toolsFor } from './guide';

const build = (picks: Picks) => settle(options, picks);
const text = (picks: Picks) => JSON.stringify(stepsFor(build(picks)));

describe('stepsFor', () => {
  it('counts the switches of this kit', () => {
    const steps = stepsFor(
      build({ 'keyboard-kit': 'Q1MAX-BLACK', switch: 'RASPBERRY-36' }),
    );
    expect(steps.map(({ title }) => title)).toContain('Put in 81 switches');
  });

  it('describes the pins of these switches', () => {
    const kit = { 'keyboard-kit': 'NEO65-NAVY' };
    expect(text({ ...kit, switch: 'NKCREAM-35' })).toContain('three plastic');
    expect(text({ ...kit, switch: 'MXRED-45' })).toContain('one plastic');
    expect(text({ ...kit, switch: OWN })).not.toContain('plastic');
  });

  it('changes the mount before anything is in the kit', () => {
    const titles = (tuning?: string) =>
      stepsFor(
        build({ 'keyboard-kit': 'NEO65-NAVY', switch: OWN, tuning }),
      ).map(({ title }) => title);
    const usual = titles();
    expect(titles('o-ring')).toEqual(
      usual.toSpliced(1, 0, 'Change to the O-ring mount'),
    );
  });

  it('pairs only what is wireless', () => {
    expect(text({ 'keyboard-kit': 'Q1MAX-BLACK' })).toContain('Bluetooth');
    expect(text({ 'keyboard-kit': 'TOFU60-BLACK' })).not.toContain('Bluetooth');
  });

  it('asks for a screwdriver unless the stabilisers are in the kit', () => {
    const tools = (kit: string) =>
      toolsFor(build({ 'keyboard-kit': kit })).join();
    expect(tools('Q1MAX-BLACK')).not.toContain('screwdriver');
    expect(tools('NEO65-NAVY')).toContain('screwdriver');
  });
});
