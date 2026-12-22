You implemented phase P3 (Caja) of the MiTienda store app. A manual test found defects; fix those of your platform. Your message says which one is yours.

Read first: /Users/andy/Documents/mitienda/odd/implementer-guide.md (with the skills it lists) and "Manual verification of P3" in /Users/andy/Documents/mitienda/odd/tasks/store-app.md. Screenshots are in /Users/andy/Documents/mitienda-capturas/p3/. Work in your repo on the existing branch feat/store-app-p3. Another agent does the other platform: do not touch its repo, simulator or emulator.

The findings come from testers and are not checked in code. Reproduce each one (a failing test, or evidence in the code) before changing anything. If one is not real, do not change code: say why.

## iOS (M1, M2, M3, M8, M9)

- M1: the "Cliente" field loses characters when typing fast ("Maria Lopez" ended as "Ma").
- M2: a stock error stays visible after "−" or removing a line.
- M3: payment method rows and "Ventas de hoy" rows must respond on the whole row.
- M8: the price list picker must show the list's minimum quantity when it is above 1, e.g. "PRECIOS ESTATALES (-15%, desde 10)"; omit the percentage when the list has none. Do not change any price rule.
- M9: "Resumen" must refresh after a sync that sent sales or movements, also when the tab is opened later.

## Android (M4, M5, M6, M7, M8)

- M4: the scanner must cover the whole screen: no bottom navigation over the camera, hint fully visible.
- M5: "+" in the cart blocked by stock must show the same message as the product list, visible above the cart sheet.
- M6: tapping a row of "Ventas de hoy" opens that sale's receipt (synced, pending or rejected), like iOS. The retry button keeps working.
- M7: the floating cart bar must not cover the last product card, and the stock message must not cover the cart bar.
- M8: the price list chip must show the list's minimum quantity when it is above 1, e.g. "PRECIOS ESTATALES (-15%, desde 10)". Do not change any price rule.

## Rules

- Test first where logic is testable; put UI decisions in pure functions when that makes them testable. Clean Architecture, MVI, SOLID as before.
- Android: verify M4–M7 on emulator-5554 (use `adb -s emulator-5554`), installing with `-PnegocioApiBaseUrl=http://10.0.2.2:3001`, without clearing app data. iOS: you may run the app on simulator 7B26B4A7-40F2-4EF7-A0F4-D28A29BDA9E2 and drive it with `axe`, always launching with `SIMCTL_CHILD_MITIENDA_API_BASE_URL=http://localhost:3101 xcrun simctl launch …`, never by tapping the icon. You may create sales on this local test server if a check needs it. Save screenshots as fix-<platform>-<M>.png in the same folder.
- Run the full tests of your platform at the end and report real counts.
- No new dependencies, no push, no PR, no deploy, no .env, no calls to production, no requests to port 3000, do not edit anything under /Users/andy/Documents/mitienda/odd.
- Conventional commits, no AI attribution. Report in Spanish.
