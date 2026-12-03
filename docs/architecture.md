# Architecture and trade-offs

## Boundaries

Next.js client renders dashboard, catalog and ledger. NestJS controllers validate inputs; JWT guard validates credentials and loads the current user role; AdminGuard enforces write permissions. TypeORM handles PostgreSQL persistence with explicit migration. All balances are integer units; fractional quantities and multiple warehouses are out of scope.

## Write consistency

1. Start READ COMMITTED transaction and lock the product row (`pessimistic_write`).
2. Check request UUID and compare actor, product, direction, quantity and reason on replay.
3. Compute balance and reject negative/overflow values.
4. Persist product and movement in the same transaction.
5. Unique request ID is the final duplicate guard, including races across different product rows. Unique violation rolls back the whole transaction; read the committed winner and compare payload before replaying. Retry transient database errors using the same UUID.

```mermaid
sequenceDiagram
  participant C as Client
  participant A as API
  participant P as PostgreSQL
  C->>A: POST movement + request UUID
  A->>P: BEGIN / SELECT FOR UPDATE
  A->>P: Look up request UUID
  alt New movement
    A->>P: UPDATE balance + INSERT ledger
    A->>P: COMMIT
  else Existing request
    A->>P: COMMIT (read only)
  end
  A-->>C: Movement or conflict
```

## Decisions

- Modular monolith and single DB simplify atomicity. PostgreSQL is source of truth; caching mutable stock would need invalidation and does not replace locks.
- The ledger is append-only through the public API, not tamper-proof against database administrators. A production adjustment requires a correction movement and reconciliation, not deleting history.
- Row locks serialize changes to one SKU; this trades throughput for correctness. Benchmark hot-SKU contention before considering sharding.
- UI stores a pending movement payload and request UUID in memory so retry is identical. A browser refresh loses this state; a production client needs durable command recovery and a reconciliation interface. Catalog and dashboard are separate snapshots; temporary display differences are acceptable. Search is case-insensitive substring matching and bounded pagination; large datasets need trigram indexes or search service and cursor pagination.
- JWT is one-hour and kept in memory; no logout revocation, throttling, refresh or external SSO. Role is loaded per request; production needs stronger credential lifecycle and rate limiting. Demo seed is gated but local only. Use TLS, proper secret storage, dependency pinning and backups before deployment.
- Test real PostgreSQL rather than SQLite for row-lock semantics. Unit tests cover arithmetic; integration tests exercise two concurrent withdrawals and repeated UUIDs. More cases are required (cross-product conflicts, authorization HTTP tests, failure injection, E2E).
