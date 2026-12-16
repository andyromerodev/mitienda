# Client auth hardening

Planner: Claude. Implementer: Gemini. Status: planned.
Repos: `/Users/andy/Documents/mitienda` (web/API), `mitienda-android`, `mitienda-ios`.

## Rules for the implementer

- Read `mitienda/AGENTS.md` before writing. Architecture: Clean Architecture by feature with a pure domain and inward dependencies, SOLID, and MVI wherever there is interactive state; no interface without a useful boundary. Next.js here has breaking changes: read `node_modules/next/dist/docs/` for anything you touch.
- Test first: see each new test fail, then make it pass.
- Code, comments and tests in English; user-facing text in Spanish.
- One branch per repo from `main`: `feat/client-auth-hardening`. Conventional commits, no AI attribution.
- Do not deploy, run migrations, read or write secrets, push, or open PRs.
- iOS is the design reference; Android must match it.

## Why

`/api/app/cuenta/{registro,ingresar,restablecer}` call `auth.api.*`. Better Auth runs its captcha plugin and rate limiter only in `onRequest` (HTTP router), so these endpoints skip both. There is also no way to delete an account, which the app stores require when an app can create accounts.

## Specs

- S1. Login: at most 5 attempts per minute per IP and per normalized email. Signup: at most 3 per minute per IP and per email. Over the limit: HTTP 429 with the existing `TOO_MANY_REQUESTS` translation, and Better Auth is not called.
- S2. IP comes from `cf-connecting-ip` (fallback `sin-ip`). Outside Cloudflare the limiter lets everything through, like `permitirPedidoCorreo` in `src/lib/limites.ts`.
- S3. `POST /api/app/cuenta/eliminar` requires a session and the current password. Wrong password: 400, nothing deleted. Success: user removed, session cookie cleared, `{ ok: true }`. No session: 401. Limited like login.
- S4. A user with any row in the store membership table (`schema.ts`, the `usuarioId` cascade near line 143) cannot delete the account from the app: 409 with "Tu cuenta administra una tienda. Escríbenos para eliminarla." Deleting it would cascade and orphan the store.
- S5. Apps: in Ajustes > Cuenta, signed in, an "Eliminar cuenta" action with a confirmation that asks for the password and says it cannot be undone. On success behave like logout; local favorites and cart stay on the device. On error show the server message.

## Tasks

- [x] T1 (web) S1, S2 — Add bindings `LIMITE_INGRESOS` (namespace `1005`, 5/60) and `LIMITE_REGISTROS` (`1006`, 3/60) to `wrangler.jsonc`; add the limiter functions to `src/lib/limites.ts`, reusing its pattern. Apply in `src/lib/cuenta-cliente.ts`. Put the decision (keys, allow/deny) in `src/features/account` behind a port so it is testable with a fake.
- [x] T2 (web) S3, S4 — Use case in `src/features/account/application`, adapter in `infrastructure`; route file `src/lib/api-app-rutas/cuenta__eliminar.ts`, registered in `src/app/api/app/[...ruta]/route.ts`. Check which user foreign keys cascade or set null before writing the delete. Verify the password through Better Auth; never compare hashes by hand.
- [x] T3 (iOS) S5 — `Features/Session`: port method, use case, remote data source, `SessionStore` intent, view. Extend `MiTiendaTests/SessionStoreTests.swift`.
- [x] T4 (Android) S5 — `features/session/{domain,data,presentation}`: same shape, with unit tests under `src/test/.../features/session`.

## Verification

- Web: `pnpm test` and `pnpm typecheck`.
- Android: `./gradlew testDebugUnitTest`.
- iOS: `xcodebuild test -project MiTienda.xcodeproj -scheme MiTienda -destination 'platform=iOS Simulator,name=iPhone 16'`.
- Report every command with its result, and which specs are covered. Tick a task only when its checks pass.

## Out of scope (needs the owner)

- Confirming `BREVO_API_KEY`, `CORREO_REMITENTE` and `TURNSTILE_SECRET_KEY` in production.
- Deploying the Worker.
- Email verification at signup.
- A public web page to request account deletion (Google Play asks for one).

## Review fixes (Claude, 2026-12-15)

Verdict: S1-S4 met; S5 met with the gaps below. Web 100/100 tests and typecheck pass; iOS tests pass.

- [x] R1 (Android) — The delete password field in `shell/ClientScreens.kt` has no `KeyboardOptions(keyboardType = KeyboardType.Password)`, so the keyboard may suggest or learn the password. Match `LoginScreen`.
- [x] R2 (Android, already broken on `main`) — `ProductDetailViewModelTest.kt` does not compile: its `IClassifiedsRepository` fake lacks `override suspend fun hydrateByIds(ids: List<String>) = Unit`. Add it in its own commit.
- [x] R3 (both apps) — Block swipe-to-dismiss on the delete sheet while deleting (`interactiveDismissDisabled` on iOS; `confirmValueChange` of the sheet state on Android), so an error cannot be lost. Not reproduced; verify on device.

Verification: `./gradlew testDebugUnitTest`; on iOS use `-destination 'platform=iOS Simulator,name=iPhone 16,OS=18.1'`.
