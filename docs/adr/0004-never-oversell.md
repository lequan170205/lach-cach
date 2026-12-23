# 4. Never sell more than there is

## Context

Many people can order the last item at the same moment. If the code reads the stock first and subtracts later, two of them both read "1 left" and both get it.

## Decision

Check and subtract in **one statement**:

```sql
UPDATE stock_items SET available = available - $n
WHERE sku = $sku AND available >= $n
```

PostgreSQL locks the row. Whoever comes second waits, then checks again against what is left. No updated row means sold out.

Along with it:

- **The order and the stock share a transaction.** If one item is missing, nothing is subtracted and no order exists.
- **Rows are locked in SKU order.** Two carts with the same two items in opposite order can never wait for each other forever.
- **`CHECK (available >= 0)`** in the database, in case the code is wrong.
- **Cancelling locks the order row** with `FOR UPDATE`, so cancelling twice at once returns the stock only once.

## Verification

Integration tests run requests at the same time against three of these mechanisms: the single statement, the lock order and `FOR UPDATE`. Removing any one of them turns a test red. The `CHECK` constraint is a safety net without a test of its own.

## Considered

- **Locks in Redis:** one more system to run, while the database still has to have the last word.
- **Optimistic locking with a version column:** when many people want one item, most have to retry although there is stock left.
- **SERIALIZABLE isolation:** correct, but every write would have to know how to retry.

## Trade-offs

Buyers of the same item queue at that row. The transaction is a few statements long, so the lock is short.
