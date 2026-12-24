import { LAYOUTS, type Layout, type Stock } from '@shop/contracts';
import { layoutLabels } from '@/features/catalog/labels';
import { formatVnd } from '@/shared/format';
import { toQuery } from '@/shared/search-params';
import { toOklch } from '@/shared/colour';
import {
  misfitOf,
  purchaseOf,
  switchesNeeded,
  type Option,
  type Options,
  type Picks,
} from './build';

/** What somebody can answer without knowing anything about keyboards. */
export interface Needs {
  size?: Layout;
  /** Who else hears it. */
  room?: 'shared' | 'own';
  feel?: 'smooth' | 'bump' | 'click';
  look?: 'light' | 'dark' | 'colourful';
  budgetVnd?: number;
}

export interface Recommendation {
  picks: Picks;
  totalVnd: number;
  /** Why this one, in the order of the questions. */
  reasons: string[];
}

export interface Advice {
  recommendations: Recommendation[];
  /** Nothing costs that little, so these are the cheapest ones that fit. */
  isOverBudget: boolean;
}

type Kit = Option<'keyboard-kit'>;
type Switches = Option<'switch'>;
type Keycaps = Option<'keycap-set'>;

const feels = { smooth: 'linear', bump: 'tactile', click: 'clicky' } as const;

interface Candidate {
  kit: Kit;
  switches: Switches;
  keycaps: Keycaps;
  totalVnd: number;
  score: number;
}

/** From a real choice to nearly the same keyboard: how two must differ. */
const differences: ((a: Candidate, b: Candidate) => boolean)[] = [
  (a, b) =>
    a.kit.slug !== b.kit.slug &&
    a.keycaps.slug !== b.keycaps.slug &&
    a.switches.slug !== b.switches.slug,
  (a, b) => a.kit.slug !== b.kit.slug && a.switches.slug !== b.switches.slug,
  (a, b) => a.kit.slug !== b.kit.slug,
  (a, b) =>
    a.keycaps.slug !== b.keycaps.slug || a.switches.slug !== b.switches.slug,
];

/**
 * Tries every combination that can be ordered today. There are more than a
 * hundred thousand and it runs again with every answer, so nothing is sorted,
 * and only the winners get their reasons.
 */
export function recommend(
  options: Options,
  stock: Stock,
  needs: Needs,
  count = 3,
): Advice {
  const found = candidatesFor(options, stock, needs);
  const { budgetVnd = Infinity } = needs;
  const affordable = found.filter(({ totalVnd }) => totalVnd <= budgetVnd);
  const isOverBudget = affordable.length === 0 && found.length > 0;
  const isBetter = isOverBudget
    ? (a: Candidate, b: Candidate) => a.totalVnd < b.totalVnd
    : (a: Candidate, b: Candidate) =>
        a.score > b.score || (a.score === b.score && a.totalVnd < b.totalVnd);

  const chosen: Candidate[] = [];
  for (const isDifferent of differences) {
    while (chosen.length < count) {
      let best: Candidate | undefined;
      for (const each of isOverBudget ? found : affordable) {
        if (best && !isBetter(each, best)) continue;
        if (chosen.every((other) => isDifferent(each, other))) best = each;
      }
      if (!best) break;
      chosen.push(best);
    }
  }
  return {
    recommendations: chosen.map(({ kit, switches, keycaps, totalVnd }) => ({
      picks: {
        ...{ 'keyboard-kit': kit.id, switch: switches.id },
        'keycap-set': keycaps.id,
      },
      totalVnd,
      reasons: reasonsFor(kit, switches, needs, totalVnd),
    })),
    isOverBudget,
  };
}

function candidatesFor(
  options: Options,
  stock: Stock,
  needs: Needs,
): Candidate[] {
  const suitable = options.switch.filter((each) => suits(each, needs));
  // Kits with as many keys take the same boxes for the same money.
  const known = new Map<number, { switches: Switches; totalVnd: number }[]>();
  const switchesFor = (kit: Kit) => {
    const needed = switchesNeeded(kit);
    const bought =
      known.get(needed) ??
      suitable.flatMap((switches) => {
        const { totalVnd, isAvailable } = purchaseOf(switches, kit, stock);
        return isAvailable ? [{ switches, totalVnd }] : [];
      });
    known.set(needed, bought);
    return bought.filter(
      ({ switches }) => !misfitOf(kit.specs, switches.specs),
    );
  };
  const inStock = (option: Kit | Keycaps) => (stock[option.id] ?? 0) > 0;
  const keycapSets = options['keycap-set'].filter(inStock);

  return options['keyboard-kit']
    .filter(
      (kit) => inStock(kit) && (!needs.size || kit.specs.layout === needs.size),
    )
    .flatMap((kit) => {
      const quality =
        (kit.specs.caseMaterial === 'aluminium' ? 0.35 : 0) +
        (kit.specs.wireless ? 0.15 : 0);
      const fitting = switchesFor(kit);
      return keycapSets
        .filter((keycaps) => !misfitOf(kit.specs, keycaps.specs))
        .flatMap((keycaps) => {
          const match = matchOf(kit, keycaps, needs.look);
          const withoutSwitches = priceOf(kit) + priceOf(keycaps);
          return fitting.map((each) => {
            const totalVnd = withoutSwitches + each.totalVnd;
            return {
              ...{ kit, keycaps, switches: each.switches, totalVnd },
              score:
                match +
                quality +
                valueOf(totalVnd, needs.budgetVnd) +
                worthOf(each.switches, each.totalVnd, kit, needs),
            };
          });
        });
    });
}

const priceOf = ({ boxes }: Kit | Keycaps) => boxes[0]!.priceVnd;

/**
 * Whether these switches are worth their money in this kit. The cheapest ones
 * would be a waste of an expensive kit, and the other way round.
 */
function worthOf(
  { specs }: Switches,
  switchesVnd: number,
  kit: Kit,
  { room }: Needs,
): number {
  const share = switchesVnd / priceOf(kit);
  const balance = -0.3 * Math.abs(Math.log2(share / 0.22));
  // Dampers cost extra, and take away what others like to hear.
  if (specs.silent) return balance + (room === 'shared' ? 1.5 : -0.3);
  return balance;
}

const suits = ({ specs }: Switches, { feel, room }: Needs) =>
  (!feel || specs.feel === feels[feel]) &&
  // Whoever asks for clicks gets them, even in an office.
  (room !== 'shared' || feel === 'click' || specs.feel !== 'clicky');

/** Most of the money that somebody wants to spend, but not all of it. */
function valueOf(totalVnd: number, budgetVnd?: number): number {
  if (!budgetVnd) return 1 - Math.min(totalVnd / 12_000_000, 1);
  return 1 - Math.abs(0.85 - totalVnd / budgetVnd);
}

/** How well the colours go together, and with what was asked for. */
function matchOf(kit: Kit, keycaps: Keycaps, look: Needs['look']): number {
  const board = toOklch(kit.appearance.base);
  const { base, detail, accent } = keycaps.appearance;
  const caps = [base, detail, accent].map(toOklch);
  // The case should come back somewhere on the keys.
  const distance = Math.min(...caps.map((each) => distanceOf(board, each)));
  let match = 1 - Math.min(distance / 0.35, 1);

  const [letters, , highlight] = caps;
  const chroma = Math.max(board.chroma, highlight!.chroma);
  if (look === 'light') {
    match += 2 * (letters!.lightness - 0.8) + (board.lightness - 0.6);
  } else if (look === 'dark') {
    match += 1.5 * (0.7 - letters!.lightness) + (0.5 - board.lightness);
  } else if (look === 'colourful') {
    match += 4 * chroma + 3 * board.chroma;
  }
  return match;
}

function distanceOf(
  a: ReturnType<typeof toOklch>,
  b: ReturnType<typeof toOklch>,
): number {
  const turn = ((a.hue - b.hue) * Math.PI) / 180;
  const across =
    a.chroma ** 2 + b.chroma ** 2 - 2 * a.chroma * b.chroma * Math.cos(turn);
  return Math.hypot(a.lightness - b.lightness, Math.sqrt(Math.max(across, 0)));
}

function reasonsFor(
  kit: Kit,
  { specs, productName }: Switches,
  needs: Needs,
  totalVnd: number,
): string[] {
  const reasons: string[] = [];
  if (needs.size) {
    reasons.push(
      `${layoutLabels[kit.specs.layout]}, with ${switchesNeeded(kit)} keys`,
    );
  }
  if (needs.room === 'shared') {
    reasons.push(
      specs.silent
        ? `${productName} is dampened, so others hardly hear it`
        : `${productName} has no click, but is not silent`,
    );
  }
  if (needs.feel) {
    reasons.push(
      {
        linear: `Smooth all the way down, with ${specs.actuationGrams} g to press`,
        tactile: `A bump you can feel, with ${specs.actuationGrams} g to press`,
        clicky: `A click on every press, with ${specs.actuationGrams} g to press`,
      }[specs.feel],
    );
  }
  if (needs.budgetVnd && totalVnd <= needs.budgetVnd) {
    reasons.push(`${formatVnd(needs.budgetVnd - totalVnd)} under your budget`);
  }
  return reasons;
}

// ---- The answers are in the address, like a build is.

export const findHref = ({ budgetVnd, ...needs }: Needs): string =>
  `/find${toQuery({ ...needs, budget: budgetVnd })}`;

const oneOf = <Value extends string>(
  value: string | null,
  values: readonly Value[],
): Value | undefined => values.find((each) => each === value);

export const BUDGETS = [3_000_000, 4_000_000, 6_000_000, 9_000_000];

export const readNeeds = (read: (name: string) => string | null): Needs => ({
  size: oneOf(read('size'), LAYOUTS),
  room: oneOf(read('room'), ['shared', 'own']),
  feel: oneOf(read('feel'), ['smooth', 'bump', 'click']),
  look: oneOf(read('look'), ['light', 'dark', 'colourful']),
  budgetVnd: BUDGETS.find((each) => String(each) === read('budget')),
});
