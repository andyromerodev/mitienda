# Productos en la app de negocios ("MiTienda Negocio")

Objetivo: crear y editar productos, variantes e imágenes desde la app de negocios en iOS y Android.
Planificador: Claude. Implementador: cualquier agente (DeepSeek, Gemini, Claude, …) cuando el dueño lo pida. Revisor: Claude.
Repos: `/Users/andy/Documents/mitienda` (web), `/Users/andy/Documents/mitienda-ios`, `/Users/andy/Documents/mitienda-android`.
Rama en cada repo que se toque: `feat/store-app-products-<tarea>`, desde `main` actualizado. Entrega: un PR por tarea.
Estado: planificado. Decisiones A1–A6 aprobadas por el dueño el 2026-12-23.

Lectura obligatoria antes de empezar: `odd/implementer-guide.md` (arquitectura, MVI, reglas offline, pruebas, git, informe).
Solo web: leer la guía que corresponda en `node_modules/next/dist/docs/` antes de escribir (ver `AGENTS.md`).

## Reglas para quien implementa

- Una tarea a la vez, en orden. Terminar, verificar, informar y parar. La siguiente empieza después de la revisión.
- Trabajar solo en el repo de la tarea. Nunca ejecutar ni cambiar nada en otro repo.
- Nunca usar `git restore`, `git checkout --`, `git reset`, `git clean` ni borrar archivos que no haya creado.
- Hacer commit de cada paso terminado (Conventional Commits, sin atribución a IA). Sin push, merge, PR ni deploy si el dueño no lo pide.
- Primero la prueba. Código, comentarios y pruebas en inglés; textos de la interfaz en español.
- Las apps apuntan a **producción** por defecto. No probarlas nunca contra producción. iOS: lanzar con `SIMCTL_CHILD_MITIENDA_API_BASE_URL=<url local>`. Android: compilar con `-PnegocioApiBaseUrl=http://10.0.2.2:<puerto>`.
- Las pruebas manuales usan solo la rama Neon `qa-store-app-p2`, nunca producción. Este plan no necesita migraciones.
- Sin búsqueda web (las ejecuciones por CLI no pueden aprobarla). No leer `.env*` ni credenciales.

## Decisiones (aprobadas por el dueño, 2026-12-23)

- A1. Dónde: dentro de la pestaña **Inventario** (sin pestaña nueva), con un selector `Variantes | Productos` y un botón `Nuevo producto`.
- A2. Crear y editar requiere conexión. Sin conexión las pantallas se pueden consultar y los botones de guardar quedan desactivados con "Necesitas conexión para guardar."
- A3. Quién: roles con `permisos.catalogo` (dueño, empleado, almacén). Eliminar: solo dueño. El costo se ve y edita solo con `permisos.finanzas`.
- A4. Las variantes no se eliminan, solo se desactivan (igual que en la web).
- A5. Fuera de alcance: listas de precios, gestión de categorías, reordenar imágenes, importación masiva y cupones.
- A6. Orden: primero web, luego iOS (referencia de diseño) y al final Android.

## Estado actual (comprobado en el código, 2026-12-23)

Ya existe bajo `/api/app/tiendas/{slug}` (router `src/app/api/app/[...ruta]/route.ts`, handlers en `src/lib/api-app-rutas/`; las escrituras delegan en `src/app/panel/[slug]/productos/acciones.ts`):

| Método y ruta | Notas |
|---|---|
| `GET productos?q=` | Todos los productos, los nuevos primero, máximo 200, sin paginación. Cualquier miembro. |
| `POST productos` | Crea producto + primera variante (+ stock e imágenes). Devuelve `{ok, id}`. |
| `GET productos/{id}` | Producto con `variantes` (con stock) e `imagenes`; sin `costo` si no hay permiso de finanzas. |
| `PATCH productos/{id}` | **Reemplaza todos los campos del producto.** |
| `DELETE productos/{id}` | Solo dueño. Falla si el producto tiene ventas. |
| `POST productos/{id}/variantes` | Agrega una variante. No devuelve el id de la variante. |
| `PATCH productos/{id}/variantes/{vid}` | **Reemplaza todos los campos de la variante.** |
| `POST productos/{id}/imagenes` | Multipart, campo `imagenes`, JPG/PNG/WEBP/AVIF, máximo 5 MB cada una. |
| `DELETE productos/{id}/imagenes/{imagenId}` | |
| `GET categorias` | `{categorias:[{id,nombre,slug}]}`. Un nombre nuevo en `categoria` crea la categoría. |

`GET inventario` devuelve **solo variantes activas**, así que no sirve para encontrar las desactivadas.
Los cuerpos son JSON o multipart. Los errores son `{error}` con 400/401/403/404; mostrar el texto de `error` tal como llega.
Las apps hoy no tienen nada de productos, y sus clientes de red solo hacen GET y POST con texto o JSON.

## Especificaciones

### Campos (nombres exactos)

Producto: `nombre` (obligatorio, 2–150), `descripcion` (≤5000), `marca` (≤80), `categoria` (nombre, ≤80), `atributos` (texto, un `clave: valor` por línea), `publicado`, `visibleEnBuscador`, `mostrarPrecioPublico`, `mostrarStockPublico` (booleanos), `promo` (≤30), `ofertaHasta` (`YYYY-MM-DD`; el servidor toma el final de ese día en UTC-5).

Variante: `nombreVariante` (≤80, por defecto "Única"), `sku` (≤60, único por tienda), `codigoBarras` (≤60), `precio` (obligatorio, 0–9999999), `precioOferta` (menor que `precio`), `costo`, `stockMinimo` (entero ≥0), `atributosVariante` (mismo formato de texto), `activa` (booleano, solo al editar).

Solo al crear: `stockInicial` (entero ≥0), `clientId` (ver S1).

- F1. PATCH reemplaza todo. La app envía **todos** los campos que cargó. Un booleano que falta queda en falso, un campo opcional que falta se borra y un `activa` que falta queda en verdadero.
- F2. El servidor convierte `precio: ""` en 0. La app debe exigir el precio antes de enviar.
- F3. `GET` devuelve `ofertaHasta` como fecha y hora; convertirla a la fecha en UTC-5 antes de reenviarla.
- F4. Sin permiso de finanzas no se envía `costo`; al editar, el servidor conserva el guardado.

### Web

- S1. `POST productos` y `POST productos/{id}/variantes` aceptan un `clientId` opcional (UUID) que se usa como id de la fila nueva. Repetir la petición responde con éxito y ese id, sin crear nada. UUID inválido → 400. Un id de otra tienda nunca devuelve sus datos.
- S2. Agregar o borrar una imagen actualiza `updatedAt` del producto, para que el catálogo incremental (`GET catalogo?updatedAfter`) lo incluya.
- S3. Un `{id}`, `{vid}` o `{imagenId}` que no sea UUID → 404, nunca 500.
- S4. `GET productos?q=&desde=` pagina de 200 en 200 y devuelve `siguiente` (posición o null). Sin `desde` la respuesta se mantiene como hoy, más `siguiente`.

### Apps

- S5. Inventario muestra `Variantes` (la lista actual, sin cambios) y `Productos` (solo con `permisos.catalogo`). Sin ese permiso la pestaña se ve como hoy.
- S6. Lista de productos: imagen, nombre, marca, precio o rango de precios, stock total y "Oculto" si no está publicado; búsqueda (con espera al teclear); deslizar para actualizar; cargar más con `siguiente`; estados vacío, cargando y error. La primera página queda guardada para consultar sin conexión.
- S7. Detalle: imágenes, datos del producto y variantes con precio, stock e "Inactiva"; acciones `Editar`, `Agregar variante`, `Fotos` y `Eliminar` (solo dueño, con confirmación).
- S8. Producto nuevo: un formulario con los datos del producto, la primera variante y `Stock inicial`; las fotos elegidas ahí se suben **después** de crear el producto, una petición por foto. Las opciones de publicación empiezan activadas.
- S9. Cada guardado se envía una sola vez: el botón se desactiva mientras envía. Si se pierde la respuesta, el reintento usa el mismo `clientId`. Si falla una foto, recargar el producto antes de reintentar para no duplicarla.
- S10. Fotos: galería o cámara; convertir a JPEG, lado largo ≤1600 px, calidad cercana a 0.8, menos de 5 MB (así también se cubre HEIC). Mostrar progreso y error por foto; borrar pide confirmación.
- S11. El campo de código de barras tiene un botón para escanear que reutiliza el escáner de Caja.
- S12. Categoría: elegir una existente o escribir una nueva.
- S13. Los mensajes del servidor sobre límite del plan, plan vencido, SKU repetido y exceso de peticiones se muestran sin borrar lo escrito. Si no se puede eliminar porque tiene ventas, ofrecer "Despublicar".
- S14. Salir de un formulario con cambios pregunta "¿Descartar los cambios?".
- S15. Después de cualquier escritura correcta, actualizar la lista y el detalle de productos, la lista de inventario y el catálogo de Caja.
- S16. 401 → el flujo actual de "Tu sesión venció"; 404 de la tienda → el flujo actual de tienda no encontrada; 403 → mostrar el mensaje.
- S17. Temas y acentos del sistema de diseño; etiquetas de accesibilidad en español; teclados numéricos en precios y stock.

## Tareas

| Id | Tarea | Especificaciones | Repo | Estado |
|---|---|---|---|---|
| T1 | Ajustes de la API: sin duplicados, imágenes en el catálogo, ids inválidos, paginación | S1–S4 | web | hecha (mitienda#26, desplegada) |
| T2 | iOS: consulta (red, lista, detalle) | S5–S7, S16, S17 | iOS | hecha (mitienda-ios#13) |
| T3 | iOS: crear y editar producto y variantes | S8, S9, S11–S15, F1–F4 | iOS | hecha (mitienda-ios#14) |
| T4 | iOS: fotos | S8–S10 | iOS | hecha (mitienda-ios#15) |
| T5 | Android: consulta | igual que T2 | Android | hecha (mitienda-android#11) |
| T6 | Android: crear y editar | igual que T3 | Android | hecha (mitienda-android#12) |
| T7 | Android: fotos | igual que T4 | Android | hecha (mitienda-android#13) |
| T8 | Prueba manual en QA, ambas apps, por rol | todas | — | hecha, con 2 fallos abiertos (L10) |

T1 debe estar fusionada **y desplegada** (decisión del dueño) antes de que las apps publicadas usen lo nuevo; para probar en local basta la rama.

### T1 · Web

Seguir `src/features/store-membership/application/app-api-handlers.ts`: fábricas de handlers con dependencias inyectadas, probadas con `node:test`. Las reglas nuevas van en `src/features/products/{domain,application,infrastructure}`; los archivos de ruta quedan delgados. No migrar el resto de `acciones.ts`: cambiar solo lo que piden S1–S4 y mantener los formularios del panel como hoy (añadir una prueba que demuestre que crear sin `clientId` no cambia).
Para S2 revisar también `src/features/catalog/domain/catalog-delta.ts`.
Archivos permitidos: `src/features/products/**`, `src/features/store-membership/**`, `src/lib/api-app-rutas/tiendas__slug__productos*`, `src/app/panel/[slug]/productos/acciones.ts`, `src/lib/consultas.ts` (solo paginación).
Verificar: `pnpm test`, `pnpm typecheck`, `pnpm build`.

### T2–T4 · iOS

Estructura: `MiTiendaNegocio/Features/Products/{Domain,Data,UI}`; conexión en `Composition/NegocioAssembly.swift`; permisos de pestañas en `Shell/ShellTab.swift` (sin cambiar su lógica). Copiar la estructura de `Features/Inventory` (DTO → mapper → dominio, caché SwiftData, stores `@Observable` con State/Intent/Effect).
Red: añadir `patch`, `delete` y multipart a `Packages/MiTiendaKit/Sources/MiTiendaNetwork/APIClient.swift`, con pruebas; las llamadas actuales no cambian.
Escáner: `Features/Checkout/UI/BarcodeScannerSheet.swift`; moverlo a `Shared` si lo usan los dos. Galería: `PhotosPicker`. Para la cámara, `NSCameraUsageDescription` debe mencionar también las fotos.
Registrar la caché en `NegocioSessionDataCleaner` y su limpieza al cambiar de tienda en `NegocioRootCoordinator`.
Verificar: pruebas de `MiTiendaKit`, y `MiTiendaNegocio` + `MiTienda` con `-destination 'platform=iOS Simulator,name=iPhone 16,OS=18.1' -parallel-testing-enabled NO`. Capturas en claro y oscuro de lista, detalle y formulario.

### T5–T7 · Android

Estructura: `app-negocio/.../negocio/features/products/{domain,data,presentation}`; conexión en `composition/ProductsAssembly.kt`; caché Room y migración en `persistence/`. Copiar `features/inventory`. iOS es la referencia de diseño y textos.
Red: añadir PATCH, DELETE y multipart a `core/network/.../ApiClient.kt`, con pruebas.
Fotos: `PickVisualMedia` para la galería; cámara con `TakePicture` + `FileProvider`, pidiendo antes el permiso `CAMERA` (ya está declarado en el manifest, por eso el intent lo exige).
Verificar: `./gradlew test :app:assembleDebug :app-negocio:assembleDebug`. Capturas como en iOS.

## Verificación (T8, en cada plataforma)

1. Dueño: crear un producto con stock y 2 fotos → aparece en Productos, Variantes y Caja, con la foto, y en la tienda pública.
2. Editar nombre y precio → las demás opciones y la fecha de oferta conservan su valor.
3. Agregar una variante, desactivarla y reactivarla desde Productos.
4. SKU repetido, límite de la prueba y plan vencido muestran el mensaje del servidor y conservan el formulario.
5. Cortar la conexión al guardar, restaurarla y reintentar → queda un solo producto.
6. Empleado y almacén: sin campo de costo ni `Eliminar`; editar no borra el costo guardado. Cajero: sin `Productos`.
7. Eliminar un producto sin ventas; intentarlo con uno que tenga ventas → se ofrece despublicar.

## Formato del informe

Según `odd/implementer-guide.md` ("Reporting"): commits, especificaciones cubiertas, conteos reales de pruebas, qué no se ejecutó y desviaciones.

## Registro

- L1 (2026-12-23, dueño): "ok, planificalo al detalle para que cualquier agente pueda hacer la implementacion, incluso tu mismo como agente si yo te lo mando."
- L2 (2026-12-23): Plan escrito a partir del código actual. La tienda del dueño en producción muestra el plan vencido; crear productos y subir fotos queda bloqueado hasta renovarlo.
- L3 (2026-12-23, dueño): "los planes los quiero en español".
- L4 (2026-12-23, dueño): "Sí, apruebo las seis" (A1–A6).
- L5 (2026-12-23): T2 implementada en iOS por Claude. Las acciones de S7 (editar, agregar variante, fotos, eliminar) y los verbos PATCH/DELETE/multipart pasan a T3 y T4.
- L6 (2026-12-24): T3 implementada en iOS por Claude. Las fotos al crear (S8) quedan en T4.
- L7 (2026-12-24): T4 implementada en iOS por Claude. La QA de fotos se hizo con un S3 falso en local (variables `S3_*` del proceso) para no escribir en el almacenamiento real.
- L8 (2026-12-24): T5 implementada en Android por Claude. En el emulador contra QA, con la cuenta de dueño, se probó: lista, búsqueda y detalle. Quedan para T8: otros roles, sin conexión, paginación y productos con fotos.
- L9 (2026-12-24): T6 y T7 implementadas en Android por Claude, con commits locales (`f5a8f3a`, `7fcdf5e`). 441 pruebas de depuración sin fallos. En el emulador contra QA con la cuenta de dueño y S3 falso se probó: crear, editar, agregar y desactivar variante, descartar, eliminar, alta con foto, cámara y borrar foto. Quedan para T8: otros roles, sin conexión, reintento de fotos en el dispositivo y categorías.
- L10 (2026-12-24): T8 probada por Claude contra QA (Android en emulador, iOS en simulador iPhone 16; fotos con S3 falso).
  - Pasan en ambas: pasos 3, 4 (SKU repetido, plan vencido, límite del plan), 5 (respuesta perdida y reintento: un solo producto), 6 (empleado y almacén sin costo ni `Eliminar`, el costo se conserva; cajero sin Inventario) y 7 sin ventas.
  - Pasos 1 y 2: Android pasa (en Variantes no se comprobó el producto nuevo). En iOS se comprobó Productos y Caja con 2 fotos y la edición del nombre; no se comprobó la tienda pública ni Variantes, ni se cambió el precio.
  - Fallo 1 (paso 7, web, Android e iOS): eliminar un producto con ventas muestra "Algo salió mal." y no ofrece despublicar. `mensajeDeError` oculta el error de clave foránea y la expresión de `eliminarProducto` ya no coincide.
  - Fallo 2 (iOS): la app se cerró una vez al reabrirla como cajero. El reporte muestra `CatalogCenter.startSync` cambiando estado observado fuera del hilo principal (la clase no es `@MainActor`). No se repitió al volver a abrirla. El código es anterior a la fase Productos.
  - No probado: límite propio de la prueba gratuita, límite de frecuencia (solo en Cloudflare), paginación; en Android, selector de categoría y reintento de foto.
  - Limpieza: productos de prueba eliminados, salvo "QA T8 Editado" (tiene una venta), que quedó despublicado. Plan, límite y rol restaurados.
