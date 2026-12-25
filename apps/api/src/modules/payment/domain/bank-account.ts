export interface BankAccount {
  /** The six digits that identify a bank in VietQR. */
  bin: string;
  bankName?: string;
  number: string;
  /** Of whoever holds the account. */
  name: string;
  isSandbox: boolean;
}

/**
 * No Vietnamese bank has this BIN, so a banking app refuses the QR code. Someone
 * who scans it out of curiosity cannot send real money to a stranger.
 */
export const SANDBOX_ACCOUNT: BankAccount = {
  bin: '999999',
  number: '0000000000',
  name: 'LACH CACH SANDBOX',
  isSandbox: true,
};
