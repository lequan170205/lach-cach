import { createHmac } from 'node:crypto';
import { SignedVnpayGateway } from './signed-vnpay-gateway.js';

const hashSecret = 'UNITTESTSONLYSECRET0000000000000';
const url = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
const gateway = new SignedVnpayGateway({
  tmnCode: 'TESTSHOP',
  hashSecret,
  url,
});

/** Signed with the npm package `vnpay` 2.5.2, not with our own code. */
const report = {
  vnp_Amount: '118000000',
  vnp_BankCode: 'NCB',
  vnp_BankTranNo: 'VNP14226112',
  vnp_CardType: 'ATM',
  vnp_OrderInfo: 'Lach Cach order LC7K3M9QX2',
  vnp_PayDate: '20261225153500',
  vnp_ResponseCode: '00',
  vnp_TmnCode: 'TESTSHOP',
  vnp_TransactionNo: '14226112',
  vnp_TransactionStatus: '00',
  vnp_TxnRef: 'LC7K3M9QX2a1b2c3d4',
  vnp_SecureHash:
    '637c59db50560f7edd542dd7eea668f69e9624747f1defe252110995df5e5847f480cd5b0b02e65eba31a1f80d153a74a01eb2e251f57a53aa4411cd80e21dfe',
};

/** For reports that differ from the one above. All values are plain words. */
const signed = (changes: Partial<typeof report>) => {
  const { vnp_SecureHash: _, ...rest } = { ...report, ...changes };
  const query = Object.entries(rest)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([name, value]) => `${name}=${value.replaceAll(' ', '+')}`)
    .join('&');
  return {
    ...rest,
    vnp_SecureHash: createHmac('sha512', hashSecret)
      .update(query)
      .digest('hex'),
  };
};

describe('SignedVnpayGateway', () => {
  it('asks for a payment exactly as the npm package `vnpay` does', () => {
    const page = gateway.pageFor({
      reference: 'LC7K3M9QX2a1b2c3d4',
      amountVnd: 1_180_000,
      description: 'Lach Cach order LC7K3M9QX2',
      returnUrl: 'https://shop.example/orders/vnpay',
      ipAddress: '113.161.1.2',
      // Half past three in the afternoon in Vietnam.
      startsAt: new Date('2026-12-25T08:30:00Z'),
      expiresAt: new Date('2026-12-25T08:45:00Z'),
    });

    expect(page).toBe(
      `${url}?vnp_Amount=118000000&vnp_Command=pay&vnp_CreateDate=20261225153000&vnp_CurrCode=VND&vnp_ExpireDate=20261225154500&vnp_IpAddr=113.161.1.2&vnp_Locale=en&vnp_OrderInfo=Lach+Cach+order+LC7K3M9QX2&vnp_OrderType=other&vnp_ReturnUrl=https%3A%2F%2Fshop.example%2Forders%2Fvnpay&vnp_TmnCode=TESTSHOP&vnp_TxnRef=LC7K3M9QX2a1b2c3d4&vnp_Version=2.1.0&vnp_SecureHash=94f56af68a7f50515c546b0ede9d5bc7d50b4a10f62e1b5d92df4470213b3f5a37afd0a82d85e2af701b7732d9f5065f72e5e369184e5a07e1fdf7824f61f313`,
    );
  });

  it('understands a payment', () => {
    expect(gateway.read(report)).toEqual({
      reference: 'LC7K3M9QX2a1b2c3d4',
      amountVnd: 1_180_000,
      outcome: 'paid',
      transactionNumber: '14226112',
    });
  });

  it('reads the same from a report with other parameters around it', () => {
    expect(
      gateway.read({
        utm_source: 'x',
        ...report,
        vnp_SecureHash: report.vnp_SecureHash.toUpperCase(),
        vnp_SecureHashType: 'HMACSHA512',
        vnp_Bill_Mobile: '',
      }),
    ).toEqual(gateway.read(report));
  });

  it.each([
    ['24', '02', 'cancelled'],
    ['51', '02', 'failed'],
    // The money left the buyer, but VNPay suspects fraud. A person decides.
    ['07', '07', 'failed'],
    ['00', '01', 'failed'],
  ])(
    'takes answer %s with status %s as %s',
    (vnp_ResponseCode, vnp_TransactionStatus, outcome) => {
      const result = gateway.read(
        signed({ vnp_ResponseCode, vnp_TransactionStatus }),
      );
      expect(result?.outcome).toBe(outcome);
    },
  );

  it.each(Object.keys(report))('notices a changed %s', (name) => {
    expect(gateway.read({ ...report, [name]: '1' })).toBeNull();
  });

  it.each(['', 'abc', 'ü'.repeat(128)])(
    'survives the signature "%s"',
    (vnp_SecureHash) => {
      expect(gateway.read({ ...report, vnp_SecureHash })).toBeNull();
    },
  );

  it('does not take its own request for a report, although it is signed', () => {
    const page = gateway.pageFor({
      reference: 'LC7K3M9QX2a1b2c3d4',
      amountVnd: 1_180_000,
      description: 'Lach Cach order LC7K3M9QX2',
      returnUrl: 'https://shop.example/orders/vnpay',
      ipAddress: '113.161.1.2',
      startsAt: new Date(),
      expiresAt: new Date(),
    });
    const parameters = Object.fromEntries(new URL(page).searchParams);
    expect(gateway.read(parameters)).toBeNull();
  });

  it('refuses a report for another shop', () => {
    expect(gateway.read(signed({ vnp_TmnCode: 'OTHERONE' }))).toBeNull();
  });

  it('knows real money from play money', () => {
    const at = (page: string) =>
      new SignedVnpayGateway({ tmnCode: 'TESTSHOP', hashSecret, url: page });
    expect(at(url).isSandbox).toBe(true);
    expect(at('https://pay.vnpay.vn/vpcpay.html').isSandbox).toBe(false);
  });
});
