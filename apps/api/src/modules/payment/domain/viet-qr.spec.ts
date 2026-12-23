import { SANDBOX_ACCOUNT } from './bank-account.js';
import { crc16, vietQrPayload } from './viet-qr.js';

/** Splits a payload back into its fields, as a banking app would. */
function parse(payload: string): Record<string, string> {
  const fields: Record<string, string> = {};
  let position = 0;
  while (position < payload.length) {
    const id = payload.slice(position, position + 2);
    const length = Number(payload.slice(position + 2, position + 4));
    fields[id] = payload.slice(position + 4, position + 4 + length);
    position += 4 + length;
  }
  return fields;
}

describe('crc16', () => {
  it('matches the published check value of CRC-16/CCITT-FALSE', () => {
    expect(crc16('123456789')).toBe('29B1');
  });

  it('keeps leading zeros', () => {
    const checksums = Array.from({ length: 200 }, (_, i) => crc16(String(i)));
    expect(checksums.every((checksum) => checksum.length === 4)).toBe(true);
  });
});

describe('vietQrPayload', () => {
  const payload = vietQrPayload(SANDBOX_ACCOUNT, 380_000, 'LC9F26V2EV');

  it('carries the account, the amount and the message', () => {
    const fields = parse(payload);
    const merchant = parse(fields['38']!);

    expect(fields['54']).toBe('380000');
    expect(fields['53']).toBe('704');
    expect(parse(fields['62']!)['08']).toBe('LC9F26V2EV');
    expect(merchant['00']).toBe('A000000727');
    expect(parse(merchant['01']!)).toEqual({
      '00': '999999',
      '01': '0000000000',
    });
  });

  it('ends with a checksum over everything before it', () => {
    expect(payload.slice(-4)).toBe(crc16(payload.slice(0, -4)));
  });
});
