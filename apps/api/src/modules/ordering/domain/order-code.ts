/** No I, L, O or U: they get misread as 1, 1, 0 and V. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Banks change case and drop dashes in transfer messages. */
export function findOrderCode(text: string): string | null {
  const match = new RegExp(`LC[\\s-]*([${ALPHABET}]{8})`).exec(
    text.toUpperCase(),
  );
  return match ? `LC-${match[1]}` : null;
}

export function newOrderCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  // 256 is a multiple of 32, so every character is equally likely.
  return `LC-${Array.from(bytes, (byte) => ALPHABET[byte % 32]).join('')}`;
}
