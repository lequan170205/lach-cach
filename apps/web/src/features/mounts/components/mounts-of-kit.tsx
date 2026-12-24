import type { ProductSpecs } from '@shop/contracts';
import Link from 'next/link';
import { mountLabels, mountsOf } from '@/features/catalog/labels';
import { aboutMounts, mountHref } from '../mounts';
import { MountDrawing } from './mount-drawing';

/** What is under the plate of a kit, and what else it can be turned into. */
export function MountsOfKit({
  specs,
}: {
  specs: Extract<ProductSpecs, { kind: 'keyboard-kit' }>;
}) {
  const mounts = mountsOf(specs);
  return (
    <section className="mt-20 lg:mt-28">
      <h2 className="text-3xl font-extrabold tracking-tight">
        {mounts.length > 1
          ? `Can be mounted in ${mounts.length} ways`
          : 'What holds it together'}
      </h2>
      <ul className="mt-7 grid gap-x-12 gap-y-10 lg:grid-cols-2">
        {mounts.map((mount, i) => {
          const { how, feel, sound } = aboutMounts[mount];
          return (
            <li key={mount}>
              <div className="rounded-2xl bg-tile px-5 py-6 sm:px-10">
                <MountDrawing
                  mount={mount}
                  className="mx-auto w-full max-w-lg"
                />
              </div>
              <h3 className="mt-4 text-xl font-bold">{mountLabels[mount]}</h3>
              {mounts.length > 1 && (
                <p className="text-sm text-muted">
                  {i === 0 ? 'As it comes' : 'The parts are in the box'}
                </p>
              )}
              <p className="mt-2 max-w-[60ch]">
                {how} {feel} {sound}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="mt-6">
        <Link
          href={mountHref(specs.mount)}
          className="font-medium underline underline-offset-4"
        >
          Compare all mounts by ear
        </Link>
      </p>
    </section>
  );
}
