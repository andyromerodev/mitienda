You are the implementer of phase P0 of the MiTienda store app. Claude planned it and will review your work.

Read, in this order, before touching any file:
1. /Users/andy/Documents/mitienda/odd/implementer-guide.md (all of it)
2. /Users/andy/Documents/mitienda/odd/tasks/store-app.md: header, "Decisions", "Phases", "P0 · Shared module" and "Review gates"
3. /Users/andy/Documents/mitienda/odd/tasks/screen-transitions.md and app-themes.md (behavior you must not break)
4. The skills listed in the guide under "Skills (mandatory)". This phase uses the "Every task" row, the "Android" row, and navigation-3, android-network-layer and testing-setup. Before each commit, run the SOLID checklist over your diff.

Scope: tasks P0-T1 to P0-T4 only, specs P0-S1 to P0-S7. It is a pure refactor: the client app must behave exactly as before. Do not start P1.

Repositories: /Users/andy/Documents/mitienda-ios and /Users/andy/Documents/mitienda-android. In each, create the branch refactor/shared-module from an up-to-date main. Do not change the web repository, except to tick tasks in store-app.md.

How to work:
- First, before any change, run the existing tests and builds in both repos and record the test counts as the baseline. If something already fails, stop and report it.
- One task at a time, in order: P0-T1, P0-T2, P0-T3, P0-T4. In T2 and T4 use one commit each for Network, Design and Auth, and leave the build and tests green at every commit.
- Move files with `git mv` so history is kept. Change only visibility, imports, package or module names, and the splits required by P0-S4 and P0-S5.
- Inside moved code, keep the Clean Architecture layers (domain / data / presentation) and MVI as described in the guide. Domain stays free of framework imports. No module depends on an app module.
- New behavior (allowsSignup and the footer action in P0-S5, any type split) is test first: write the failing test, then the code.
- Existing tests move with their code and keep their assertions. Never delete, skip or weaken a test.
- If code that must move depends on client-only code, or a spec is ambiguous, stop and ask. Do not improvise a design.
- No push, no PR, no merge, no deploy, no .env files. Conventional commits, no AI attribution.

Verification (run all of it and paste the real results):
- iOS app: in mitienda-ios, xcodebuild test -project MiTienda.xcodeproj -scheme MiTienda -destination 'platform=iOS Simulator,name=iPhone 16,OS=18.1'
- iOS package: in mitienda-ios/Packages/MiTiendaKit, xcodebuild test -scheme MiTiendaKit-Package -destination 'platform=iOS Simulator,name=iPhone 16,OS=18.1'
- Android: ./gradlew testDebugUnitTest :app:assembleDebug
- The total test count (app + modules) must be at least the baseline on each platform.
- Manual, on simulator and emulator (use the android CLI on Android): each theme (Claro, Oscuro, Arena) and one non-default accent; product -> detail -> back; login and logout. If you need an account or a password, ask the owner; never invent one.
- Screenshots: Productos in Oscuro and the login screen, both platforms, saved in /Users/andy/Documents/mitienda-capturas/p0/.
- git diff --stat -M main in both repos.

Finish with the report described in the guide ("Reporting"), in Spanish, adding the list of skills you read, then stop and wait for review.
