import { createHmac, timingSafeEqual } from 'node:crypto';

export const TIMESTAMP_HEADER = 'x-bank-timestamp';
export const SIGNATURE_HEADER = 'x-bank-signature';

/** Old requests are refused, so a recorded one cannot be replayed later. */
const MAX_AGE_MS = 5 * 60 * 1000;

/** The time is part of what is signed, or it could be changed on the way. */
export function sign(secret: string, timestamp: string, body: Buffer): string {
  return createHmac('sha256', secret)
    .update(`${timestamp}.`)
    .update(body)
    .digest('hex');
}

export function isAuthentic(
  secret: string,
  request: { timestamp: string; signature: string; body: Buffer },
  now = Date.now(),
): boolean {
  const age = Math.abs(now - Number(request.timestamp));
  // Written this way round so that NaN counts as too old.
  if (!(age <= MAX_AGE_MS)) return false;

  const expected = Buffer.from(sign(secret, request.timestamp, request.body));
  const actual = Buffer.from(request.signature);
  // Takes equally long wherever the first difference is, and so reveals nothing.
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
