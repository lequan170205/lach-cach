'use client';

import type { PartKind, ProductVariant } from '@shop/contracts';
import Link from 'next/link';
import { shapeOf } from '@/features/model/kits';
import { formatVnd } from '@/shared/format';
import { ASSEMBLY_DAYS } from '@/shared/shop-terms';
import {
  builderHref,
  canAssemble,
  guideHref,
  picksOf,
  slots,
  switchesNeeded,
  type Bill,
  type Build,
  type Picks,
} from '../build';
import { checksOf } from '../checks';
import { boxesText, misfitText, nameOf, titleOf } from '../describe';
import { minutesFor, stepsFor } from '../guide';
import { factsOf } from '../kit-facts';
import { useSavedBuilds } from '../saved-builds';
import type { LinkTo } from './builder';
import { sections } from './part-picker';
import { ShareButton } from './share-button';

interface Props {
  build: Build;
  bill: Bill | null;
  picks: Picks;
  services: ProductVariant[];
  linkTo: LinkTo;
}

/** Everything to know about a build before ordering it. */
export function Finish(props: Props) {
  const { build, bill, picks, linkTo } = props;
  const { kit } = build;
  const { builds, save, remove } = useSavedBuilds();
  const link = builderHref(picksOf(build));
  const isSaved = builds.includes(link);

  return (
    <>
      <section id="your-build" aria-labelledby="your-build-heading">
        <h2 id="your-build-heading" className="text-xl font-bold">
          Your build
        </h2>
        <dl className="mt-1">
          {slots.map(([kind, slot]) => (
            <Line key={kind} {...{ kind, slot, build, bill, picks, linkTo }} />
          ))}
        </dl>
        {kit && (
          <div className="mt-4 flex flex-wrap items-start gap-x-3 gap-y-3">
            <ShareButton key={link} href={link} title={titleOf(build)!} />
            <button
              type="button"
              aria-pressed={isSaved}
              onClick={() => (isSaved ? remove(link) : save(link))}
              className="keycap min-h-12 cursor-pointer px-5 font-medium"
            >
              {isSaved ? 'Saved' : 'Save it'}
            </button>
          </div>
        )}
      </section>
      {kit && (
        <>
          <WhoBuilds {...props} />
          <Checks build={build} bill={bill} />
          <OnTheDesk kit={kit} />
        </>
      )}
    </>
  );
}

function Line({
  kind,
  slot,
  build,
  bill,
  picks,
  linkTo,
}: Pick<Props, 'build' | 'bill' | 'picks' | 'linkTo'> & {
  kind: PartKind;
  slot: (typeof slots)[number][1];
}) {
  const { heading, wanted, step } = sections[kind];
  const option = build[slot];
  const purchase = bill?.lines[kind];
  const misfit = build.leftOut.find((each) => each.option.specs.kind === kind);

  return (
    <div className="flex justify-between gap-4 border-b border-line py-3">
      <dt className="sr-only">{heading}</dt>
      <dd className="min-w-0">
        {option ? (
          <>
            <a
              {...linkTo(picks, step)}
              className="font-medium underline-offset-4 hover:underline"
            >
              {nameOf(option)}
            </a>
            {kind === 'switch' && build.kit && purchase && (
              <p className="text-sm text-muted">
                {switchesNeeded(build.kit)} keys:{' '}
                {boxesText(purchase, switchesNeeded(build.kit))}
              </p>
            )}
          </>
        ) : build.own.includes(kind) ? (
          <a
            {...linkTo(picks, step)}
            className="font-medium underline-offset-4 hover:underline"
          >
            Your own {heading.toLowerCase()}
          </a>
        ) : (
          <>
            <a
              {...linkTo(picks, step)}
              className="font-medium underline underline-offset-4"
            >
              Choose {wanted}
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

function WhoBuilds({ build, picks, services, linkTo }: Omit<Props, 'bill'>) {
  const minutes = minutesFor(stepsFor(build));

  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">Who puts it together?</h2>
      <ul className="mt-3 grid gap-2">
        <Choice
          {...linkTo({ ...picks, assembly: undefined }, 'finish')}
          isChosen={!build.assembly}
          name="I build it myself"
          price="Free"
        >
          About {Math.round(minutes / 5) * 5} minutes, without soldering. The
          guide shows every step for this keyboard.
        </Choice>
        {canAssemble(build) &&
          services.map(({ sku, name, priceVnd }) => (
            <Choice
              key={sku}
              {...linkTo({ ...picks, assembly: sku }, 'finish')}
              isChosen={build.assembly?.sku === sku}
              name={name}
              price={formatVnd(priceVnd)}
            >
              It arrives ready to type on. Adds {ASSEMBLY_DAYS}.
            </Choice>
          ))}
      </ul>
      {!canAssemble(build) && services.length > 0 && (
        <p className="mt-3 text-sm text-muted">
          We can build it for you once all three parts come from us.
        </p>
      )}
      <p className="mt-3 flex flex-wrap gap-x-5 text-sm font-medium">
        <Link
          href={guideHref(picksOf(build))}
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          See the building guide
        </Link>
        <Link
          href="/assembly"
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          What we do for you
        </Link>
      </p>
    </section>
  );
}

function Choice({
  isChosen,
  name,
  price,
  children,
  ...link
}: ReturnType<LinkTo> & {
  isChosen: boolean;
  name: string;
  price: string;
  children: React.ReactNode;
}) {
  return (
    <li>
      <a
        {...link}
        aria-current={isChosen ? 'true' : undefined}
        className="grid grid-cols-[1.25rem_1fr_auto] gap-x-3 rounded-xl bg-tile p-3.5 ring-1 ring-line hover:bg-white aria-[current=true]:bg-white aria-[current=true]:ring-3 aria-[current=true]:ring-ink"
      >
        <span
          className={`mt-0.5 size-5 rounded-full border-2 ${isChosen ? 'border-6 border-ink' : 'border-muted'}`}
        />
        <span className="font-semibold">{name}</span>
        <span className="tabular-nums">{price}</span>
        <span className="col-start-2 text-sm text-muted">{children}</span>
      </a>
    </li>
  );
}

function Checks({ build, bill }: Pick<Props, 'build' | 'bill'>) {
  const checks = checksOf(build, bill);
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">Will it all fit?</h2>
      <ul className="mt-3 space-y-4">
        {checks.map(({ id, state, title, detail }) => (
          <li key={id} className="grid grid-cols-[1.5rem_1fr] gap-x-3">
            <svg
              viewBox="0 0 24 24"
              className="size-6"
              role="img"
              aria-label={state === 'fine' ? 'Fits' : 'Good to know'}
            >
              <circle
                cx="12"
                cy="12"
                r="12"
                fill={state === 'fine' ? '#17233a' : '#f7c15e'}
              />
              <path
                d={state === 'fine' ? 'm7 12.5 3.4 3.4L17 9' : 'M12 6v7m0 3v2'}
                fill="none"
                stroke={state === 'fine' ? '#f3f6f9' : '#17233a'}
                strokeWidth="2.4"
              />
            </svg>
            <div>
              <h3 className="font-semibold">{title}</h3>
              <p className="text-sm text-muted">{detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const inKilos = (grams: number) =>
  `${(grams / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })} kg`;

/** Only what somebody has published about this kit. */
function OnTheDesk({ kit }: { kit: NonNullable<Build['kit']> }) {
  const { builtGrams, bareGrams, batteryMah } = factsOf(kit.slug);
  const { width, depth, front, angle } = shapeOf(kit.slug, kit.specs);
  const rows = [
    ['Size', `${Math.round(width)} × ${Math.round(depth)} mm`],
    ['Height in front', `${Math.round(front)} mm, plus the keycaps`],
    ['Typing angle', `${angle}°`],
    builtGrams
      ? ['Weight, built', `about ${inKilos(builtGrams)}`]
      : bareGrams
        ? ['Weight of the kit alone', `about ${inKilos(bareGrams)}`]
        : null,
    batteryMah
      ? ['Battery', `${batteryMah.toLocaleString('en-US')} mAh`]
      : null,
  ].filter((row) => row !== null);

  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">On your desk</h2>
      <dl className="mt-2">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex justify-between gap-6 border-b border-line py-2.5"
          >
            <dt className="text-muted">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
