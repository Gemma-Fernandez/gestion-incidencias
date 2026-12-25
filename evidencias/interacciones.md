# Interacciones con Google Antigravity

## 1. Propuesta inicial
**Objetivo:** obtener una propuesta de arquitectura antes de programar.

## MI INSTRUCCION
Quiero desarrollar una aplicación web de gestión de incidencias informáticas para un proyecto de grado superior. Todavía NO escribas código ni crees archivos.
Requisitos:
- Backend: Node.js con Express y API REST.
- Base de datos: SQLite, con las tablas usuarios, equipos e incidencias. Cada incidencia pertenece a un usuario y a un equipo.
- Frontend: HTML, CSS y JavaScript sin framework, consumiendo la API con fetch.
- CRUD completo de las tres entidades, validación de datos y gestión de errores.
- Pruebas automatizadas de la API.
Propón la arquitectura, la estructura de carpetas y el modelo de datos, justificando cada decisión de forma sencilla. Indica también qué dudas debo resolver antes de empezar.

## RESPUESTA de Antigravity
Aquí tienes una propuesta sólida, sencilla y fácil de defender ante un tribunal de grado superior, sin escribir código ni crear archivos todavía.

---

### 1. Arquitectura propuesta

Te recomiendo una **arquitectura cliente-servidor desacoplada en API REST**, dividida en **capas** dentro del backend:

* **Cliente (Frontend en `public/`)**: HTML, CSS y JavaScript modular (ES Modules en el navegador) que consume la API mediante `fetch`.
  * *Por qué:* Cumple el requisito de ir sin frameworks y permite separar la lógica de comunicación (`api.js`) de la manipulación del DOM. Servir estos archivos estáticos desde el propio Express simplifica el arranque (`npm start`) y evita problemas de CORS en local.
* **Servidor API (Backend con Node.js + Express)** organizado en 4 responsabilidades claras:
  1. **Rutas (`routes/`)**: Mapean cada URL y método HTTP (`GET`, `POST`, `PUT`/`PATCH`, `DELETE`) a su controlador y aplican middlewares de validación.
  2. **Controladores (`controllers/`)**: Reciben `req` y `res`, llaman a la capa de datos y devuelven el JSON y el código HTTP adecuado (`200`, `201`, `204`, `400`, `404`, `409`, `500`).
  3. **Repositorios / Modelos (`repositories/`)**: Contienen las consultas SQL parametrizadas contra SQLite.
  4. **Middlewares (`middlewares/`)**: Captura centralizada de errores y validación de datos de entrada antes de llegar al controlador.
  * *Por qué:* Evita meter toda la lógica en un único archivo gigante, facilita probar los endpoints sin duplicar código y sigue el estándar que se espera en DAW/DAM.
* **Base de datos (SQLite)**:
  * *Driver recomendado:* `better-sqlite3` (API síncrona, muy rápida y sin callbacks anidados) o `sqlite3` + `sqlite` (asíncrono). Importante: activar siempre `PRAGMA foreign_keys = ON` al conectar, porque SQLite las desactiva por defecto.
* **Separación entre `app.js` y `server.js`**:
  * `app.js` configura Express, middlewares y rutas y exporta la instancia `app`.
  * `server.js` importa `app` y hace `app.listen(...)`.
  * *Por qué:* Es clave para las pruebas automatizadas; así herramientas como `supertest` pueden lanzar peticiones contra `app` en memoria sin tener que levantar puertos ni chocar con el servidor en marcha.
* **Pruebas automatizadas (`tests/`)**:
  * Framework ligero (`node --test` nativo de Node o `vitest` / `jest`) junto con `supertest`.
  * Cada batería de pruebas arranca con una BD SQLite en memoria (`:memory:`) o temporal limpia, aplica el esquema y prueba el CRUD completo + errores (`400`, `404`, `409`) sin tocar tus datos de desarrollo.

---

### 2. Estructura de carpetas

```text
gestion-incidencias/
├── data/                     # Archivo .sqlite de desarrollo (ignorado en .gitignore)
├── public/                   # Frontend estático servido por Express
│   ├── index.html            # Punto de entrada (o varias vistas HTML si prefieres multipágina)
│   ├── css/
│   │   └── styles.css        # Estilos generales y componentes (tablas, formularios, alertas)
│   └── js/
│       ├── api.js            # Funciones fetch centralizadas (manejo uniforme de errores HTTP)
│       ├── main.js           # Navegación/pestañas e inicialización
│       ├── usuarios.js       # Lógica de UI y eventos del CRUD de usuarios
│       ├── equipos.js        # Lógica de UI y eventos del CRUD de equipos
│       └── incidencias.js    # Lógica de UI y eventos del CRUD de incidencias
├── src/
│   ├── app.js                # Configuración de Express (json, static, rutas, errorHandler)
│   ├── server.js             # Arranque del servidor HTTP y cierre limpio
│   ├── config/
│   │   └── db.js             # Conexión a SQLite (soporta ruta de archivo o ':memory:' para tests)
│   ├── db/
│   │   ├── schema.sql        # Definición DDL de las tablas e índices
│   │   └── seed.sql          # Datos iniciales de ejemplo para probar la app rápido
│   ├── middlewares/
│   │   ├── validate.js       # Ejecución de validaciones de entrada (body/params)
│   │   └── errorHandler.js   # Middleware global de errores -> respuestas JSON homogéneas
│   ├── validators/           # Reglas de validación por entidad (ej. con zod o funciones puras)
│   │   ├── usuario.validator.js
│   │   ├── equipo.validator.js
│   │   └── incidencia.validator.js
│   ├── repositories/         # Consultas SQL parametrizadas (previene inyección SQL)
│   │   ├── usuario.repo.js
│   │   ├── equipo.repo.js
│   │   └── incidencia.repo.js
│   ├── controllers/          # Lógica HTTP por recurso
│   │   ├── usuario.controller.js
│   │   ├── equipo.controller.js
│   │   └── incidencia.controller.js
│   └── routes/               # Endpoints REST (/api/usuarios, /api/equipos, /api/incidencias)
│       ├── usuario.routes.js
│       ├── equipo.routes.js
│       └── incidencia.routes.js
├── tests/                    # Pruebas automatizadas de la API
│   ├── usuarios.test.js
│   ├── equipos.test.js
│   └── incidencias.test.js
├── .gitignore
├── package.json
└── README.md
```

**Justificación rápida de la estructura:**
* Separar `public/` de `src/` deja clarísima la frontera entre cliente y servidor.
* Tener `schema.sql` y `seed.sql` aparte permite recrear la base de datos en desarrollo y en los tests desde la misma fuente de verdad.
* Agrupar por capas técnicas (`routes`, `controllers`, `repositories`, `validators`) es muy intuitivo cuando solo hay 3 entidades y permite localizar cualquier fallo en segundos.

---

### 3. Modelo de datos (SQLite)

Relaciones principales:
* `usuarios` (1) ──── (N) `incidencias`
* `equipos` (1) ──── (N) `incidencias`

#### Tabla `usuarios`
| Campo | Tipo SQLite | Restricciones | Justificación |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Identificador único numérico |
| `nombre` | `TEXT` | `NOT NULL` | Nombre completo del usuario |
| `email` | `TEXT` | `NOT NULL UNIQUE` | Evita duplicados; útil para identificar unívocamente al usuario |
| `departamento` | `TEXT` | `NOT NULL` | Contexto organizativo (ej. Informática, Administración) |
| `rol` | `TEXT` | `NOT NULL DEFAULT 'empleado' CHECK (rol IN ('empleado', 'tecnico', 'admin'))` | Distingue quien reporta de quien gestiona |
| `creado_en` | `TEXT` | `NOT NULL DEFAULT (datetime('now'))` | Auditoría básica en formato ISO |

#### Tabla `equipos`
| Campo | Tipo SQLite | Restricciones | Justificación |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Identificador único numérico |
| `codigo` | `TEXT` | `NOT NULL UNIQUE` | Etiqueta de inventario o nº de serie único (ej. `PC-AULA1-04`) |
| `nombre` | `TEXT` | `NOT NULL` | Descripción corta (ej. "Portátil Dell Latitude") |
| `tipo` | `TEXT` | `NOT NULL CHECK (tipo IN ('sobremesa', 'portatil', 'impresora', 'red', 'otro'))` | Clasificación controlada sin errores de escritura |
| `ubicacion` | `TEXT` | `NOT NULL` | Aula, despacho o planta donde está el equipo |
| `estado` | `TEXT` | `NOT NULL DEFAULT 'operativo' CHECK (estado IN ('operativo', 'en_reparacion', 'baja'))` | Estado físico del equipo |
| `creado_en` | `TEXT` | `NOT NULL DEFAULT (datetime('now'))` | Fecha de alta |

#### Tabla `incidencias`
| Campo | Tipo SQLite | Restricciones | Justificación |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Identificador único numérico |
| `titulo` | `TEXT` | `NOT NULL` | Resumen breve del problema |
| `descripcion` | `TEXT` | `NOT NULL` | Detalle completo de lo ocurrido |
| `estado` | `TEXT` | `NOT NULL DEFAULT 'abierta' CHECK (estado IN ('abierta', 'en_progreso', 'resuelta', 'cerrada'))` | Ciclo de vida de la incidencia |
| `prioridad` | `TEXT` | `NOT NULL DEFAULT 'media' CHECK (prioridad IN ('baja', 'media', 'alta', 'critica'))` | Permite ordenar y filtrar por urgencia |
| `usuario_id` | `INTEGER` | `NOT NULL`, `FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT` | Obliga a pertenecer a un usuario existente |
| `equipo_id` | `INTEGER` | `NOT NULL`, `FOREIGN KEY (equipo_id) REFERENCES equipos(id) ON DELETE RESTRICT` | Obliga a pertenecer a un equipo existente |
| `creado_en` | `TEXT` | `NOT NULL DEFAULT (datetime('now'))` | Cuándo se abrió |
| `actualizado_en` | `TEXT` | `NOT NULL DEFAULT (datetime('now'))` | Última modificación |

**Decisiones clave sobre el modelo y la API:**
* Usar `ON DELETE RESTRICT` en ambas claves foráneas protege el historial: si alguien intenta borrar un usuario o un equipo con incidencias, SQLite lanza un error de restricción y la API responde con `409 Conflict` explicando el motivo.
* En el `GET /api/incidencias`, conviene hacer `JOIN` con `usuarios` y `equipos` para devolver tanto los IDs como el nombre del usuario y el código/nombre del equipo, ahorrando peticiones extra al frontend.
* Validar en el backend antes del `INSERT`/`UPDATE` que `usuario_id` y `equipo_id` existen para devolver un `400` o `404` claro en lugar de un `500` genérico de SQLite.

---

### 4. Dudas que debes resolver antes de empezar

Definir estas 6 cuestiones ahora te evitará rehacer rutas, tablas o pantallas a mitad del proyecto:

1. **¿Habrá autenticación (login/JWT/sesiones) o acceso directo?**
   * *Impacto:* Si es sin login, el formulario de incidencia tiene un desplegable para elegir `usuario_id`. Si hay login, habrá que añadir `password_hash` a `usuarios`, rutas `/api/auth` y protección de endpoints.
2. **¿Un único usuario por incidencia o también técnico asignado?**
   * *Impacto:* En el enunciado dices "cada incidencia pertenece a un usuario y a un equipo". Si además quieres saber qué técnico la atiende, habría que añadir un campo opcional `tecnico_id` (`REFERENCES usuarios(id)`).
3. **¿Cómo debe comportarse el borrado de usuarios o equipos con incidencias?**
   * *Opciones:* Impedirlo con `409 Conflict` (`ON DELETE RESTRICT`, la más recomendable en gestión real), hacer borrado lógico (`activo = 0`) o borrar en cascada (`ON DELETE CASCADE`, arriesgado porque elimina historial).
4. **¿Qué estados y prioridades exactos quieres permitir y qué filtros necesita el listado?**
   * *Impacto:* Determina los `CHECK` de SQLite, la validación de la API y los query params del `GET /api/incidencias` (ej. `?estado=abierta&prioridad=alta&equipo_id=3`).
5. **¿El frontend será una SPA (una sola página con pestañas) o varias páginas HTML?**
   * *Impacto:* Una sola página (`index.html`) con secciones/pestañas es más fluida con `fetch`, mientras que multipágina (`usuarios.html`, `equipos.html`, `incidencias.html`) divide mejor el HTML si prefieres archivos pequeños.
6. **¿Qué librerías de validación y testing te permiten o exigen en el centro?**
   * *Impacto:* Confirmar versión de Node.js disponible y si prefieres cero dependencias extra en validación/tests (funciones puras + `node --test`) o librerías estándar muy valoradas como `zod` + `vitest`/`jest` + `supertest`.

Si me respondes a estos puntos (o me confirmas con qué opciones te quedas), el siguiente paso puede ser definir exactamente los endpoints de la API y empezar con el esquema de base de datos cuando tú me lo indiques.

## MI DECISION
Estas son mis deciciones:
Respecto a la pregunta numero 1- No habrá autenticacion, será acceso directo. Sin login.
2- un unico usuario por incidencia, nada de tecnicos.
3- Impedirlo, si queremos borrar un usuario o equipo con incidencias asociadas no se podrá, se mostrara un mensaje  claro y error 409.
4- Estados: abierta (por defecto), en_proceso, resuelta y cerrada. Prioridades: baja, media (por defecto), alta y critica. El listado de incidencias se podrá filtrar por estado, prioridad, usuario_id y equipo_id, y los filtros se podrán combinar.
5- El frontend será una sola página (index.html) con pestañas para incidencias, usuarios y equipos. El JavaScript separado en módulos: 1 por entidad, más 1 para llamadas a la API y otro para los componentes comunes.
6-  El centro no exige librerías concretas. Mi versión de Node.js es. La validación se hará con funciones propias, sin librerías, y las pruebas con node --test, usando una base de datos separada de la de desarrollo.

Actualiza la propuesta con estas decisiones y dime si queda alguna duda. Todavía no escribas código ni crees archivos.

![Captura](02-propuesta.png)

## 2. Propuestas posteriores

## RESPUESTA de Antigravity

Aquí tienes la propuesta actualizada con todas tus decisiones. Todavía no he creado ningún archivo ni escrito código.

---

### 1. Arquitectura actualizada

* **Sin autenticación (acceso directo):** La API y el frontend no tendrán login ni sesiones. En el formulario de creación/edición de incidencias se elegirá directamente el usuario y el equipo mediante selectores cargados desde la API.
* **Backend en capas (Node.js + Express):**
  * **Rutas (`routes/`):** Definen los endpoints `/api/usuarios`, `/api/equipos` y `/api/incidencias` y conectan validadores con controladores.
  * **Validadores propios (`validators/` + `middlewares/validate.js`):** Funciones puras escritas sin librerías externas para validar tipos, campos obligatorios, formatos (ej. email), valores permitidos en enums, IDs numéricos de ruta y los parámetros de filtrado en el listado de incidencias.
  * **Controladores (`controllers/`):** Coordinan la petición/respuesta HTTP y devuelven códigos de estado consistentes (`200`, `201`, `204`, `400`, `404`, `409`, `500`).
  * **Repositorios (`repositories/`):** Consultas SQL parametrizadas contra SQLite, con `PRAGMA foreign_keys = ON` siempre activo.
  * **Gestor global de errores (`middlewares/errorHandler.js`):** Centraliza errores de validación, recursos no encontrados y restricciones de SQLite (como duplicados o claves foráneas `RESTRICT` -> **`409 Conflict`** con mensaje claro).
* **Frontend SPA (`public/index.html` + JS modular nativo):**
  * Una sola página con navegación por pestañas (**Incidencias**, **Usuarios**, **Equipos**).
  * JS organizado con `<script type="module">` siguiendo exactamente tu división:
    * `api.js`: cliente `fetch` centralizado (envía JSON, parsea respuestas y propaga errores de la API de forma uniforme).
    * `components.js`: componentes reutilizables de interfaz (mensajes de error/éxito, badges de estado/prioridad, diálogo de confirmación de borrado, formateo de fechas, estados vacíos).
    * `incidencias.js`, `usuarios.js`, `equipos.js`: un módulo por entidad para renderizar su tabla, gestionar formularios y filtros.
    * `main.js`: coordinador ligero de arranque y cambio de pestañas (para cargar/refrescar los datos de la pestaña activa y actualizar los desplegables cuando cambien usuarios o equipos).
* **Pruebas automatizadas (`node --test`):**
  * `app.js` exporta la instancia de Express sin abrir el puerto (eso queda en `server.js`).
  * Los tests usan `node --test` y una **base de datos SQLite completamente separada** de la de desarrollo (creada en memoria `:memory:` o en un archivo temporal de test que se inicializa con `schema.sql` y se limpia al terminar).

---

### 2. Estructura de carpetas actualizada

```text
gestion-incidencias/
├── data/                         # BD SQLite de desarrollo (ignorada en .gitignore)
├── public/                       # Frontend SPA servido estáticamente por Express
│   ├── index.html                # Única página HTML con las 3 pestañas
│   ├── css/
│   │   └── styles.css            # Estilos globales, pestañas, tablas, formularios, badges y alertas
│   └── js/
│       ├── api.js                # Módulo de llamadas fetch a la API
│       ├── components.js         # Componentes comunes (alertas, confirmaciones, badges, helpers DOM)
│       ├── main.js               # Inicialización de la SPA y cambio de pestañas
│       ├── incidencias.js        # Módulo de entidad: listado, filtros combinados y CRUD de incidencias
│       ├── usuarios.js           # Módulo de entidad: listado y CRUD de usuarios
│       └── equipos.js            # Módulo de entidad: listado y CRUD de equipos
├── src/
│   ├── app.js                    # Configuración de Express (static, json, rutas, errorHandler)
│   ├── server.js                 # Arranque del servidor HTTP e inicialización de la BD de desarrollo
│   ├── config/
│   │   └── db.js                 # Factoría de conexión SQLite (acepta ruta de archivo o ':memory:')
│   ├── db/
│   │   ├── schema.sql            # DDL de usuarios, equipos e incidencias + índices
│   │   └── seed.sql              # Datos iniciales opcionales para desarrollo
│   ├── middlewares/
│   │   ├── validate.js           # Ejecuta funciones de validación y devuelve 400 con detalle
│   │   └── errorHandler.js       # Convierte errores de negocio/SQLite en JSON + código HTTP (404, 409, 500)
│   ├── validators/               # Funciones propias de validación (sin librerías)
│   │   ├── common.validator.js   # Helpers reutilizables (entero positivo, texto no vacío, email, enum)
│   │   ├── usuario.validator.js
│   │   ├── equipo.validator.js
│   │   └── incidencia.validator.js
│   ├── repositories/             # Acceso a datos SQLite con consultas parametrizadas
│   │   ├── usuario.repo.js
│   │   ├── equipo.repo.js
│   │   └── incidencia.repo.js    # Incluye consultas dinámicas seguras para filtros combinados
│   ├── controllers/
│   │   ├── usuario.controller.js
│   │   ├── equipo.controller.js
│   │   └── incidencia.controller.js
│   └── routes/
│       ├── usuario.routes.js
│       ├── equipo.routes.js
│       └── incidencia.routes.js
├── tests/                        # Pruebas con `node --test` usando BD separada
│   ├── helpers/
│   │   └── testContext.js        # Levanta app + BD de test aislada para cada suite
│   ├── usuarios.test.js
│   ├── equipos.test.js
│   └── incidencias.test.js
├── .gitignore
├── package.json
└── README.md
```

---

### 3. Modelo de datos y endpoints actualizados

#### Tablas SQLite (`PRAGMA foreign_keys = ON`)

1. **`usuarios`**
   * `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
   * `nombre` (`TEXT NOT NULL`)
   * `email` (`TEXT NOT NULL UNIQUE`)
   * `departamento` (`TEXT NOT NULL`)
   * `creado_en` (`TEXT NOT NULL DEFAULT (datetime('now'))`)
   *(Nota: al descartar login y técnicos, he quitado `rol`; te lo confirmo en las dudas).*

2. **`equipos`**
   * `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
   * `codigo` (`TEXT NOT NULL UNIQUE`) — identificador de inventario (ej. `PC-101`)
   * `nombre` (`TEXT NOT NULL`)
   * `tipo` (`TEXT NOT NULL CHECK (tipo IN ('sobremesa', 'portatil', 'impresora', 'red', 'otro'))`)
   * `ubicacion` (`TEXT NOT NULL`)
   * `estado` (`TEXT NOT NULL DEFAULT 'operativo' CHECK (estado IN ('operativo', 'en_reparacion', 'baja'))`)
   * `creado_en` (`TEXT NOT NULL DEFAULT (datetime('now'))`)

3. **`incidencias`**
   * `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
   * `titulo` (`TEXT NOT NULL`)
   * `descripcion` (`TEXT NOT NULL`)
   * `estado` (`TEXT NOT NULL DEFAULT 'abierta' CHECK (estado IN ('abierta', 'en_proceso', 'resuelta', 'cerrada'))`)
   * `prioridad` (`TEXT NOT NULL DEFAULT 'media' CHECK (prioridad IN ('baja', 'media', 'alta', 'critica'))`)
   * `usuario_id` (`INTEGER NOT NULL`, `FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT`)
   * `equipo_id` (`INTEGER NOT NULL`, `FOREIGN KEY (equipo_id) REFERENCES equipos(id) ON DELETE RESTRICT`)
   * `creado_en` (`TEXT NOT NULL DEFAULT (datetime('now'))`)
   * `actualizado_en` (`TEXT NOT NULL DEFAULT (datetime('now'))`)

#### Comportamiento clave de la API
* **CRUD de las 3 entidades:** `GET` (listado y por `:id`), `POST`, `PUT` (o `PATCH`) y `DELETE` en `/api/usuarios`, `/api/equipos` y `/api/incidencias`.
* **Filtros combinables en `GET /api/incidencias`:**
  * Acepta `?estado=...&prioridad=...&usuario_id=...&equipo_id=...` en cualquier combinación.
  * El repositorio construirá dinámicamente la cláusula `WHERE` uniendo con `AND` solo los filtros presentes (siempre con parámetros `?`, nunca concatenando valores).
  * Si un filtro trae un valor inválido (ej. `estado=inventado` o `usuario_id=abc`), el validador devolverá `400 Bad Request`.
* **Regla de borrado (`409 Conflict`):**
  * Al hacer `DELETE /api/usuarios/:id` o `DELETE /api/equipos/:id`, si existen incidencias asociadas, `ON DELETE RESTRICT` lo impedirá (y además se puede comprobar explícitamente para devolver un mensaje claro tipo `"No se puede eliminar el usuario porque tiene N incidencia(s) asociada(s)"` con estado HTTP `409`).
  * El frontend mostrará ese mensaje claramente en pantalla sin romper la interfaz.

---

### 4. Dudas que quedan por resolver antes de empezar

1. **Tu versión exacta de Node.js (se cortó el número en tu mensaje):**
   * En tu mensaje ponía *"Mi versión de Node.js es."* sin el número. En este equipo hay instalada la versión `v24.11.1`.
   * *Qué necesito confirmar:* ¿El proyecto debe funcionar solo en esa versión (`v24.11.1`), o también en otra versión distinta del aula/servidor del centro (por ejemplo Node 20)? Esto define:
     * **Driver SQLite:** `better-sqlite3` (muy estable en cualquier versión, aunque requiere compilar addon nativo al instalar) frente a `node:sqlite` (incluido de serie en Node 24 sin dependencias externas, pero marcado como experimental y ausente en Node 20).
     * **Peticiones en los tests:** usar `supertest` (dependencia de desarrollo estándar) o usar el `fetch` nativo de Node levantando el servidor en un puerto aleatorio (`listen(0)`).
2. **Campos definitivos de `usuarios` y `equipos`:**
   * En `usuarios`, al no haber login ni técnicos, ¿te parece bien dejar `nombre`, `email` (único) y `departamento`, o quieres añadir algún campo (ej. `telefono` o `rol`)?
   * En `equipos`, ¿te encajan `codigo` (único), `nombre`, `tipo`, `ubicacion` y `estado`?
3. **Detalles de edición y orden en `incidencias`:**
   * Al editar una incidencia existente, ¿se podrá cambiar también el usuario y el equipo asignados (`usuario_id` / `equipo_id`), o solo `titulo`, `descripcion`, `estado` y `prioridad`?
   * ¿Se permite cambiar entre cualquier par de estados libremente (por ejemplo, reabrir una `cerrada` pasando a `en_proceso`)?
   * ¿En qué orden prefieres ver el listado por defecto (por ejemplo, las incidencias más recientes primero, `creado_en DESC`)?

En cuanto me confirmes estos tres puntos, cerramos el diseño definitivo y pasamos a implementar cuando me des luz verde.

![Captura](02b-decisiones.png)


## MI DECISION
1-De Node.js usa la version que hay instalada en este equipo, la v24.11.1 
2-Respecto a los campos: 
-Usuarios: nombre, email y departamento. Sin login, un rol no serviría para nada.
-Equipos: codigo, nombre, tipo y ubicacion. Quitaría estado: se confunde con el de la incidencia y añade trabajo. 
Email y codigo que sean unicos como has dicho. Todas las tablas tendran id como clave primaria.
3- Al editar una incidencia se podrán cambiar todos sus campos, incluidos usuario_id y equipo_id, excepto id y creado_en. Se permite cambiar libremente entre estados. 
Con esto el diseño queda cerrado. Todavía NO implementes nada: el siguiente paso será crear solo el archivo PLAN.md, y después las Skills. Espera mi próxima instrucción y dime si tienes alguna duda mas.

## RESPUESTA de Antigravity
Perfecto, el diseño funcional y de datos queda totalmente cerrado con esos ajustes:

* **Entorno:** Node.js `v24.11.1`.
* **Modelo de datos:**
  * `usuarios`: `id`, `nombre`, `email` (`UNIQUE`), `departamento`, `creado_en`.
  * `equipos`: `id`, `codigo` (`UNIQUE`), `nombre`, `tipo`, `ubicacion`, `creado_en` (sin campo `estado`).
  * `incidencias`: `id`, `titulo`, `descripcion`, `estado` (`abierta` por defecto, `en_proceso`, `resuelta`, `cerrada`), `prioridad` (`baja`, `media` por defecto, `alta`, `critica`), `usuario_id`, `equipo_id`, `creado_en`, `actualizado_en`.
* **Reglas:** Edición completa de incidencias (incluidos `usuario_id` y `equipo_id`, salvo `id` y `creado_en`), transiciones de estado libres, filtros combinables en `GET /api/incidencias` y borrado bloqueado con `409 Conflict` si hay incidencias asociadas.

Solo me quedan **3 detalles menores** por confirmar antes de redactar `PLAN.md` (si no me dices lo contrario, usaré la opción recomendada entre paréntesis):

1. **Driver SQLite y cliente de pruebas en Node `v24.11.1`:**
   * ¿Prefieres **`better-sqlite3`** (estándar y estable en proyectos Express) o **`node:sqlite`** (nativo en Node 24, sin instalar addons nativos, aunque con aviso experimental)? *(Recomendado: `better-sqlite3`, salvo que prefieras evitar dependencias compiladas).*
   * En los tests con `node --test`, ¿usamos **`fetch` nativo** contra puerto aleatorio `listen(0)` (cero dependencias de test) o **`supertest`**? *(Recomendado: `fetch` nativo o `supertest`, ambos quedan muy limpios).*
2. **Lista de `tipo` en `equipos` y ordenación por defecto:**
   * ¿Mantenemos la lista cerrada `sobremesa`, `portatil`, `impresora`, `red`, `otro`?
   * En el listado de incidencias, ¿ordenamos por **`creado_en DESC, id DESC`** (más recientes primero)?
3. **Sobre el paso posterior de las Skills:**
   * Cuando pasemos a ese punto después de `PLAN.md`, ¿las skills irán dentro del propio repositorio (para documentar/guiar convenciones de API, frontend o tests del proyecto)?

No he creado ni modificado ningún archivo. Quedo a la espera de tus respuestas o de que me des luz verde para crear `PLAN.md`.

![Captura](02c-decisiones.png)

## 3. Plan

## MI INSTRUCCION
Respondo a los últimos detalles y te doy luz verde para crear SOLO el archivo PLAN.md:
-Driver: better-sqlite3. Pruebas: node --test con supertest.
-Tipos de equipo: sobremesa, portatil, impresora, red y otro.
-Listado de incidencias ordenado por creado_en DESC, id DESC.
-Las Skills irán dentro del repositorio, en .agents/skills/.
-La base de datos de desarrollo será data/incidencias.db, para que la ignore el .gitignore actual (*.db).
-Para editar se usará PUT con el registro completo, no PATCH.

Crea PLAN.md en la raíz del proyecto, en español, con estos apartados:
1. Descripción de la aplicación.
2. Funcionalidades que se implementarán.
3. Tecnologías seleccionadas y justificación, indicando que no se usa framework en el frontend y por qué.
4. Arquitectura propuesta y estructura de carpetas, incluyendo .agents/skills/ y evidencias/.
5. Modelo de datos: tablas, campos, tipos, restricciones, relaciones y un diagrama entidad-relación en Mermaid.
6. Endpoints de la API: método, ruta, descripción y códigos de estado.
7. Criterios comprobables para verificar que la aplicación funciona.

## RESPUESTA de Antigravity

He creado únicamente el archivo [PLAN.md](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md) en la raíz del proyecto, en español y con los 8 apartados solicitados:

1. **Descripción de la aplicación** (acceso directo sin login).
2. **Funcionalidades** (CRUD completo de las 3 entidades, `PUT` completo, filtros combinables, validación y bloqueo de borrado `409`).
3. **Tecnologías seleccionadas y justificación** (Node.js `v24.11.1`, Express, `better-sqlite3` sobre `data/incidencias.db`, validación propia sin librerías, `node --test` + `supertest` y justificación explícita de frontend sin framework).
4. **Arquitectura y estructura de carpetas**, incluyendo `.agents/skills/` y `evidencias/`.
5. **Modelo de datos** (`usuarios`, `equipos` e `incidencias` con restricciones, relaciones y diagrama ER en Mermaid).
6. **Endpoints de la API** con métodos, rutas, descripciones y códigos de estado HTTP.
7. **Criterios comprobables** de verificación.
8. **Fases de desarrollo en orden**, situando la creación de las Skills en `.agents/skills/` antes de escribir código.

No se ha creado ningún otro archivo ni escrito código de la aplicación. Quedo a la espera de tu próxima instrucción para pasar a las Skills o ajustar cualquier punto del plan.

![Captura](03-plan.png)

## MI DECISION
He revisado PLAN.md y quiero corregir estos puntos. Modifica SOLO ese archivo:
1.Sección 3: el backend usará ES Modules ("type": "module"), no CommonJS.
2.Sección 3: no usar framework en el frontend es una decisión propia, no un requisito. El enunciado solo dice que no es necesario.
3.Los datos de prueba (seed.sql) son obligatorios, no opcionales. Se cargarán con "npm run seed". Corrígelo en las secciones donde aparezca.
4.La aplicación creará la carpeta data/ automáticamente si no existe, porque Git no guarda carpetas vacías. Añádelo a la arquitectura y a los criterios de la sección 7.
5.Diagrama Mermaid: cambia las etiquetas a USUARIOS "abre" INCIDENCIAS y EQUIPOS "tiene" INCIDENCIAS.
6.Sección 6: usuarios ordenados por nombre y equipos ordenados por codigo.
7.Sección 6, POST /api/incidencias: si usuario_id o equipo_id no existen se devuelve 400. Elimina el 404 de ese endpoint.
Al terminar, resume qué líneas has cambiado. No crees otros archivos ni escribas código.

## RESPUESTA de Antigravity
He actualizado únicamente [PLAN.md](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md) sin crear otros archivos ni escribir código. Este es el resumen de las líneas modificadas:

* [Línea 44](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md#L44): Se especifica que el backend usará **ES Modules (`"type": "module"`)** y no CommonJS.
* [Línea 49](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md#L49): Se aclara que no usar framework en el frontend es una decisión propia y didáctica, no un requisito del enunciado.
* [Líneas 69–70](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md#L69-L70), [línea 78](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md#L78) y [línea 98](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md#L98): Se añade que la aplicación creará `data/` automáticamente si no existe (porque Git no guarda carpetas vacías) y que `seed.sql` contiene datos de prueba obligatorios cargados con `npm run seed`.
* [Líneas 179–180](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md#L179-L180): Se actualizan las etiquetas del diagrama Mermaid a `USUARIOS ||--o{ INCIDENCIAS : "abre"` y `EQUIPOS ||--o{ INCIDENCIAS : "tiene"`.
* [Línea 221](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md#L221) y [línea 230](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md#L230): Se fija la ordenación de `GET /api/usuarios` por `nombre` y de `GET /api/equipos` por `codigo`.
* [Línea 241](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md#L241): En `POST /api/incidencias`, se elimina el `404` y queda `400` cuando `usuario_id` o `equipo_id` no existen.
* [Líneas 251–254](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md#L251-L254): Se actualiza el criterio 1 de la sección 7 para comprobar la creación automática de `data/` y la carga obligatoria de `src/db/seed.sql` con `npm run seed`.
* [Línea 276](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md#L276): Se actualiza la Fase 3 con `"type": "module"`, el script `seed`, la creación automática de `data/` y el `seed.sql` obligatorio.

![Captura](03b-correcciones-plan.png)

## SKILL 1- Endpoints REST

## MI INSTRUCCION
Crea SOLO el archivo .agents/skills/crear-endpoint-rest/SKILL.md, en español y coherente con PLAN.md.

Cabecera YAML: name "crear-endpoint-rest" y una description que explique qué hace y cuándo usarla (al crear o modificar endpoints, validadores, controladores o repositorios de la API).

El cuerpo debe servir para cualquier entidad, no solo para las actuales, e incluir:
1.Objetivo y cuándo usarla.
2.Pasos en orden: repositorio, validador, controlador, rutas y registro en app.js.
3.Estructura de rutas: /api/ más recurso en plural, e :id para un registro.
4.Métodos HTTP: GET, POST, PUT con el registro completo y DELETE.
5.Validación con funciones propias de id, query params y body, devolviendo todos los errores juntos.
6.Formato de respuesta: en éxito, el objeto o array directamente; en error, { "error": "mensaje", "details": [{ "campo": "...", "mensaje": "..." }] }.
7.Códigos de estado: 200, 201, 204, 400, 404, 409 y 500, con el caso de uso de cada uno.
8.Errores centralizados en errorHandler, sin mostrar detalles internos en los 500.
9.Prohibiciones: no concatenar valores en el SQL, no escribir SQL fuera de los repositorios, no usar librerías de validación.
10.Un ejemplo corto con una entidad genérica y una lista de comprobación final.
No escribas código de la aplicación ni crees otros archivos.

## RESPUESTA de Antigravity

He creado únicamente el archivo [.agents/skills/crear-endpoint-rest/SKILL.md](file:///Users/gemmafernandez/Projects/gestion-incidencias/.agents/skills/crear-endpoint-rest/SKILL.md) en español y alineado con [PLAN.md](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md), sin crear otros archivos ni escribir código de la aplicación.

Incluye:
* Cabecera YAML con `name: crear-endpoint-rest` y `description` indicando qué hace y cuándo aplicarla.
* Los 10 puntos solicitados: objetivo, orden de capas (repositorio → validador → controlador → rutas → `app.js`), estructura `/api/<recurso-plural>` e `:id`, métodos `GET`/`POST`/`PUT` completo/`DELETE`, validación propia acumulando todos los errores, formato de respuesta de éxito y error (`{ "error", "details" }`), tabla de códigos (`200`, `201`, `204`, `400`, `404`, `409`, `500`), manejo centralizado en `errorHandler` sin filtrar detalles internos en `500`, prohibiciones, ejemplo ilustrativo con la entidad genérica `productos` y lista de comprobación final.

![Captura](04-skill-api.png)

## SKILL 2: Interfaces CRUD

## MI INSTRUCCION
Crea SOLO el archivo .agents/skills/crear-interfaz-crud/SKILL.md, en español y coherente con PLAN.md y con el formato de errores de la skill crear-endpoint-rest.
Cabecera YAML: name "crear-interfaz-crud" y una description que explique qué hace y cuándo usarla.
El cuerpo debe servir para cualquier entidad e incluir:
1.Objetivo y cuándo usarla.
2.Pasos en orden para añadir una pantalla nueva.
3.Tabla de registros con acciones de editar y eliminar, y estados de carga y de lista vacía.
4.Un único formulario para crear y editar, con etiquetas asociadas a cada campo.
5.Validación en el formulario antes de enviar, mostrando también junto a cada campo los errores de "details" de la API.
6.Confirmación antes de eliminar, indicando qué registro se va a borrar.
7.Mensajes de éxito y error visibles, incluido el texto de los errores 409.
8.Reutilización: fetch solo en api.js y elementos comunes en components.js.
9. echas: base de datos guarda en UTC y la interfaz las muestra en hora local.
10.Prohibiciones: no usar frameworks, ni insertar datos del usuario con innerHTML (usar textContent), ni usar alert().
11.Un ejemplo corto con una entidad genérica y una lista de comprobación final.

No escribas código de la aplicación ni crees otros archivos.

## RESPUESTA de Antigravity

He creado únicamente el archivo [.agents/skills/crear-interfaz-crud/SKILL.md](file:///Users/gemmafernandez/Projects/gestion-incidencias/.agents/skills/crear-interfaz-crud/SKILL.md) en español y coherente con [PLAN.md](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md) y con [.agents/skills/crear-endpoint-rest/SKILL.md](file:///Users/gemmafernandez/Projects/gestion-incidencias/.agents/skills/crear-endpoint-rest/SKILL.md), sin crear otros archivos ni escribir código de la aplicación.

Incluye:
* Cabecera YAML con `name: crear-interfaz-crud` y `description` explicando qué hace y cuándo usarla.
* Los 11 puntos solicitados: objetivo, pasos en orden para añadir una pantalla (`index.html` → `api.js` → `components.js` → módulo de entidad → `main.js` → `styles.css`), tabla con editar/eliminar y estados de carga/lista vacía, formulario único crear/editar con `<label for="...">` y `PUT` completo, validación previa y pintado de `details` junto a cada campo, confirmación propia indicando el registro a borrar, mensajes de éxito y error visibles (incluidos los `409`), reutilización (`fetch` solo en `api.js`, comunes en `components.js`), conversión de fechas UTC de SQLite a hora local, prohibiciones (sin frameworks, sin `innerHTML` para datos del usuario y sin `alert()`), ejemplo genérico con `productos` y lista de comprobación final.

![Captura](05-skill-interfaz.png)

## CORRECIONES SKILLS

He estado revisando las dos skills y hay algunas cosas que quiero cambiar. Toca solo los dos SKILL.md, nada más.
En crear-endpoint-rest (sección 8):
- Explica mejor cómo se traducen los errores de SQLite: SQLITE_CONSTRAINT_UNIQUE tiene que dar 409, SQLITE_CONSTRAINT_TRIGGER también 409 (es el que salta con better-sqlite3 cuando intentas borrar algo que tiene registros hijos con ON DELETE RESTRICT) y SQLITE_CONSTRAINT_FOREIGNKEY tiene que dar 400 (cuando insertas o actualizas con una referencia que no existe).
- Deja claro que lo primero es comprobarlo nosotros a mano para que el mensaje sea claro, y que esta traducción es solo una segunda protección por si algo se escapa. Ponlo también en la lista de comprobación.
En crear-interfaz-crud:
- Después de crear, editar o borrar, la tabla se tiene que volver a cargar desde la API, que si no se queda desactualizada.
- Cuando guardo o cancelo, quiero una función resetForm() que vacíe el formulario, quite los errores, ponga editingId a null y deje el título y el botón como estaban. Y si borro justo el registro que estaba editando, que también se llame.
- Mientras se está guardando, el botón de enviar tiene que estar desactivado para que no se creen cosas duplicadas.
- El ejemplo tiene que cumplir todo esto y además validar los campos antes de llamar a la API, que ahora mismo no lo hace.
- Añade todo esto a la lista de comprobación.

Cuando acabes, hazme un resumen de lo que has cambiado. No crees más archivos ni escribas código de la aplicación.

## RESPUESTA Antigravity
He modificado únicamente los dos archivos `SKILL.md` solicitados, sin crear otros archivos ni escribir código de la aplicación.

### Resumen de cambios

#### 1. [.agents/skills/crear-endpoint-rest/SKILL.md](file:///Users/gemmafernandez/Projects/gestion-incidencias/.agents/skills/crear-endpoint-rest/SKILL.md)
* **Sección 8 ([líneas 102–105](file:///Users/gemmafernandez/Projects/gestion-incidencias/.agents/skills/crear-endpoint-rest/SKILL.md#L102-L105)):** Se indica como regla general comprobar primero explícitamente en controladores y repositorios (existencia de `:id`, claves foráneas, duplicados e hijos asociados) para dar mensajes claros, y se detalla la traducción en `errorHandler` como segunda protección:
  * `SQLITE_CONSTRAINT_UNIQUE` → `409 Conflict`
  * `SQLITE_CONSTRAINT_TRIGGER` → `409 Conflict` (`better-sqlite3` al intentar borrar un registro con hijos y `ON DELETE RESTRICT`)
  * `SQLITE_CONSTRAINT_FOREIGNKEY` → `400 Bad Request`
* **Lista de comprobación ([línea 165](file:///Users/gemmafernandez/Projects/gestion-incidencias/.agents/skills/crear-endpoint-rest/SKILL.md#L165)):** Se añade el punto de comprobación explícita + segunda protección SQLite en `errorHandler`.

#### 2. [.agents/skills/crear-interfaz-crud/SKILL.md](file:///Users/gemmafernandez/Projects/gestion-incidencias/.agents/skills/crear-interfaz-crud/SKILL.md)
* **Sección 3 ([línea 42](file:///Users/gemmafernandez/Projects/gestion-incidencias/.agents/skills/crear-interfaz-crud/SKILL.md#L42)):** Se añade la norma de recargar siempre la tabla desde la API (`GET /api/<recursos>`) tras crear, editar o eliminar.
* **Sección 4 ([líneas 51–53](file:///Users/gemmafernandez/Projects/gestion-incidencias/.agents/skills/crear-interfaz-crud/SKILL.md#L51-L53)):** Se añade la función `resetForm()` (vacía el formulario, limpia errores, pone `editingId = null`, restaura título/botón y se invoca al guardar, cancelar o eliminar el registro en edición) y la desactivación del botón de envío durante el guardado con reactivación en `finally`.
* **Sección 11 — Ejemplo genérico ([líneas 137–224](file:///Users/gemmafernandez/Projects/gestion-incidencias/.agents/skills/crear-interfaz-crud/SKILL.md#L137-L224)):** Se actualiza el ejemplo de `productos` con `validateProducto()`, `resetForm()`, `loadProductos()` tras crear/editar/eliminar, llamada a `resetForm()` si se borra el registro que se está editando y bloqueo/desbloqueo del botón de envío.
* **Lista de comprobación ([líneas 231–234](file:///Users/gemmafernandez/Projects/gestion-incidencias/.agents/skills/crear-interfaz-crud/SKILL.md#L231-L234)):** Se añaden los puntos de recarga tras mutaciones, `resetForm()` y desactivación del botón durante el guardado.

![Captura](05b-correcciones-skill.png)

## BASE DE DATOS

## MI INSTRUCCION
Vale, vamos con la fase 3 del plan, la de preparar el proyecto y la base de datos. Antes de crear nada, cuéntame qué archivos vas a hacer y qué va en cada uno, y espera a que te diga que sí.

Lo que necesito:
-El package.json, usando import/export (o sea, "type": "module") y que ponga que es para Node 24. Quiero poder arrancar con npm start, lanzar las pruebas con npm test y cargar los datos de ejemplo con npm run seed. Las librerías serían express y better-sqlite3, y supertest solo para las pruebas.
-Un archivo src/config/db.js que se encargue de abrir la base de datos. Le paso la ruta del archivo, o ':memory:' cuando sean las pruebas. Si la carpeta data/ no existe, que la cree, y que active siempre las claves foráneas (PRAGMA foreign_keys = ON), que si no SQLite no las respeta.
-src/db/schema.sql con las tres tablas tal y como están en el PLAN, con todas sus reglas: los valores permitidos, los campos que no se pueden repetir y lo de que no se pueda borrar un usuario o equipo con incidencias. Que no falle si las tablas ya existen. Añade también un índice en usuario_id y otro en equipo_id para que los filtros vayan rápido.
-src/db/seed.sql con datos de ejemplo que parezcan reales: 5 usuarios de departamentos distintos, 6 equipos de todos los tipos y 10 incidencias con estados y prioridades variados. Deja al menos un usuario y un equipo sin incidencias, para poder probar que esos sí se pueden borrar.
-src/db/seed.js, que es lo que ejecuta npm run seed. Que borre las tablas, las vuelva a crear y meta los datos, así lo puedo lanzar las veces que quiera sin que se duplique nada.

De momento nada de la API ni de la parte visual. Cuando termines, haz npm install y npm run seed y dime cuántos registros han quedado en cada tabla.

## RESPUESTA de Antigravity
Antes de crear ningún archivo ni ejecutar comandos, te detallo los 5 archivos que voy a crear para la **Fase 3** y el contenido de cada uno:

1. **`package.json`**
   * Configurado con `"type": "module"` (ES Modules, `import`/`export`) y `"engines": { "node": ">=24" }`.
   * Scripts:
     * `"start"`: `"node src/server.js"`
     * `"test"`: `"node --test"`
     * `"seed"`: `"node src/db/seed.js"`
   * Dependencias: `express` y `better-sqlite3` en `"dependencies"`; `supertest` en `"devDependencies"`.

2. **`src/config/db.js`**
   * Factoría de conexión con `better-sqlite3` que recibe la ruta del archivo SQLite (por defecto `data/incidencias.db`) o `':memory:'` para pruebas.
   * Si la ruta no es `':memory:'`, crea automáticamente el directorio padre (`data/`) con `fs.mkdirSync(..., { recursive: true })` si no existe.
   * Activa `PRAGMA foreign_keys = ON` siempre al abrir la conexión.
   * Incluirá también una función auxiliar para aplicar `src/db/schema.sql` sobre la conexión abierta (reutilizable luego en `server.js`, `seed.js` y tests).

3. **`src/db/schema.sql`**
   * Crea con `CREATE TABLE IF NOT EXISTS` las tres tablas definidas en [PLAN.md](file:///Users/gemmafernandez/Projects/gestion-incidencias/PLAN.md):
     * `usuarios` (`id`, `nombre`, `email` `UNIQUE`, `departamento`, `creado_en`).
     * `equipos` (`id`, `codigo` `UNIQUE`, `nombre`, `tipo` con `CHECK` para `sobremesa`, `portatil`, `impresora`, `red`, `otro`, `ubicacion`, `creado_en`).
     * `incidencias` (`id`, `titulo`, `descripcion`, `estado` con defecto `'abierta'` y `CHECK`, `prioridad` con defecto `'media'` y `CHECK`, `usuario_id` y `equipo_id` con `FOREIGN KEY ... ON DELETE RESTRICT`, `creado_en`, `actualizado_en`).
   * Crea con `CREATE INDEX IF NOT EXISTS` los índices `idx_incidencias_usuario_id` e `idx_incidencias_equipo_id`.

4. **`src/db/seed.sql`**
   * **5 usuarios** de departamentos distintos (por ejemplo: Informática, Administración, Recursos Humanos, Comercial y Dirección).
   * **6 equipos** cubriendo todos los tipos permitidos (`sobremesa`, `portatil`, `impresora`, `red`, `otro` y un segundo equipo de uno de ellos).
   * **10 incidencias** con estados (`abierta`, `en_proceso`, `resuelta`, `cerrada`) y prioridades (`baja`, `media`, `alta`, `critica`) variados, y fechas escalonadas para probar filtros combinados y ordenación.
   * Al menos **1 usuario** y **1 equipo** sin incidencias asociadas para poder probar su eliminación.

5. **`src/db/seed.js`**
   * Script ejecutado por `npm run seed`.
   * Abre `data/incidencias.db` mediante `src/config/db.js`.
   * Dentro de una transacción, elimina las tablas en orden seguro (`DROP TABLE IF EXISTS incidencias`, `equipos`, `usuarios`), ejecuta `schema.sql` para recrearlas y ejecuta `seed.sql` para insertar los datos sin duplicados aunque se lance varias veces.
   * Imprime en consola el recuento de registros cargados en cada tabla y cierra la base de datos.

En cuanto me confirmes que estás de acuerdo, creo estos 5 archivos y ejecuto `npm install` y `npm run seed`.

![Captura](06-propuesta-bd.png)

![Captura](07-bd-creada.png)

## LA API con usuarios

## MI INSTRUCCION
Ahora toca la API. Usa la skill crear-endpoint-rest y sigue sus pasos al pie de la letra.
Vamos a empezar solo con los usuarios, para ver que todo funciona antes de hacer el resto. Necesito:
-Lo que sirve para todas las entidades: las validaciones comunes, el middleware que valida y el que gestiona los errores.
-Todo lo de usuarios: repositorio, validador, controlador y rutas.
-app.js y server.js. Al arrancar, que cree las tablas si no existen.
Antes de borrar un usuario, comprueba si tiene incidencias y, si las tiene, devuelve un 409 con un mensaje que diga cuántas tiene.
Cuando acabes, arranca el servidor y prueba con curl estos casos:
1. Listar los usuarios.
2. Ver uno que existe y otro que no.
3. Crear uno bien, uno con el email repetido y otro con los campos vacíos.
4. Editar uno.
5. Borrar uno que tenga incidencias y otro que no tenga ninguna.

Enséñame qué respuesta y qué código da cada caso. Después, vuelve a dejar los datos como estaban con npm run seed. De equipos, incidencias y la parte visual, nada todavía.

## RESPUESTA de Antigravity

Siguiendo [crear-endpoint-rest/SKILL.md](file:///Users/gemmafernandez/Projects/gestion-incidencias/.agents/skills/crear-endpoint-rest/SKILL.md) paso a paso, he implementado las piezas comunes de la API, el recurso completo `/api/usuarios`, `app.js` y `server.js` (sin tocar equipos, incidencias ni la parte visual).

### Archivos creados
* **Comunes:** [common.validator.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/validators/common.validator.js), [validate.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/middlewares/validate.js) y [errorHandler.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/middlewares/errorHandler.js).
* **Usuarios:** [usuario.repo.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/repositories/usuario.repo.js), [usuario.validator.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/validators/usuario.validator.js), [usuario.controller.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/controllers/usuario.controller.js) y [usuario.routes.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/routes/usuario.routes.js).
* **Aplicación y servidor:** [app.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/app.js) y [server.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/server.js) (que inicializa la BD con `initDatabase()` creando las tablas si no existen).

---

### Resultados de las pruebas con `curl`

1. **Listar los usuarios (`GET /api/usuarios`) → `200`**
   ```json
   [{"id":2,"nombre":"Carlos Ruiz Navarro","email":"carlos.ruiz@centro.es","departamento":"Administración","creado_en":"2026-12-01 09:00:00"},{"id":3,"nombre":"Elena Díaz Morales","email":"elena.diaz@centro.es","departamento":"Dirección","creado_en":"2026-12-02 10:15:00"},{"id":4,"nombre":"Javier López Serrano","email":"javier.lopez@centro.es","departamento":"Comercial","creado_en":"2026-12-03 11:45:00"},{"id":1,"nombre":"Laura Martín Gómez","email":"laura.martin@centro.es","departamento":"Informática","creado_en":"2026-12-01 08:30:00"},{"id":5,"nombre":"Sofía Herrera Blanco","email":"sofia.herrera@centro.es","departamento":"Recursos Humanos","creado_en":"2026-12-04 12:00:00"}]
   ```

2. **Ver uno que existe y otro que no:**
   * **Existe (`GET /api/usuarios/1`) → `200`**
     ```json
     {"id":1,"nombre":"Laura Martín Gómez","email":"laura.martin@centro.es","departamento":"Informática","creado_en":"2026-12-01 08:30:00"}
     ```
   * **No existe (`GET /api/usuarios/999`) → `404`**
     ```json
     {"error":"Usuario no encontrado","details":[]}
     ```

3. **Crear uno bien, uno con email repetido y otro con campos vacíos (`POST /api/usuarios`):**
   * **Válido → `201`**
     ```json
     {"id":6,"nombre":"Miguel Torres Vega","email":"miguel.torres@centro.es","departamento":"Soporte","creado_en":"2026-12-18 12:30:53"}
     ```
   * **Email repetido (`laura.martin@centro.es`) → `409`**
     ```json
     {"error":"Ya existe un usuario con ese email","details":[{"campo":"email","mensaje":"El email ya está registrado"}]}
     ```
   * **Campos vacíos (`""`) → `400`**
     ```json
     {"error":"Datos de entrada inválidos","details":[{"campo":"nombre","mensaje":"El campo nombre es obligatorio"},{"campo":"email","mensaje":"El campo email es obligatorio"},{"campo":"departamento","mensaje":"El campo departamento es obligatorio"}]}
     ```

4. **Editar uno (`PUT /api/usuarios/6`) → `200`**
   ```json
   {"id":6,"nombre":"Miguel Torres Vega","email":"m.torres@centro.es","departamento":"Sistemas","creado_en":"2026-12-18 12:30:53"}
   ```

5. **Borrar uno con incidencias y otro sin incidencias:**
   * **Con incidencias (`DELETE /api/usuarios/1`) → `409`**
     ```json
     {"error":"No se puede eliminar el usuario porque tiene 3 incidencias asociadas","details":[]}
     ```
   * **Sin incidencias (`DELETE /api/usuarios/5`) → `204`** *(sin cuerpo)*

![Captura](08-api-usuarios.png)

![Captura](09-pruebas-usuarios.png)

## LA API con equipos e incidencias

## MI INSTRUCCION
Los usuarios han quedado muy bien, así que vamos con los equipos y las incidencias. Usa otra vez la skill crear-endpoint-rest y hazlo igual que con los usuarios.
Equipos:
-Como los usuarios, pero el campo que no se puede repetir es el código, y el tipo tiene que ser uno de los que permite la tabla.
-Antes de borrar un equipo, comprueba si tiene incidencias y, si las tiene, devuelve el 409 diciendo cuántas.
Incidencias, que tienen más cosas:
-En el listado y al ver una incidencia, quiero que salga también el nombre del usuario y el código y el nombre del equipo.
-El listado se tiene que poder filtrar por estado, prioridad, usuario y equipo, combinando los que quiera. Si me mandan un filtro con un valor que no vale que devuelva 400.
-Las más nuevas primero.
-Al crear o editar, si el usuario o el equipo no existen, que devuelva 400 diciendo cuál de los dos no existe y en qué campo.
-El estado y la prioridad son opcionales al crear (por defecto abierta y media), al editar se mandan todos los campos.
-Al editar, que se actualice sola la fecha de actualizado_en y que no se toque la de creación.
Cuando acabes, prueba con curl lo importante:
1. Equipos: crear con código repetido, borrar uno con incidencias y otro sin ninguna.
2. Incidencias: el listado sin filtros, con un filtro y con dos a la vez, y con un filtro que no vale.
3. Crear una incidencia bien, otra con un usuario que no existe y otra con una prioridad inventada.
4. Editar una y comprobar que cambia la fecha de actualización pero no la de creación.
Enséñame los resultados y luego deja los datos como estaban con npm run seed. De la parte visual, nada todavía

## RESPUESTA de Antigravity
Siguiendo [crear-endpoint-rest/SKILL.md](file:///Users/gemmafernandez/Projects/gestion-incidencias/.agents/skills/crear-endpoint-rest/SKILL.md), he implementado los endpoints REST completos de **Equipos** e **Incidencias** y los he registrado en [app.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/app.js) (sin tocar todavía la parte visual).

### Archivos creados y modificados
* **Equipos:** [equipo.repo.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/repositories/equipo.repo.js), [equipo.validator.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/validators/equipo.validator.js), [equipo.controller.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/controllers/equipo.controller.js) y [equipo.routes.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/routes/equipo.routes.js).
* **Incidencias:** [incidencia.repo.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/repositories/incidencia.repo.js), [incidencia.validator.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/validators/incidencia.validator.js), [incidencia.controller.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/controllers/incidencia.controller.js) y [incidencia.routes.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/routes/incidencia.routes.js).
* **Registro:** [app.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/app.js) (`/api/equipos` y `/api/incidencias`).

---

### Resultados de las pruebas con `curl`

#### 1. Equipos
* **Crear con código repetido (`POST /api/equipos` con `PC-INF-01`) → `409`**
  ```json
  {"error":"Ya existe un equipo con ese código","details":[{"campo":"codigo","mensaje":"El código ya está registrado"}]}
  ```
* **Borrar equipo con incidencias (`DELETE /api/equipos/1`) → `409`**
  ```json
  {"error":"No se puede eliminar el equipo porque tiene 2 incidencias asociadas","details":[]}
  ```
* **Borrar equipo sin incidencias (`DELETE /api/equipos/6`) → `204`** *(sin cuerpo)*

#### 2. Listado y filtros de incidencias
* **Sin filtros (`GET /api/incidencias`) → `200`**
  Devuelve las 10 incidencias ordenadas de más reciente a más antigua (`id: 10` con `creado_en: "2026-12-16 14:25:00"` hasta `id: 1` con `creado_en: "2026-12-10 09:30:00"`), incluyendo `usuario_nombre`, `equipo_codigo` y `equipo_nombre` en cada objeto (por ejemplo, el primero: `{"id":10,"titulo":"Puerto 12 del switch sin enlace",...,"usuario_nombre":"Carlos Ruiz Navarro","equipo_id":4,"equipo_codigo":"RED-PL1-01","equipo_nombre":"Switch Cisco Catalyst 2960",...}`).
* **Con un filtro (`GET /api/incidencias?estado=en_proceso`) → `200`**
  Devuelve las 3 incidencias en estado `en_proceso` (`id: 8`, `id: 3`, `id: 2`), ordenadas por `creado_en DESC, id DESC`.
* **Con dos filtros combinados (`GET /api/incidencias?estado=abierta&prioridad=critica`) → `200`**
  ```json
  [{"id":1,"titulo":"El equipo no arranca tras corte de luz","descripcion":"Al pulsar el botón de encendido solo parpadea el LED frontal y no muestra señal en pantalla.","estado":"abierta","prioridad":"critica","usuario_id":1,"usuario_nombre":"Laura Martín Gómez","equipo_id":1,"equipo_codigo":"PC-INF-01","equipo_nombre":"Ordenador Dell OptiPlex 7010","creado_en":"2026-12-10 09:30:00","actualizado_en":"2026-12-10 09:30:00"}]
  ```
* **Con filtro inválido (`GET /api/incidencias?estado=inventado`) → `400`**
  ```json
  {"error":"Datos de entrada inválidos","details":[{"campo":"estado","mensaje":"El campo estado debe ser uno de: abierta, en_proceso, resuelta, cerrada"}]}
  ```

#### 3. Creación de incidencias (`POST /api/incidencias`)
* **Válida (sin `estado` ni `prioridad`, aplica valores por defecto) → `201`**
  ```json
  {"id":11,"titulo":"Teclado con teclas atascadas","descripcion":"Varias teclas de la fila superior no responden bien.","estado":"abierta","prioridad":"media","usuario_id":1,"usuario_nombre":"Laura Martín Gómez","equipo_id":1,"equipo_codigo":"PC-INF-01","equipo_nombre":"Ordenador Dell OptiPlex 7010","creado_en":"2026-12-18 13:25:59","actualizado_en":"2026-12-18 13:25:59"}
  ```
* **Usuario inexistente (`usuario_id: 999`) → `400`**
  ```json
  {"error":"No existe ningún usuario con id 999","details":[{"campo":"usuario_id","mensaje":"No existe ningún usuario con id 999"}]}
  ```
* **Prioridad inventada (`prioridad: "urgente"`) → `400`**
  ```json
  {"error":"Datos de entrada inválidos","details":[{"campo":"prioridad","mensaje":"El campo prioridad debe ser uno de: baja, media, alta, critica"}]}
  ```

#### 4. Edición de incidencia (`PUT /api/incidencias/1`) → `200`
```json
{"id":1,"titulo":"El equipo no arranca tras corte de luz","descripcion":"Fuente de alimentación revisada, pendiente de sustitución.","estado":"en_proceso","prioridad":"critica","usuario_id":1,"usuario_nombre":"Laura Martín Gómez","equipo_id":1,"equipo_codigo":"PC-INF-01","equipo_nombre":"Ordenador Dell OptiPlex 7010","creado_en":"2026-12-10 09:30:00","actualizado_en":"2026-12-18 13:26:03"}
```
Se comprueba que `creado_en` permanece intacto (`"2026-12-10 09:30:00"`) y `actualizado_en` se actualiza automáticamente (`"2026-12-18 13:26:03"`).

### Restauración final
Tras detener el servidor, he ejecutado `npm run seed` y los datos en `data/incidencias.db` han quedado restaurados: **`usuarios: 5, equipos: 6, incidencias: 10`**.

![Captura](10-api-equipos-incidencias.png)

![Captura](11-pruebas-equipos-incidencias.png)

## PRUEBAS automaticas

## MI INSTRUCCION
Ahora quiero las pruebas automáticas de la API, con node --test y supertest, como pusimos en el plan.
- Que cada prueba use una base de datos en memoria nueva con los datos de ejemplo cargados, para que no toque la mía de verdad y unas pruebas no afecten a otras. Pon eso en tests/helpers/testContext.js.
- Un archivo por entidad: tests/usuarios.test.js, tests/equipos.test.js y tests/incidencias.test.js.
- En cada uno, que se pruebe todo el CRUD (listar, ver uno, crear, editar y borrar) y también lo que tiene que fallar.
- En incidencias, prueba también los filtros (combinados y con valores que no valen), el orden de las más nuevas primero y que al editar cambie actualizado_en pero no creado_en.
- Que cada prueba compruebe el código de respuesta y también lo que devuelve, no solo que no pete.
- Ponles nombres en español que se entienda qué comprueban.
Después ejecuta npm test. Si falla algo, antes de tocar nada explícame por qué falla y si el error está en la prueba o en la aplicación, y luego arréglalo. Si el fallo es de la aplicación, corrige la aplicación y no cambies la prueba para que pase.
Cuando todo pase, guarda la salida completa de npm test en evidencias/resultados-pruebas.txt y hazme un resumen de cuántas pruebas hay, qué cubren y qué errores has encontrado y corregido.

## RESPUESTA de Antigravity

He creado la suite completa de pruebas automatizadas de la API con `node --test` y `supertest`, ejecutado `npm test` y guardado la salida completa en [resultados-pruebas.txt](file:///Users/gemmafernandez/Projects/gestion-incidencias/evidencias/resultados-pruebas.txt).

### Archivos creados
* [testContext.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/tests/helpers/testContext.js): crea para cada prueba una BD SQLite nueva en memoria (`':memory:'`) con `schema.sql` y `seed.sql` cargados, evitando tocar `data/incidencias.db` y aislando cada test mediante `beforeEach` / `afterEach`.
* [usuarios.test.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/tests/usuarios.test.js) (**13 pruebas**): listado ordenado por `nombre`, consulta por `id` (`200`, `404`, `400`), creación válida y normalización (`201`), email duplicado (`409`), acumulación de errores de validación (`400`), edición `PUT` (`200`, `404`, `409`), borrado sin incidencias (`204` + `404` posterior), bloqueo de borrado con incidencias indicando el número exacto (`409`) y borrado de inexistente (`404`).
* [equipos.test.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/tests/equipos.test.js) (**11 pruebas**): listado ordenado por `codigo`, consulta por `id` (`200`, `404`, `400`), creación válida (`201`), código duplicado (`409`), campos vacíos o `tipo` no permitido (`400`), edición `PUT` (`200`, `409`, `404`), borrado sin incidencias (`204` + `404` posterior), bloqueo de borrado con incidencias indicando cuántas tiene (`409`) y borrado de inexistente (`404`).
* [incidencias.test.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/tests/incidencias.test.js) (**13 pruebas**): listado ordenado por `creado_en DESC, id DESC` con `usuario_nombre`, `equipo_codigo` y `equipo_nombre`, filtros individuales y combinados (`estado`, `prioridad`, `usuario_id`, `equipo_id`), filtros con valores inválidos (`400`), consulta por `id` (`200`, `404`, `400`), creación con valores por defecto (`abierta` / `media`), referencias `usuario_id`/`equipo_id` inexistentes (`400` indicando qué campo falla), errores acumulados de validación (`400`), edición completa `PUT` verificando transición libre de estado y cambio en `actualizado_en` sin modificar `creado_en`, validaciones/`404` en `PUT` y borrado (`204`, `404`).

### Resultado de `npm test` y errores encontrados
* **Resultado:** **37 pruebas en 3 suites — 37 pasadas, 0 fallidas** (`195.11 ms`).
* **Errores encontrados:** Ningún fallo en la aplicación ni en las pruebas (todas las aserciones pasaron a la primera sin modificar ni relajar ningún test; únicamente hubo que autorizar la ejecución de `npm test` fuera del sandbox de red para permitir la conexión loopback `127.0.0.1` de `supertest`).
* Salida íntegra guardada en [resultados-pruebas.txt](file:///Users/gemmafernandez/Projects/gestion-incidencias/evidencias/resultados-pruebas.txt).

Cuando quieras, pasamos a la **Fase 6** (Frontend SPA en `public/`).

![Captura](12-pruebas-generadas.png)

![Captura](12-pruebas-generadas.png)

## MI INSTRUCCION
Genial, las 37 pruebas pasan, pero quiero asegurarme de que de verdad detectan fallos y no pasan siempre.
Haz esto:
1. Mete a propósito, de uno en uno, unos cuantos errores en la aplicación. Por ejemplo: dejar borrar un usuario con incidencias, ordenar las incidencias al revés, etc.
2. Después de cada error, ejecuta npm test, dime si alguna prueba lo ha pillado y vuelve a dejar el código como estaba.
3. Si algún error no lo pilla ninguna prueba, explícame qué caso falta y añade las pruebas que hagan falta.
4. Cuando acabes, comprueba que el código de la aplicación ha quedado igual que al principio, ejecuta npm test otra vez y guarda la salida nueva en evidencias/resultados-pruebas.txt.
Hazme un resumen de todo con una tabla.

## RESPUESTA de Antigravity

He probado las suites introduciendo **5 errores intencionados de uno en uno** en la aplicación y ejecutando `npm test` tras cada cambio (restaurando siempre el código original antes del siguiente). El ejercicio ha servido tanto para confirmar que la mayoría de fallos saltan al instante como para descubrir **2 huecos reales de cobertura** que ya han quedado cubiertos.

### Resumen de las pruebas de mutación

| # | Error introducido en `src/` | Resultado de `npm test` | Prueba(s) que lo detectaron / análisis | Acción tomada |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Eliminar la comprobación explícita de incidencias al borrar usuario en [usuario.controller.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/controllers/usuario.controller.js) | **Falló** (36 pasan, **1 falla**) | `tests/usuarios.test.js`: *devuelve 409 indicando cuántas incidencias tiene...* (saltó `SQLITE_CONSTRAINT_TRIGGER` como segunda protección, pero no incluía el conteo exacto `"3 incidencias asociadas"`). | Código restaurado |
| 2 | Invertir la ordenación de incidencias a `ASC` en [incidencia.repo.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/repositories/incidencia.repo.js) | **Falló** (35 pasan, **2 fallan**) | `tests/incidencias.test.js`: *lista las incidencias ordenadas de más nuevas a más antiguas...* y *filtra incidencias por un único parámetro manteniendo el orden descendente*. | Código restaurado |
| 3 | Quitar `actualizado_en = datetime('now')` en `update()` de [incidencia.repo.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/repositories/incidencia.repo.js) | **Falló** (36 pasan, **1 falla**) | `tests/incidencias.test.js`: *edita una incidencia completa con PUT cambiando actualizado_en pero no creado_en*. | Código restaurado |
| 4 | Ignorar el filtro `equipo_id` en `findAll()` de [incidencia.repo.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/repositories/incidencia.repo.js) | **Pasó** (37/37) — **No detectado** | Faltaba probar `equipo_id` de forma aislada (en el filtro combinado de 4 campos `estado=resuelta&prioridad=alta&usuario_id=4&equipo_id=5`, los tres primeros filtros ya dejaban únicamente la incidencia `9`). | Código restaurado + añadida prueba de filtros individuales (`prioridad`, `usuario_id`, `equipo_id`) y `usuario_id + equipo_id` en [incidencias.test.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/tests/incidencias.test.js) |
| 5 | Ignorar `estado` y `prioridad` enviados en `create()` de [incidencia.controller.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/controllers/incidencia.controller.js) forzando `'abierta'`/`'media'` | **Pasó** (37/37) — **No detectado** | Solo se probaba `POST /api/incidencias` omitiendo ambos campos (valores por defecto), sin ningún test que enviara valores explícitos distintos. | Código restaurado + añadida prueba de `POST` con `estado` y `prioridad` explícitos en [incidencias.test.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/tests/incidencias.test.js) |

### Verificación final
* Código de `src/` comprobado íntegramente igual que antes de las mutaciones ([usuario.controller.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/controllers/usuario.controller.js), [incidencia.repo.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/repositories/incidencia.repo.js), [incidencia.controller.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/controllers/incidencia.controller.js)).
* Ejecución final de `npm test`: **39 pruebas en 3 suites — 39 pasadas, 0 fallidas** (`187.52 ms`).
* Salida completa guardada en [resultados-pruebas.txt](file:///Users/gemmafernandez/Projects/gestion-incidencias/evidencias/resultados-pruebas.txt).

![Captura](13-npm-test.png)

![Captura](13b-analisis-fallos.png)

## MI INSTRUCCION

Muy bien la tabla. Pero me gustaria que añadieses dos errores: un JSON mal escrito que dé error 500 y que una ruta /api que no existe no devuelva 404. No veo ninguna prueba para esos dos casos.
Haz lo mismo con ellos: mete el error, ejecuta npm test, dime si alguna prueba lo pilla, deja el código como estaba y, si no lo pilla ninguna, añade la prueba. Creo que irían mejor en un archivo aparte, tests/general.test.js, porque no son de ninguna entidad concreta.
Al final comprueba otra vez que la aplicación no ha cambiado, ejecuta npm test y actualiza evidencias/resultados-pruebas.txt.

## RESPUESTA de Antigravity

He probado esos dos errores de uno en uno, comprobado que ninguna de las 39 pruebas anteriores los detectaba, restaurado el código original y añadido ambas pruebas en [general.test.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/tests/general.test.js).

### Resumen de las dos nuevas mutaciones

| # | Error introducido en `src/` | Resultado previo de `npm test` | Causa de no detección | Acción tomada |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Quitar la comprobación de JSON malformado en [errorHandler.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/middlewares/errorHandler.js) (devolvía `500` en lugar de `400`) | **Pasó** (39/39) — **No detectado** | Ninguna prueba enviaba un cuerpo con JSON sintácticamente inválido. | Código restaurado + añadida prueba en [general.test.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/tests/general.test.js) |
| 2 | Cambiar el manejador de rutas `/api` inexistentes en [app.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/app.js) para devolver `200` en lugar de `404` | **Pasó** (39/39) — **No detectado** | Ninguna prueba consultaba una ruta `/api/...` inexistente. | Código restaurado + añadida prueba en [general.test.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/tests/general.test.js) |

### Verificación final
* `git diff src`: sin salida (y verificado directamente en [errorHandler.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/middlewares/errorHandler.js) y [app.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/src/app.js) que ambos archivos quedan exactamente igual que antes; ten en cuenta que `src/` aún no tiene commit en Git).
* Ejecución final de `npm test`: **41 pruebas en 4 suites — 41 pasadas, 0 fallidas** (`160.90 ms`).
* Salida completa actualizada en [resultados-pruebas.txt](file:///Users/gemmafernandez/Projects/gestion-incidencias/evidencias/resultados-pruebas.txt).

![Captura](14-npm-test-final.png)


## INTERFAZ WEB

## MI INSTRUCCION
Ahora vamos con la parte visual. Usa la skill crear-interfaz-crud y sigue sus pasos.
Para empezar, haz solo lo común y la pestaña de usuarios:
- Que Express sirva la carpeta public/, así al abrir http://localhost:3000 sale la aplicación.
- index.html con las tres pestañas. De momento solo tiene que funcionar la de Usuarios; las otras dos pueden quedarse vacías.
- styles.css con un diseño limpio y sencillo, que se lea bien y que también se vea bien desde móvil.
- api.js, components.js y main.js, son los que van a usar todas las pestañas.
- usuarios.js con todo: la tabla, el formulario para crear y editar, borrar con confirmación y los mensajes de éxito y de error.
Quiero que se pueda comprobar esto:
1. crear un usuario con el email de otro, sale el aviso debajo del campo email.
2. dejo campos vacíos, me avisa antes de enviar nada.
3. intentar borrar a Laura, sale mensaje de que tiene 3 incidencias.
4. Después de editar, el formulario vuelve a quedar en modo crear.
Arranca el servidor con npm start y dime cómo lo pruebo. Ejecuta también npm test, para ver que no se ha roto nada de la API. De equipos e incidencias, nada todavía.

## RESPUESTA de Antigravity
Como no pago la suscripcion, Antigravity comprobo todo, pero no genero texto de confirmación detallando lo que había hecho.

![Captura](15-interfaz-usuarios.png)

Compruebo manualmente que se abra el navegador.

![Captura](16-web-usuarios.png)

## MI INSTRUCCION

La pestaña de usuarios funciona muy bien, pero he visto un fallo: el botón "Cancelar edición" se ve siempre, también cuando estoy creando un usuario nuevo. Creo que es problema del css, arréglalo para que todo lo que tenga hidden quede oculto de verdad.
Después, con la skill crear-interfaz-crud, haz las pestañas de Equipos e Incidencias igual que la de Usuarios:
Equipos:
- El tipo se elige en un desplegable con los tipos que permite la tabla.
- Al borrar uno con incidencias, que salga el mensaje de cuántas tiene.
Incidencias:
- Que sea la pestaña que se abre al entrar en la aplicación.
- En la tabla, que se vea el nombre del usuario y el código del equipo, y el estado y la prioridad con una etiqueta de color para distinguirlos rápido.
- Arriba de la tabla, unos filtros por estado, prioridad, usuario y equipo, que se puedan combinar y con un botón para quitarlos.
- En el formulario, el usuario y el equipo se eligen en desplegables cargados desde la API. Si creo, edito o borro un usuario o un equipo, los desplegables se tienen que actualizar.
- Al crear, el estado y la prioridad vienen ya puestos en abierta y media.
Cuando acabes, ejecuta npm test para ver que la API sigue bien y dime cómo lo pruebo.

## RESPUESTA de Antigravity

He corregido el fallo de `[hidden]` en el CSS y completado las pestañas de **Equipos** e **Incidencias** siguiendo [crear-interfaz-crud/SKILL.md](file:///Users/gemmafernandez/Projects/gestion-incidencias/.agents/skills/crear-interfaz-crud/SKILL.md).

### Cambios realizados
* **[styles.css](file:///Users/gemmafernandez/Projects/gestion-incidencias/public/css/styles.css):** Añadida la regla global `[hidden] { display: none !important; }` (el `display: inline-flex` de `.btn` estaba pisando el `hidden` del navegador, por eso salía `"Cancelar edición"` al crear), estilos para la barra de filtros (`.filters-bar`), `textarea` a ancho completo y etiquetas de color (`.badge-estado-*` y `.badge-prioridad-*`).
* **[index.html](file:///Users/gemmafernandez/Projects/gestion-incidencias/public/index.html):** **Incidencias** queda como pestaña inicial activa; formularios únicos y tablas completas para Incidencias (con `abierta` y `media` preseleccionadas y desplegables de usuario/equipo), Usuarios y Equipos (con desplegable de `tipo`).
* **[api.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/public/js/api.js):** Añadidos los métodos CRUD de `equipos` e `incidencias` (construyendo los query params combinables sin parámetros vacíos).
* **[components.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/public/js/components.js):** Añadidos mapas de etiquetas, `createBadge()` y `populateSelect()` preservando selección.
* **[equipos.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/public/js/equipos.js):** CRUD completo de equipos con `tipo` en desplegable, validación en cliente, errores `details` bajo cada campo, confirmación previa indicando código/nombre y aviso `409` indicando cuántas incidencias asociadas tiene al intentar borrar uno con incidencias.
* **[incidencias.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/public/js/incidencias.js):** Tabla con `usuario_nombre`, `equipo_codigo` y badges de color para estado y prioridad, filtros combinables con botón `"Quitar filtros"`, valores por defecto `abierta`/`media`, carga/refresco de desplegables desde la API, edición `PUT` completa y borrado con confirmación.
* **[usuarios.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/public/js/usuarios.js) y [main.js](file:///Users/gemmafernandez/Projects/gestion-incidencias/public/js/main.js):** Conectado el callback `onChange` al crear, editar o borrar usuarios o equipos para refrescar automáticamente los desplegables de Incidencias, e inicio de la aplicación en la pestaña **Incidencias**.

### Resultado de `npm test`
* **41 pruebas en 4 suites — 41 pasadas, 0 fallidas** (`256.43 ms`). La API sigue intacta.

### Cómo probarlo en el navegador
1. Arranca el servidor con `npm start` (si quieres partir de los datos iniciales limpios, ejecuta antes `npm run seed`) y abre `http://localhost:3000`.
2. **Incidencias (pestaña inicial):**
   * Comprueba que el formulario viene con **Estado: Abierta**, **Prioridad: Media** y sin botón `"Cancelar edición"` visible.
   * En la tabla, verifica que salen el nombre del usuario, el código del equipo y las etiquetas de color de estado y prioridad.
   * Prueba a combinar filtros (por ejemplo, `Estado: Abierta` + `Prioridad: Crítica`) y pulsa **Quitar filtros** para recuperar las 10 incidencias.
   * Crea una incidencia, edítala cambiando el estado (el botón `"Cancelar edición"` aparecerá al editar y desaparecerá al guardar/cancelar) y borra la que creaste de prueba.
3. **Equipos:**
   * En la pestaña **Equipos**, comprueba que `"Cancelar edición"` ya está oculto al entrar.
   * Intenta crear un equipo con código repetido (`PC-INF-01`) → aviso `409` bajo el campo `codigo`.
   * Intenta borrar `PC-INF-01` → tras confirmar, aviso `409` indicando que tiene 2 incidencias asociadas; prueba a borrar `POR-RRH-01` (o uno nuevo sin incidencias) → se elimina correctamente.
4. **Actualización de desplegables:**
   * Crea o edita un usuario en **Usuarios** o un equipo en **Equipos**, vuelve a **Incidencias** y comprueba que tanto los desplegables del formulario como los filtros muestran los cambios inmediatamente.

![Captura](17-interfaz-completa.png)

![Captura](18-web-incidencias.png)