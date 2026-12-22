You are the implementer of task P3-T0 (web) of the MiTienda store app. Claude planned it and will review your work.

Read first: /Users/andy/Documents/mitienda/odd/implementer-guide.md (all of it, including the skills it lists), /Users/andy/Documents/mitienda/AGENTS.md, then the header, "Decisions" and "P3 · Caja" of /Users/andy/Documents/mitienda/odd/tasks/store-app.md.

Do only P3-T0 (spec P3-S0), in the web repo /Users/andy/Documents/mitienda, in a new branch feat/store-app-p3 created from an up-to-date main. The route is src/lib/api-app-rutas/tiendas__slug__catalogo.ts.

Clarifications that complete P3-S0:

- Paging: the response carries `completo` (boolean) and, when false, `siguiente` (integer). The app repeats the request with the same `updatedAfter` plus `desde=<siguiente>`. Page size 3000, stable order (add `variantes.id` as the last sort key). An invalid `desde` is a 400.
- `varianteIds` lists every variant of the store, inactive ones included, on every page.
- Keep every current response field and name. The new fields are additive.
- The migration goes in drizzle/ in the existing style (schema.ts, SQL file and drizzle meta journal consistent), with the trigger in the same file.

Rules:

- Run `pnpm test` and `pnpm typecheck` first and record the baseline. Stop if something already fails.
- Test first. Put the delta, paging and mapping rules where they can be tested without a database (follow the handler pattern in src/features/store-membership/application), Clean Architecture by feature under src/features/.
- Never apply the migration or connect to any database. Claude verifies the SQL on a temporary database branch.
- No .env files, no push, no PR, no deploy. Do not edit anything under odd/. Do not stage .atl/, .claude/, .openidea/, docs/ or odd/. A dev server may be running on port 3000: leave it alone.
- Ambiguous spec: stop and ask.
- One conventional commit, no AI attribution. Finish with the report from the guide, in Spanish, with real test counts and the skills you read.
