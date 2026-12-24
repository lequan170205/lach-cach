import { layoutOf, type Key } from '@/features/model/layouts';
import { formatCount } from '@/shared/format';
import {
  inText,
  layoutLabels,
  mountLabels,
  profileLabels,
} from '@/features/catalog/labels';
import {
  missingFrom,
  switchesNeeded,
  type Bill,
  type Build,
  type Option,
} from './build';
import { listOf } from './describe';
import { factsOf } from './kit-facts';

/** One thing that whoever builds keyboards looks at before ordering. */
export interface Check {
  id: 'pins' | 'count' | 'keys' | 'lights' | 'mount' | 'stabilisers';
  /** `look`: nothing is wrong, but the customer has to know. */
  state: 'fine' | 'look';
  title: string;
  detail: string;
}

type Kit = Option<'keyboard-kit'>;

/** Keys this long need a holder on both sides, or they would tilt. */
const LONG_KEY = 2;

export function longKeysOf({ slug, specs }: Pick<Kit, 'slug' | 'specs'>) {
  const long = layoutOf(slug, specs.layout).keys.filter(
    ({ width, height = 1 }) => Math.max(width, height) >= LONG_KEY,
  );
  return {
    space: long.filter(({ code }) => code === 'Space').length,
    others: long.filter(({ code }) => code !== 'Space').length,
  };
}

/** The keycaps that not every set has, for example "1.75u right Shift". */
export function unusualKeysOf({ slug, specs }: Pick<Kit, 'slug' | 'specs'>) {
  const { keys } = layoutOf(slug, specs.layout);
  const space = keys.find(({ code }) => code === 'Space')!;
  const shift = keys.find(({ code }) => code === 'ShiftRight')!;
  const isRightOfSpace = (key: Key) =>
    key.y === space.y && key.x > space.x && !/^(Arrow|Numpad)/.test(key.code);
  const right = keys.filter(isRightOfSpace);
  return [
    `${space.width}u space bar`,
    `${shift.width}u right Shift`,
    `${formatCount(right.length, 'key')} of ${right[0]!.width}u right of the space bar`,
  ];
}

/** Only says what is known: a kit without facts gets fewer checks. */
export function checksOf(build: Build, bill: Bill | null): Check[] {
  const { kit, switches, keycaps, own } = build;
  if (!kit) return [];
  const facts = factsOf(kit.slug);
  const needed = switchesNeeded(kit);
  const checks: Check[] = [];

  if (switches) {
    checks.push({
      id: 'pins',
      state: 'fine',
      title: 'The switches fit the sockets',
      detail: `They have ${switches.specs.pins} pins. The kit takes ${
        kit.specs.switchPins === 5 ? '3 and 5' : 'only 3'
      }, and they go in without soldering.`,
    });
    const bought = (bill?.lines.switch?.boxes ?? []).reduce(
      (sum, { variant, quantity }) => sum + variant.packSize * quantity,
      0,
    );
    const spare = bought - needed;
    checks.push({
      id: 'count',
      state: spare < 2 ? 'look' : 'fine',
      title: `One switch for each of the ${needed} keys`,
      detail:
        spare < 2
          ? `Only ${spare} to spare. A pin bends easily, so take care when you put them in.`
          : `You get ${bought}, so ${spare} are spare in case a pin bends.`,
    });
  } else if (own.includes('switch')) {
    checks.push({
      id: 'pins',
      state: 'look',
      title: `Have ${needed} switches ready`,
      detail: `They have to be MX-style with ${
        kit.specs.switchPins === 5 ? '3 or 5' : '3'
      } pins. Low-profile and magnetic switches do not fit.`,
    });
  }

  if (keycaps) {
    checks.push({
      id: 'keys',
      state: 'fine',
      title: 'A keycap for every key',
      detail: `The set covers ${layoutLabels[kit.specs.layout]} boards. This one needs a ${listOf(unusualKeysOf(kit))}.`,
    });
  } else if (own.includes('keycap-set')) {
    checks.push({
      id: 'keys',
      state: 'look',
      title: 'Check three sizes in your keycap set',
      detail: `This kit needs a ${listOf(unusualKeysOf(kit))}.`,
    });
  }

  if (facts.leds === 'south' && keycaps?.specs.profile === 'cherry') {
    checks.push({
      id: 'lights',
      state: 'fine',
      title: `${profileLabels.cherry} profile keycaps do not touch the switches`,
      detail:
        'On some boards they do, where the light sits above the switch. On this kit it sits below.',
    });
  }

  const { mount } = build.tuning;
  if (mount) {
    const [usual, wanted] = [kit.specs.mount, mount].map((each) =>
      inText(mountLabels[each]),
    );
    checks.push({
      id: 'mount',
      state: 'look',
      title: `You chose the ${wanted}`,
      detail: `The parts for it are in the box, but the kit comes with the ${usual}. ${
        build.assembly
          ? 'Write it into the note when you order, and we build it that way.'
          : 'Change it before you put any switches in.'
      }`,
    });
  }

  const { others } = longKeysOf(kit);
  const count = `the space bar and ${formatCount(others, 'other long key')}`;
  checks.push(
    facts.stabilisers === 'included'
      ? {
          id: 'stabilisers',
          state: 'fine',
          title: 'Stabilisers are included',
          detail: `They keep ${count} level.`,
        }
      : {
          id: 'stabilisers',
          state: 'look',
          title: 'Look for the stabilisers first',
          detail: `They keep ${count} level. ${
            facts.stabilisers === 'not promised'
              ? 'The maker adds them as a gift and does not promise them.'
              : 'We could not confirm that this kit comes with them.'
          } Look into the box before you put any switches in.`,
        },
  );
  return checks;
}

/** What is left to choose, or to look at. */
export const isReady = (build: Build): boolean =>
  build.kit !== null && missingFrom(build).length === 0;
