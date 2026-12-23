'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BuildArt } from '@/features/catalog/art/build-art';
import { matOf } from '@/features/catalog/art/mat';
import { LiveKeyboard } from '@/features/model/components/live-keyboard';
import { layoutOf } from '@/features/model/layouts';
import { usePressedKeys } from '@/features/catalog/components/use-pressed-keys';
import { KeyTest } from '@/features/typing/components/key-test';
import { useKeyTest } from '@/features/typing/key-test';
import { builderHref, modelOf, picksOf, type Build } from '../build';
import { nameOf } from '../describe';
import { minutesFor, stepsFor, toolsFor } from '../guide';
import { stageSize, StudioFrame } from './studio-frame';

/** How to put one keyboard together, with a picture that follows the reader. */
export function Guide({ build }: { build: Build }) {
  const { kit, switches, keycaps } = build;
  const steps = stepsFor(build);
  const list = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const test = useKeyTest();
  const { pressed, setKey } = usePressedKeys();

  useEffect(() => {
    // The step that crosses a line in the middle of what can be seen.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (isIntersecting) {
            setActive([...list.current!.children].indexOf(target));
          }
        }
      },
      { rootMargin: '-55% 0px -44% 0px' },
    );
    for (const each of list.current!.children) observer.observe(each);
    return () => observer.disconnect();
  }, []);

  if (!kit) return null;
  const layout = layoutOf(kit.slug, kit.specs.layout);
  const shows = steps[active]!.shows;
  const model = modelOf(
    kit,
    shows === 'kit' ? null : switches,
    shows === 'keycaps' ? keycaps : null,
  );

  return (
    <StudioFrame
      title="Building guide"
      colour={matOf(kit.appearance)}
      links={
        <Link
          href={builderHref(picksOf(build))}
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          To the build
        </Link>
      }
      stage={
        <LiveKeyboard
          build={model}
          sameScale
          hasViews
          pressed={pressed}
          onKey={setKey}
          className={stageSize}
        >
          <BuildArt
            layout={layout}
            kit={kit.appearance}
            switches={shows === 'kit' ? null : switches}
            keycaps={shows === 'keycaps' ? keycaps : null}
            className="mx-auto h-full max-w-full"
          />
        </LiveKeyboard>
      }
    >
      <div className="flex-1 px-5 pt-6 pb-14 sm:px-8 lg:overflow-y-auto lg:px-7">
        <p className="text-lg leading-snug font-medium">
          {[kit, switches, keycaps]
            .filter((part) => part !== null)
            .map(nameOf)
            .join(' + ')}
        </p>
        <p className="mt-2 text-muted">
          About {Math.round(minutesFor(steps) / 5) * 5} minutes if it is your
          first one. Nothing has to be soldered.
        </p>
        <h2 className="mt-7 text-lg font-bold">Have this ready</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          {toolsFor(build).map((tool) => (
            <li key={tool}>{tool}</li>
          ))}
        </ul>
        <ol ref={list} className="mt-6 lg:pb-[30vh]">
          {steps.map(({ title, actions, mind, minutes, hasKeyTest }, i) => (
            <li
              key={title}
              aria-current={i === active ? 'step' : undefined}
              className="border-t border-line py-7 aria-[current=step]:border-t-2 aria-[current=step]:border-ink"
            >
              <h2 className="text-xl font-bold">
                {i + 1}. {title}
              </h2>
              <p className="text-sm text-muted">{minutes} min</p>
              <ul className="mt-3 space-y-3">
                {actions.map((action) => (
                  <li key={action}>
                    <label className="flex cursor-pointer gap-3">
                      <input
                        type="checkbox"
                        className="peer mt-0.5 size-5 shrink-0 accent-ink"
                      />
                      <span className="peer-checked:text-muted">{action}</span>
                    </label>
                  </li>
                ))}
              </ul>
              {hasKeyTest && <KeyTest layout={layout} test={test} />}
              {mind && (
                <p className="mt-4 rounded-xl bg-tile p-3.5 text-sm font-medium">
                  {mind}
                </p>
              )}
            </li>
          ))}
        </ol>
        <p className="border-t-2 border-ink pt-5">
          Something does not work?{' '}
          <Link
            href="/contact"
            className="font-medium underline underline-offset-4"
          >
            Write to us
          </Link>
          , or read what the{' '}
          <Link
            href="/warranty"
            className="font-medium underline underline-offset-4"
          >
            warranty
          </Link>{' '}
          covers.
        </p>
      </div>
    </StudioFrame>
  );
}
