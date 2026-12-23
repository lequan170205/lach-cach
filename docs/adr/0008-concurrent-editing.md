# 8. Several people working on the same data

## Context

Two staff members can open the same order, two admins can edit the same product, and customers keep buying while someone counts the stock. Whoever saves last must not silently undo the work of whoever saved first.

## Decision

Each kind of data has its own answer, because a collision costs something different each time.

| Data     | How                                                                           | On a collision                                                |
| -------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Orders   | Lock the row, then check that the step is still allowed                       | The second person is told and sees the new state              |
| Products | The form sends the version it was opened with, and the API refuses an old one | The second person is told, reloads and goes on                |
| Stock    | Send the **difference** (+20, -3), never the final number                     | None: orders placed during the count are still counted        |
| Refunds  | The form sends the amount on the screen, and the API refuses if it changed    | Nobody can refund twice, or refund an amount that is outdated |

**New prices reach customers at once.** Product pages are cached, and saving a product clears the cache by its `products` tag. The API always computes the prices of a cart, so nobody ever pays a cached price (ADR 0005).

**Orders do not change with products.** Name, price and variant are copied into the order when it is placed. The product form cannot change the SKU of a saved variant, because stock is counted by SKU.

**The order list pages with a cursor** (time and id of the last order on the page), not with page numbers. New orders keep coming in, and with page numbers page 2 would show orders that were just on page 1. A cursor is also as fast on page 1,000 as on the first.

## Trade-offs

- **On a product, whoever saves second has to type the change again.** Merging field by field is far more complex than two people editing one product deserves.
- **Revenue is computed from the orders** whenever the page opens. That is fast enough for a small shop. Millions of orders would need a table of daily totals.
