import type { Metadata } from 'next';
import { LookupForm } from '@/features/ordering/components/lookup-form';

export const metadata: Metadata = {
  title: 'Track an order',
  description: 'See where your order is with its code and your phone number.',
  alternates: { canonical: '/track-order' },
};

export default function LookupPage() {
  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
        Track an order
      </h1>
      <p className="mt-5 text-lg">
        Enter your order code, which looks like LC-XXXXXXXX, and the phone
        number you gave at checkout. You can also pay for the order or cancel it
        from there.
      </p>
      <LookupForm />
    </>
  );
}
