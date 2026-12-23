Manual verification of Pedidos (P4) in the MiTienda store app. You operate the app of your platform (your message says which); you do not change any code.

Read the "P4 · Pedidos" section of /Users/andy/Documents/mitienda/odd/tasks/store-app.md for the expected behaviour.

The local server is already running (port 3001) with a test database. Four pending test orders exist in the store `motomoto`, each one unit of "Bujía CR7HSA" (S/ 12.00), store pickup: "QA iOS Confirmar", "QA iOS Anular", "QA Android Confirmar", "QA Android Anular". Act only on the two with your platform's name; another agent is working on the other two at the same time, so counts and stock can also move because of them.

iOS: simulator `7B26B4A7-40F2-4EF7-A0F4-D28A29BDA9E2` (boot it if needed: `xcrun simctl boot <id>`; do not touch any other simulator). Build the branch feat/store-app-p4 of /Users/andy/Documents/mitienda-ios for that simulator and install it over the existing app (keep its data). Launch only with `SIMCTL_CHILD_MITIENDA_API_BASE_URL=http://localhost:3101 xcrun simctl launch <id> pe.mitienda.negocio` — without the variable it talks to production; never do that and never tap the icon. 3101 is a proxy to the local server. Tools: `axe describe-ui|tap|type --udid <id>`; screenshots `xcrun simctl io <id> screenshot file.png`. Offline: `pkill -f ios-proxy.js`; online: `nohup node /private/tmp/claude-501/s/488528197797/scratchpad/ios-proxy.js >/dev/null 2>&1 &`.

Android: emulator `emulator-5554` only (always `adb -s emulator-5554`; other emulators belong to other work). Install with `./gradlew :app-negocio:installDebug -PnegocioApiBaseUrl=http://10.0.2.2:3001` from /Users/andy/Documents/mitienda-android (branch feat/store-app-p4), keeping the app data. Offline: `adb -s emulator-5554 shell cmd connectivity airplane-mode enable`; online: `... disable`.

The app should still be signed in to `motomoto`. If it is not, stop and report; do not create accounts or type passwords.

Steps:
1. Shell: the "Pedidos" tab is there with a badge. Write down the badge number and the stock of "Bujía CR7HSA" in Caja after a catalog refresh, and the Resumen figures.
2. Pedidos > Pendientes: your two orders are listed with number, customer, total and date.
3. Open your "Confirmar" order: customer, pickup, item and total. Try "Llamar" and "WhatsApp" and report what opens (go back without sending anything).
4. Go offline and try "Confirmar pago" and "Anular": exact message shown, nothing changes. Go online.
5. Confirm the order with a payment method. Then: it leaves Pendientes, appears in Confirmados without action buttons, the badge drops, the Bujía stock in Caja drops by 1, Resumen changes.
6. Open your "Anular" order, check the confirmation text, cancel it. It moves to Anulados without action buttons; stock does not change.
7. Open the confirmed order again from Confirmados and the cancelled one from Anulados: they show their current state.
8. Pull to refresh each segment; send the app to background and bring it back.

Screenshots into /Users/andy/Documents/mitienda-capturas/p4/<platform>-NN-<name>.png: list, detail, offline message, payment method sheet, cancel confirmation, confirmed list, cancelled list.

Rules: leave the device online and the proxy running at the end. No production server, no requests to port 3000, no .env, no git commands that change anything, no edits outside the screenshots folder.

Report in Spanish: each step passed or failed with what you saw (exact texts and numbers) and every defect or oddity, even small ones.
