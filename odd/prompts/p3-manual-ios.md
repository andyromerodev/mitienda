Manual verification of the Caja (P3) in the iOS store app `pe.mitienda.negocio`. You operate the app; you do not change any code.

State: simulator `7B26B4A7-40F2-4EF7-A0F4-D28A29BDA9E2` is booted, the app (branch feat/store-app-p3) is installed, running against http://localhost:3101 and signed in to the store `motomoto`. 3101 is a small proxy to the local server; another agent uses that server for Android at the same time, so never touch port 3001. Do not rebuild, reinstall, delete app data or sign out.

Tools (AXe): `axe describe-ui --udid <id>` to read the screen (frames are in points), `axe tap --label "<label>" --udid <id>` or `axe tap -x <x> -y <y> --udid <id>`, `axe type "<text>" --udid <id>`, `axe --help` for the rest. Screenshots: `xcrun simctl io <id> screenshot file.png`. Read the screen again after every action; never tap blind.

Offline: `pkill -f ios-proxy.js`. Back online: `nohup node /private/tmp/claude-501/s/488528197797/scratchpad/ios-proxy.js >/dev/null 2>&1 &`.
If you must relaunch the app, always use `SIMCTL_CHILD_MITIENDA_API_BASE_URL=http://localhost:3101 xcrun simctl launch <id> pe.mitienda.negocio` (without the variable it talks to production; never do that, never tap the icon).

Steps:
1. Open Caja, press the manual catalog refresh. Write down name, price and stock of the two products you will sell, and the number of "Ventas de hoy". Use products different from "Foco LED H4" if possible.
2. Go offline.
3. Sale 1: two different products, one with quantity 2, default prices, pay with any method.
4. Sale 2: one product with a price list selected (if the store has no price list, say so and sell without it), a customer name.
5. Check: receipts say the sale is pending; displayed stock already dropped; "Ventas de hoy" lists both; the day total is right.
6. Try to add more units of a product than its stock: the app must block it with a message.
7. Go online and bring the app to the foreground. Both sales must end synced with a server number "Venta #N", each exactly once. Refresh the catalog: stock must match step 1 minus what you and nobody else sold (the Android agent may sell from the same store; report differences instead of judging them).
8. Open the scanner from Caja: the simulator has no scanner, so report exactly what the screen shows, and that it closes.

Screenshots into /Users/andy/Documents/mitienda-capturas/p3/ios-NN-<name>.png: sell screen, cart, payment, pending receipt, pending list, synced receipt, synced list, stock block, scanner.

Rules: leave the proxy running at the end. Do not touch the Android emulator, do not call the production server, no requests to port 3000, no .env, no git commands that change anything, no edits outside the screenshots folder.

Report in Spanish: each step passed or failed with what you saw (exact texts and numbers), the server sale numbers, the stock before and after per product, and every defect or oddity, even small ones.
