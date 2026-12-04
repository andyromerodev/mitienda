# Cart: Clean Architecture and MVI

Objective: restructure the cart with Clean Architecture, SOLID and MVI without changing behavior unless a spec says so.
Branch: `base-multitienda`. Delivery: ask-on-risk. Tests: `npm test` (`node:test` with `tsx`).

## Specs

- S1. "necesito siempre usar clean architecture y principios solid y un patron reactivo, yo usaba antes MVI en mis proyecto Android". Rules are in `AGENTS.md`, "Arquitectura".
- S2. A test runner covers prices, coupon rules and cart operations.
- S3. Pure domain lives in `src/features/carrito/domain`, with no React, Drizzle or `server-only`.
- S4. The cart sheet uses MVI: immutable state, intents as a union type, pure reducer with `useReducer`, with steps `lista`, `datos`, `enviando` and `enviado`.
- S5. `crearPedido` becomes a use case with ports (orders, coupons); the Server Action is an adapter. Ports only where there is a useful boundary.
- S6. The cart sheet is split into one component per step.
- S7. "todo el codigo y los comentarios siempre lo debemos tener en ingles". The cart is translated; URLs and database stay as they are.
- Constraint for S4 and S6: behavior stays the same.

## Tasks

- T1 | S2 | inline | done | `27bdb83`, 15 tests pass
- T2 | S1, S3 | inline | done | `27bdb83`, tests, `tsc` and `eslint` clean
- T3 | S4 | inline | done | RED then 25 tests pass, `tsc` and `eslint` clean
- T4 | S5, S7 | inline | done | 32 tests, `tsc`, `next build` clean
- T5 | S6, S7 | inline | done | same checks; not tried in a browser

## Log

- L1 (2026-12-04): "revisa el feature del carrito"; then "Comienza tambien con los pasos 1 y 2."
- Review findings: `enviar()` is a use case inside `hoja-carrito.tsx`; nine `useState` allow invalid states; `crearPedido` mixes validation, rate limit, queries, stock and coupon; cart storage and provider share one file; components import Server Actions from `app/`.
- Open issue, not reproduced and not in scope: `crearPedido` sends no `id` to `crearVenta`, so a retry could create a duplicate order. `venta.repetida` never triggers.
- Open issue, not in scope: the current price rule exists in TypeScript and in SQL (`PRECIO_VIGENTE`); the cart total with coupon can differ from the saved one after a price change.
- T1 and T2: Vitest failed to install, so `node:test` with `tsx` is used. The cart was not tried in a browser and no build was run.
- L2 (2026-12-04): "empieza con T3, pero no hagas commit para ver los ajustes del codigo".
- T3: `enviando` is a flag, not a `paso` value, because the original lets the buyer go back or close while sending; a union would change behavior (S4 constraint). Not tried in a browser.
- L3 (2026-12-04): "todo el codigo y los comentarios siempre lo debemos tener en ingles". Added to `AGENTS.md`. T3 reducer is now `features/carrito/ui/sheet-reducer.ts` with `sending` instead of `enviando`; `CustomerData` fields, component names and earlier code are still in Spanish.
- L4 (2026-12-04): "Sí, tradúcelo" (cart together with T4 and T5, URLs and database unchanged).
- Paths are now `src/features/cart/{domain,application,infrastructure,ui}`. The localStorage format keeps its Spanish keys so saved carts still load. Stored values (`recojo`, coupon types and statuses) are unchanged. `src/lib` and the admin panel stay in Spanish.
- Server actions are injected into `OrderSheet` from the shop layout.
- L5 (2026-12-04): quick add on catalog cards and a sticky order summary bar, plus a hydration fix in `useCart`. 40 tests pass. Cart changes were deployed to production before these two additions.
- L6 (2026-12-04): "Commit the working tree changes with a sensible message." T3-T5 and L5 are in the commit "feat(cart): ...".
- Next: manual order test in a browser; deploy the new additions when the user asks.
