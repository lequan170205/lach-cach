'use client';

import type { Part, Stock } from '@shop/contracts';
import { useSearchParams } from 'next/navigation';
import { useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { BuildArt } from '@/features/catalog/art/build-art';
import { ColourStrip } from '@/features/catalog/art/colour-strip';
import { matOf } from '@/features/catalog/art/mat';
import { layoutOf } from '@/features/model/layouts';
import { LiveKeyboard } from '@/features/model/components/live-keyboard';
import { formatVnd } from '@/shared/format';
import { builderHref, modelOf, settle, toOptions } from '../build';
import { nameOf } from '../describe';
import {
  BUDGETS,
  findHref,
  readNeeds,
  recommend,
  type Needs,
} from '../recommend';
import { panelBar, panelBody, stageSize, StudioFrame } from './studio-frame';

interface Answer {
  value: Needs[keyof Needs];
  label: string;
  /** What it means for someone who has never thought about it. */
  hint: string;
}

const questions: { id: keyof Needs; title: string; answers: Answer[] }[] = [
  {
    id: 'size',
    title: 'Which keys do you need?',
    answers: [
      { value: '60', label: '60%', hint: 'Letters and numbers only' },
      { value: '65', label: '65%', hint: 'Also the arrow keys' },
      { value: '75', label: '75%', hint: 'Also F1 to F12' },
      { value: 'tkl', label: 'TKL', hint: 'All but the number pad' },
      { value: '96', label: '96%', hint: 'Every key, closer together' },
    ],
  },
  {
    id: 'room',
    title: 'Who else hears it?',
    answers: [
      { value: 'shared', label: 'Others', hint: 'An office or a shared room' },
      { value: 'own', label: 'Only me', hint: 'It may be loud' },
    ],
  },
  {
    id: 'feel',
    title: 'How should a key feel?',
    answers: [
      { value: 'smooth', label: 'Smooth', hint: 'Straight down' },
      { value: 'bump', label: 'With a bump', hint: 'You feel when it types' },
      { value: 'click', label: 'With a click', hint: 'You hear it as well' },
    ],
  },
  {
    id: 'look',
    title: 'Which colours do you like?',
    answers: [
      { value: 'light', label: 'Light', hint: 'White, cream and grey' },
      { value: 'dark', label: 'Dark', hint: 'Black and charcoal' },
      { value: 'colourful', label: 'Colourful', hint: 'It may stand out' },
    ],
  },
  {
    id: 'budgetVnd',
    title: 'How much for everything?',
    answers: BUDGETS.map((value) => ({
      value,
      label: formatVnd(value),
      hint: 'or less',
    })),
  },
];

/** Questions on one side, and on the other the keyboard that answers them. */
export function Finder({ parts, stock }: { parts: Part[]; stock: Stock }) {
  const params = useSearchParams();
  const needs = readNeeds((name) => params.get(name));
  const options = toOptions(parts);
  const { recommendations, isOverBudget } = recommend(options, stock, needs);
  const [wanted, setWanted] = useState(0);

  const linkTo = (next: Needs) => ({
    href: findHref(next),
    onClick: (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      // The best one of the new answers.
      setWanted(0);
      window.history.replaceState(null, '', findHref(next));
    },
  });

  const shown = recommendations[Math.min(wanted, recommendations.length - 1)];
  const build = shown && settle(options, shown.picks);
  const answered = questions.filter(({ id }) => needs[id] !== undefined);

  return (
    <StudioFrame
      title="Find your keyboard"
      colour={build?.kit ? matOf(build.kit.appearance) : undefined}
      links={
        answered.length > 0 && (
          <a
            {...linkTo({})}
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            Reset
          </a>
        )
      }
      stage={
        build?.kit && (
          <>
            <LiveKeyboard
              build={modelOf(build.kit, build.switches, build.keycaps)}
              sameScale
              className={stageSize}
            >
              <BuildArt
                layout={layoutOf(build.kit.slug, build.kit.specs.layout)}
                kit={build.kit.appearance}
                switches={build.switches}
                keycaps={build.keycaps}
                className="mx-auto h-full max-w-full"
              />
            </LiveKeyboard>
            <ul className="mt-3 grid grid-cols-3 gap-2 lg:mx-auto lg:w-full lg:max-w-3xl lg:gap-3">
              {recommendations.map((each, i) => {
                const { kit, keycaps } = settle(options, each.picks);
                return (
                  <li key={Object.values(each.picks).join()}>
                    <button
                      type="button"
                      aria-pressed={each === shown}
                      onClick={() => setWanted(i)}
                      className="keycap flex min-h-11 w-full cursor-pointer items-center gap-2.5 px-2.5 py-1.5 text-left text-xs font-medium sm:text-sm"
                    >
                      <span className="max-sm:hidden">
                        <ColourStrip {...keycaps!.appearance} />
                      </span>
                      <span>
                        <span className="line-clamp-1">{kit!.productName}</span>
                        <span className="block tabular-nums">
                          {formatVnd(each.totalVnd)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )
      }
    >
      <div className={panelBody}>
        <p>
          {answered.length === 0
            ? 'Answer what you know and skip the rest. The keyboard changes with every answer.'
            : isOverBudget
              ? 'Nothing that fits costs that little. These come closest.'
              : 'All of these are in stock and fit together.'}
        </p>
        {questions.map(({ id, title, answers }) => (
          <section key={id} aria-label={title} className="mt-7">
            <h2 className="text-lg font-bold">{title}</h2>
            <ul className="mt-2.5 grid grid-cols-2 gap-2">
              {answers.map(({ value, label, hint }) => {
                const isChosen = needs[id] === value;
                return (
                  <li key={label}>
                    <a
                      // Choosing it again takes the answer back.
                      {...linkTo({
                        ...needs,
                        [id]: isChosen ? undefined : value,
                      })}
                      aria-current={isChosen ? 'true' : undefined}
                      className="block h-full rounded-xl bg-tile px-3.5 py-2.5 ring-1 ring-line hover:bg-white aria-[current=true]:bg-white aria-[current=true]:ring-3 aria-[current=true]:ring-ink"
                    >
                      <span className="font-semibold">{label}</span>
                      <span className="block text-sm text-muted">{hint}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {build?.kit && (
          <section aria-labelledby="why" className="mt-10">
            <h2 id="why" className="text-lg font-bold">
              What is in it
            </h2>
            <ul className="mt-2 border-t-2 border-ink">
              {[build.kit, build.switches!, build.keycaps!].map((part) => (
                <li key={part.id} className="border-b border-line py-2.5">
                  {nameOf(part)}
                </li>
              ))}
            </ul>
            {shown!.reasons.length > 0 && (
              <ul className="mt-4 list-disc space-y-1.5 pl-5">
                {shown!.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
      <div className={panelBar}>
        <p>
          <span className="block text-xs text-tile/75">All parts</span>
          <span
            className="text-xl font-bold tabular-nums"
            aria-live="polite"
            data-testid="found-total"
          >
            {formatVnd(shown?.totalVnd ?? 0)}
          </span>
        </p>
        {shown && (
          <Link
            href={builderHref(shown.picks)}
            className="keycap keycap-primary flex min-h-12 items-center px-5 font-semibold"
          >
            Open this build
          </Link>
        )}
      </div>
    </StudioFrame>
  );
}
