# Implementer guide (MiTienda)

Every implementing agent (Gemini in Antigravity, DeepSeek in OpenCode, or any other) reads this file before any plan under `odd/tasks/`. Claude writes the plans and reviews the result; the implementer writes the code. Where a plan is more specific, the plan wins.

## Repositories

| Repo | Path | Stack |
|---|---|---|
| Web + API | `/Users/andy/Documents/mitienda` | Next.js 16 (breaking changes: read `node_modules/next/dist/docs/`), Drizzle, Neon, Better Auth, Cloudflare Workers |
| iOS | `/Users/andy/Documents/mitienda-ios` | SwiftUI, iOS 17, Swift 5 mode, SwiftData, `@Observable` |
| Android | `/Users/andy/Documents/mitienda-android` | Kotlin 2.2, Compose (BOM 2025.08), AGP 8.11, Navigation 3 **1.1.7** (1.2 needs AGP 9: do not upgrade), Room, DataStore |

iOS is the design reference; Android must match it screen by screen.

## Skills (mandatory)

Read each `SKILL.md` that applies **before** writing code, and list the ones you read in your report. Paths are under `~/.config/opencode/skills/<name>/SKILL.md` (other agents: the same name in their own skill folder).

| When | Skills |
|---|---|
| Every task | `clean-architecture`, `work-unit-commits`, `verify-and-stop`, and the SOLID checklist in `~/.claude/commands/solid-review.md` |
| Android | `android-cli`, `compose-skill`, `android-clean-architecture`, `android-mvi-pattern`, `android-test-strategy` |
| Android, when the task touches it | `navigation-3`, `android-navigation`, `android-network-layer`, `edge-to-edge`, `testing-setup` |

This guide and the plan win over any skill: no Koin, Hilt or other DI library, no AGP 9, no Navigation 3 1.2, no new dependencies, and no migration to KMP, even if a skill suggests it.

- Android devices: use the `android` CLI (`android-cli` skill) for emulators, install, run, layout inspection and screenshots.
- iOS has no skill installed: follow this guide and the existing code.

## Architecture (mandatory)

- **Clean Architecture by feature.** Web: `src/features/<feature>/{domain,application,infrastructure,ui}`. iOS: `Features/<Feature>/{Domain,Data,UI}`. Android: `features/<feature>/{domain,data,presentation}`.
- **Domain is pure.** No React, Next, Drizzle, `server-only`, SwiftUI, SwiftData, URLSession, Compose, Room, Android or network imports. Dependencies point inwards.
- **Ports and adapters.** Interfaces live in the domain (or application on web), in their own file, prefixed `I` (`IInventoryRepository`). Implementations end in `Impl`. Use cases end in `UseCase` and exist only for real business operations, not to forward one repository call.
- **Data layer.** Remote data sources only build the request and decode it. DTOs in `data/remote/dto`, mappers in `data/remote/mapper`, local entities in `data/local`. DTOs and DB entities never reach the domain or UI.
- **Composition root.** Each app wires its implementations in one place (`composition/` on Android, `*Assembly.swift` on iOS). Inner code never calls the composition root. No Koin, Hilt, Factory or any third-party DI.
- **SOLID.** One reason to change per type; small interfaces; depend on ports.
- **Who owns the rule.** If the server decides something (permissions, totals, stock, prices), the app shows what the server returns; it does not re-implement the rule. Simulated rules live in fakes, not in the domain.

## MVI (every screen with interactive state)

- **iOS:** one `@Observable final class <Screen>Store` per screen. `struct <Screen>State: Equatable` (immutable, replaced as a whole), `enum <Screen>Intent`, `enum <Screen>Effect`, a single `func send(_ intent:)`. Effects go through `EffectChannel` (`AsyncStream.makeStream`, never a lazy continuation). Navigation with `NavigationStack`; going back after an effect uses `dismiss()`.
- **Android:** one `ViewModel` per screen. `data class <Screen>UiState`, `sealed interface <Screen>Intent`, `sealed interface <Screen>Effect`, a single `fun onIntent(intent)`. State in `StateFlow`, effects in `Channel(Channel.BUFFERED)`. Route composable (collects state with `collectAsStateWithLifecycle`, collects effects) → stateless Screen composable → leaf composables.
- Effects are one-shot (navigate, snackbar, open URL), never booleans in state.
- Loading keeps previous content; no full-screen spinner on refresh. Cancel outdated jobs.
- Keep only ephemeral visual state (focus, scroll, animation) in the view.

## Offline-first (native apps)

- The screen reads the local store (SwiftData / Room); the network refreshes it.
- Writes made offline are queued with a client-generated UUID (idempotency key) and sent in batches; the server result replaces the local guess.
- Never lose a queued write: it stays until the server confirms it or rejects it with a reason shown to the user.

## Testing (test first)

- For every behavior change: write the test, see it fail for the right reason, then make it pass.
- Test domain and use cases as pure code, Stores/ViewModels through intents → state and effects, with fakes for ports. Fakes live in the test target.
- When you touch existing behavior, keep or add a test that proves it still works.
- Commands:
  - Web: `pnpm test`, `pnpm typecheck` (and `pnpm build` when routes or pages change).
  - Android: `./gradlew testDebugUnitTest` (all modules) plus `assembleDebug` of every app module.
  - iOS: `xcodebuild test -project MiTienda.xcodeproj -scheme <Scheme> -destination 'platform=iOS Simulator,name=iPhone 16,OS=18.1'` for every scheme the plan names.

## Language and style

- Code, identifiers, file names, comments, tests and commits in English. User-facing text in Spanish.
- Follow the existing style of the file you edit. No unrelated refactors.

## Git

- One branch per repo from an up-to-date `main`, named in the plan.
- Conventional commits (`feat(scope): …`, `refactor(scope): …`, `test(scope): …`), one per task or smaller, with tests in the same commit as the code. **No AI attribution, no `Co-Authored-By`.**
- Do not push, open PRs, merge, deploy, run migrations, or read or write secrets (`.env*`) unless the plan says so.

## Reporting (end of each phase)

Report in Spanish, in this shape, then stop and wait for review:

1. Tasks done, with their commit hashes.
2. Each verification command and its real result (pass/fail counts). Never claim a result you did not run.
3. Specs covered (`S#`) and any spec not met, with the reason.
4. Deviations from the plan and why.
5. Screenshots asked for by the plan, with real paths. Each must show the state named; do not reuse a picture for another state.

Tick a task in the plan (`- [x]`) only after its checks pass, and note the commit next to it.
