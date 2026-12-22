You are the implementer of task P4-T1 (web) of the MiTienda store app. Claude planned it and will review your work.

Read first: /Users/andy/Documents/mitienda/odd/implementer-guide.md (all of it, including the skills it lists), /Users/andy/Documents/mitienda/AGENTS.md, then the header, "Decisions" and the whole "P4 · Pedidos" section of /Users/andy/Documents/mitienda/odd/tasks/store-app.md (specs, code notes, log L4).

Do only P4-T1 (specs P4-S1, P4-S2, P4-S3), in the web repo /Users/andy/Documents/mitienda, on the current branch feat/store-app-p4 (already created from main).

Clarifications that complete the specs:

- New feature src/features/orders/{domain,application,infrastructure}. The rules (which sale is an online order, which transitions are allowed, roles) are testable without a database. The panel actions and the app routes are adapters over the same use cases.
- App routes go in src/lib/api-app-rutas/, following the existing naming and the existing route handlers for errors, membership and rate limiting. Read the Next.js guide in node_modules/next/dist/docs/ before touching anything Next-specific.
- List response: { pedidos: [...], pendientes: <count>, hayMas: <boolean> }. Money as strings with two decimals, dates in ISO 8601, field names in Spanish like the other app endpoints. An invalid `estado` or `pag` is a 400.
- `metodoPago` accepts only the values in src/lib/metodos-pago.ts; otherwise 400.
- The guard "online order and still pending" runs inside the same transaction with the sale row locked. Do not change what `anularVenta` does for Caja.
- No database migration is expected. If you think one is needed, stop and report.

Rules:

- Run `pnpm test` and `pnpm typecheck` first and record the baseline. Stop if something already fails.
- Test first, and see each test fail before implementing.
- Never connect to any database. Claude verifies against a temporary database branch.
- No .env files, no push, no PR, no deploy. Do not edit or commit anything under odd/ (odd/tasks/store-app.md has uncommitted changes from Claude: leave them). Do not stage .atl/, .claude/, .openidea/, docs/ or odd/. Servers may be running on ports 3000, 3001 and 3101: leave them alone.
- Ambiguous spec: stop and ask.
- Conventional commits, no AI attribution. Finish with the report from the guide, in Spanish, with real test counts and the skills you read.
