# Research: Sistema de reserva de vuelos y hoteles

**Fecha**: 2026-11-23 | **Plan**: [plan.md](plan.md) | **Spec**: [spec.md](spec.md)

Decisiones técnicas tomadas para cumplir `spec.md` dentro del stack de `constitucion.md`.

> **v2 (constitución v2.0.0, spec v2)**: R14–R21 agregan las decisiones del mock en el navegador.
> **v3 (constitución v2.1.0, spec v3)**: R22–R32 agregan REST, disponibilidad, interfaz y Actions.
> **v4 (constitución v3.0.0, spec v4)**: R33–R35 agregan Jest con MSW, cobertura y Cypress.
> Las decisiones marcadas como *Reemplazada en v2* se conservan para la trazabilidad.

## R1. Versiones del stack (ajustada en v2: ver R14)

- **Decision**: Node.js 20 LTS o superior. Cliente: React 19, Vite 7, React Router 7 (paquete
  `react-router`), Tailwind CSS 4 con `@tailwindcss/vite`. Servidor: `@apollo/server` 5,
  `@graphql-tools/mock` 9, `@graphql-tools/schema` 10, `graphql` 16. Pruebas: Vitest 3,
  `@testing-library/react` 16, `jsdom`. Raíz: `concurrently` 9.
- **Rationale**: versiones estables actuales. Con Tailwind 4 y su plugin de Vite no hacen falta
  `tailwind.config.js` ni PostCSS: menos configuración (principio I).
- **Alternatives considered**: Tailwind 3 (exige PostCSS y archivo de configuración); React
  Router 6 (sin ventaja para este alcance).

## R2. Dependencias de soporte (no nombradas en la constitución) — *ajustada en v2: ver R14*

- **Decision**: se agregan solo las piezas que el stack exige para funcionar: `graphql` (peer de
  Apollo), `@graphql-tools/schema` (para `makeExecutableSchema`, que `addMocksToSchema` necesita),
  `@vitejs/plugin-react`, `@tailwindcss/vite`, `jsdom` (entorno DOM que Testing Library
  necesita en Vitest) y `@testing-library/dom` (peer obligatorio de `@testing-library/react` 16).
- **Rationale**: sin ellas, el stack de la constitución no se puede instalar ni probar. No aportan
  funcionalidad propia.
- **Alternatives considered**: ninguna; son dependencias obligatorias de las librerías elegidas.

## R3. Store mock con datos fijos — *Reemplazada en v2 por R15 (mismo enfoque, en el navegador)*

- **Decision**: `createMockStore({ schema })` en `server/src/mocks.js`. Al arrancar, el catálogo se
  carga con `store.set('Query', 'ROOT', 'destinos', [...])`. El store normaliza los objetos
  anidados usando `id` como clave, así que vuelos, hoteles, tours y actividades quedan como
  entidades. `addMocksToSchema({ schema, store, resolvers })` expone el esquema, y los
  resolvers propios leen y escriben en el store.
- **Rationale**: cumple "Base de datos: ninguna" y "createMockStore". Con datos fijos, la demo es
  repetible: los mocks aleatorios cambiarían nombres y precios en cada consulta.
- **Alternatives considered**: mocks aleatorios puros (datos inestables, imposibles de verificar);
  arreglos JS sin store (contradice la constitución).

## R4. Reservas en el store — *Reemplazada en v2 por R16*

- **Decision**: cada reserva se guarda como entidad `Reserva` (`store.set('Reserva', id, {...})`)
  y su referencia se agrega a `Query.ROOT.reservas`. Modificar actualiza la entidad; eliminar la
  quita de la lista. Los IDs se generan con `crypto.randomUUID()` (nativo de Node).
- **Rationale**: las reservas sobreviven a recargar el front y se pierden al reiniciar el servidor
  (FR-025), sin dependencias extra.

## R5. Identificar al usuario sin tokens — *Reemplazada en v2: no hay usuarios*

- **Decision**: `login` devuelve el `Usuario` (o `null` si las credenciales no coinciden). El
  cliente guarda ese usuario en `useState` y envía `usuarioId` como argumento en las operaciones
  de reservas.
- **Rationale**: la spec excluye tokens y autenticación real. Para una demo de un solo usuario, el
  argumento explícito es lo más simple.
- **Alternatives considered**: cabecera `Authorization` con token falso (contradice "sin tokens").

## R6. Dónde se calcula el total

- **Decision**: el total se calcula en el cliente con una función pura `calcularTotal` (FR-027),
  se muestra en vivo y se envía como campo `total` en las mutations de crear y modificar. El
  servidor lo guarda tal cual.
- **Rationale**: la lógica vive en un solo lugar, que además es el único que la constitución manda
  probar. Duplicarla en el servidor sería código repetido.
- **Alternatives considered**: resolver `Reserva.total` en el servidor (duplica la fórmula y
  quedaría sin pruebas).

## R7. Fechas y moneda

- **Decision**: las fechas viajan como `String` ISO `AAAA-MM-DD`. `calcularNoches` usa
  `Date.UTC` para evitar desfases por zona horaria. `formatearFecha` convierte `AAAA-MM-DD` en
  `dd/mm/aaaa` partiendo el texto, sin pasar por `Date`. `formatearCLP` usa
  `Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' })`, que no muestra decimales.
- **Rationale**: no requiere librerías de fechas y evita errores de zona horaria.
- **Alternatives considered**: escalar `Date` personalizado (más código); `date-fns` (dependencia
  no solicitada).

## R8. Nombres de campos GraphQL

- **Decision**: identificadores en español y sin tildes ni `ñ` (`contrasena`, `categoria`,
  `pais`), porque GraphQL solo admite `[_A-Za-z][_0-9A-Za-z]*`.
- **Rationale**: respeta el principio IV dentro de las reglas del lenguaje.

## R9. Sesión, rutas protegidas y conservación de la selección — *Reemplazada en v2: sin login*

- **Decision**: `usuario` vive en `useState` en `App.jsx` y se pasa por props. Un componente
  `RutaProtegida` redirige a `/login` con `state: { desde }`. Si se confirma una reserva sin
  sesión, `PaginaDestino` navega a `/login` con `state: { desde, seleccion }`. Tras el login, el
  usuario vuelve a `desde` con la `seleccion`, y `PaginaDestino` la usa como estado inicial.
- **Rationale**: cumple FR-007 y FR-016 sin estado global (principio II). El estado de navegación
  de React Router alcanza.
- **Alternatives considered**: React Context (no lo prohíbe la constitución, pero no hace falta
  para tres niveles de props); `sessionStorage` (contradice "la sesión se pierde al recargar").

## R10. Comunicación cliente-servidor — *Reemplazada en v2 por R17*

- **Decision**: proxy de Vite `/graphql` → `http://localhost:4000/graphql`. `lib/api.js` exporta
  `consultar(query, variables)`, que hace `fetch` POST y, ante un fallo de red, una respuesta no
  OK o `errors` de GraphQL, lanza un `Error` con un mensaje amigable en español (FR-024).
- **Rationale**: un único punto de traducción de errores; el proxy evita configurar CORS.

## R11. Imágenes de destinos

- **Decision**: URLs públicas de marcador de posición
  (`https://picsum.photos/seed/<id>/600/400`) definidas en `mocks.js`.
- **Rationale**: no requieren dependencias ni archivos binarios en el repo.
- **Alternatives considered**: imágenes locales en `client/public` (requieren conseguir y versionar
  archivos). Si las prefieres, se cambia solo el valor en `mocks.js`.

## R12. Alcance de las pruebas — *reemplazada en v4: ver R33 y R34*

- **Decision**: Vitest para las funciones puras `calcularNoches`, `calcularTotal` y
  `validarReserva`. Testing Library para comprobar que `FormularioReserva` muestra el mensaje de
  validación y no confirma una reserva inválida. Las pruebas viven junto a cada archivo
  (`*.test.js` / `*.test.jsx`).
- **Rationale**: cubre exactamente FR-030 con las dos herramientas que fija la constitución.
- **Alternatives considered**: probar las páginas completas (fuera del alcance: sería E2E
  encubierto).

## R13. Confirmación al eliminar

- **Decision**: `window.confirm` nativo.
- **Rationale**: cumple el requisito sin crear un componente de diálogo (principio I).

---

# Decisiones v2 (constitución v2.0.0)

## R14. Dependencias v2

- **Decision**: se elimina el paquete `server/` y `concurrently`. En `client/` se agregan
  `msw@^2` (nombrada en la constitución), `graphql@^16`, `@graphql-tools/mock@^9` y
  `@graphql-tools/schema@^10`. Las demás dependencias del cliente no cambian.
- **Rationale**: Pages solo sirve archivos estáticos; el mock tiene que viajar en el bundle.
  `@graphql-tools/schema` sigue siendo necesario para `makeExecutableSchema`.
- **Alternatives considered**: un servidor Node en otro hosting (requiere cuenta externa y
  rompe la demo si el hosting se duerme).

## R15. Mock GraphQL en el navegador con MSW — *ajustada en v3 por R22 (archivos `browser.js` y `handlers.js`)*

- **Decision**: `client/src/mocks/navegador.js` crea el esquema con `makeExecutableSchema`,
  el store con `createMockStore` y `addMocksToSchema`. Registra un `setupWorker` de MSW con
  `graphql.operation(...)`, que ejecuta cada operación con `graphql()` de `graphql-js` y responde
  `HttpResponse.json(resultado)`. `main.jsx` espera a `worker.start({ serviceWorker: { url:
  `${BASE_URL}mockServiceWorker.js` }, onUnhandledRequest: 'bypass', quiet: true })` antes de
  renderizar. El archivo `client/public/mockServiceWorker.js` se genera con
  `npx msw init public --save`.
- **Rationale**: el código de la app sigue haciendo `fetch` a `/graphql` sin saber que la API es
  local (constitución II). Los handlers de MSW corren en la página, así que tienen acceso a
  `localStorage`.
- **Alternatives considered**: llamar a `graphql()` directo desde `api.js` (mete una librería
  GraphQL en el código de la app, que la constitución prohíbe fuera de `mocks/`).

## R16. Persistencia de reservas en localStorage

- **Decision**: clave `viajex:reservas` con un arreglo JSON de reservas planas:
  `{ id, destinoId, vueloId, hotelId, tourIds, pasajeros, fechaSalida, fechaRegreso, total }`.
  `mocks/persistencia.js` exporta `cargarReservas()` y `guardarReservas(lista)`, ambas dentro de
  `try/catch`: si hay un error o datos ilegibles, `cargarReservas` devuelve `[]` y `guardarReservas`
  no hace nada (FR-031). Al crear el store se insertan las reservas guardadas cuyas opciones
  todavía existen en el catálogo. Cada mutation guarda la lista completa.
- **Rationale**: es la persistencia más simple que sobrevive a recargar sin servidor.
- **Alternatives considered**: IndexedDB (más complejo para unas pocas reservas);
  `sessionStorage` (se pierde al cerrar la pestaña).

## R17. Endpoint y rutas bajo /viajex/ — *ajustada en v3 por R29 (base configurable)*

- **Decision**: `vite.config.js` usa `base: '/viajex/'`. `api.js` llama a
  `fetch(`${import.meta.env.BASE_URL}graphql`)` y `BrowserRouter` usa
  `basename={import.meta.env.BASE_URL}`. Se elimina el proxy de Vite.
- **Rationale**: GitHub Pages publica el repositorio `viajex` bajo `/viajex/`. Usar la misma base en
  desarrollo evita diferencias entre local y publicado.

## R18. Rutas internas al recargar en Pages

- **Decision**: el script `build` del cliente copia `dist/index.html` a `dist/404.html`. Pages
  sirve `404.html` para cualquier ruta desconocida, la app arranca y React Router muestra la ruta
  pedida (FR-033). También se agrega un `client/public/.nojekyll` vacío para que Pages no procese
  el sitio con Jekyll.
- **Rationale**: es la solución estándar sin dependencias.
- **Alternatives considered**: `HashRouter` (URLs con `#`, cambia todas las rutas del contrato).

## R19. Publicación en la rama gh-pages — *Reemplazada en v3 por R30 (GitHub Actions)*

- **Decision**: se compila con `npm run build` y se publica el contenido de `client/dist/` como
  único contenido de la rama `gh-pages`, usando `git worktree` (ver `quickstart.md`). Pages se
  configura con origen "Deploy from a branch: `gh-pages` / root".
- **Rationale**: no agrega dependencias (por ejemplo, el paquete `gh-pages`) ni workflows de CI.
- **Alternatives considered**: GitHub Actions (más automatizado, pero agrega infraestructura que
  la constitución no pide).

## R20. Eliminación del login

- **Decision**: se eliminan `PaginaLogin.jsx`, `RutaProtegida.jsx` y `graphql/sesion.js`, el estado
  `usuario` de `App.jsx`, el tipo `Usuario`, la mutation `login` y los argumentos `usuarioId` del
  esquema. La barra muestra siempre "Mis reservas".
- **Rationale**: constitución v2.0.0, § Sesión.

## R21. Pruebas en v2 — *reemplazada en v4: ver R33 y R34*

- **Decision**: las pruebas de FR-030 no cambian (11 casos). El mock y la persistencia no se
  prueban (constitución II).

---

# Decisiones v3 (constitución v2.1.0)

## R22. Endpoint REST y archivos de MSW

- **Decision**: `client/src/mocks/handlers.js` exporta `handlers` con dos manejadores:
  - `http.get('*/api/destinos', ...)`: responde `HttpResponse.json(listado)`, donde `listado` es
    la proyección del catálogo `{ id, nombre, imagen, pais: { id, nombre }, actividadesPopulares }`.
  - `graphql.operation(...)`: ejecuta el esquema mockeado como en R15.
  `client/src/mocks/browser.js` exporta `worker = setupWorker(...handlers)`. Se usan estos nombres
  por convención de MSW (excepción de la constitución IV).
- **Rationale**: es la estructura que documenta MSW; separa la definición de los endpoints del
  arranque del worker.

## R23. Listado solo por REST

- **Decision**: se elimina `Query.destinos` del esquema y la constante `DESTINOS` de
  `graphql/destinos.js`. `PaginaInicio` usa `obtenerJSON('api/destinos')`.
- **Rationale**: una sola fuente por dato evita respuestas divergentes.

## R24. Cliente HTTP con cancelación

- **Decision**: `lib/api.js` define `solicitar(ruta, opciones)`, que agrega
  `import.meta.env.BASE_URL` y traduce los errores. Exporta
  `consultar(query, variables, { signal })` para GraphQL y `obtenerJSON(ruta, { signal })` para
  REST. Si la petición se cancela, relanza el error original (`name === 'AbortError'`) para que el
  hook lo ignore; todos los demás errores siguen traduciéndose a mensajes amigables.
- **Rationale**: un único punto de traducción de errores para REST y GraphQL (FR-024).

## R25. Hook useConsulta

- **Decision**: `lib/useConsulta.js` exporta `useConsulta(cargar, dependencias)`:
  - `cargar(signal)` devuelve una promesa con los datos.
  - El hook devuelve `{ cargando, error, datos, setDatos, reintentar }`.
  - En cada ejecución crea un `AbortController`; la limpieza del `useEffect` llama a `abort()`.
    Los errores `AbortError` no cambian el estado (FR-039).
  Reemplaza el patrón `estado`/`intento`/`useEffect` de las cuatro páginas.
- **Rationale**: elimina código repetido (constitución IV). Solo usa `useState` y `useEffect`
  (constitución II).

## R26. Fechas y disponibilidad (D2-B)

- **Decision**:
  - `Vuelo` agrega `fechaIda`, `fechaVuelta` (ISO) y `cupos` (Int).
  - `Hotel` agrega `disponibleDesde`, `disponibleHasta` (ISO) y `habitacionesDisponibles` (Int).
  - Son solo de lectura e informativos (FR-035).
  - En `SelectorServicios`, al **seleccionar** un vuelo, también se asignan
    `fechaSalida = vuelo.fechaIda` y `fechaRegreso = vuelo.fechaVuelta`. Al quitarlo, las fechas
    se conservan (FR-034).
- **Rationale**: es el comportamiento de D2-B con el menor código posible.

## R27. Ruta 404 y enlace activo

- **Decision**: `pages/PaginaNoEncontrada.jsx` se monta con `<Route path="*">`. `BarraNavegacion`
  usa `NavLink` con `className={({ isActive }) => ...}` para "Mis reservas".
- **Rationale**: son las herramientas nativas de React Router (FR-036, FR-037).

## R28. Accesibilidad básica

- **Decision**:
  - Los textos de carga (`<p>Cargando…</p>`) llevan `role="status"`.
  - `MensajeError` y la lista de errores de `FormularioReserva` llevan `role="alert"`.
- **Rationale**: cumple FR-038 sin componentes nuevos.

## R29. Base configurable

- **Decision**: `vite.config.js` usa `base: process.env.VITE_BASE_PATH || '/'`. En local la app
  vive en `/`; el workflow compila con `VITE_BASE_PATH=/viajex/`. `BrowserRouter` usa
  `basename={import.meta.env.BASE_URL}`, y las URL de `fetch` y del service worker también usan
  `BASE_URL`. El build sigue copiando `index.html` a `404.html` (R18).
- **Rationale**: el mismo código sirve en local y en Pages sin rutas fijas.

## R30. Publicación con GitHub Actions hacia gh-pages

- **Decision**: crear `.github/workflows/publicar.yml`.
  - **Disparadores**: `push` a `main` y `workflow_dispatch`.
  - **Permisos**: `contents: write`.
  - **Pasos**:
    1. `actions/checkout@v4` y `actions/setup-node@v4` (Node 20, caché de npm de
       `client/package-lock.json`).
    2. `npm ci --prefix client` y `npm test --prefix client`.
    3. Compilar con `VITE_BASE_PATH=/${{ github.event.repository.name }}/`.
    4. En `client/dist`, crear un repositorio git en la rama `gh-pages`, hacer commit con el mensaje
       `deploy: <sha de main>` y subirlo con `git push --force` a `origin gh-pages`, usando
       `GITHUB_TOKEN`.
  - **Configuración única**: Pages se activa con origen "Deploy from a branch: `gh-pages` / root".
- **Rationale**: cumple la decisión del autor (Actions compila y sube a `gh-pages`) sin paquetes
  npm ni acciones de terceros. Cada publicación nombra el commit de `main` que la originó.
- **Alternatives considered**: `actions/deploy-pages` con artefacto (no usa la rama `gh-pages`);
  `peaceiris/actions-gh-pages` (acción de terceros innecesaria).

## R31. Responsividad

- **Decision**: revisar con capturas a 375, 768 y 1280 px la barra, el selector de servicios y el
  formulario. Corregir solo con clases de Tailwind; por ejemplo, `flex-wrap` en la barra y
  apilado del total y el botón en móvil.
- **Rationale**: cumple FR-040 sin cambiar componentes.

## R32. Pruebas en navegadores — *ajustada en v4: las E2E dentro del proyecto van en R35*

- **Decision**: Chrome y Firefox, más la vista móvil emulada, se recorren de forma automatizada
  con un script de apoyo **fuera del proyecto** (no agrega dependencias). Edge y Safari los prueba
  el autor. Los resultados se registran en la matriz del README (FR-041, FR-042).
- **Rationale**: la constitución prohíbe pruebas E2E dentro del proyecto; esta verificación es
  manual o externa y solo deja el registro.

---

# Decisiones v4 (constitución v3.0.0)

## R33. Pruebas unitarias con Jest, React Testing Library y MSW

- **Decision**: Jest 30 reemplaza a Vitest.
  - **Transformación**: `babel-jest` con `@babel/preset-env` (Node actual) y `@babel/preset-react`
    (runtime automático) en `babel.config.cjs`, que solo usa Jest: Vite sigue con su plugin. Un
    plugin de Babel de pocas líneas reemplaza `import.meta.env.BASE_URL` por `'/'`.
  - **Entorno**: `jest-fixed-jsdom` (jsdom con `fetch`, streams y `TextEncoder` de Node, que MSW 2
    necesita), con URL `http://localhost/`.
  - **ESM**: algunas dependencias de MSW solo se publican como ESM (`.mjs` y `until-async`); el
    `transformIgnorePatterns` deja que Babel las convierta.
  - **MSW**: `mocks/server.js` crea `setupServer(...handlers)` con los mismos handlers del
    navegador. `jest.setup.js` lo inicia con `onUnhandledRequest: 'error'`, reinicia los handlers
    tras cada prueba y lo cierra al final. Los errores (HTTP 5xx, red caída, errores GraphQL) se
    simulan con `server.use(..., { once: true })`.
  - **Estado**: cada archivo de prueba tiene su propio store; `limpiarReservas()` borra las reservas
    vía GraphQL tras cada prueba que las crea.
  - **Alcance**: funciones de `lib/`, componentes, páginas con la app completa en `MemoryRouter`,
    persistencia y la API mock (crear, consultar, modificar y eliminar).
- **Rationale**: cumple la constitución v3.0.0 usando los handlers reales: las pruebas ejercitan el
  mismo contrato REST + GraphQL que la app publicada.
- **Alternatives considered**: mockear `fetch` con `jest.fn()` (no usa MSW y se aleja del
  contrato); Jest en modo ESM nativo (experimental y con más configuración).

## R34. Cobertura mínima

- **Decision**: `npm run test:coverage` ejecuta `jest --coverage` con `coverageThreshold` global de
  50 % en `statements`, `functions` y `lines`. Se mide todo `client/src/` salvo `main.jsx` y
  `mocks/browser.js` (arranque del service worker con top-level await, propio del navegador), los
  archivos de prueba y `src/test/`.
- **Rationale**: el umbral hace fallar la ejecución si la cobertura baja (FR-043).
- **Alternatives considered**: medir solo `lib/` (no refleja el código de la app).

## R35. Pruebas E2E con Cypress

- **Decision**: Cypress 16 con `baseUrl` `http://localhost:5173`. La API la atiende MSW en el
  navegador, igual que en Pages; Cypress limpia `localStorage` entre pruebas. `npm run test:e2e`
  usa `start-server-and-test` para levantar Vite, correr `cypress run` y cerrarlo; `cy:open` abre el
  modo interactivo. Seis flujos en `cypress/e2e/viajex.cy.js`: explorar destinos, validaciones,
  crear con total en vivo, modificar y recargar, eliminar cancelando y aceptando, y la ruta 404.
  `window.confirm` se controla con `cy.stub`.
- **Rationale**: cumple FR-044 (al menos 4) recorriendo la app como el usuario.
- **Alternatives considered**: Playwright (no es la herramienta pedida); correr las E2E en el
  workflow de Actions (no se pidió; queda para una versión futura).
