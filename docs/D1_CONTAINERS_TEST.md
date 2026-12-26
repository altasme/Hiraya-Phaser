# D1 + Cloudflare Containers test (ENG) — a TEST, not a cut-over

Director (via QA, 2026-12-25): test moving the server to Cloudflare Containers with ONE D1 database; migrate the real database only after the client review. Existing paid plan only; no new provider or add-on; smallest instance, sleeps when idle; the live link and its PostgreSQL stay untouched.

## HOLD (2026-12-26)
Director via QA: "Hold the database port until after the client review." No further D1/Containers work, no container started, nothing deleted: this branch and the D1 database `hiraya-wildlands-test` stay as they are. The live link stays on PostgreSQL. Resume only on the Director's word.

## State
- One D1 database `hiraya-wildlands-test` exists (id kept out of the repo). Nothing else on the account was read or changed.
- Spike (throwaway tables in that database): a guarded debit `UPDATE wallet SET bc = bc - n WHERE id = ? AND bc >= n` followed by `INSERT INTO ledger ... SELECT ... WHERE changes() = 1` runs as one execution; two purchases of 60 from 100 BC left 40 BC and one ledger row. `BEFORE UPDATE/DELETE ... RAISE(ABORT)` triggers fire (append-only ledger), and a UNIQUE idempotency key works.
- NOT proven: parallel requests through a Worker `db.batch()`, read-compute-write flows, Containers itself.

## Size of the port (pinned backend 6ad1fc1)
196 query call sites in 9 packages (accounts, battle, collection, ledger, payments, world and tests), 22 migrations (514 lines) with 23 triggers and 7 plpgsql functions; 23 `FOR UPDATE`, 36 `RETURNING`, 18 `ON CONFLICT`, 16 `jsonb`, 10 `gen_random_uuid`, 34 `timestamptz`, 4 `pg_advisory`.

## Rules
- Portable SQL: one data-access interface; SQLite dialect (TEXT ids generated in code, JSON as TEXT, integer-millisecond timestamps).
- Money, items, starter claim, capture: ONE guarded batch each (condition in the WHERE, ledger row `... WHERE changes() = 1`, UNIQUE idempotency key). No in-memory mutex for money or item writes.
- Read-compute-write flows (battle settlement): compare-and-set on a version/state column with bounded retry.
- Append-only triggers are never disabled; they are re-written as SQLite triggers.
- Done = integration tests incl. concurrent-request cases, and the browser journey, pass against D1 in Containers. Show concurrency results before any cut-over.

## Slices
1. Data-access interface + SQLite migrations: accounts, ledger, inventory.
2. Guarded-batch versions + concurrency tests (parallel debits, double starter claim, double capture).
3. Collection, world, battle on the interface.
4. Worker + Container wiring (WebSocket realtime), smallest instance, sleep on idle; report usage.
5. Journey against it.
Effort estimate: 5-8 ENG sessions.
