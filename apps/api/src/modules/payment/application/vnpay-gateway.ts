export interface VnpayRequest {
  reference: string;
  amountVnd: number;
  /** Letters without accents, digits and spaces only. */
  description: string;
  returnUrl: string;
  ipAddress: string;
  startsAt: Date;
  expiresAt: Date;
}

/** What VNPay says about one payment. */
export interface VnpayResult {
  reference: string;
  amountVnd: number;
  outcome: 'paid' | 'cancelled' | 'failed';
  transactionNumber: string;
}

/** Speaks VNPay's protocol. */
export abstract class VnpayGateway {
  abstract readonly isSandbox: boolean;
  /** @returns the page where the buyer pays. */
  abstract pageFor(request: VnpayRequest): string;
  /** @returns null unless VNPay itself signed these parameters. */
  abstract read(
    parameters: Readonly<Record<string, string>>,
  ): VnpayResult | null;
}
