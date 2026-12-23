import type { Metadata } from 'next';
import Link from 'next/link';
import { Policy, PolicySection } from '@/features/support/components/policy';
import { WARRANTY_MONTHS } from '@/shared/shop-terms';

const { kit, switch: switches, keycap } = WARRANTY_MONTHS;
const terms = [
  ['Keyboard kits', kit],
  ['Switches', switches],
  ['Keycaps', keycap],
] as const;

export const metadata: Metadata = {
  title: 'Warranty',
  description: `Factory defects are covered for ${kit} months on kits, ${switches} months on switches and ${keycap} months on keycaps.`,
  alternates: { canonical: '/warranty' },
};

export default function WarrantyPage() {
  return (
    <Policy
      title="Warranty"
      summary="We repair or replace anything with a factory defect, at no cost to you."
    >
      <dl className="mt-8 border-t-2 border-ink">
        {terms.map(([name, months]) => (
          <div
            key={name}
            className="flex justify-between gap-6 border-b border-line py-3 text-lg"
          >
            <dt>{name}</dt>
            <dd className="font-semibold tabular-nums">{months} months</dd>
          </div>
        ))}
      </dl>
      <PolicySection title="What is covered">
        <ul>
          <li>
            Kits with dead keys, dropped connections or a battery that does not
            charge.
          </li>
          <li>Switches that stick, or that type a letter twice.</li>
          <li>Keycaps whose stems crack or legends come off in normal use.</li>
        </ul>
      </PolicySection>
      <PolicySection title="What is not covered">
        <ul>
          <li>Damage from drops, liquids or the wrong power supply.</li>
          <li>Circuit boards that were soldered or repaired elsewhere.</li>
          <li>Scratches, and keycaps that turn shiny over time.</li>
        </ul>
      </PolicySection>
      <PolicySection title="How to ask for it">
        <p>
          The period starts the day you receive your items, and your order code
          is all the proof you need. Write to us on the{' '}
          <Link href="/contact">Contact</Link> page with your order code and
          what is wrong.
        </p>
      </PolicySection>
    </Policy>
  );
}
