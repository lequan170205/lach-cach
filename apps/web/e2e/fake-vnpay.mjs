/**
 * Stands in for VNPay, which the tests cannot reach. It checks what the shop
 * sends and signs its answers on its own, without any code of the shop.
 */
import { createHmac } from 'node:crypto';
import { createServer } from 'node:http';

const { PORT, HASH_SECRET, SHOP_URL, REPORT_URL } = process.env;

const encode = (text) => encodeURIComponent(text).replaceAll('%20', '+');

/** @param {Record<string, string>} parameters */
function sign(parameters) {
  const query = Object.keys(parameters)
    .sort()
    .map((name) => `${encode(name)}=${encode(parameters[name])}`)
    .join('&');
  const signature = createHmac('sha512', HASH_SECRET)
    .update(query)
    .digest('hex');
  return { query, signature };
}

/** @param {Record<string, string>} asked */
function resultFor(asked, code) {
  const { query, signature } = sign({
    vnp_Amount: asked.vnp_Amount,
    vnp_BankCode: 'NCB',
    vnp_CardType: 'ATM',
    vnp_OrderInfo: asked.vnp_OrderInfo,
    vnp_PayDate: asked.vnp_CreateDate,
    vnp_ResponseCode: code,
    vnp_TmnCode: asked.vnp_TmnCode,
    vnp_TransactionNo: String(Date.now()),
    vnp_TransactionStatus: code === '00' ? '00' : '02',
    vnp_TxnRef: asked.vnp_TxnRef,
  });
  return `${query}&vnp_SecureHash=${signature}`;
}

const choices = [
  { label: 'Pay', code: '00', reported: true },
  { label: 'Pay, but lose the report', code: '00', reported: false },
  { label: 'Pay and close the tab', code: '00', reported: true, stays: true },
  { label: 'Card declined', code: '51', reported: true },
  { label: 'Cancel', code: '24', reported: true },
];

createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  const { choice, vnp_SecureHash, ...asked } = Object.fromEntries(
    url.searchParams,
  );
  const page = (/** @type {string} */ body) =>
    response
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .end(`<!doctype html><title>Fake VNPay</title>${body}`);

  if (url.pathname !== '/pay') return page('');
  if (sign(asked).signature !== vnp_SecureHash) {
    return page('<h1>Wrong signature</h1>');
  }
  if (!choice) {
    const links = choices.map(({ label }, index) => {
      url.searchParams.set('choice', String(index));
      return `<p><a href="${url.pathname}${url.search.replaceAll('&', '&amp;')}">${label}</a>`;
    });
    return page(`<h1>${Number(asked.vnp_Amount) / 100} VND</h1>${links}`);
  }

  const { code, reported, stays } = choices[Number(choice)];
  const result = resultFor(asked, code);
  if (reported) {
    const report = await fetch(`${REPORT_URL}?${result}`);
    const { RspCode } = await report.json();
    if (RspCode !== '00') return page(`<h1>Shop answered ${RspCode}</h1>`);
  }
  if (stays) return page('<h1>Paid</h1>');
  // The build does not know the port that the tests give the shop.
  const { pathname } = new URL(asked.vnp_ReturnUrl);
  response
    .writeHead(302, { Location: `${SHOP_URL}${pathname}?${result}` })
    .end();
}).listen(Number(PORT));
