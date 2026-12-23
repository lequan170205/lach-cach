import { Money } from '../../../shared/domain/money.js';
import { findOrderCode, newOrderCode } from './order-code.js';
import { Order, type OrderLine, type PaymentMethod } from './order.js';

const contact = {
  recipient: 'An Nguyen',
  phone: '0912345678',
  address: '12 Le Loi, District 1, Ho Chi Minh City',
  note: '',
};

const line = (overrides: Partial<OrderLine> = {}): OrderLine => ({
  sku: 'STEADYRED-35',
  productName: 'Steady Red',
  variantName: 'Box of 35',
  unitPrice: Money.vnd(175_000),
  quantity: 2,
  ...overrides,
});

const placedAt = new Date('2026-12-23T04:00:00Z');
const minutesLater = (minutes: number) =>
  new Date(placedAt.getTime() + minutes * 60_000);

const place = (lines: OrderLine[], paymentMethod: PaymentMethod = 'cod') =>
  Order.place({
    paymentMethod,
    id: '0d6bb8a4-5a53-4b0e-9d8c-0a7a3a1f6c11',
    code: 'LC-7F3K9QWE',
    placedAt,
    contact,
    lines,
  });

describe('Order', () => {
  it('adds up its lines and a flat shipping fee', () => {
    const order = place([
      line(),
      line({
        sku: 'WHITEPAPER-CHERRY',
        unitPrice: Money.vnd(590_000),
        quantity: 1,
      }),
    ]);

    expect(order.subtotal.amount).toBe(940_000);
    expect(order.shipping.amount).toBe(30_000);
    expect(order.total.amount).toBe(970_000);
  });

  it.each([
    [999_999, 30_000],
    [1_000_000, 0],
  ])('for a subtotal of %i, charges %i for shipping', (price, fee) => {
    const order = place([line({ unitPrice: Money.vnd(price), quantity: 1 })]);
    expect(order.shipping.amount).toBe(fee);
  });

  it('cannot be empty', () => {
    expect(() => place([])).toThrow('at least one line');
  });

  it.each([0, -1, 1.5])('rejects a quantity of %s', (quantity) => {
    expect(() => place([line({ quantity })])).toThrow('positive whole numbers');
  });

  it('rejects the same SKU on two lines', () => {
    expect(() => place([line(), line()])).toThrow('only once');
  });

  it('can be cancelled once', () => {
    const order = place([line()]);
    order.cancel();

    expect(order.status).toBe('cancelled');
    expect(() => order.cancel()).toThrow('already cancelled');
  });

  describe('isFor', () => {
    const order = place([line(), line({ sku: 'SNAPPYBLUE-35', quantity: 1 })]);
    const lines = [
      { sku: 'SNAPPYBLUE-35', quantity: 1 },
      { sku: 'STEADYRED-35', quantity: 2 },
    ];

    it('recognises the same request, whatever the line order', () => {
      expect(order.isFor(lines, { ...contact }, 'cod')).toBe(true);
    });

    it('notices a different quantity, line, address or payment method', () => {
      const moreUnits = [lines[0]!, { sku: 'STEADYRED-35', quantity: 3 }];
      const elsewhere = { ...contact, address: '1 Hang Bai, Hanoi' };

      expect(order.isFor(moreUnits, contact, 'cod')).toBe(false);
      expect(order.isFor([lines[0]!], contact, 'cod')).toBe(false);
      expect(order.isFor(lines, elsewhere, 'cod')).toBe(false);
      expect(order.isFor(lines, contact, 'bank-transfer')).toBe(false);
    });
  });
});

describe('Paying an order', () => {
  /** Costs 380,000: two boxes at 175,000 and 30,000 for shipping. */
  const unpaid = () => place([line()], 'bank-transfer');
  const vnd = (amount: number) => Money.vnd(amount);

  it('holds a bank transfer order for 15 minutes', () => {
    expect(unpaid().status).toBe('awaiting-payment');
    expect(unpaid().expiresAt).toEqual(minutesLater(15));
  });

  it('confirms cash on delivery at once, without a deadline', () => {
    const order = place([line()], 'cod');
    expect(order.status).toBe('placed');
    expect(order.expiresAt).toBeNull();
  });

  it('is confirmed by the full amount', () => {
    const order = unpaid();
    order.receive(vnd(380_000));

    expect(order.status).toBe('placed');
    expect(order.refundDue.amount).toBe(0);
  });

  it('keeps waiting after a partial payment, until the rest arrives', () => {
    const order = unpaid();

    order.receive(vnd(200_000));
    expect(order.status).toBe('awaiting-payment');
    expect(order.refundDue.amount).toBe(0);

    order.receive(vnd(180_000));
    expect(order.status).toBe('placed');
  });

  it('owes back whatever was paid on top', () => {
    const order = unpaid();
    order.receive(vnd(400_000));
    expect(order.refundDue.amount).toBe(20_000);

    order.receive(vnd(380_000));
    expect(order.refundDue.amount).toBe(400_000);
  });

  it('owes back everything when a paid order is cancelled', () => {
    const order = unpaid();
    order.receive(vnd(380_000));
    order.cancel();
    expect(order.refundDue.amount).toBe(380_000);
  });

  it('owes back a transfer for an order that is paid in cash', () => {
    const order = place([line()], 'cod');
    order.receive(vnd(380_000));
    expect(order.refundDue.amount).toBe(380_000);
  });

  it('expires at the deadline, not before', () => {
    const order = unpaid();

    expect(() => order.expire(minutesLater(14.99))).toThrow('not overdue');
    order.expire(minutesLater(15));
    expect(order.status).toBe('expired');
  });

  it('never expires once paid', () => {
    const order = unpaid();
    order.receive(vnd(380_000));
    expect(() => order.expire(minutesLater(60))).toThrow('not overdue');
  });

  it('can come back after a late payment, but only a full one', () => {
    const order = unpaid();
    order.expire(minutesLater(15));

    order.receive(vnd(200_000));
    expect(order.canBeReinstated).toBe(false);
    expect(() => order.reinstate()).toThrow('cannot be reinstated');

    order.receive(vnd(180_000));
    expect(order.refundDue.amount).toBe(380_000);
    order.reinstate();
    expect(order.status).toBe('placed');
    expect(order.refundDue.amount).toBe(0);
  });

  it('stays cancelled whatever arrives afterwards', () => {
    const order = unpaid();
    order.cancel();
    order.receive(vnd(380_000));

    expect(order.canBeReinstated).toBe(false);
    expect(order.refundDue.amount).toBe(380_000);
  });
});

describe('Fulfilling an order', () => {
  const vnd = (amount: number) => Money.vnd(amount);
  const paid = () => {
    const order = place([line()], 'bank-transfer');
    order.receive(vnd(380_000));
    return order;
  };

  it('goes from placed to shipping to delivered', () => {
    const order = paid();
    order.ship();
    expect(order.status).toBe('shipping');
    order.deliver();
    expect(order.status).toBe('delivered');
    expect(order.refundDue.amount).toBe(0);
  });

  it('skips no step and never goes back', () => {
    expect(() => place([line()], 'bank-transfer').ship()).toThrow(
      'is awaiting-payment, not placed',
    );
    expect(() => paid().deliver()).toThrow('is placed, not shipping');

    const order = paid();
    order.ship();
    expect(() => order.ship()).toThrow('is shipping, not placed');
    expect(() => order.cancel()).toThrow('already shipping');
  });

  it('owes a prepaying buyer everything when the parcel comes back', () => {
    const order = paid();
    order.ship();
    order.takeBack();
    expect(order.status).toBe('returned');
    expect(order.refundDue.amount).toBe(380_000);
  });

  it('settles a refund once, and only for the exact amount', () => {
    const order = paid();
    order.cancel();

    expect(() => order.refund(vnd(300_000))).toThrow('380000 to refund');
    order.refund(vnd(380_000));
    expect(order.refundDue.amount).toBe(0);
    expect(order.refunded.amount).toBe(380_000);
    expect(() => order.refund(vnd(380_000))).toThrow('0 to refund');
    expect(() => order.refund(vnd(0))).toThrow('0 to refund');
  });

  it('does not count money it has sent back as payment', () => {
    const order = place([line()], 'bank-transfer');
    order.receive(vnd(200_000));
    order.expire(minutesLater(15));
    order.refund(vnd(200_000));

    // 380,000 were received in total, but the shop holds only 180,000.
    order.receive(vnd(180_000));
    expect(order.canBeReinstated).toBe(false);
    expect(order.refundDue.amount).toBe(180_000);
  });
});

describe('findOrderCode', () => {
  it.each([
    'LC9F26V2EV',
    'lc9f26v2ev',
    'LC-9F26V2EV',
    'LC 9F26V2EV',
    'AN NGUYEN TRANSFER LC9F26V2EV REF 5531',
  ])('reads the code from "%s"', (text) => {
    expect(findOrderCode(text)).toBe('LC-9F26V2EV');
  });

  it.each(['', 'paying for my keyboard', 'LC9F26'])(
    'finds none in "%s"',
    (text) => {
      expect(findOrderCode(text)).toBeNull();
    },
  );

  it('recognises every code that can be generated', () => {
    for (let i = 0; i < 200; i += 1) {
      const code = newOrderCode();
      expect(findOrderCode(code.replace('-', ''))).toBe(code);
    }
  });
});
