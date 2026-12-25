import type { Metadata } from 'next';
import Link from 'next/link';
import { Policy, PolicySection } from '@/features/support/components/policy';
import { DELIVERY_DAYS, SHIPPING_TERMS } from '@/shared/shop-terms';

export const metadata: Metadata = {
  title: 'Shipping',
  description: `${SHIPPING_TERMS} Delivery takes ${DELIVERY_DAYS}.`,
  alternates: { canonical: '/shipping' },
};

export default function ShippingPage() {
  return (
    <Policy
      title="Shipping"
      summary={`${SHIPPING_TERMS} Delivery takes ${DELIVERY_DAYS} from the day we ship.`}
    >
      <PolicySection title="When we ship">
        <p>
          We start packing cash orders as soon as you place them. For bank
          transfers we start when the money arrives, and hold your items for 15
          minutes in the meantime.
        </p>
      </PolicySection>
      <PolicySection title="Following your order">
        <p>
          Your order page always shows how far your order has come. If you lose
          that page, open it again from{' '}
          <Link href="/track-order">Track an order</Link> with your order code
          and phone number.
        </p>
      </PolicySection>
      <PolicySection title="Cancelling">
        <p>
          You can cancel on your order page until we ship. If you have already
          paid, we call to ask for your account and refund the full amount.
        </p>
      </PolicySection>
      <PolicySection title="If the courier misses you">
        <p>
          The items come back to us and the order ends there. We refund
          everything you paid, shipping included. If you still want the items,
          just place a new order.
        </p>
      </PolicySection>
    </Policy>
  );
}
