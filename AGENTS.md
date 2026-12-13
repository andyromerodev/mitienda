<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Modelo y subagentes

- Usar siempre Claude Sonnet 5.5 con esfuerzo medio, tanto en la sesión como en los subagentes.
- Antes de lanzar cualquier subagente, avisar al usuario con qué modelo se va a ejecutar.

## Arquitectura

- Clean Architecture y SOLID, por feature y de forma gradual: `src/features/<feature>/{domain,application,infrastructure,ui}`.
- `domain` es puro: sin React, Next, Drizzle ni `server-only`. Las dependencias apuntan hacia adentro.
- `application` define casos de uso y puertos; Server Actions y componentes son adaptadores.
- MVI solo donde hay estado interactivo (carrito, caja): estado inmutable, intents como unión de tipos, reducer puro con `useReducer`.
- En páginas de servidor usar Server Components y Server Actions, sin MVI.
- No crear interfaces sin un límite útil que aislar.
- Tests: `pnpm test` (`node:test` con `tsx`) y `pnpm typecheck`.
- All code is written in English: identifiers, file names, comments and tests. User-facing UI text stays in Spanish.
