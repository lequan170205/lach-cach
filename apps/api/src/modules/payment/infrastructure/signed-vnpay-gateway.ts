import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  VnpayGateway,
  type VnpayRequest,
  type VnpayResult,
} from '../application/vnpay-gateway.js';

export interface VnpayMerchant {
  /** Names the shop. VNPay calls it the terminal. */
  tmnCode: string;
  hashSecret: string;
  /** The page where buyers pay. */
  url: string;
}

const LIVE_HOST = 'pay.vnpay.vn';
const SUCCESS = '00';
const CANCELLED_BY_BUYER = '24';

/** Version 2.1.0 of the protocol. */
export class SignedVnpayGateway extends VnpayGateway {
  constructor(private readonly merchant: VnpayMerchant) {
    super();
  }

  get isSandbox(): boolean {
    return new URL(this.merchant.url).hostname !== LIVE_HOST;
  }

  pageFor(request: VnpayRequest): string {
    const query = canonical({
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: this.merchant.tmnCode,
      vnp_Amount: String(request.amountVnd * 100),
      vnp_CurrCode: 'VND',
      vnp_TxnRef: request.reference,
      vnp_OrderInfo: request.description,
      vnp_OrderType: 'other',
      vnp_Locale: 'en',
      vnp_ReturnUrl: request.returnUrl,
      vnp_IpAddr: request.ipAddress,
      vnp_CreateDate: vietnamTime(request.startsAt),
      vnp_ExpireDate: vietnamTime(request.expiresAt),
    });
    return `${this.merchant.url}?${query}&vnp_SecureHash=${this.sign(query)}`;
  }

  read(parameters: Readonly<Record<string, string>>): VnpayResult | null {
    const {
      vnp_SecureHash: signature = '',
      vnp_SecureHashType: _,
      ...signed
    } = parameters;
    if (!this.isGenuine(canonical(signed), signature)) return null;

    // An address of ours carries a valid signature as well, but no result.
    const { vnp_TxnRef, vnp_ResponseCode, vnp_TransactionStatus } = signed;
    const hundredths = Number(signed.vnp_Amount);
    if (
      signed.vnp_TmnCode !== this.merchant.tmnCode ||
      !vnp_TxnRef ||
      !vnp_ResponseCode ||
      !vnp_TransactionStatus ||
      !Number.isSafeInteger(hundredths)
    ) {
      return null;
    }
    return {
      reference: vnp_TxnRef,
      amountVnd: hundredths / 100,
      outcome:
        vnp_ResponseCode === SUCCESS && vnp_TransactionStatus === SUCCESS
          ? 'paid'
          : vnp_ResponseCode === CANCELLED_BY_BUYER
            ? 'cancelled'
            : 'failed',
      transactionNumber: signed.vnp_TransactionNo ?? '',
    };
  }

  private sign(query: string): string {
    return createHmac('sha512', this.merchant.hashSecret)
      .update(query)
      .digest('hex');
  }

  private isGenuine(query: string, signature: string): boolean {
    const expected = Buffer.from(this.sign(query));
    const actual = Buffer.from(signature.toLowerCase());
    return (
      expected.length === actual.length && timingSafeEqual(expected, actual)
    );
  }
}

/** The form that both sides sign: by name, URL-encoded, without empty values. */
function canonical(parameters: Readonly<Record<string, string>>): string {
  const query = new URLSearchParams(
    Object.entries(parameters).filter(
      ([name, value]) => name.startsWith('vnp_') && value !== '',
    ),
  );
  query.sort();
  return query.toString();
}

/** As yyyyMMddHHmmss. Vietnam has no summer time. */
function vietnamTime(date: Date): string {
  const shifted = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 19).replace(/\D/g, '');
}
