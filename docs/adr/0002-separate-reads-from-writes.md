# 2. Separate reads from writes in the catalog

## Context

The product list needs filters, sorting, pages and the lowest price of each product. Loading whole `Product` aggregates and computing this in memory would be slow and wasteful.

## Decision

- **Writes** go through the aggregate. `Product` holds the rules, such as no duplicate SKUs and at least one variant before it can go on sale. `ProductRepository` stores the whole aggregate.
- **Reads** go through the `ProductCatalog` port, which returns the shapes of `@shop/contracts` straight from one SQL query.

Both use the same database. This is not CQRS with two data stores, nor event sourcing.

Reads have no business rules, so the controller calls the port directly. A use case here would only pass the call along.

## Trade-offs

- Two paths use the same tables, so a schema change has to touch both. Integration tests on a real PostgreSQL keep them in step.
