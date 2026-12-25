export interface VnpayPayment {
  reference: string;
  orderId: string;
  amountVnd: number;
}

/** Every payment that was started at VNPay. */
export abstract class VnpayPayments {
  abstract add(payment: VnpayPayment): Promise<void>;
  /** Makes others wait who ask for the same payment, until this one is done. */
  abstract findForUpdate(
    reference: string,
  ): Promise<(VnpayPayment & { isPaid: boolean }) | null>;
  abstract markPaid(
    reference: string,
    transactionNumber: string,
  ): Promise<void>;
}
