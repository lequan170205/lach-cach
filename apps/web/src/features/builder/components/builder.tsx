'use client';

import type { Part, PartKind, Stock } from '@shop/contracts';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { ExplodedPictures } from '@/features/catalog/art/exploded-pictures';
import { matOf } from '@/features/catalog/art/mat';
import { showcase } from '@/features/catalog/art/showcase';
import { shapeOf } from '@/features/model/kits';
import { formatCount, formatVnd } from '@/shared/format';
import {
  billOf,
  builderHref,
  missingFrom,
  nextStep,
  readPicks,
  readStep,
  servicesIn,
  settle,
  STEPS,
  toOptions,
  type Build,
  type Picks,
  type Step,
} from '../build';
import { featuredBuilds } from '../featured';
import { Board } from './board';
import { BuildPicture } from './build-picture';
import { Finish } from './finish';
import { PartPicker } from './part-picker';
import { SavedBuilds } from './saved-builds';
import { SoundStep } from './sound-step';
import { panelBody, StudioFrame } from './studio-frame';
import { TotalBar } from './total-bar';

/** What a link does in the builder: no new page, only another build or step. */
export type LinkTo = (
  picks: Picks,
  step: Step,
) => { href: string; onClick: (event: MouseEvent) => void };

/** Keeps nothing of its own: the address of the page is the whole state. */
export function Builder({ parts, stock }: { parts: Part[]; stock: Stock }) {
  const params = useSearchParams();
  const picks = readPicks((name) => params.get(name));
  const options = toOptions(parts);
  const services = servicesIn(parts).filter(({ sku }) => stock[sku]);
  const build = settle(options, picks, services);
  const bill = billOf(build, stock);
  const { kit } = build;
  const step = readStep(params.get('step')) ?? nextStep(build);
  const list = useTopOf(step);
  const [isHeard, setIsHeard] = useState(false);

  const linkTo: LinkTo = (next, to) => ({
    // Works as a plain link until the scripts have loaded.
    href: builderHref(next, to),
    onClick: (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      // A part may have been picked a moment ago, and not be on the page yet.
      const now = new URLSearchParams(window.location.search);
      const latest = next === picks ? readPicks((name) => now.get(name)) : next;
      // Replaces the address, so Back leaves the page instead of undoing one
      // colour after the other.
      window.history.replaceState(null, '', builderHref(latest, to));
    },
  });

  const picker = (kind: PartKind) => (
    <PartPicker
      // Every kind has its own filters.
      key={kind}
      {...{ kind, options: options[kind], build, picks, stock, linkTo }}
    />
  );

  return (
    <StudioFrame
      title="Keyboard Builder"
      colour={kit ? matOf(kit.appearance) : undefined}
      links={
        <>
          <Link
            href="/find"
            className="inline-flex min-h-11 items-center underline underline-offset-4 max-sm:hidden"
          >
            Help me choose
          </Link>
          <SavedBuilds {...{ options, services, stock, linkTo }} />
        </>
      }
      stage={<Board build={build} empty={<EmptyDesk />} onSound={setIsHeard} />}
    >
      <StepLinks {...{ build, picks, step, linkTo }} />
      <div ref={list} className={panelBody}>
        {build.gone > 0 && (
          <p role="status" className="mb-5 rounded-xl bg-tile p-4">
            {formatCount(build.gone, 'part')} in this link{' '}
            {build.gone === 1 ? 'is' : 'are'} no longer on sale. Pick something
            else instead.
          </p>
        )}
        {step === 'kit' && (
          <>
            {!kit && (
              <ReadyMade
                builds={featuredBuilds(parts, stock).slice(0, 4)}
                linkTo={linkTo}
              />
            )}
            {picker('keyboard-kit')}
          </>
        )}
        {step === 'switches' && picker('switch')}
        {step === 'keycaps' && picker('keycap-set')}
        {step === 'sound' && (
          <SoundStep {...{ build, picks, linkTo, isHeard }} />
        )}
        {step === 'finish' && (
          <Finish {...{ build, bill, picks, services, linkTo }} />
        )}
      </div>
      <TotalBar {...{ build, bill, picks, step, linkTo }} />
    </StudioFrame>
  );
}

const stepNames: Record<Step, string> = {
  kit: 'Kit',
  switches: 'Switches',
  keycaps: 'Keycaps',
  sound: 'Sound',
  finish: 'Finish',
};
const kindOf = {
  kit: 'keyboard-kit',
  switches: 'switch',
  keycaps: 'keycap-set',
} as const;

function StepLinks({
  build,
  picks,
  step,
  linkTo,
}: {
  build: Build;
  picks: Picks;
  step: Step;
  linkTo: LinkTo;
}) {
  const missing = missingFrom(build);
  return (
    <nav
      aria-label="Steps"
      className="sticky top-(--stage) z-10 border-b border-line bg-desk px-3 sm:px-6 lg:static lg:px-4"
    >
      <ol className="flex">
        {STEPS.map((each) => {
          const isDone =
            each in kindOf &&
            !missing.includes(kindOf[each as keyof typeof kindOf]);
          return (
            <li key={each} className="flex-auto sm:flex-1">
              <a
                {...linkTo(picks, each)}
                aria-current={each === step ? 'step' : undefined}
                className="flex min-h-13 items-center justify-center gap-1 border-b-3 border-transparent text-sm font-medium text-muted sm:gap-1.5 hover:text-ink aria-[current=step]:border-ink aria-[current=step]:font-semibold aria-[current=step]:text-ink sm:text-base"
              >
                {stepNames[each]}
                {isDone && (
                  <svg
                    viewBox="0 0 12 12"
                    className="size-3 fill-none stroke-current stroke-2 max-sm:size-2.5 max-[23rem]:hidden"
                    role="img"
                    aria-label="chosen"
                  >
                    <path d="m2 6.5 2.8 2.8L10 3.5" />
                  </svg>
                )}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function EmptyDesk() {
  return (
    <div className="flex size-full items-center gap-x-8 lg:flex-col lg:justify-center">
      <ExplodedPictures
        size={shapeOf(showcase.kit.slug, showcase.kit.specs)}
        className="w-[48%] shrink-0 lg:w-[min(32rem,70%)]"
      />
      <div className="lg:text-center">
        <p className="text-xl font-bold sm:text-3xl">Choose a kit to start</p>
        <p className="mt-1.5 max-w-[40ch] text-sm sm:text-base">
          Then add switches and keycaps, listen to it and type on it.
        </p>
      </div>
    </div>
  );
}

/** Whole keyboards to start from, for whoever does not know where to begin. */
function ReadyMade({
  builds,
  linkTo,
}: {
  builds: ReturnType<typeof featuredBuilds>;
  linkTo: LinkTo;
}): ReactNode {
  if (builds.length === 0) return null;
  return (
    <section aria-labelledby="ready-made" className="mb-9">
      <h2 id="ready-made" className="text-xl font-bold">
        Start from one of our builds
      </h2>
      <ul className="mt-3 grid grid-cols-2 gap-2.5">
        {builds.map(({ name, picks, keyboard, mat, totalVnd }) => (
          <li key={name}>
            <a
              {...linkTo(picks, 'finish')}
              className="group block overflow-hidden rounded-xl bg-tile ring-1 ring-line hover:bg-white hover:ring-muted"
            >
              <BuildPicture picture={keyboard.picture} mat={mat} />
              <span className="block px-3 py-2.5 text-sm">
                <span className="block font-semibold">{name}</span>
                <span className="tabular-nums">{formatVnd(totalVnd)}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3">
        Or{' '}
        <Link href="/find" className="font-medium underline underline-offset-4">
          answer five questions
        </Link>{' '}
        and let us suggest one.
      </p>
    </section>
  );
}

/** Another step starts at its top, wherever the last one was scrolled to. */
function useTopOf(step: Step) {
  const list = useRef<HTMLDivElement>(null);
  const last = useRef(step);
  useEffect(() => {
    const element = list.current;
    if (!element || last.current === step) return;
    last.current = step;
    element.scrollTo(0, 0);
    const isOneColumn = getComputedStyle(element).overflowY === 'visible';
    if (isOneColumn && element.getBoundingClientRect().top < 0) {
      element.scrollIntoView();
    }
  }, [step]);
  return list;
}
