# 5. The cart is a cookie, and prevents duplicate orders

## Context

Customers do not need an account. When they press "Place order", the connection can drop after the order was created but before the browser hears about it. Pressing again must not make a second order.

## Decision

- The `cart` cookie stores only SKUs and quantities. **The API always computes the prices**, so editing the cookie does not change them.
- The cart has a random `id` that **changes whenever its contents change**. It is the `Idempotency-Key` of the order. Sending the same cart again, even from another tab, always leads to the same order.
- The database has a `UNIQUE` constraint on the key. The order is written **before** the stock is subtracted, so a duplicate stops before it touches the stock.
- The request carries the total that the customer saw. If the real one differs, the API refuses instead of quietly charging a new price.
- Customers see and cancel an order at an address with a random UUID. The page is `noindex` and `no-referrer`.

## Trade-offs

- The cart does not follow the customer to another device.
- Adding to the cart reserves nothing. Stock is subtracted when the order is placed, and customers are told if something sold out while they filled in the form.
- Anyone with the address of an order page can see that order. That is acceptable while there are no accounts.
