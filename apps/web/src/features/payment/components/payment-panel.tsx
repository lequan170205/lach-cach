import type { PaymentInstructions } from '@shop/contracts';
import { formatVnd } from '@/shared/format';
import { SubmitButton } from '@/shared/submit-button';
import { simulateTransfer, type Scenario } from '../actions';
import { CopyButton } from './copy-button';
import { QrCode } from './qr-code';

export function PaymentPanel({
  orderId,
  payment,
}: {
  orderId: string;
  payment: PaymentInstructions;
}) {
  const amount = formatVnd(payment.amountDueVnd);

  return (
    <section
      aria-label="Payment"
      className="mt-8 grid gap-8 rounded-2xl bg-tile p-5 sm:p-8 md:grid-cols-[15rem_1fr]"
    >
      {!payment.isSandbox && <RealMoney />}
      <QrCode
        payload={payment.qrPayload}
        label={`VietQR code for a transfer of ${amount} with the message ${payment.reference}`}
        className="mx-auto w-full max-w-60 rounded-xl"
      />
      <div>
        <dl className="space-y-3">
          <Row label="Amount">
            <span className="text-2xl font-semibold tabular-nums">
              {amount}
            </span>
          </Row>
          <Row label="Transfer message">
            <span className="font-semibold">{payment.reference}</span>
            <CopyButton text={payment.reference} label="transfer message" />
          </Row>
          {payment.bankName && <Row label="Bank">{payment.bankName}</Row>}
          <Row label="Account number">
            <span className="tabular-nums">{payment.accountNumber}</span>
            <CopyButton text={payment.accountNumber} label="account number" />
          </Row>
          <Row label="Account holder">{payment.accountName}</Row>
        </dl>
        <p className="mt-5 text-sm text-muted">
          Keep the transfer message as it is, so your order is confirmed
          automatically.
        </p>
      </div>
      {payment.isSandbox && <SandboxBank orderId={orderId} />}
    </section>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="flex items-baseline gap-3">{children}</dd>
    </div>
  );
}

/** Above the code, so that nobody pays in good faith before reading it. */
function RealMoney() {
  return (
    <div className="border-b border-line pb-6 md:col-span-2">
      <h2 className="font-semibold">This is real money</h2>
      <p className="mt-1 max-w-prose text-sm">
        Lach Cach is a personal project and ships nothing. Whatever you send
        goes to its owner, who has to send it back by hand. To just look around,
        choose cash on delivery instead.
      </p>
    </div>
  );
}

const scenarios: { scenario: Scenario; label: string }[] = [
  { scenario: 'full', label: 'Pay in full' },
  { scenario: 'half', label: 'Pay half' },
  { scenario: 'repeated', label: 'Pay in full, reported 3 times' },
];

function SandboxBank({ orderId }: { orderId: string }) {
  return (
    <div className="border-t border-line pt-6 md:col-span-2">
      <h2 className="font-semibold">Sandbox bank</h2>
      <p className="mt-1 max-w-prose text-sm text-muted">
        This is a demo: the QR code above cannot move real money. Choose a
        scenario and the sandbox bank notifies the shop.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        {scenarios.map(({ scenario, label }) => (
          <form
            key={scenario}
            action={simulateTransfer.bind(null, orderId, scenario)}
          >
            <SubmitButton className="keycap min-h-11 cursor-pointer px-4 text-sm font-medium disabled:cursor-wait">
              {label}
            </SubmitButton>
          </form>
        ))}
      </div>
    </div>
  );
}
