import { isAuthentic, sign } from './webhook-signature.js';

const secret = 'a-secret-that-is-long-enough-for-tests';
const now = Date.parse('2026-12-23T04:00:00Z');
const body = Buffer.from('{"amountVnd":380000}');

const signed = (timestamp = String(now)) => ({
  timestamp,
  body,
  signature: sign(secret, timestamp, body),
});

describe('isAuthentic', () => {
  it('accepts a fresh request signed with the shared secret', () => {
    expect(isAuthentic(secret, signed(), now)).toBe(true);
  });

  it('rejects a changed body', () => {
    const forged = Buffer.from('{"amountVnd":999999}');
    expect(isAuthentic(secret, { ...signed(), body: forged }, now)).toBe(false);
  });

  it('rejects another secret', () => {
    expect(isAuthentic('another-secret', signed(), now)).toBe(false);
  });

  it('rejects a recorded request sent again later', () => {
    expect(isAuthentic(secret, signed(), now + 6 * 60_000)).toBe(false);
  });

  it('rejects a recorded request with its time moved forward', () => {
    const later = now + 6 * 60_000;
    const replayed = { ...signed(), timestamp: String(later) };
    expect(isAuthentic(secret, replayed, later)).toBe(false);
  });

  it.each(['', 'abc', 'ü'.repeat(64)])(
    'survives the signature "%s"',
    (signature) => {
      expect(isAuthentic(secret, { ...signed(), signature }, now)).toBe(false);
    },
  );

  it('rejects a timestamp that is not a number', () => {
    expect(isAuthentic(secret, signed('soon'), now)).toBe(false);
  });
});
