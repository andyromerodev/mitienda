Check and fix a suspected lost event in the iOS store app. Repo /Users/andy/Documents/mitienda-ios, branch fix/ios-missed-sync (already checked out). Read /Users/andy/Documents/mitienda/odd/implementer-guide.md first.

Suspicion (unverified): `NegocioRootView` wraps the shell in a `NavigationStack`, so pushing a detail cancels the `.task` observers of the root content. A `.synced` event from `OutboxCenter` emitted meanwhile would be lost by `SummaryView.observeOutbox()` and `InventoryView.observeOutbox()`, leaving Resumen or Inventario with old figures until pulled. The same loss on order events was fixed in c99683e (P4-R6); follow that pattern unless there is a better one.

Reproduce it with a test first and see it fail (sync while the observer is cancelled, then it resumes). Check Resumen and Inventario separately; if one of them already recovers, say so and do not change it. No reload when nothing was missed.

Rules: test first, MVI, no new dependencies, no .env, do not launch the app (it defaults to production), do not start or stop servers, no push, no PR, do not edit anything under /Users/andy/Documents/mitienda/odd, conventional commits without AI attribution. Run the MiTiendaNegocio tests at the end with `-destination 'platform=iOS Simulator,name=iPhone 16,OS=18.1' -parallel-testing-enabled NO`. Report in Spanish with real counts.
