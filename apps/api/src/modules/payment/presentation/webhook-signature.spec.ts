import { isAuthentic, sign } from './webhook-signature.js';

const secret = 'a-secret-that-is-long-enough-for-tests';
const now = Date.parse('2026-12-23T04:00:00Z');
const body = Buffer.from('{"amountVnd":380000}');

const seconds = (time: number) => String(time / 1000);

const signed = (timestamp = seconds(now)) => ({
  timestamp,
  body,
  signature: sign(secret, timestamp, body),
});

describe('sign', () => {
  it('writes the signature the way SePay does', () => {
    // printf '1782100800.{"id":92704}' | openssl dgst -sha256 -hmac "$secret"
    expect(sign(secret, '1782100800', Buffer.from('{"id":92704}'))).toBe(
      'sha256=55321934d7651ab97d35894c7109597c5b4f0b97a57c6397e52c78b634b5da88',
    );
  });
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
    const replayed = { ...signed(), timestamp: seconds(later) };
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
