import {
  ConflictError,
  DomainError,
} from '../../../shared/domain/domain-error.js';
import { Money } from '../../../shared/domain/money.js';
import { shippingFee } from './shipping-policy.js';

export type PaymentMethod = 'cod' | 'bank-transfer' | 'vnpay';

/**
 * awaiting-payment ──paid──▶ placed ──▶ shipping ──▶ delivered
 *        │                     │            └──not accepted──▶ returned
 *        ├──────────▶ cancelled ◀
 *        └──too late──▶ expired ──paid after all, stock left──▶ placed
 */
export type OrderStatus =
  | 'awaiting-payment'
  | 'placed'
  | 'shipping'
  | 'delivered'
  | 'returned'
  | 'expired'
  | 'cancelled';

/** How long unpaid orders keep others from buying the same goods. */
const PAYMENT_WINDOW_MS = 15 * 60 * 1000;

/** Names and price are copied at purchase, so later edits never reach them. */
export interface OrderLine {
  sku: string;
  productName: string;
  variantName: string;
  unitPrice: Money;
  quantity: number;
}

export interface Contact {
  recipient: string;
  phone: string;
  address: string;
  note: string;
}

interface OrderProps {
  id: string;
  /** Short enough to read out over the phone. */
  code: string;
  contact: Contact;
  lines: readonly OrderLine[];
  shipping: Money;
  placedAt: Date;
  paymentMethod: PaymentMethod;
  /** When an unpaid order gives its stock back. Null for cash on delivery. */
  expiresAt: Date | null;
}

export class Order {
  private constructor(
    private readonly props: OrderProps,
    private _status: OrderStatus,
    private _received: Money,
    private _refunded: Money,
  ) {}

  static place(props: Omit<OrderProps, 'shipping' | 'expiresAt'>): Order {
    if (props.lines.length === 0) {
      throw new DomainError('EMPTY_ORDER', 'An order needs at least one line');
    }
    if (props.lines.some(({ quantity }) => !isWholeUnits(quantity))) {
      throw new DomainError(
        'INVALID_QUANTITY',
        'Quantities must be positive whole numbers',
      );
    }
    if (new Set(props.lines.map(({ sku }) => sku)).size < props.lines.length) {
      throw new DomainError(
        'DUPLICATE_LINE',
        'Each SKU may appear only once in an order',
      );
    }
    const shipping = shippingFee(subtotalOf(props.lines));
    if (props.paymentMethod === 'cod') {
      return new Order(
        { ...props, shipping, expiresAt: null },
        'placed',
        Money.vnd(0),
        Money.vnd(0),
      );
    }
    const expiresAt = new Date(props.placedAt.getTime() + PAYMENT_WINDOW_MS);
    return new Order(
      { ...props, shipping, expiresAt },
      'awaiting-payment',
      Money.vnd(0),
      Money.vnd(0),
    );
  }

  /** Rebuilds a stored order. Its rules were checked when it was placed. */
  static restore(
    props: OrderProps,
    status: OrderStatus,
    received: Money,
    refunded: Money,
  ): Order {
    return new Order(props, status, received, refunded);
  }

  get id() {
    return this.props.id;
  }
  get code() {
    return this.props.code;
  }
  get contact() {
    return this.props.contact;
  }
  get lines() {
    return this.props.lines;
  }
  get placedAt() {
    return this.props.placedAt;
  }
  get paymentMethod() {
    return this.props.paymentMethod;
  }
  get expiresAt() {
    return this.props.expiresAt;
  }
  get status() {
    return this._status;
  }
  get subtotal() {
    return subtotalOf(this.props.lines);
  }
  get shipping() {
    return this.props.shipping;
  }
  get total() {
    return this.subtotal.plus(this.shipping);
  }

  /** Everything the buyer has transferred for this order. */
  get received() {
    return this._received;
  }

  /** Everything the shop has sent back. */
  get refunded() {
    return this._refunded;
  }

  private get held(): Money {
    return this._received.minus(this._refunded);
  }

  /** Money that was sent back no longer pays for anything. */
  get isFullyPaid(): boolean {
    return this.held.isAtLeast(this.total);
  }

  /** Money the shop holds without owing goods for it. */
  get refundDue(): Money {
    switch (this._status) {
      case 'awaiting-payment':
        return Money.vnd(0);
      case 'placed':
      case 'shipping':
      case 'delivered':
        return this.paymentMethod === 'cod'
          ? this.held
          : this.held.minus(this.total);
      case 'returned':
      case 'expired':
      case 'cancelled':
        return this.held;
    }
  }

  /**
   * Money that has arrived is always recorded, whatever the status. The part
   * the order cannot use shows up in `refundDue`.
   */
  receive(amount: Money): void {
    this._received = this._received.plus(amount);
    if (this._status === 'awaiting-payment' && this.isFullyPaid) {
      this._status = 'placed';
    }
  }

  /** The buyer paid in full, but only after the order had expired. */
  get canBeReinstated(): boolean {
    return this._status === 'expired' && this.isFullyPaid;
  }

  /** The caller must have reserved the stock again. */
  reinstate(): void {
    if (!this.canBeReinstated) {
      throw new ConflictError(
        'ORDER_NOT_REINSTATABLE',
        `Order ${this.code} is ${this._status} and cannot be reinstated`,
      );
    }
    this._status = 'placed';
  }

  expire(now: Date): void {
    if (
      this._status !== 'awaiting-payment' ||
      !this.expiresAt ||
      now < this.expiresAt
    ) {
      throw new ConflictError(
        'ORDER_NOT_OVERDUE',
        `Order ${this.code} is not overdue`,
      );
    }
    this._status = 'expired';
  }

  cancel(): void {
    if (this._status !== 'placed' && this._status !== 'awaiting-payment') {
      throw new ConflictError(
        'ORDER_NOT_CANCELLABLE',
        `Order ${this.code} is already ${this._status}`,
      );
    }
    this._status = 'cancelled';
  }

  ship(): void {
    this.advance('placed', 'shipping');
  }

  deliver(): void {
    this.advance('shipping', 'delivered');
  }

  /** Nobody took the parcel. The caller puts the stock back on sale. */
  takeBack(): void {
    this.advance('shipping', 'returned');
  }

  private advance(from: OrderStatus, to: OrderStatus): void {
    if (this._status !== from) {
      throw new ConflictError(
        'ORDER_STATUS_CHANGED',
        `Order ${this.code} is ${this._status}, not ${from}`,
        { status: this._status },
      );
    }
    this._status = to;
  }

  /**
   * Records money that was sent back. Only the exact amount due is accepted, so
   * when two people settle the same refund, the second one is turned down.
   */
  refund(amount: Money): void {
    if (amount.amount === 0 || !amount.equals(this.refundDue)) {
      throw new ConflictError(
        'REFUND_DUE_CHANGED',
        `Order ${this.code} has ${this.refundDue.amount} to refund, not ${amount.amount}`,
        { refundDueVnd: this.refundDue.amount },
      );
    }
    this._refunded = this._refunded.plus(amount);
  }

  /** Whether a request asks for exactly what this order already contains. */
  isFor(
    lines: readonly { sku: string; quantity: number }[],
    contact: Contact,
    paymentMethod: PaymentMethod,
  ): boolean {
    const quantities = new Map(lines.map((line) => [line.sku, line.quantity]));
    return (
      this.paymentMethod === paymentMethod &&
      quantities.size === this.lines.length &&
      this.lines.every((line) => quantities.get(line.sku) === line.quantity) &&
      this.contact.recipient === contact.recipient &&
      this.contact.phone === contact.phone &&
      this.contact.address === contact.address &&
      this.contact.note === contact.note
    );
  }
}

const isWholeUnits = (quantity: number) =>
  Number.isSafeInteger(quantity) && quantity > 0;

const subtotalOf = (lines: readonly OrderLine[]) =>
  lines.reduce(
    (sum, line) => sum.plus(line.unitPrice.times(line.quantity)),
    Money.vnd(0),
  );
