'use client';

import Link from 'next/link';
import { MountDrawing } from '@/features/mounts/components/mount-drawing';
import { aboutMounts, mountHref } from '@/features/mounts/mounts';
import { Heard } from '@/features/sound/components/heard';
import { stock, writeTuning, type Tuning } from '@/features/sound/tuning';
import { SoundFailed } from '@/features/sound/components/sound-failed';
import { useListen } from '@/features/sound/use-listen';
import type { Build, Picks } from '../build';
import {
  characterOfBuild,
  detailsOf,
  soundOf,
  tracesOf,
  type Detail,
} from '../sound';
import type { LinkTo } from './builder';

/** Everything inside the keyboard that changes how it sounds, to try out. */
export function SoundStep({
  build,
  picks,
  linkTo,
  isHeard,
}: {
  build: Build;
  picks: Picks;
  linkTo: LinkTo;
  /** The keyboard plays every change by itself. */
  isHeard: boolean;
}) {
  const listen = useListen();
  const setup = soundOf(build);
  const character = characterOfBuild(build);
  if (!build.kit || !character) {
    return <p>Choose a kit first. Then you can change what is inside it.</p>;
  }

  /** A link to the same build with this inside. It plays when clicked. */
  const linkWith = (tuning: Tuning) => {
    const { href, onClick } = linkTo(
      { ...picks, tuning: writeTuning(tuning) },
      'sound',
    );
    return {
      href,
      onClick: (event: Parameters<typeof onClick>[0]) => {
        onClick(event);
        const next = soundOf({ ...build, tuning });
        if (next && !isHeard && event.isDefaultPrevented()) {
          listen.play(next, 'build');
        }
      },
    };
  };

  return (
    <>
      <section aria-labelledby="sound">
        <div className="flex items-center justify-between gap-4">
          <h2 id="sound" className="text-xl font-bold">
            Sound
          </h2>
          {setup && (
            <button
              type="button"
              aria-pressed={listen.playing !== null}
              onClick={() => listen.play(setup, 'build')}
              className="keycap min-h-11 cursor-pointer px-4 font-semibold"
            >
              Listen
            </button>
          )}
        </div>
        <p className="mt-1 text-sm text-muted">
          {setup
            ? 'Every part changes it, and so does what is inside. Choose something and hear the difference.'
            : 'Choose switches as well, and you can hear all of this.'}
        </p>
        {listen.failed && <SoundFailed className="mt-2" />}
        <dl className="mt-4 grid gap-3">
          <Scale from="Deep" to="Bright" value={character.bright / 24 + 0.5} />
          <Scale
            from="Short"
            to="Ringing"
            value={(character.ringing + 9) / 20}
          />
        </dl>
      </section>
      <section aria-labelledby="inside" className="mt-9">
        <div className="flex items-center justify-between gap-4">
          <h2 id="inside" className="text-xl font-bold">
            What is inside
          </h2>
          {picks.tuning && (
            <a
              {...linkWith(stock)}
              className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
            >
              As it comes
            </a>
          )}
        </div>
        <p className="mt-1 text-sm text-muted">
          For listening only, apart from the mount. We do not sell loose plates,
          foam or tape. Lubing is a service, in the next step.
        </p>
        <div className="mt-4 space-y-6">
          {detailsOf(build).map((detail) => (
            <DetailChoices
              key={detail.id}
              {...{ detail, linkWith }}
              isTyping={listen.playing !== null}
            />
          ))}
        </div>
      </section>
      <section aria-labelledby="traces" className="mt-10">
        <h2 id="traces" className="text-xl font-bold">
          What your parts do
        </h2>
        <p className="mt-1 text-sm text-muted">
          Compared with a 75% aluminium board in gaskets, nylon switches and PBT
          keycaps in Cherry profile.
        </p>
        <dl className="mt-2">
          {tracesOf(build).map(({ title, what, effect }) => (
            <div
              key={title}
              className="grid grid-cols-[auto_1fr] gap-x-6 border-b border-line py-2.5"
            >
              <dt className="font-medium">{title}</dt>
              <dd className="text-right font-medium">{sentence(effect)}</dd>
              <dd className="col-span-full text-sm text-muted">{what}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-muted">
          {setup && <Heard setup={setup} />} Foam, grease and ABS keycaps follow
          measurements of other recordings. Plates and mounts are calculated
          from their materials. The differences between plastics and shapes are
          our estimate.
        </p>
      </section>
    </>
  );
}

function Scale({
  from,
  to,
  value,
}: {
  from: string;
  to: string;
  /** From 0 to 1. */
  value: number;
}) {
  const share = Math.min(Math.max(value, 0.03), 0.97);
  return (
    <div className="grid grid-cols-[3.5rem_1fr_3.75rem] items-center gap-3 text-sm">
      <dt>{from}</dt>
      <dd className="relative h-2 rounded-full bg-line">
        <span className="sr-only">
          {Math.round(share * 100)} of 100 towards {to.toLowerCase()}
        </span>
        <span
          className="absolute top-1/2 size-5 -translate-1/2 rounded-md bg-ink transition-[left] duration-300 ease-out motion-reduce:transition-none"
          style={{ left: `${share * 100}%` }}
        />
      </dd>
      <dd aria-hidden="true">{to}</dd>
    </div>
  );
}

function DetailChoices({
  detail: { title, about, choices, mount },
  linkWith,
  isTyping,
}: {
  detail: Detail;
  isTyping: boolean;
  linkWith: (tuning: Tuning) => ReturnType<LinkTo>;
}) {
  const chosen = choices.find(({ isChosen }) => isChosen);
  return (
    <section aria-label={title}>
      <h3 className="font-semibold">{title}</h3>
      <p className="text-sm text-muted">{about}</p>
      {mount && (
        <div className="mt-3 rounded-xl bg-tile px-4 py-4 ring-1 ring-line">
          <MountDrawing
            {...{ mount, isTyping }}
            className="mx-auto w-full max-w-xs"
          />
          <p className="mt-3 text-sm">
            {aboutMounts[mount].how}{' '}
            <Link
              href={mountHref(mount)}
              className="font-medium underline underline-offset-4"
            >
              All eleven mounts
            </Link>
          </p>
        </div>
      )}
      <ul className="mt-2 flex flex-wrap gap-2">
        {choices.map(({ label, tuning, isChosen }) => (
          <li key={label}>
            <a
              {...linkWith(tuning)}
              aria-current={isChosen ? 'true' : undefined}
              className="inline-flex min-h-11 items-center rounded-lg bg-tile px-3 text-sm font-medium ring-1 ring-line hover:bg-white aria-[current=true]:bg-white aria-[current=true]:ring-3 aria-[current=true]:ring-ink"
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm" role="status">
        {chosen?.effect ? sentence(chosen.effect) : 'As it comes'}
      </p>
    </section>
  );
}

const sentence = (words: string) =>
  words.charAt(0).toUpperCase() + words.slice(1);
