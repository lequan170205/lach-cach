import type { VnpayDue, VnpayOutcome } from '@shop/contracts';
import { formatVnd } from '@/shared/format';
import { SubmitButton } from '@/shared/submit-button';
import { payAtVnpay } from '../actions';

const lastTries: Partial<Record<string, string>> = {
  cancelled: 'You left VNPay without paying. You can still pay now.',
  failed:
    'VNPay could not complete the payment. Try again, or use another card.',
} satisfies Partial<Record<VnpayOutcome['outcome'], string>>;

export function VnpayPanel({
  orderId,
  due,
  lastTry,
}: {
  orderId: string;
  due: VnpayDue;
  /** From the address of the page, so it can be anything. */
  lastTry?: string;
}) {
  const problem = lastTry && lastTries[lastTry];

  return (
    <section
      aria-label="Payment"
      className="mt-8 grid gap-8 rounded-2xl bg-tile p-5 sm:p-8 md:grid-cols-2"
    >
      <div>
        <div role="alert" className="not-empty:mb-5">
          {problem && <p className="font-medium">{problem}</p>}
        </div>
        <p className="text-sm text-muted">Amount</p>
        <p className="text-2xl font-semibold tabular-nums">
          {formatVnd(due.amountDueVnd)}
        </p>
        <form action={payAtVnpay.bind(null, orderId)} className="mt-5">
          <SubmitButton className="keycap keycap-primary min-h-13 cursor-pointer px-6 text-lg font-semibold disabled:cursor-wait max-sm:w-full">
            Pay at VNPay
          </SubmitButton>
        </form>
        <p className="mt-5 max-w-prose text-sm text-muted">
          You enter your card details on the page of VNPay. We never see them.
        </p>
      </div>
      {due.isSandbox && <TestCard />}
    </section>
  );
}

/** Published by VNPay for its sandbox. */
const testCard = [
  ['Bank', 'NCB, under domestic cards'],
  ['Card number', '9704 1985 2619 1432 198'],
  ['Name on the card', 'NGUYEN VAN A'],
  ['Issued', '07/15'],
  ['One-time code', '123456'],
] as const;

function TestCard() {
  return (
    <div className="max-md:border-t max-md:border-line max-md:pt-6">
      <h2 className="font-semibold">Test card</h2>
      <p className="mt-1 max-w-prose text-sm text-muted">
        This is the sandbox of VNPay, so no real money can move and real cards
        do not work. Pay with this one:
      </p>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        {testCard.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted">{label}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
