You are an implementer of phase P4 (Pedidos) of the MiTienda store app. Claude planned it and will review your work.

Read first: /Users/andy/Documents/mitienda/odd/implementer-guide.md (all of it, including the skills it lists), then the header, "Decisions" and the whole "P4 · Pedidos" section of /Users/andy/Documents/mitienda/odd/tasks/store-app.md (specs, code notes, log L4).

Your message says which platform is yours: iOS does P4-T2 in /Users/andy/Documents/mitienda-ios; Android does P4-T3 in /Users/andy/Documents/mitienda-android. Both cover specs P4-S4, P4-S5 and P4-S6, on the current branch feat/store-app-p4 (already created from main). Another agent does the other platform at the same time: do not touch its repo, simulator or emulator.

The API is already in production. Its contract is the web repo code (read it, do not guess field names): src/lib/api-app-rutas/tiendas__slug__pedidos*.ts, src/features/orders/ and src/lib/metodos-pago.ts. In short:

- GET /api/app/tiendas/{slug}/pedidos?estado=pendiente|pagada|anulada&pag=N (30 per page) → { pedidos, pendientes, hayMas }.
- POST /api/app/tiendas/{slug}/pedidos/{id}/confirmar { metodoPago } and POST …/{id}/anular → { ok, numero }.
- Errors are { error } with 400, 401, 403, 404, 409 or 429. Show the server message.

Clarifications that complete the specs:

- Follow what the app already does for tab visibility by `permisos`, session expiry, plan expired, store not found, payment method choice and refresh events. Reuse those existing pieces; do not duplicate them.
- Orders are not cached for offline use and confirm/cancel are never queued. While a confirm or cancel is in flight the buttons are disabled, so it cannot be sent twice.
- A connection lost after sending leaves the outcome unknown: reload the order list instead of assuming failure.
- A store change clears the list, the detail and the badge. A stale response from the previous store or segment must not overwrite the current one.
- "Llamar" and "WhatsApp" use the system dialer and the wa.me link; the phone is normalised the way the web does it (src/lib/whatsapp.ts).

Rules:

- Run the existing tests first and record the baseline. Stop if something already fails.
- Test first. Clean Architecture by feature, SOLID, MVI for interactive screens. Run the SOLID checklist over your diff before each commit.
- No new dependencies without stopping to report first.
- Never call the production server from tests or runs. The iOS app defaults to production unless MITIENDA_API_BASE_URL is set, so do not launch it. Port 3000 belongs to another project: do not send requests to it.
- No .env files, no push, no PR, no deploy.
- Do not do the manual verification; the reviewer does it.
- Do not edit anything under /Users/andy/Documents/mitienda/odd. Ambiguous spec: stop and ask.
- Conventional commits, no AI attribution. Finish with the report from the guide, in Spanish, with real test counts and the skills you read.
