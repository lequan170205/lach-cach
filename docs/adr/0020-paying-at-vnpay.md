# 20. Paying at VNPay

## Context

Until now a buyer could pay by bank transfer, with a bank that is simulated until a real account is configured (ADR 0006), or in cash. Many buyers in Vietnam expect to pay by card or wallet through a gateway. VNPay is a common one and has a free sandbox, so the whole way can be tried without real money.

VNPay takes the buyer to its own page. Afterwards it reports the result in two ways: it calls the API directly (it calls this IPN), and it sends the buyer back with the same facts in the address. Both carry an HMAC-SHA512 signature.

## Decision

**An order for VNPay follows the rules of a bank transfer.** It holds its goods for 15 minutes, and VNPay is told the same deadline. Money that arrives late, twice or after cancelling ends in the states of ADR 0006. The domain needed one more word, `vnpay`, and no new rule.

**Either report is enough.** VNPay advises to trust only its own call, because buyers may never come back and many shops do not check the signature of the address. Here both go through the same check and the same use case. The first one counts and the other changes nothing. So an order is confirmed even when the call gets lost, or when nobody has entered the address for it yet.

**Every try has its own reference**, which is stored with the order and the amount before the buyer leaves. VNPay accepts a reference only once, so whoever cancels and tries again needs a new one. A result for an unknown reference or with another amount is refused, even with a valid signature. The row is locked while a result is recorded, which makes repeated reports harmless.

**A request is not a result.** The address that leads to VNPay is signed with the same secret, and the buyer can see it. It is refused as a report because it names no result.

**Without an account, VNPay does not exist.** The module is not loaded, its routes answer 404, the checkout does not offer it, and an order for it is refused.

**The signature is written by hand**, in about 20 lines, instead of with a library. The unit tests compare it with addresses that the npm package `vnpay` has signed.

## Verification

Integration tests send one result 20 times at once through both ways, pay twice in two tabs, pay after the deadline, and try forged, changed, foreign and unknown results. In the browser tests, a small stand-in for VNPay checks and signs with code of its own. It can lose its report, or keep the buyer from coming back.

## Trade-offs

- **Refunds are made by hand** in the merchant portal of VNPay, and then recorded like those of a transfer. VNPay has an API for it, but an automatic refund deserves a second pair of eyes first.
- **If both reports get lost, the order expires** although the buyer has paid, until a person looks into the portal. Asking VNPay about open payments before they expire would close this gap.
- A payment that VNPay suspects of fraud (answer 07) counts as failed, although the money has left the buyer. A person has to decide in the portal.
- After placing the order there is one more click before VNPay opens. The order page needs it to show the test card of the sandbox.
