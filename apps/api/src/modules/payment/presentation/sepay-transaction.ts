import { z } from 'zod';
import type { BankTransfer } from '../application/transfer-ledger.js';

const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * What the shop needs from SePay's report about a transaction, see
 * https://developer.sepay.vn/en/sepay-webhooks/tich-hop-webhook.
 */
export const sepayTransactionSchema = z.object({
  /** The same in every report about one transaction. */
  id: z.int().nonnegative(),
  transferType: z.enum(['in', 'out']),
  transferAmount: z.int().positive(),
  /** The transfer message, to which banks like to add text of their own. */
  content: z.string(),
  /** In Vietnam, like "2024-07-02 11:08:33". */
  transactionDate: z
    .string()
    .regex(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/)
    .refine((time) => !Number.isNaN(fromVietnamTime(time).getTime())),
});

export type SepayTransaction = z.infer<typeof sepayTransactionSchema>;

export function toBankTransfer(transaction: SepayTransaction): BankTransfer {
  return {
    id: String(transaction.id),
    amountVnd: transaction.transferAmount,
    content: transaction.content,
    occurredAt: fromVietnamTime(transaction.transactionDate),
  };
}

const fromVietnamTime = (time: string) =>
  new Date(`${time.replace(' ', 'T')}+07:00`);

export const vietnamTime = (time: Date) =>
  new Date(time.getTime() + VIETNAM_OFFSET_MS)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');
