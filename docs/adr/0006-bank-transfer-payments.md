# 6. Payment by bank transfer

## Context

A bank transfer is not like a card payment: the shop does not control how much the buyer sends, when, or with which message. The bank reports a transfer only after the money has arrived, and it may report late or more than once.

## Decision

**An order paid by transfer holds its goods for 15 minutes.** Stock is subtracted when the order is placed, so whoever pays in time gets the goods. The goods of expired orders go back right before the API answers its next request, at most once every 5 seconds. Whoever looks at an order or at the stock therefore sees the truth, without a background timer (ADR 0010 says why).

**Money that arrived is always recorded**, whatever the state of the order. The part that the order does not use is due for a refund, and it is always computed from the state, the amount received and the amount refunded. The database keeps a copy of the result only so that staff can find orders with a refund due. The copy is rewritten whenever the order is saved, and the business rules never read it.

| Situation                           | Result                                                    |
| ----------------------------------- | --------------------------------------------------------- |
| Too little                          | Keeps waiting, and a new QR code asks only for the rest   |
| Too much                            | Confirms the order and records the excess as a refund due |
| Late, and the goods are still there | Brings the order back and subtracts the stock again       |
| Late, and the goods are gone        | The order stays expired, and all the money is due back    |
| The order was cancelled             | All the money is due back                                 |
| The message has an unknown code     | Stays in the ledger for a person to look at               |
| The message has no code at all      | Is not stored, as it has nothing to do with the shop      |

**A transfer counts once.** The transaction number of the bank is the primary key of `bank_transfers`. The ledger entry and the payment of the order share a transaction: if the server dies in between, neither has happened, and the next report of the bank is handled as new.

**The webhook needs a signature**, HMAC-SHA256 over the time of sending and the exact bytes of the body, in the format of SePay ([ADR 0020](0020-real-bank-account.md)). Requests older than 5 minutes are refused, so a recorded one cannot be sent again later.

**Payment and expiry do not step on each other**, because both lock the order row before changing its state. The search for expired orders uses `FOR UPDATE SKIP LOCKED`, so it can run on several servers at once.

**The simulated bank takes no shortcut.** It signs and sends its webhook over HTTP like any third party, so the demo runs the code that a real bank would use. Once a real account is configured, the simulated bank answers 404.

## Verification

Integration tests report one transfer 20 times at once, send 10 small transfers at once, run 5 expiry rounds in parallel, and let the money arrive at the very moment the order expires. Each of these four changes turns a test red: no duplicate check, no lock when money arrives, no lock when an order expires, and no savepoint when the stock cannot be subtracted again.

## Trade-offs

- **Someone who never pays can hold goods for up to 15 minutes.** There is no limit yet on unpaid orders per person.
- **Refunds are made by hand.** A payment report cannot send money, so the system only computes what is due and records the transaction number once an admin has sent it.
- **The order page asks the server every 3 seconds** instead of using a WebSocket: simpler, and fast enough for a bank transfer.
