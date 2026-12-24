# Reportes en la app de negocios ("MiTienda Negocio")

Objetivo: que el dueño vea en Android y iOS el mismo reporte de ventas que ya tiene el panel web. Repos: web, iOS, Android. Tests web: `pnpm test` y `pnpm typecheck`.

## Reglas para quien implementa

- Seguir `odd/implementer-guide.md` (Clean Architecture por feature, SOLID, MVI, prueba primero, Conventional Commits sin atribución a IA).
- Una tarea a la vez, en orden. Terminar, verificar, informar y parar.
- Sin push, PR, merge ni despliegue si el dueño no lo pide.
- Código y comentarios en inglés; textos de la interfaz en español.

## Decisiones (aprobadas por el dueño, 2026-12-24)

- D1. Solo el dueño (`permisos.finanzas`), igual que en la web. A los demás roles no se les muestra la entrada y la API responde 403.
- D2. La entrada es "Reportes" dentro de la pestaña "Más". No se añade una pestaña nueva.
- D3. Contenido: periodo Día / Semana / Mes, totales, gráfico de ventas y los 10 productos más vendidos.
- D4. Gastos: se muestran en los totales (gastos y ganancia neta), pero registrarlos sigue siendo solo en la web.
- D5. Las fechas se agrupan con la zona horaria del país de la tienda, en web y apps. Hoy el panel usa siempre `America/Lima`, así que en las tiendas de Cuba una venta puede caer en otro día durante el horario de verano.
- D6. Fuera de alcance: visitas de la vitrina, registro de gastos, exportar, rangos de fechas libres. El stock bajo ya se ve en Inventario.

## Estado actual (comprobado en el código, 2026-12-24)

- `src/lib/reportes.ts`: `reporteVentas(tiendaId, periodo)` devuelve `serie`, `totales`, `masVendidos` y `unidadesSinCosto`. Periodos: `dia` (14), `semana` (12), `mes` (12). Solo ventas `pagada`. Zona fija `America/Lima`.
- `src/app/panel/[slug]/reportes/page.tsx`: exige rol `dueno`.
- No hay ruta de reportes en `/api/app`. `GET …/resumen` solo da `ventasSemana`.
- La zona horaria por país ya existe: `countryConfig.timeZone` en `src/features/catalog/application/app-catalog-handler.ts`.
- iOS (mínimo 17.0, puede usar Swift Charts): `MiTiendaNegocio/Features/{Summary,More}`. Android: `app-negocio/.../features/{summary,more}/{data,domain,presentation}`.

## Especificaciones

- S1. `GET /api/app/tiendas/{slug}/reportes?periodo=dia|semana|mes`. Sin `periodo` o con un valor inválido, `dia`.
- S2. Respuesta: `{periodo, moneda, serie:[{inicio, ventas, ganancia, pedidos}], totales:{ventas, ganancia, gastos, gananciaNeta, pedidos}, masVendidos:[{productoId, producto, unidades, ventas}], unidadesSinCosto}`. `inicio` es `YYYY-MM-DD` en la zona de la tienda.
- S3. 401 sin sesión; 404 si no es miembro de la tienda; 403 para quien no sea dueño y para tienda pendiente; errores como `{error}`. Usar `miembroApi(req, slug, ["dueno"])`, que ya lo hace.
- S4. La zona horaria sale del país de la tienda, para el reporte, los gastos del periodo y también el resumen (web y API), de modo que los números coincidan.
- S5. Pantalla: selector "Día / Semana / Mes"; subtítulo "Ventas pagadas de los últimos 14 días / 12 semanas / 12 meses"; tarjetas "Ventas", "Ganancia", "N.º de ventas", "Gastos operativos", "Ganancia neta (P&L)"; gráfico de barras; lista "Lo más vendido".
- S6. Sin ventas: "Aún no hay ventas pagadas en este rango." Si `unidadesSinCosto > 0`, avisar cuántas unidades no suman a la ganancia.
- S7. Se guarda la última respuesta por tienda y periodo; sin conexión se muestra con su hora de actualización, como en Resumen. Cerrar sesión la borra.
- S8. Importes con la moneda de la tienda, con el mismo formateador que Resumen.

## Tareas

| Id | Repo | Contenido | Specs | Estado |
|---|---|---|---|---|
| T1 | Web | Zona horaria por tienda en reportes, gastos y resumen. | S4 | hecha |
| T2 | Web | Feature `src/features/reports` y ruta `GET …/reportes`. | S1–S3 | hecha |
| T3 | iOS | `Features/Reports` (Domain, Data, UI) y entrada en "Más". | S5–S8 | hecha |
| T4 | Android | `features/reports` (domain, data, presentation) y entrada en "Más". | S5–S8 | hecha |
| T5 | Todas | Verificación manual. | S1–S8 | parcial |

### Notas por tarea

- T1. La zona se pasa como parámetro; probar la función que la resuelve por país (Perú y Cuba). No cambiar otras pantallas que usan `America/Lima` (inventario, pedidos, caja, visitas): informarlo.
- T2. El caso de uso recibe un puerto de lectura; `reporteVentas` queda detrás del adaptador, sin reescribir su SQL. Registrar la ruta en `src/app/api/app/[...ruta]/route.ts`. El Worker está cerca del límite de 3 MiB comprimido: anotar el tamaño antes y después.
- T3 y T4. Sin dependencias nuevas: Swift Charts en iOS; barras con Compose en Android. MVI: estado inmutable y un único punto de entrada de intents. Cambiar de periodo cancela la carga anterior. En iOS, el store va en `@MainActor`.

## Verificación (T5, en cada plataforma, contra QA)

1. El dueño ve "Reportes" en "Más"; el cajero no.
2. Los totales de Día, Semana y Mes coinciden con el panel web.
3. Una venta nueva en Caja aparece tras actualizar.
4. Sin conexión se ve el último reporte con su hora.
5. Una tienda sin ventas muestra el estado vacío.

## Formato del informe

Commits, specs cubiertas, número real de tests, qué no se ejecutó y desviaciones.

## Registro

- L1 (2026-12-24, dueño): "ahora mismo no me interesan las notificaciones push" y "Sí, planifícalo" (Reportes).
- L2 (2026-12-24, dueño): "Sí, apruebo las seis" (D1–D6).
- L3 (2026-12-24, dueño): "implementa todo lo que puedas del plan, yo voy a descansar un rato y necesito que hagas todo lo que puedas sin preguntarme en el plan". Commits locales, sin push, PR ni despliegue.
- L4 (T2): Worker comprimido 2997.78 KiB antes y 2999.37 KiB después (límite 3072 KiB).
- L5 (T4): Android en `feat/store-app-reports-t4` (4471985); 388 pruebas unitarias sin fallos.
- L6 (T3): iOS en `feat/store-app-reports-t3` (660048e); 434 pruebas sin fallos. No se ejecutó la fase roja en iOS.
- L7 (T5, parcial): iOS contra QA: el dueño ve Reportes y el cajero no; totales iguales a la web (S/ 499.00, S/ 173.00, 13 ventas); sin conexión muestra lo guardado con la hora. Pendiente: venta nueva tras actualizar y tienda sin ventas en iOS; toda la verificación en Android (no había emulador).
- L8 (T5): Android contra QA: el dueño ve Reportes y el cajero no; totales iguales; sin conexión muestra lo guardado; una venta de S/ 12.00 aparece al actualizar (S/ 511.00, 14 ventas). Se corrigió que al reabrir no recargaba (82e7480; 390 pruebas sin fallos). Pendiente: tienda sin ventas (ambas apps) y venta nueva en iOS.
