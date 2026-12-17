# Public legal pages: privacy policy and account deletion

Planner: Claude. Implementer: Gemini. Status: planned.
Repo: `/Users/andy/Documents/mitienda` (web only). Branch: `feat/legal-pages` from `main`.

## Rules for the implementer

- Read `AGENTS.md` first. This Next.js has breaking changes: read the relevant guide in `node_modules/next/dist/docs/`.
- Clean Architecture by feature (`src/features/account`), pure domain, inward dependencies. No interface without a useful boundary.
- Test first: see each new test fail, then make it pass.
- Code, comments and tests in English; user-facing text in Spanish.
- Conventional commits, no AI attribution. Do not deploy, run migrations, read or write secrets, push or open PRs.

## Why

The app stores require a public privacy policy, and Google Play requires a web page where a user can request account deletion without installing the app. The web has neither.

## Specs

- S1. `GET /privacidad`, public, in `src/app/(publico)`, Spanish, static, with its own `metadata`. It states only what the code really does. Verify each point against the code before writing it:
  - Account data: name, email, password (stored hashed), session data (IP, user agent).
  - Saved data: favorites and cart synced to the account.
  - Orders: customer name, phone, address and note, delivered to the store that receives the order.
  - Providers: Cloudflare (hosting, Turnstile), Neon (database), Brevo (email), WhatsApp (orders and support), plus any other the code uses (check image storage, analytics, error reporting).
  - Deletion: account, sessions, favorites and cart are removed; orders already sent stay with the store, unlinked from the account.
  - Contact: support WhatsApp from `src/lib/contacto.ts` (`enlaceSoporte`).
  - "Última actualización" date.
- S2. `GET /eliminar-cuenta`, public, explains what is deleted and what is kept (same facts as S1) and has a form with email, password and an explicit confirmation checkbox ("Entiendo que no se puede deshacer."). It links to `/olvide-contrasena` and to support.
- S3. Submitting runs, in this order: rate limit (same keys and limits as login, by IP and email) → verify credentials → store membership check → delete → clear session.
  - Over the limit: the existing `TOO_MANY_REQUESTS` message.
  - Wrong password or unknown email: "Correo o contraseña incorrectos." for both, so the page does not reveal whether an account exists.
  - Store member: `STORE_ADMIN_DELETE_BLOCKED_MESSAGE`, shown only after valid credentials; nothing deleted and no session left open.
  - Success: confirmation message; the user no longer exists and no session cookie remains.
- S4. Both pages are linked from the landing footer (`src/app/(publico)/page.tsx`) and listed in `src/app/sitemap.ts`.
- S5. `POST /api/app/cuenta/eliminar` keeps its current behavior.

## Design notes

- New use case next to `delete-client-account.ts` for deletion by credentials. The gateway needs an authenticate method that returns the user id; reuse `hasStoreMembership` and `deleteUserAndClearSession`, do not duplicate them.
- `signInEmail` creates a session (and `nextCookies()` sets the cookie in a Server Action): every non-success path after authentication must sign out.
- Server Action as the adapter; the form is a client component only for pending and error state.

## Tasks

- [x] T1 S2, S3, S5: use case with tests (order of checks, rate limit, bad credentials, store member signs out, success).
- [x] T2 S2, S3: page, form and Server Action for `/eliminar-cuenta`.
- [x] T3 S1: `/privacidad`.
- [x] T4 S4: footer links and sitemap.

## Verification

- `pnpm test`, `pnpm typecheck`, `pnpm build`.
- On the local dev server with a test account: wrong password, unknown email, store member, success, and both pages at mobile width. Never test against production.
- Report each command with its result and which specs are covered. Tick a task only when its checks pass.

## Assumptions (owner to confirm)

- The controller is named "MiTienda" and support WhatsApp is the only contact channel.
- The policy text is a technical draft, not legal advice; the owner reviews it before publishing.

## Out of scope

- Links to `/privacidad` inside the iOS and Android apps (needed before store submission).
- Deploy.

## Review (Claude, 2026-12-17)

Verdict: S2–S5 met. S1 not met: the policy has a wrong fact and misses data the code collects.

Checked: `pnpm test` 104/104, `pnpm typecheck` 0, `pnpm build` 0 (both pages static). Local dev server with a throwaway account: wrong password and unknown email both show "Correo o contraseña incorrectos."; success shows the confirmation, `get-session` is `null` and login afterwards returns 401. Store-member case not run (no member test account); by reading Better Auth 1.7.29, `signOut` without the request cookie still clears the cookie set by `signInEmail`, so no session stays in the browser.

### Fixes

- [x] R1 (S1) `870867a` — Images and payment proofs are stored in **Neon Object Storage** (S3-compatible, `S3_ENDPOINT` in `wrangler.jsonc`, `src/lib/storage.ts`), not Cloudflare R2. Fix the providers list; Cloudflare keeps hosting, Turnstile and rate limits.
- [x] R2 (S1) `870867a` — Add what the code collects and the policy omits:
  - Device location: the directory's "near me" filter (`src/components/directorio/filtro-disponibilidad.tsx`) sends latitude/longitude in the URL to sort by distance, only when the user allows it; it is not stored.
  - Store owners and team: store data (name, WhatsApp, location, products), team members' emails and roles, and subscription payment proofs (`pagos_suscripcion.comprobante_clave`, private bucket).
  - Storefront statistics (`src/components/analitica-vitrina.tsx`, `src/app/api/vitrina/evento`): visits and WhatsApp clicks counted per store without cookies or identifiers; the browser keeps only the last day counted.
  - Local storage: theme preference and the visit marker above.
  Verify each statement against the code before writing it; drop "exclusivamente" unless the list is complete.
- [x] R3 (architecture) `90d13bf` — `src/features/account/ui/delete-account-form.tsx` imports the Server Action from `src/app/(publico)/eliminar-cuenta/actions.ts`, so the feature depends on the app layer. Pass the action as a prop from the page (or move the action into the feature).
- [x] R4 (mobile) `e9e55a7` — At 375 px the floating support button covers "Contactar soporte" at the end of the card. Add bottom padding to the page (as the landing footer does with `pb-24`).
- [x] R5 (nit) `3b42772` — In the store-member path the session row created by `authenticate` stays in the database until it expires (the cookie is cleared, so nobody holds the token). Delete it in `clearSession` using the token from the `signInEmail` response, or leave as is and note it.

Verification for the fixes: `pnpm test`, `pnpm typecheck`, `pnpm build`; screenshot of `/privacidad` and of `/eliminar-cuenta` at 375 px.

## Review of the fixes (Claude, 2026-12-17)

Verdict: R1–R5 verified; S1–S5 met. `pnpm test` 104/104, `pnpm typecheck` 0, `pnpm build` 0. Every new policy statement checked against the code (`src/lib/storage.ts`, `wrangler.jsonc`, `src/lib/directorio.ts`, `src/lib/analitica.ts`, `src/app/api/vitrina/evento/route.ts`). At 375 px neither page is covered by the support button. Still not run: the store-member path end to end (no member test account). The policy remains a technical draft for the owner to review.
