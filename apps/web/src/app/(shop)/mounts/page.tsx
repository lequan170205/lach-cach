import { MOUNTS, type Mount } from '@shop/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { listParts } from '@/features/catalog/api';
import { mountLabels, mountsOf } from '@/features/catalog/labels';
import { mountColours } from '@/features/mounts/components/mount-drawing';
import { MountList } from '@/features/mounts/components/mount-list';

export const metadata: Metadata = {
  title: 'How keyboards are mounted',
  description:
    'Top mount, gasket, tray, sandwich, O-ring and six more: what holds the plate in a keyboard, how each one feels, and how it sounds.',
  alternates: { canonical: '/mounts' },
};

const legend = [
  ['case', 'Case'],
  ['plate', 'Plate, which holds the switches'],
  ['board', 'Circuit board'],
  ['soft', 'Silicone or foam'],
  ['metal', 'Screws and springs'],
] as const;

/** Often in the same list, although they are something else. */
const otherWords = [
  {
    name: 'Plateless',
    about:
      'A keyboard without a plate, where only the circuit board holds the switches. It needs a board to solder and a mount that holds the board, such as a PCB gasket mount.',
  },
  {
    name: 'Burger mount',
    about:
      'Rubber rings above and below the plate on each screw. It turns a top mount or a tray mount into an isolated one.',
  },
  {
    name: 'Double gasket',
    about:
      'Keychron’s name for gaskets on the plate and more silicone between the two halves of the case.',
  },
  {
    name: 'Ball catch, magnets, screwless',
    about:
      'How the case closes, not how the plate is held. Any mount can be inside.',
  },
];

export default function MountsPage() {
  return (
    <>
      <h1 className="max-w-[16ch] pt-8 text-4xl font-extrabold tracking-tight sm:text-5xl lg:pt-12">
        Eleven ways to hold a plate
      </h1>
      <p className="mt-5 max-w-[60ch] text-xl leading-snug font-medium sm:text-2xl sm:leading-snug">
        The switches sit in a plate, and something has to hold that plate in the
        case. This is the mount. It decides how a key ends under your finger,
        and a part of how it sounds.
      </p>
      <nav aria-label="All mounts" className="mt-8">
        <div className="flex justify-between text-sm font-medium">
          <span>Firmest</span>
          <span>Softest</span>
        </div>
        <ol className="mt-2 flex flex-wrap gap-2 border-t-2 border-ink pt-3">
          {MOUNTS.map((mount) => (
            <li key={mount}>
              <a
                href={`#${mount}`}
                className="inline-flex min-h-11 items-center rounded-lg bg-tile px-3 text-sm font-medium ring-1 ring-line hover:bg-white"
              >
                {mountLabels[mount]}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <ul
        aria-label="Colours in the drawings"
        className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm"
      >
        {legend.map(([part, label]) => (
          <li key={part} className="flex items-center gap-2">
            <span
              className="size-4 rounded"
              style={{ background: mountColours[part] }}
            />
            {label}
          </li>
        ))}
      </ul>
      <MountList
        kits={
          Object.fromEntries(
            MOUNTS.map((mount) => [
              mount,
              <Suspense key={mount} fallback={<br />}>
                <Kits mount={mount} />
              </Suspense>,
            ]),
          ) as Record<Mount, React.ReactNode>
        }
      />
      <section className="mt-20 lg:mt-28">
        <h2 className="text-3xl font-extrabold tracking-tight">
          Words that are not a mount
        </h2>
        <dl className="mt-6 grid gap-x-12 gap-y-6 sm:grid-cols-2">
          {otherWords.map(({ name, about }) => (
            <div key={name} className="border-t border-line pt-3">
              <dt className="font-semibold">{name}</dt>
              <dd className="mt-1 max-w-[60ch]">{about}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="mt-16 max-w-[65ch] lg:mt-20">
        <h2 className="text-xl font-bold">How sure is all this?</h2>
        <p className="mt-2 leading-relaxed">
          The drawings show the principle. Each maker shapes the tabs and pads
          in their own way. What we say about feel and sound is what makers and
          builders agree on, for example in the{' '}
          <a
            href="https://www.monsgeek.com/blog/comprehensive-guide-to-keyboard-mounting-styles/"
            rel="noopener"
            target="_blank"
            className="font-medium underline underline-offset-4"
          >
            guide by MonsGeek
          </a>
          . Nobody has measured it. When you listen, everything but the mount
          stays the same: a recorded 75% aluminium keyboard with recorded
          switches. We calculate the difference from how stiff the parts are. It
          comes out smaller than many builders say, above all between the soft
          mounts.
        </p>
        <p className="mt-4 leading-relaxed">
          Many kits come with the parts for two or three mounts. In the{' '}
          <Link
            href="/builder"
            className="font-medium underline underline-offset-4"
          >
            Keyboard Builder
          </Link>{' '}
          you can switch between them and hear it with your own switches and
          keycaps.
        </p>
      </section>
    </>
  );
}

async function Kits({ mount }: { mount: Mount }) {
  // Keeps the build independent of a running API.
  await connection();
  const kits = (await listParts()).flatMap(({ slug, name, specs }) =>
    specs.kind === 'keyboard-kit' && mountsOf(specs).includes(mount)
      ? [{ slug, name }]
      : [],
  );
  if (kits.length === 0) return 'None at the moment';
  const shown = kits.slice(0, 3);
  return (
    <>
      {shown.map(({ slug, name }, i) => (
        <span key={slug}>
          {i > 0 && ', '}
          <Link
            href={`/products/${slug}`}
            className="font-medium underline underline-offset-4"
          >
            {name}
          </Link>
        </span>
      ))}
      {kits.length > shown.length && (
        <>
          {' '}
          and{' '}
          <Link
            href={`/products?kind=keyboard-kit&mount=${mount}`}
            className="font-medium underline underline-offset-4"
          >
            {kits.length - shown.length} more
          </Link>
        </>
      )}
    </>
  );
}
