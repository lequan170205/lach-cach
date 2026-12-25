import { z } from 'zod';

/** How to pay what is still owed on an order. */
export const paymentInstructionsSchema = z.object({
  amountDueVnd: z.int().positive(),
  /** Goes into the transfer message, and is how the money finds the order. */
  reference: z.string(),
  /** Unknown for the simulated bank. */
  bankName: z.string().optional(),
  accountNumber: z.string(),
  accountName: z.string(),
  /** Content of the VietQR code. */
  qrPayload: z.string(),
  expiresAt: z.iso.datetime(),
  /** The bank is simulated: no real money can move. */
  isSandbox: z.boolean(),
});

export const simulateTransferSchema = z.object({
  amountVnd: z.int().positive(),
  content: z.string().max(500),
  /** How many times the bank reports this one transfer. */
  reports: z.int().min(1).max(5).default(1),
});

export type PaymentInstructions = z.infer<typeof paymentInstructionsSchema>;
export type SimulateTransfer = z.input<typeof simulateTransferSchema>;
