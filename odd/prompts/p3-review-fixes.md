You implemented phase P3 (Caja) of the MiTienda store app. Claude reviewed it; fix the findings of your platform. Your message says which one is yours.

Read first: /Users/andy/Documents/mitienda/odd/implementer-guide.md (with the skills it lists) and "Review of P3-T1..T4" in /Users/andy/Documents/mitienda/odd/tasks/store-app.md. Work in your repo on the existing branch feat/store-app-p3. Another agent does the other platform: do not touch its repo, simulator or emulator.

## Android (R1, R5)

- R1: the day total of "Ventas de hoy" (`CheckoutPresenters.todaySalesUi`) must add only pending and synced sales, never `Error` ones. Rejected sales stay in the list with their retry button.
- R5: when a synced sale's server total differs from the local total, log a warning with the client id and both totals (P3-S5). Keep `domain` free of `android.*`; inject the logger like the existing `logWarning`.

## iOS (R2, R3, R4)

- R2: the cart must not exceed the displayed stock (catalog stock plus pending deltas), when adding, incrementing and scanning. Same behavior and messages as the web POS (src/components/caja/caja.tsx) and Android (`CheckoutViewModel.tryAddToCart`): "{nombre} no tiene stock." and "Solo hay {n} de {nombre}.".
- R3: in `BarcodeScannerSheet`, request camera access when the status is `.notDetermined` and `DataScannerViewController.isSupported`, without requiring `isAvailable` first. Check `isAvailable` again after the answer, so the sheet never stays on the spinner.
- R4: the scanner matches the exact barcode first, then the SKU ignoring case and accents, like Android `findVariantByCode`. Add to the cart only active variants. If the add fails (stock), the user must see why.

## Rules

- Test first; see each test fail before fixing. UI code that cannot be tested on the simulator (R3): put the decision in a pure function and test that.
- Run the full tests of your platform at the end and report real counts.
- No new dependencies, no push, no PR, no deploy, no .env, no calls to the production server, do not launch the iOS app, no requests to port 3000, do not edit anything under /Users/andy/Documents/mitienda/odd.
- Conventional commits, no AI attribution. Report in Spanish.
