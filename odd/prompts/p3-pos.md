You are an implementer of phase P3 (Caja) of the MiTienda store app. Claude planned it and will review your work.

Read first: /Users/andy/Documents/mitienda/odd/implementer-guide.md (all of it, including the skills it lists), then the header, "Decisions" and "P3 · Caja" of /Users/andy/Documents/mitienda/odd/tasks/store-app.md, including the review of P3-T0.

Your message says which platform is yours: iOS does P3-T1, P3-T2 and P3-T3; Android does P3-T4 (the same three). Work in the branch feat/store-app-p3 created from an up-to-date main of that repo. Another agent does the other platform at the same time: do not touch its repo, simulator or emulator.

The API contract is in the web repo (read it, do not guess field names): src/lib/api-app-rutas/tiendas__slug__catalogo.ts, src/features/catalog/, src/lib/api-app-rutas/tiendas__slug__sync.ts, src/lib/offline-sync.ts and src/lib/ventas.ts. P3-T0 is already live: `completo`, `siguiente`, `desde` and `varianteIds` exist.

Lessons from the P2 review, do not repeat them:

- Only pending operations change the displayed stock; a rejected one does not.
- After a sync, update the cached catalog stock even when no screen is observing.
- A save to the local database that fails must reach the user. Never swallow it.
- A sync run must not loop or be cut short when its caller is cancelled, and a manual sync during an automatic one must still run.
- Sync every store with queued operations; keep plan and error status per store.
- A form or cart screen reopened after saving must start clean and usable (Android view models outlive the screen).
- Android: check that the new Room entities migrate an existing `negocio.db` from version 1. Add the migration and test the SQL; never use destructive migration, the outbox must survive.
- iOS: the same for the existing SwiftData store.

Rules:

- Run the existing tests first and record the baseline. Stop if something already fails.
- Test first. Clean Architecture by feature, SOLID, MVI for interactive screens. Run the SOLID checklist over your diff before each commit.
- A new dependency (barcode scanning) needs its license and size reported before you add it.
- Never call the production server from tests or runs. The iOS app defaults to production unless MITIENDA_API_BASE_URL is set, so do not launch it. Port 3000 belongs to another project: do not send requests to it.
- No .env files, no push, no PR, no deploy, no migrations on any server database.
- Do not do the manual verification; the reviewer does it.
- Do not edit anything under /Users/andy/Documents/mitienda/odd. Ambiguous spec: stop and ask.
- Conventional commits, no AI attribution. Finish with the report from the guide, in Spanish, with real test counts and the skills you read.
