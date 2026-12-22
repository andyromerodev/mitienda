Manual verification of the Caja (P3) in the Android store app `pe.mitienda.negocio`. You operate the app; you do not change any code.

State: emulator `emulator-5554` is booted, the app (branch feat/store-app-p3) is installed, built against a local server (http://10.0.2.2:3001, already running) and signed in to the store `motomoto`. Do not rebuild, reinstall, clear app data or sign out.

Tools: `adb shell uiautomator dump /sdcard/u.xml` to read the screen (bounds give tap points), `adb shell input tap|text|keyevent`, `adb exec-out screencap -p > file.png`. Offline: `adb shell cmd connectivity airplane-mode enable`; back online: `... disable`. Read the screen again after every action; never tap blind.

Steps:
1. Open Caja, press the manual catalog refresh. Write down name, price and stock of the two products you will sell, and the number of "Ventas de hoy".
2. Turn airplane mode on.
3. Sale 1: two different products, one with quantity 2, default prices, pay with any method.
4. Sale 2: one product with a price list selected (if the store has no price list, say so and sell without it), a customer name.
5. Check: receipts say the sale is pending; displayed stock already dropped; "Ventas de hoy" lists both; the day total is right.
6. Try to add more units of a product than its stock: the app must block it with a message.
7. Turn airplane mode off and bring the app to the foreground. Both sales must end synced with a server number "Venta #N", each exactly once. Refresh the catalog: stock must match step 1 minus what you sold.
8. Open the scanner from Caja: check the camera permission text and that the scanner screen opens and closes. You cannot scan a real code.

Screenshots into /Users/andy/Documents/mitienda-capturas/p3/android-NN-<name>.png: sell screen, cart, payment, pending receipt, pending list, synced receipt, synced list, stock block, scanner.

Rules: leave airplane mode off at the end. Do not touch the iOS simulator, do not call the production server, no requests to port 3000, no .env, no git commands that change anything, no edits outside the screenshots folder.

Report in Spanish: each step passed or failed with what you saw (exact texts and numbers), the server sale numbers, the stock before and after per product, and every defect or oddity, even small ones.
