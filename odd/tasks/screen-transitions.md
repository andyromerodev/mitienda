# Smooth screen transitions

Planner: Claude. Implementer: Gemini. Status: planned.
Repos: `/Users/andy/Documents/mitienda` (web), `mitienda-android`, `mitienda-ios`.

## Rules for the implementer

- Read `mitienda/AGENTS.md`. Next.js here has breaking changes: read `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md` before the web task.
- Keep Clean Architecture, SOLID and MVI: this is UI only; no domain or state changes beyond what a transition needs.
- Code and comments in English. Use platform APIs; add no dependency.
- One branch per repo from `main`: `feat/screen-transitions`. One commit per task, conventional, no AI attribution.
- Run this after `client-auth-hardening.md` is merged: both touch the login and settings screens.
- Do not deploy, push, or open PRs. iOS is the design reference.

## Current state (checked in code)

- iOS: `Shell/RootView.swift` swaps tabs and `LoginView` with a plain `switch`, so they change instantly. Pushes use `NavigationStack`, but the bottom bar vanishes abruptly through the `detailVisible` flag. Auth modes in `Features/Session/UI/LoginView.swift` swap instantly.
- Android: `shell/RootScreen.kt` slides detail screens, but `when (tab)`, `loginVisible` and the auth modes change instantly.
- Web: no page transitions.

## Specs

- S1. Detail screens push from the right and pop to the right, including the system back gesture. They cover the bottom bar; the bar never disappears or reappears on its own.
- S2. Switching tabs cross-fades (about 200 ms). Each tab keeps its scroll position and loaded data; no reload.
- S3. Login opens and closes with the same push motion as a detail screen. Switching between login, signup and forgot password cross-fades.
- S4. Reduced-motion settings replace movement with a fade.
- S5. Web: page navigation in the public directory and storefront fades; unsupported browsers navigate as today.

## Tasks

- [x] T1 (iOS) S1-S4 — If the bar cannot stay under a push without moving navigation to the root, make that change and report it. `.onDisappear`, `.task` and `EffectChannel` behavior must keep working: back buttons must still respond after returning to a screen.
- [x] T2 (Android) S1-S4 — `AnimatedContent` for tabs and auth modes, login as a `NavDisplay` destination. Use `rememberSaveableStateHolder` or equivalent so tabs keep their state; the existing `loaded` flags must still prevent reloads.
- [x] T3 (web) S4, S5.

## Verification

- Web: `pnpm test`, `pnpm typecheck`, `pnpm build`.
- Android: `./gradlew testDebugUnitTest installDebug`.
- iOS: `xcodebuild test -project MiTienda.xcodeproj -scheme MiTienda -destination 'platform=iOS Simulator,name=iPhone 16,OS=18.1'`.
- On simulator, emulator and browser, record a short video of each change of screen (tabs, product, store, login, auth modes, back gesture) and check: no flash, no jump, no lost scroll.
- Report each command with its result and the specs covered.

## Review fixes (Claude, 2026-12-16)

Verdict: S2 met on iOS; S1, S3, S4, S5 have gaps. Tests and builds pass in the three repos.

- [x] R1 (web, S5) — No animation runs: navigating `/clasificados` -> `/ofertas` never calls `document.startViewTransition`. The `<ViewTransition>` lives in a layout that persists, so `enter`/`exit` never fire and `default="none"` disables `update`. Read `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md` and verify in a browser that the call happens, in the directory and in the storefront.
- [x] R2 (iOS, S1) — Swipe from the left edge does not go back, neither on product detail nor on login (hidden navigation bar / back button). Restore the gesture on every pushed screen, including store detail.
- [x] R3 (iOS, S4) — Nothing handles reduced motion for pushes. With Reduce Motion on, replace the slide with a fade.
- [x] R4 (Android, S3) — Only the title and subtitle cross-fade between login, signup and forgot password; fields, button and links jump. Fade the whole form without losing typed values, and remove the now unused `title` and `subtitle` in `LoginScreen.kt`.
- [x] R5 (Android, S2) — The floating search bar appears and disappears instantly when switching tabs; fade it with the content.
- [x] R6 — Record the videos the plan asks for and give their paths.
