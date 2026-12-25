# 20. A real bank account, watched by SePay

## Context

The QR code of an order named a bank that does not exist, so nobody could scan it and pay. Vietnamese banks do not tell a small shop when money arrives. A payment gateway does, but takes the buyer away from the order page. VNPay's sandbox needed an account whose activation email never came, and a test payment in ZaloPay's sandbox never finished.

## Decision

**SePay watches the account.** It connects ordinary personal accounts at ten banks and calls a webhook for every transaction. The money goes straight to the account and never passes through SePay.

**There is one way in.** The webhook speaks the format of SePay, and so does the simulated bank. Trying the demo therefore runs the same signature check, the same parsing and the same bookkeeping as a real transfer. The two differ only in the account that the QR code names.

**The account decides which bank is in charge.** Once it is set, the simulated bank answers 404, because anyone could use it to pay for free.

**Only transfers with an order code are stored.** SePay reports everything that arrives on the account, and on a personal one most of that is private.

**The order page says that the money is real and that nothing is shipped.** The shop looks real enough for a stranger to pay in good faith.

## Verification

The tests send the example from SePay's documentation, signed as described there, and compare the QR code with one written by another VietQR library. The simulated bank uses numbers far above those of SePay, so that a real transfer can never be mistaken for an old simulated one.

## Trade-offs

- **SePay gives up after about half an hour.** If the server is unreachable for longer, someone has to send the missed reports again from SePay's website.
- **A message without its code goes unnoticed by the shop.** It is still in SePay's list of transactions.
- **The simulated bank and the real one exclude each other.** While the real account is set, visitors can try the shop only with cash on delivery.
