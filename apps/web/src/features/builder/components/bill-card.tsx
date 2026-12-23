'use client';

import type { ProductKind } from '@shop/contracts';
import Link from 'next/link';
import { useActionState } from 'react';
import { addBuildToCart } from '@/features/cart/actions';
import { formatVnd } from '@/shared/format';
import {
  builderHref,
  missingFrom,
  picksOf,
  slots,
  switchesNeeded,
  type Bill,
  type Build,
} from '../build';
import { boxesText, listOf, misfitText, nameOf, titleOf } from '../describe';
import { sections } from './part-picker';
import { ShareButton } from './share-button';

export function BillCard({ build, bill }: { build: Build; bill: Bill | null }) {
  const link = builderHref(picksOf(build));
  const missing = missingFrom(build).map((kind) => sections[kind].wanted);
  const soldOut = slots
    .filter(([kind]) => bill?.lines[kind]?.isAvailable === false)
    .map(([, slot]) => build[slot]!.productName);

  return (
    <section
      id="your-build"
      aria-labelledby="your-build-heading"
      className="order-4 scroll-mt-44 rounded-xl bg-tile p-5 sm:scroll-mt-72 sm:p-6 lg:mt-6"
    >
      <h2 id="your-build-heading" className="text-xl font-bold">
        Your build
      </h2>
      <dl className="mt-3">
        {slots.map(([kind, slot]) => (
          <Line key={kind} kind={kind} slot={slot} build={build} bill={bill} />
        ))}
        <div className="flex items-baseline justify-between gap-4 pt-4">
          <dt className="font-semibold">Total</dt>
          <dd
            className="text-2xl font-bold tabular-nums"
            aria-live="polite"
            data-testid="build-total"
          >
            {formatVnd(bill?.totalVnd ?? 0)}
          </dd>
        </div>
      </dl>
      <div className="mt-5 flex flex-wrap items-start gap-x-4 gap-y-3">
        {bill?.isComplete && bill.isAvailable ? (
          <AddBuild key={link} bill={bill} />
        ) : (
          <p className="flex min-h-12 flex-1 basis-60 items-center text-sm text-muted">
            {missing.length > 0
              ? `Choose ${listOf(missing)} to order the whole build.`
              : `${listOf(soldOut)} ${soldOut.length > 1 ? 'are' : 'is'} sold out. Pick something else to order the whole build.`}
          </p>
        )}
        {build.kit && (
          <ShareButton
            key={`share ${link}`}
            href={link}
            title={titleOf(build)!}
          />
        )}
      </div>
    </section>
  );
}

function Line({
  kind,
  slot,
  build,
  bill,
}: {
  kind: ProductKind;
  slot: (typeof slots)[number][1];
  build: Build;
  bill: Bill | null;
}) {
  const { id, heading } = sections[kind];
  const option = build[slot];
  const purchase = bill?.lines[kind];
  const misfit = build.leftOut.find((each) => each.option.specs.kind === kind);

  return (
    <div className="flex justify-between gap-4 border-b border-line py-3">
      <dt className="sr-only">{heading}</dt>
      <dd className="min-w-0">
        {option ? (
          <>
            <p className="font-medium">{nameOf(option)}</p>
            {kind === 'switch' && build.kit && purchase && (
              <p className="text-sm text-muted">
                {switchesNeeded(build.kit.specs.layout)} keys:{' '}
                {boxesText(purchase, switchesNeeded(build.kit.specs.layout))}
              </p>
            )}
          </>
        ) : (
          <>
            <a
              href={`#${id}`}
              className="font-medium underline underline-offset-4"
            >
              Choose {sections[kind].wanted}
            </a>
            {misfit && (
              <p className="mt-1 text-sm" role="status">
                Removed {misfit.option.productName}.{' '}
                {misfitText(misfit.reason, build.kit!.specs)}.
              </p>
            )}
          </>
        )}
      </dd>
      {purchase && (
        <dd className="shrink-0 text-right tabular-nums">
          {formatVnd(purchase.totalVnd)}
          {!purchase.isAvailable && (
            <p className="text-sm font-medium text-esc">Sold out</p>
          )}
        </dd>
      )}
    </div>
  );
}

function AddBuild({ bill }: { bill: Bill }) {
  const [state, action, pending] = useActionState(addBuildToCart, null);

  return (
    <form action={action} className="flex-1 basis-60">
      <input
        type="hidden"
        name="lines"
        value={JSON.stringify(bill.cartLines)}
      />
      <button
        aria-disabled={pending}
        className="keycap keycap-primary min-h-12 w-full cursor-pointer px-6 font-semibold"
      >
        Add all to cart
      </button>
      <p className="mt-3 text-sm empty:hidden" role="status">
        {state === 'added' && (
          <>
            Added everything to your cart.{' '}
            <Link
              href="/cart"
              className="font-medium underline underline-offset-4"
            >
              View cart
            </Link>
          </>
        )}
        {state === 'full' &&
          'Your cart has no room for the whole build. Remove a few items and try again.'}
      </p>
    </form>
  );
}
