You are an implementer of phase P2 of the MiTienda store app. Claude planned it and will review your work.

Read first: /Users/andy/Documents/mitienda/odd/implementer-guide.md (all of it, including the skills it lists), then the header, "Decisions" and "P2 · Inventario" of /Users/andy/Documents/mitienda/odd/tasks/store-app.md.

Your message says which platform is yours. Do only those tasks, in the branch feat/store-app-p2 created from an up-to-date main of that repo. Other agents do the other platforms at the same time: do not touch their repos, simulators or emulators.

- Run the existing tests first and record the baseline. Stop if something already fails.
- Test first. Clean Architecture by feature, SOLID, MVI for interactive screens. Run the SOLID checklist over your diff before each commit.
- The API contract is P2-S2 to P2-S6 and the existing routes in /Users/andy/Documents/mitienda/src/app/api/app: read them, do not guess field names.
- Never call the production server from tests or manual runs that write data. No .env files, no push, no PR, no deploy, no migrations.
- Apps: reuse the P1 debug base URL (P1-S12). Do not do the manual verification with accounts or screenshots; the reviewer does it against a local server.
- Do not edit anything under /Users/andy/Documents/mitienda/odd. Ambiguous spec: stop and ask.
- Conventional commits, no AI attribution. Finish with the report from the guide, in Spanish, with real test counts and the skills you read.
