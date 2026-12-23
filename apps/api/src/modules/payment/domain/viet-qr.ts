import type { BankAccount } from './bank-account.js';

/**
 * Content of a VietQR code: the EMVCo merchant format, in which every field is
 * a two-digit id, a two-digit length and the value.
 */
export function vietQrPayload(
  account: BankAccount,
  amountVnd: number,
  message: string,
): string {
  const beneficiary = field('00', account.bin) + field('01', account.number);
  const body =
    field('00', '01') + // format version
    field('01', '12') + // meant to be paid once
    field(
      '38',
      field('00', 'A000000727') + // NAPAS
        field('01', beneficiary) +
        field('02', 'QRIBFTTA'), // transfer to an account
    ) +
    field('53', '704') + // VND
    field('54', String(amountVnd)) +
    field('58', 'VN') +
    field('62', field('08', message)) +
    '6304'; // the checksum covers its own id and length

  return body + crc16(body);
}

const field = (id: string, value: string) =>
  id + String(value.length).padStart(2, '0') + value;

/** CRC-16/CCITT-FALSE, as EMVCo prescribes. */
export function crc16(text: string): string {
  let crc = 0xffff;
  for (const char of text) {
    crc ^= char.charCodeAt(0) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
    }
    crc &= 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
