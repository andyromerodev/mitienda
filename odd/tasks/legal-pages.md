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
- [ ] T4 S4: footer links and sitemap.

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
