# 1. A modular monolith with Clean Architecture inside each module

## Context

The shop has a few distinct areas (catalog, stock, orders, payments), one developer and little traffic.

## Decision

One NestJS application, divided into business modules. Each module has four layers, and dependencies only point inwards:

| Layer            | May know about                    |
| ---------------- | --------------------------------- |
| `domain`         | Only the domain                   |
| `application`    | `domain` and `@shop/contracts`    |
| `infrastructure` | Inner layers, Drizzle, PostgreSQL |
| `presentation`   | `application`, NestJS             |

A module may call another module only through its `application` layer.

`dependency-cruiser` checks these rules in `pnpm lint`, so breaking one fails CI instead of waiting for a reviewer to notice.

## Trade-offs

- A few more files, and a mapping step between the domain and the tables.
- In return, business rules are tested without a database or NestJS.
- No microservices: running them and handling distributed transactions is not worth it at this size. The module boundaries keep that option open.
