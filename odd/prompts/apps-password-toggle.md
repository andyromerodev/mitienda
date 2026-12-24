Add a show/hide password toggle (eye icon) to every password field of this repo. Work only in the repo you were started in, on the branch already checked out (feat/password-visibility). Read /Users/andy/Documents/mitienda/odd/implementer-guide.md first.

Owner request (verbatim): "en el campo de password tienes que añadir el ojito que muestra y oculta el password e implementar esa accion"

Fields found:
- iOS: Packages/MiTiendaKit/Sources/MiTiendaAuth/UI/LoginView.swift (~line 125, used by both apps) and MiTienda/Shell/ClientScreens.swift (~line 129).
- Android: core/auth/src/main/java/pe/mitienda/core/auth/presentation/LoginScreen.kt (used by both apps) and app/src/main/java/pe/mitienda/android/shell/ClientScreens.kt (~line 207).
Search again for any other one (login, sign up, reset, change password, delete account).

Specs:
- S1. Each password field has a trailing eye button. Hidden by default. Tapping shows the text, tapping again hides it. Icon reflects the state.
- S2. Accessibility labels in Spanish: "Mostrar contraseña" / "Ocultar contraseña".
- S3. Toggling keeps the typed text, and keeps focus and keyboard when the field is focused. Typing after toggling must not erase what was there (iOS SecureField clears on re-edit: verify).
- S4. The field goes back to hidden when the screen is left or the form mode changes (login/sign up).
- S5. Password autofill, keyboard type, no autocorrect/capitalization and submit behaviour stay as today, also while the password is visible.
- S6. Same look in both platforms, following each app's design system (themes and accents). One reusable field component per platform, not a copy per screen. iOS is the design reference.

Rules: test first for any state logic, follow the MVI and Clean Architecture already in the repo, no new dependencies unless an icon set is strictly needed (say so), no .env, do not launch the iOS apps (they default to production), do not start or stop servers, do not install on devices, no push, no PR, do not edit anything under /Users/andy/Documents/mitienda/odd, conventional commits without AI attribution.

Verify at the end. iOS: MiTiendaNegocio and MiTienda tests with `-destination 'platform=iOS Simulator,name=iPhone 16,OS=18.1' -parallel-testing-enabled NO`, plus MiTiendaKit tests. Android: `./gradlew test :app:assembleDebug :app-negocio:assembleDebug`. Report in Spanish with real counts.
