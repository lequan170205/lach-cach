'use client';

import { formatVnd } from '@/shared/format';
import {
  missingFrom,
  slots,
  STEPS,
  type Bill,
  type Build,
  type Picks,
  type Step,
} from '../build';
import { AddBuild } from './add-build';
import type { LinkTo } from './builder';
import { sections } from './part-picker';
import { panelBar } from './studio-frame';

/** What it costs so far, and the one thing to do next. */
export function TotalBar({
  build,
  bill,
  picks,
  step,
  linkTo,
}: {
  build: Build;
  bill: Bill | null;
  picks: Picks;
  step: Step;
  linkTo: LinkTo;
}) {
  if (!bill) {
    return (
      <p className={panelBar}>
        The total shows here as soon as there is a kit.
      </p>
    );
  }
  const next = nextFor(build, bill, step);
  return (
    <div className={panelBar}>
      <p>
        <span className="block text-xs text-tile/75">
          {build.assembly ? 'Built for you' : 'All parts'}
        </span>
        <span
          className="text-xl font-bold tabular-nums"
          aria-live="polite"
          data-testid="build-total"
        >
          {formatVnd(bill.totalVnd)}
        </span>
      </p>
      {next ? (
        <a
          {...linkTo(picks, next.step)}
          className="keycap flex min-h-12 items-center px-4 font-semibold text-ink"
        >
          {next.label}
        </a>
      ) : (
        step === 'finish' && (
          <AddBuild
            key={JSON.stringify(bill.cartLines)}
            lines={bill.cartLines}
          />
        )
      )}
    </div>
  );
}

/** @returns null where nothing is left, or where a part has to be chosen first. */
function nextFor(
  build: Build,
  bill: Bill,
  step: Step,
): { step: Step; label: string } | null {
  const missing = missingFrom(build);
  if (step !== 'finish') {
    if (missing.some((kind) => sections[kind].step === step)) return null;
    const following = STEPS[STEPS.indexOf(step) + 1]!;
    return { step: following, label: `Next: ${following}` };
  }
  const [first] = missing;
  if (first) {
    const { step: at, wanted } = sections[first];
    return { step: at, label: `Choose ${wanted}` };
  }
  const soldOut = slots.find(
    ([kind]) => bill.lines[kind]?.isAvailable === false,
  );
  if (!soldOut) return null;
  const { step: at, other } = sections[soldOut[0]];
  return { step: at, label: `Choose ${other}` };
}
