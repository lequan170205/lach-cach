import type { Metadata } from 'next';
import { MessageForm } from '@/features/support/components/message-form';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Ask us about a product, an order, a return or the warranty.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
        Contact
      </h1>
      <p className="mt-5 text-lg">
        Write to us and leave your phone number, and we will call you back. If
        it is about an order, add the order code so we can find it quickly.
      </p>
      <MessageForm />
    </>
  );
}
