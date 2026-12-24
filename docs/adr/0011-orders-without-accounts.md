# 11. Helping customers without accounts

## Context

Customers see an order at an address with a random UUID ([ADR 0005](0005-cart-in-a-cookie.md)). Closing the tab or changing devices loses that address, and the shop has no email to send it to. Customers also need a place to ask questions, return goods and report faults.

## Decision

- Customers find an order again with its **code and the phone number** on it. Both are needed, because the code is in the message of the bank transfer and others may see it.
- A wrong code and a wrong phone number get **the same answer**. The API does not reveal that a code exists.
- Both are sent with `POST`, so they do not stay in the browser history or in server logs.
- Messages from the contact page are stored in the database and shown in the admin area until someone marks them as answered. The shop answers by phone.
- A phone number can send 5 messages an hour, and the shop accepts 100 an hour in total. The API has no limit per IP address, because all requests come through the web server.
- Orders have limits too, because an order takes stock before anybody pays. A phone number can place **5 orders an hour** and order **12 of one product a day**, however many orders it splits them into. Twelve is what the largest kit takes when its switches come in boxes of ten. The shop accepts 60 orders an hour in total. Cancelled orders give their units back.
- The order is stored first and counted afterwards, in the same transaction and behind a lock on the phone number (`pg_advisory_xact_lock`). Orders sent at the same moment are therefore counted one after the other, and a retry still gets its first order back.

## Trade-offs

- Anyone who knows both the code and the phone number can see and cancel the order. In return, customers need no account.
- Someone with many phone numbers can use up a shared limit, and real customers then wait for the next hour. If that happens, it is time for a CAPTCHA.
- Messages are counted before they are written, so a few sent at the same moment can slip past the limit. A few too many do no harm. The same is true for the 60 orders of the whole shop, but not for the limits per phone number.
