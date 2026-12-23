import type { Metadata } from 'next';
import Link from 'next/link';
import { Policy, PolicySection } from '@/features/support/components/policy';
import { RETURN_DAYS } from '@/shared/shop-terms';

const summary = `Exchange or return your items within ${RETURN_DAYS} days of receiving them.`;

export const metadata: Metadata = {
  title: 'Returns',
  description: `${summary} We pay for shipping if an item is faulty or wrong.`,
  alternates: { canonical: '/returns' },
};

export default function ReturnsPage() {
  return (
    <Policy title="Returns" summary={summary}>
      <PolicySection title="Faulty or wrong items">
        <p>
          Choose a replacement or your money back. We pay for shipping both
          ways. Items you have already built with can still be exchanged if the
          fault was there from the start.
        </p>
      </PolicySection>
      <PolicySection title="You changed your mind">
        <p>
          We take back unused items with their box and accessories. You pay for
          sending them back.
        </p>
        <p>
          We cannot take back switches and keycaps that have been installed,
          because they fit a little looser every time they are removed.
        </p>
      </PolicySection>
      <PolicySection title="How to ask for it">
        <p>
          Write to us on the <Link href="/contact">Contact</Link> page with your
          order code and the item you want to exchange. We will call you back
          and explain how to send it.
        </p>
      </PolicySection>
      <PolicySection title="Refunds">
        <p>
          We send the money to your bank account once we have received and
          checked the items. We only ask for your account number and bank, never
          for a password or a one-time code.
        </p>
      </PolicySection>
    </Policy>
  );
}
