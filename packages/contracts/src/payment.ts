import { z } from 'zod';

/** How to pay what is still owed on an order. */
export const paymentInstructionsSchema = z.object({
  amountDueVnd: z.int().positive(),
  /** Goes into the transfer message, and is how the money finds the order. */
  reference: z.string(),
  accountNumber: z.string(),
  accountName: z.string(),
  /** Content of the VietQR code. */
  qrPayload: z.string(),
  expiresAt: z.iso.datetime(),
  /** The bank is simulated: no real money can move. */
  isSandbox: z.boolean(),
});

/** What the bank reports when money arrives on the shop's account. */
export const bankTransferSchema = z.object({
  /** The bank's id. The same transfer may be reported more than once. */
  id: z.string().min(1).max(100),
  amountVnd: z.int().positive(),
  content: z.string().max(500),
  occurredAt: z.iso.datetime(),
});

/** What is still owed on an order that is paid at VNPay. */
export const vnpayDueSchema = z.object({
  amountDueVnd: z.int().positive(),
  expiresAt: z.iso.datetime(),
  /** Only test cards work: no real money can move. */
  isSandbox: z.boolean(),
});

export const startVnpaySchema = z.object({
  /** VNPay sends the buyer back here, with the result in the address. */
  returnUrl: z.url({ protocol: /^https?$/ }).max(255),
  /** VNPay insists on knowing where the buyer is. */
  ipAddress: z.union([z.ipv4(), z.ipv6()]),
});

export const vnpayPageSchema = z.object({ url: z.url() });

/** The parameters of an address that VNPay sent the buyer back to. */
export const vnpayParametersSchema = z.record(z.string(), z.string());

export const vnpayOutcomeSchema = z.object({
  orderId: z.uuid(),
  outcome: z.enum(['paid', 'cancelled', 'failed']),
});

export const simulateTransferSchema = z.object({
  amountVnd: z.int().positive(),
  content: z.string().max(500),
  /** How many times the bank reports this one transfer. */
  reports: z.int().min(1).max(5).default(1),
});

export type PaymentInstructions = z.infer<typeof paymentInstructionsSchema>;
export type BankTransfer = z.infer<typeof bankTransferSchema>;
export type VnpayDue = z.infer<typeof vnpayDueSchema>;
export type StartVnpay = z.infer<typeof startVnpaySchema>;
export type VnpayPage = z.infer<typeof vnpayPageSchema>;
export type VnpayOutcome = z.infer<typeof vnpayOutcomeSchema>;
export type SimulateTransfer = z.input<typeof simulateTransferSchema>;
