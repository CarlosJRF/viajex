# Constitución de Viajex: Sistema de reserva de vuelos y hoteles

## Principios Fundamentales

### I. Demo académica y simplicidad

Este proyecto es una demo de uso académico para practicar desarrollo front-end con React y la
simulación de un back-end mediante una API GraphQL mock. Su dominio es un sistema de reserva de
vuelos y hoteles.

- La estructura DEBE ser simple; NO DEBE haber sobreingeniería (capas, abstracciones o
  configuraciones que el alcance no exija).
- Toda decisión técnica DEBE justificarse por el objetivo didáctico, no por escalabilidad o
  producción.

**Razón:** el valor del proyecto está en el aprendizaje; la complejidad innecesaria lo oscurece.

### II. Stack tecnológico cerrado

El stack es fijo y NO DEBE ampliarse sin enmendar esta constitución:

- **Frontend / UI:** React con Vite. Estilos con Tailwind CSS.
- **Navegación:** React Router.
- **Consumo de la API:** `fetch` nativo hacia los endpoints mock: REST para el listado de
  destinos (`GET /api/destinos`) y GraphQL (`/graphql`) para el detalle de cada destino y las
  reservas. El código de la app (páginas, componentes y `lib/`) NO DEBE usar Apollo Client ni otra
  librería GraphQL o HTTP; las únicas excepciones son el módulo del mock (`client/src/mocks/`) y
  los archivos de prueba, que usan MSW para simular respuestas del backend.
- **Manejo de estado:** `useState` y `useEffect`, con actualización fluida de la interfaz. NO
  DEBEN usarse librerías de estado global.
- **Backend:** API mock que corre en el navegador: Mock Service Worker (`msw`) simula el endpoint
  REST y el endpoint GraphQL, este último con `graphql` + `@graphql-tools/mock`. Expone destinos
  (con país y actividades populares), vuelos, hoteles, tours y reservas. NO hay servidor Node.
- **Base de datos:** ninguna. Se usa `createMockStore` en memoria; las reservas se respaldan en
  el `localStorage` del navegador.
- **Publicación:** sitio estático en GitHub Pages, servido desde la rama `gh-pages`. Un workflow
  de GitHub Actions compila la app y sube el resultado a esa rama.
- **Lenguaje:** JavaScript (sin TypeScript), HTML y CSS con Tailwind.
- **Pruebas:** solo en el cliente, en dos niveles:
  - **Unitarias:** Jest + React Testing Library. MSW (`msw/node`) DEBE simular todas las
    respuestas del backend (REST y GraphQL); ninguna prueba accede a una red real. La cobertura
    DEBE ser de al menos el 50 % en sentencias, funciones y líneas.
  - **De extremo a extremo (E2E):** Cypress, sobre la app en el navegador con su API mock. DEBE
    haber al menos 4 pruebas que simulen acciones del usuario en el frontend.
  - Se permiten las piezas que estas herramientas exigen para funcionar (Babel para Jest, entorno
    jsdom, arranque del servidor de desarrollo para Cypress).

**Razón:** un stack acotado mantiene el foco en React y en el contrato GraphQL.

### III. Reglas de dominio inmutables

Las reglas de la sección "Reglas de Dominio y Lógica de Negocio" son inmutables. El agente de IA
DEBE respetarlas estrictamente y NO DEBE reinterpretarlas, relajarlas ni extenderlas. Cualquier
cambio exige enmendar esta constitución.

**Razón:** el dominio es el contrato común entre spec, plan, tareas y código.

### IV. Código funcional, modular y en español

- Se DEBE priorizar la programación funcional y evitar el código repetitivo.
- Los comentarios DEBEN ser breves (máximo 100 caracteres), en español y explicar el código,
  manteniendo un estilo visualmente limpio y de fácil lectura.
- Los identificadores (tipos, campos, funciones y componentes) DEBEN estar en español, por
  ejemplo `Destino`, `crearReserva`, `TarjetaVuelo`. Se exceptúan los nombres propios de React
  y de las librerías (`useState`, `props`, etc.) y los nombres que siguen la convención de una
  librería, como `mocks/browser.js`, `mocks/handlers.js`, `mocks/server.js`, `worker`, `server` y
  `handlers` de MSW, y los archivos de configuración de Jest y Cypress.
- El código DEBE organizarse en componentes reutilizables, con estructura clara y modular.

**Razón:** coherencia lingüística con el dominio y legibilidad para fines académicos.

### V. Errores amigables y validación en el cliente

- La UI NUNCA DEBE exponer errores crudos ni *stack traces*. Todo error técnico (de red o de
  GraphQL) DEBE traducirse a un mensaje amigable.
- Las validaciones de reserva DEBEN ejecutarse en el cliente antes de enviar la mutation:
  - debe haber al menos un ítem;
  - el número de pasajeros debe ser mayor o igual a 1;
  - la fecha de regreso debe ser posterior a la de salida.
- Ejemplo de mensaje: "Selecciona al menos un servicio para crear la reserva".

**Razón:** la experiencia de usuario no debe depender de la robustez del mock.

### VI. Cero código sombra y flujo SDD

- **Flujo:** constitución → `spec.md` → `plan.md` → `tasks.md` → código. Cada documento DEBE
  aprobarse antes de pasar al siguiente. Ante una contradicción, prevalece el de mayor jerarquía
  en ese mismo orden.
- **Cero código sombra:** se DEBE construir estrictamente lo documentado en `spec.md`, `plan.md`
  y `tasks.md`. NO DEBEN agregarse características, dependencias ni pruebas no solicitadas.
- **Ante una ambigüedad:** el agente DEBE preguntar; NO DEBE suponer.
- **Fuente de la verdad:** si una instrucción del usuario contradice esta constitución o se
  detecta una falla lógica, el agente DEBE detenerse, advertir del problema y solicitar
  actualizar `spec.md` (o esta constitución, según corresponda) antes de tocar el código fuente.

**Razón:** la trazabilidad documento → código es el objetivo de la práctica SDD.

## Reglas de Dominio y Lógica de Negocio

### Entidades

Destino, País, Actividad, Vuelo, Hotel, Tour y Reserva. Un Tour agrupa Actividades y
pertenece a un Destino. Todos los datos se simulan con mocks.

### Exploración y selección de destino

- Los usuarios pueden explorar opciones de viaje, incluidos vuelos, hoteles y tours con
  actividades.
- Los usuarios DEBEN poder elegir un destino y, a continuación, ver los vuelos y hoteles
  correspondientes (y sus tours) para una experiencia completa de planificación de viaje.
- Toda la aplicación es pública: explorar y gestionar reservas NO requiere iniciar sesión.

### Reservas

- Una reserva pertenece a un único destino y agrupa un vuelo, un hotel y/o tours. Todos los
  ítems son opcionales, pero DEBE haber al menos uno.
- Una reserva incluye el número de pasajeros y las fechas de salida y regreso.
- **Fechas y disponibilidad (informativas):** cada vuelo tiene fechas de ida y vuelta y cupos;
  cada hotel tiene un rango de fechas y habitaciones disponibles. Son solo informativas: NO se
  descuentan al reservar ni impiden una reserva. Al elegir un vuelo, las fechas de la reserva se
  rellenan con las del vuelo y el usuario puede editarlas.
- **Precio:** el total es la suma de los precios de sus ítems y se recalcula al modificarla. La
  regla exacta de cálculo (por ejemplo, si el precio se multiplica por pasajero) se define en
  `spec.md`.
- **Modificar:** se puede cambiar el vuelo u hotel elegido, agregar o quitar tours, ajustar el
  número de pasajeros y cambiar las fechas de salida y regreso. El destino NO se puede cambiar.
- **Eliminar:** el usuario puede eliminar una reserva.
- **Persistencia:** crear, modificar y eliminar reservas se hace con mutations GraphQL sobre el
  store mock. Las reservas se guardan en el `localStorage` del navegador: sobreviven a recargar
  la página y pertenecen solo a ese navegador; se pierden si se borran los datos del sitio.

### Sesión

- No hay login ni usuarios. Las reservas son las del navegador que las creó.

### Formatos

- **Moneda:** CLP, sin decimales.
- **Fechas:** formato ISO (`AAAA-MM-DD`) en la API y `dd/mm/aaaa` en la interfaz.

## Estructura del Proyecto y Flujo de Desarrollo

### Estructura de paquetes sugerida

```text
proyecto/
├── package.json              # solo scripts raíz que delegan en client/
├── SDD/                      # documentos SDD: constitución, spec, plan, tasks y sus anexos
├── client/                   # React + Tailwind
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── graphql/          # queries y mutations como texto (destinos.js)
│       ├── lib/api.js        # función de apoyo con fetch hacia /graphql
│       └── mocks/            # API mock REST + GraphQL en el navegador (MSW + createMockStore)
│   └── cypress/e2e/          # pruebas E2E con Cypress (*.cy.js)
├── .github/workflows/        # Actions: compila y sube el sitio a la rama gh-pages
└── (sin server/)             # GitHub Pages solo sirve archivos estáticos
```

Las pruebas unitarias se ubican junto al archivo que prueban (`*.test.js` / `*.test.jsx`); sus
utilidades comunes, en `client/src/test/`. Las pruebas E2E viven en `client/cypress/e2e/`.

### Ubicación de los documentos SDD

- `constitucion.md`, `spec.md`, `plan.md` y `tasks.md`, junto con sus anexos (`research.md`,
  `data-model.md`, `quickstart.md`, `contracts/` y `checklists/`), DEBEN vivir en la carpeta
  `SDD/` de la raíz del proyecto; esa es su ubicación canónica.
- Cada documento conserva su propia rama de trazabilidad (`constitucion`, `spec`, `plan`,
  `tasks`), con la misma ruta `SDD/` en todas las ramas.
- `.specify/memory/constitution.md` es un enlace simbólico a `SDD/constitucion.md`, para que Spec
  Kit lea siempre la misma fuente.

### Puertas de calidad

- Cada `plan.md` DEBE incluir una verificación explícita contra los principios I–VI.
- Las pruebas se limitan al alcance del principio II; agregar otras requiere enmienda.
- Ninguna tarea de `tasks.md` puede introducir dependencias fuera del stack del principio II.

## Gobernanza

- Esta constitución prevalece sobre `spec.md`, `plan.md`, `tasks.md` y cualquier instrucción
  puntual. Ante un conflicto, se aplica el principio VI.
- **Enmiendas:** toda modificación DEBE proponerse explícitamente, aprobarse por el autor del
  proyecto y registrarse con un nuevo número de versión y fecha de enmienda. Los documentos
  derivados afectados DEBEN revisarse tras cada enmienda.
- **Versionado semántico:**
  - MAJOR: eliminación o redefinición incompatible de principios o reglas de dominio.
  - MINOR: nuevo principio o sección, o ampliación material de una guía existente.
  - PATCH: aclaraciones, redacción o correcciones sin efecto semántico.
- **Revisión de cumplimiento:** cada fase del flujo SDD (spec, plan, tasks, implementación) DEBE
  verificar el cumplimiento de esta constitución antes de aprobarse.

**Version**: 3.0.0 | **Ratified**: 2026-11-23 | **Last Amended**: 2026-12-09
