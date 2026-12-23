import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { servicesIn } from '@/features/builder/build';
import { listParts } from '@/features/catalog/api';
import { Policy, PolicySection } from '@/features/support/components/policy';
import { formatVnd } from '@/shared/format';
import { ASSEMBLY_DAYS } from '@/shared/shop-terms';

export const metadata: Metadata = {
  title: 'We build it for you',
  description:
    'We put your keyboard together, test every key and send it ready to type on.',
  alternates: { canonical: '/assembly' },
};

export default function AssemblyPage() {
  return (
    <Policy
      title="We build it for you"
      summary="Choose the parts, and the keyboard arrives ready to type on."
    >
      <Suspense fallback={<div className="mt-8 h-26" />}>
        <Prices />
      </Suspense>
      <PolicySection title="What we do">
        <ul>
          <li>Test the kit before anything goes into it.</li>
          <li>Seat and check the stabilisers under the long keys.</li>
          <li>Put in all switches and keycaps.</li>
          <li>Press every key, over the cable and wireless if it has that.</li>
          <li>Pack the spare switches and the empty boxes with it.</li>
        </ul>
      </PolicySection>
      <PolicySection title="With lubed switches">
        <p>
          We open every switch and put a thin layer of grease where its parts
          rub against each other. Most switches sound deeper and feel smoother
          after that. Clicky switches can lose their click, so ask us first.
        </p>
      </PolicySection>
      <PolicySection title="How to order it">
        <p>
          Finish a build in the <Link href="/builder">Keyboard Builder</Link>{' '}
          with a kit, switches and keycaps from us, and choose who puts it
          together in the last step. It adds {ASSEMBLY_DAYS} to the delivery.
        </p>
      </PolicySection>
      <PolicySection title="Returns and warranty">
        <p>
          The <Link href="/warranty">warranty</Link> on the parts stays the
          same. If something is wrong with how we built it, we fix it at no cost
          to you. Switches and keycaps that are built in cannot be sent back
          because you changed your mind, see{' '}
          <Link href="/returns">Returns</Link>.
        </p>
      </PolicySection>
    </Policy>
  );
}

async function Prices() {
  await connection();
  const services = servicesIn(await listParts());
  return (
    <dl className="mt-8 border-t-2 border-ink">
      {services.map(({ sku, name, priceVnd }) => (
        <div
          key={sku}
          className="flex justify-between gap-6 border-b border-line py-3 text-lg"
        >
          <dt>{name}</dt>
          <dd className="font-semibold tabular-nums">{formatVnd(priceVnd)}</dd>
        </div>
      ))}
    </dl>
  );
}
