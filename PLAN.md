# Plan de Desarrollo — Aplicación Web de Gestión de Incidencias Informáticas

## 1. Descripción de la aplicación

Aplicación web para la gestión interna de incidencias informáticas desarrollada como proyecto de Ciclo Formativo de Grado Superior. Permite administrar el catálogo de **usuarios**, el inventario de **equipos** y el registro y seguimiento de **incidencias** asociadas a un usuario y a un equipo.

La aplicación funciona con **acceso directo (sin sistema de login ni autenticación)** mediante una interfaz web de página única (SPA) que consume una API REST respaldada por una base de datos SQLite local.

---

## 2. Funcionalidades que se implementarán

* **Gestión completa (CRUD) de Usuarios:**
  * Listar todos los usuarios.
  * Consultar el detalle de un usuario por `id`.
  * Crear usuarios con `nombre`, `email` (único) y `departamento`.
  * Editar un usuario completo mediante `PUT`.
  * Eliminar un usuario, bloqueando la operación con error `409 Conflict` y mensaje claro si tiene incidencias asociadas.
* **Gestión completa (CRUD) de Equipos:**
  * Listar todos los equipos.
  * Consultar el detalle de un equipo por `id`.
  * Crear equipos con `codigo` (único), `nombre`, `tipo` (`sobremesa`, `portatil`, `impresora`, `red`, `otro`) y `ubicacion`.
  * Editar un equipo completo mediante `PUT`.
  * Eliminar un equipo, bloqueando la operación con error `409 Conflict` y mensaje claro si tiene incidencias asociadas.
* **Gestión completa (CRUD) de Incidencias:**
  * Listar incidencias ordenadas por defecto de más reciente a más antigua (`creado_en DESC, id DESC`), incluyendo los datos identificativos del usuario y del equipo asociados.
  * Filtrar el listado de incidencias de forma **combinable** por `estado`, `prioridad`, `usuario_id` y `equipo_id`.
  * Consultar el detalle de una incidencia por `id`.
  * Crear incidencias con `titulo`, `descripcion`, `estado` (por defecto `abierta`), `prioridad` (por defecto `media`), `usuario_id` y `equipo_id`.
  * Editar una incidencia completa mediante `PUT`, permitiendo modificar todos sus campos (incluidos `usuario_id`, `equipo_id` y transiciones libres entre cualquier estado) excepto `id` y `creado_en`, actualizando automáticamente `actualizado_en`.
  * Eliminar una incidencia.
* **Validación y gestión de errores:**
  * Validación estricta de parámetros de ruta, query params de filtrado y cuerpo JSON mediante funciones propias en el servidor.
  * Respuestas de error homogéneas en JSON con el código HTTP adecuado (`400`, `404`, `409`, `500`) y feedback visual claro en la interfaz web.
* **Pruebas automatizadas:**
  * Batería de pruebas de integración para todos los endpoints CRUD, filtros combinados, validaciones y reglas de integridad referencial usando una base de datos SQLite aislada de la de desarrollo.

---

## 3. Tecnologías seleccionadas y justificación

| Capa | Tecnología | Justificación |
| :--- | :--- | :--- |
| **Entorno de ejecución** | **Node.js `v24.11.1`** | Versión instalada en el entorno de trabajo; el backend usará **ES Modules (`"type": "module"` en `package.json`)**, nunca CommonJS, unificando la sintaxis con el frontend y aprovechando el runner nativo `node --test`. |
| **Backend / API REST** | **Express** | Framework minimalista, maduro y estándar en Node.js para definir rutas REST, middlewares de validación y manejo centralizado de errores, además de servir los archivos estáticos del frontend. |
| **Base de datos** | **SQLite** (`data/incidencias.db`) | Base de datos relacional ligera basada en un único archivo, ideal para proyectos académicos al no requerir servidor externo y ser compatible con la regla `*.db` ya presente en `.gitignore`. |
| **Driver SQLite** | **`better-sqlite3`** | Driver síncrono de alto rendimiento y API limpia que evita callbacks anidados, facilita transacciones/consultas parametrizadas y funciona con `PRAGMA foreign_keys = ON`. |
| **Validación en Backend** | **Funciones propias en JavaScript** | Sin librerías externas: reduce dependencias, refuerza el control sobre cada regla de negocio y facilita explicar exactamente cómo se validan tipos, formatos y enums. |
| **Frontend** | **HTML5 + CSS3 + JavaScript nativo (`fetch` y ES Modules)** | **No se utiliza ningún framework frontend** (ni React, Vue o Angular) por decisión propia —el enunciado solo indica que no es necesario— y por criterio didáctico: permite dominar la manipulación directa del DOM, el consumo asíncrono de APIs con `fetch`, la modularización nativa del navegador y mantener una aplicación ligera sin pasos de compilación ni empaquetadores. |
| **Pruebas automatizadas** | **`node --test` + `supertest`** | `node --test` viene integrado en Node.js `v24.11.1` y `supertest` permite probar directamente la instancia `app` de Express con aserciones claras sobre códigos HTTP y cuerpos JSON. |

---

## 4. Arquitectura propuesta y estructura de carpetas

Se adopta una **arquitectura cliente-servidor desacoplada mediante API REST**:

1. **Frontend SPA (`public/`):** Una sola página (`index.html`) con tres pestañas (**Incidencias**, **Usuarios**, **Equipos**). El código JavaScript se organiza en módulos ES nativos:
   * Un módulo para comunicación HTTP con `fetch` (`api.js`).
   * Un módulo de componentes y utilidades comunes de UI (`components.js`).
   * Tres módulos de entidad (`incidencias.js`, `usuarios.js`, `equipos.js`).
   * Un punto de entrada (`main.js`) que coordina las pestañas y la carga inicial.
2. **Backend por capas (`src/`):**
   * **Rutas (`routes/`):** Mapean endpoints HTTP y aplican validadores.
   * **Validadores (`validators/`) y `middlewares/validate.js`:** Comprueban los datos de entrada antes de ejecutar lógica de negocio.
   * **Controladores (`controllers/`):** Reciben peticiones, invocan repositorios y devuelven respuestas JSON con su código HTTP.
   * **Repositorios (`repositories/`):** Encapsulan todas las consultas SQL parametrizadas contra `better-sqlite3`.
   * **Manejador global de errores (`middlewares/errorHandler.js`):** Traduce errores de dominio y restricciones SQLite (`UNIQUE`, `FOREIGN KEY`) a respuestas HTTP consistentes.
   * **Separación `app.js` / `server.js` y carpeta `data/`:** `app.js` exporta Express configurado (para que `supertest` pueda importarlo sin abrir puertos) y `server.js` arranca el servidor HTTP e inicializa `data/incidencias.db`. Como Git no guarda carpetas vacías (y `*.db` está ignorado), la aplicación creará la carpeta `data/` automáticamente si no existe al inicializar la base de datos.
   * **Carga de datos de prueba (`seed.sql`):** Los datos iniciales de prueba son obligatorios y se cargarán mediante el comando `npm run seed`.

### Estructura de carpetas

```text
gestion-incidencias/
├── .agents/
│   └── skills/                   # Skills del proyecto (guías de arquitectura, API, frontend y tests)
├── data/                         # BD SQLite de desarrollo (creada automáticamente si no existe; ignorada por *.db)
├── evidencias/                   # Capturas y registro de interacciones del proyecto (documentación)
├── public/                       # Frontend SPA servido por Express
│   ├── index.html                # Página única con pestañas: Incidencias, Usuarios y Equipos
│   ├── css/
│   │   └── styles.css            # Estilos generales, layout de pestañas, tablas, formularios y alertas
│   └── js/
│       ├── api.js                # Cliente fetch centralizado y tratamiento uniforme de respuestas
│       ├── components.js         # Componentes comunes (alertas, confirmaciones, badges, helpers DOM)
│       ├── main.js               # Inicialización de la SPA y navegación entre pestañas
│       ├── incidencias.js        # Vista, filtros combinados y CRUD de incidencias
│       ├── usuarios.js           # Vista y CRUD de usuarios
│       └── equipos.js            # Vista y CRUD de equipos
├── src/
│   ├── app.js                    # Instancia Express (middlewares, estáticos, rutas API, errorHandler)
│   ├── server.js                 # Punto de entrada: inicializa BD de desarrollo y levanta HTTP
│   ├── config/
│   │   └── db.js                 # Factoría de conexión better-sqlite3 (archivo o BD de test)
│   ├── db/
│   │   ├── schema.sql            # Esquema DDL de las 3 tablas e índices
│   │   └── seed.sql              # Datos iniciales de prueba obligatorios (se cargan con `npm run seed`)
│   ├── middlewares/
│   │   ├── validate.js           # Middleware que ejecuta las funciones validadoras
│   │   └── errorHandler.js       # Captura centralizada de errores (400, 404, 409, 500)
│   ├── validators/               # Funciones propias de validación (sin librerías)
│   │   ├── common.validator.js   # Helpers comunes (ID entero positivo, texto no vacío, email, enums)
│   │   ├── usuario.validator.js
│   │   ├── equipo.validator.js
│   │   └── incidencia.validator.js
│   ├── repositories/             # Consultas SQL parametrizadas
│   │   ├── usuario.repo.js
│   │   ├── equipo.repo.js
│   │   └── incidencia.repo.js    # Consultas JOIN y filtros combinados seguros
│   ├── controllers/
│   │   ├── usuario.controller.js
│   │   ├── equipo.controller.js
│   │   └── incidencia.controller.js
│   └── routes/
│       ├── usuario.routes.js
│       ├── equipo.routes.js
│       └── incidencia.routes.js
├── tests/                        # Pruebas automatizadas con node --test + supertest (BD separada)
│   ├── helpers/
│   │   └── testContext.js        # Inicializa app + SQLite aislada para cada suite
│   ├── usuarios.test.js
│   ├── equipos.test.js
│   └── incidencias.test.js
├── .gitignore
├── package.json
├── PLAN.md
└── README.md
```

---

## 5. Modelo de datos

Todas las conexiones SQLite ejecutarán `PRAGMA foreign_keys = ON;` para garantizar la integridad referencial.

### Tablas, campos, tipos y restricciones

#### 1. `usuarios`
| Campo | Tipo SQLite | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Identificador único del usuario |
| `nombre` | `TEXT` | `NOT NULL` | Nombre completo |
| `email` | `TEXT` | `NOT NULL UNIQUE` | Correo electrónico único |
| `departamento` | `TEXT` | `NOT NULL` | Departamento al que pertenece |
| `creado_en` | `TEXT` | `NOT NULL DEFAULT (datetime('now'))` | Fecha y hora de creación (UTC ISO) |

#### 2. `equipos`
| Campo | Tipo SQLite | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Identificador único del equipo |
| `codigo` | `TEXT` | `NOT NULL UNIQUE` | Código único de inventario (ej. `PC-A1-01`) |
| `nombre` | `TEXT` | `NOT NULL` | Nombre o modelo del equipo |
| `tipo` | `TEXT` | `NOT NULL CHECK (tipo IN ('sobremesa', 'portatil', 'impresora', 'red', 'otro'))` | Categoría del equipo |
| `ubicacion` | `TEXT` | `NOT NULL` | Aula, despacho o zona donde se encuentra |
| `creado_en` | `TEXT` | `NOT NULL DEFAULT (datetime('now'))` | Fecha y hora de alta (UTC ISO) |

#### 3. `incidencias`
| Campo | Tipo SQLite | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Identificador único de la incidencia |
| `titulo` | `TEXT` | `NOT NULL` | Resumen breve del problema |
| `descripcion` | `TEXT` | `NOT NULL` | Descripción detallada |
| `estado` | `TEXT` | `NOT NULL DEFAULT 'abierta' CHECK (estado IN ('abierta', 'en_proceso', 'resuelta', 'cerrada'))` | Estado actual |
| `prioridad` | `TEXT` | `NOT NULL DEFAULT 'media' CHECK (prioridad IN ('baja', 'media', 'alta', 'critica'))` | Nivel de urgencia |
| `usuario_id` | `INTEGER` | `NOT NULL`, `FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT` | Usuario al que pertenece la incidencia |
| `equipo_id` | `INTEGER` | `NOT NULL`, `FOREIGN KEY (equipo_id) REFERENCES equipos(id) ON DELETE RESTRICT` | Equipo afectado |
| `creado_en` | `TEXT` | `NOT NULL DEFAULT (datetime('now'))` | Fecha y hora de creación |
| `actualizado_en` | `TEXT` | `NOT NULL DEFAULT (datetime('now'))` | Fecha y hora de última actualización |

### Relaciones
* **Usuario → Incidencias (`1:N`):** Un usuario puede tener cero o muchas incidencias; cada incidencia pertenece obligatoriamente a un único usuario (`usuario_id`). `ON DELETE RESTRICT` impide borrar un usuario con incidencias asociadas.
* **Equipo → Incidencias (`1:N`):** Un equipo puede tener cero o muchas incidencias; cada incidencia pertenece obligatoriamente a un único equipo (`equipo_id`). `ON DELETE RESTRICT` impide borrar un equipo con incidencias asociadas.

### Diagrama Entidad-Relación

```mermaid
erDiagram
    USUARIOS ||--o{ INCIDENCIAS : "abre"
    EQUIPOS ||--o{ INCIDENCIAS : "tiene"

    USUARIOS {
        INTEGER id PK
        TEXT nombre
        TEXT email UK
        TEXT departamento
        TEXT creado_en
    }

    EQUIPOS {
        INTEGER id PK
        TEXT codigo UK
        TEXT nombre
        TEXT tipo
        TEXT ubicacion
        TEXT creado_en
    }

    INCIDENCIAS {
        INTEGER id PK
        TEXT titulo
        TEXT descripcion
        TEXT estado
        TEXT prioridad
        INTEGER usuario_id FK
        INTEGER equipo_id FK
        TEXT creado_en
        TEXT actualizado_en
    }
```

---

## 6. Endpoints de la API

Todas las respuestas de error tendrán un formato JSON uniforme, por ejemplo: `{ "error": "Mensaje descriptivo", "details": [...] }`.

### Usuarios (`/api/usuarios`)
| Método | Ruta | Descripción | Códigos de estado |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/usuarios` | Lista todos los usuarios ordenados por `nombre` | `200`, `500` |
| `GET` | `/api/usuarios/:id` | Obtiene un usuario por su `id` | `200`, `400` (ID inválido), `404` (no existe), `500` |
| `POST` | `/api/usuarios` | Crea un usuario (`nombre`, `email`, `departamento`) | `201`, `400` (validación), `409` (`email` duplicado), `500` |
| `PUT` | `/api/usuarios/:id` | Actualiza el registro completo del usuario | `200`, `400` (ID/datos inválidos), `404`, `409` (`email` duplicado), `500` |
| `DELETE` | `/api/usuarios/:id` | Elimina un usuario si no tiene incidencias | `204`, `400`, `404`, `409` (tiene incidencias asociadas), `500` |

### Equipos (`/api/equipos`)
| Método | Ruta | Descripción | Códigos de estado |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/equipos` | Lista todos los equipos ordenados por `codigo` | `200`, `500` |
| `GET` | `/api/equipos/:id` | Obtiene un equipo por su `id` | `200`, `400`, `404`, `500` |
| `POST` | `/api/equipos` | Crea un equipo (`codigo`, `nombre`, `tipo`, `ubicacion`) | `201`, `400` (validación / `tipo` inválido), `409` (`codigo` duplicado), `500` |
| `PUT` | `/api/equipos/:id` | Actualiza el registro completo del equipo | `200`, `400`, `404`, `409` (`codigo` duplicado), `500` |
| `DELETE` | `/api/equipos/:id` | Elimina un equipo si no tiene incidencias | `204`, `400`, `404`, `409` (tiene incidencias asociadas), `500` |

### Incidencias (`/api/incidencias`)
| Método | Ruta | Descripción | Códigos de estado |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/incidencias` | Lista incidencias ordenadas por `creado_en DESC, id DESC`, con datos de usuario y equipo. Acepta filtros combinables: `?estado=...&prioridad=...&usuario_id=...&equipo_id=...` | `200`, `400` (parámetro de filtro inválido), `500` |
| `GET` | `/api/incidencias/:id` | Obtiene una incidencia por su `id` con datos de usuario y equipo | `200`, `400`, `404`, `500` |
| `POST` | `/api/incidencias` | Crea una incidencia (`titulo`, `descripcion`, `usuario_id`, `equipo_id`, opcionalmente `estado` y `prioridad` con sus valores por defecto) | `201`, `400` (validación o `usuario_id`/`equipo_id` inexistente), `500` |
| `PUT` | `/api/incidencias/:id` | Actualiza el registro completo (`titulo`, `descripcion`, `estado`, `prioridad`, `usuario_id`, `equipo_id`; actualiza `actualizado_en`) | `200`, `400` (validación o FK inexistente), `404` (incidencia no existe), `500` |
| `DELETE` | `/api/incidencias/:id` | Elimina una incidencia por su `id` | `204`, `400`, `404`, `500` |

*(Nota sobre `POST`/`PUT` de incidencias con `usuario_id` o `equipo_id` inexistentes: se comprobará su existencia antes de insertar/actualizar para devolver un mensaje claro con `400 Bad Request` indicando qué referencia no existe).*

---

## 7. Criterios comprobables para verificar que la aplicación funciona

1. **Arranque, carpeta `data/` y datos de prueba:**
   * Al ejecutar `npm start` o `npm run seed` en un clon limpio sin carpeta `data/`, la aplicación crea `data/` automáticamente y genera `data/incidencias.db` con las tablas `usuarios`, `equipos` e `incidencias` y `PRAGMA foreign_keys = ON`.
   * Al ejecutar `npm run seed`, se cargan correctamente los datos iniciales obligatorios definidos en `src/db/seed.sql`.
   * El comando `git status` no muestra archivos `.db` sin seguimiento gracias a `.gitignore`.
2. **Pruebas automatizadas:**
   * Al ejecutar `npm test` (`node --test`), todas las suites pasan al 100 % usando una base de datos SQLite separada de `data/incidencias.db`, sin alterar los datos de desarrollo.
   * Las pruebas cubren: creación, lectura (listado y detalle), edición `PUT`, borrado, filtros combinados de incidencias, ordenación `creado_en DESC, id DESC`, errores `400` de validación, `404` de inexistencia y `409` por unicidad (`email`, `codigo`) y por borrado bloqueado.
3. **Reglas de integridad y negocio:**
   * Intentar crear un usuario con `email` repetido o un equipo con `codigo` repetido devuelve `409` y mensaje explicativo.
   * Intentar crear o editar una incidencia con un `usuario_id` o `equipo_id` inexistente devuelve `400` y no inserta el registro.
   * Intentar borrar un usuario o equipo con al menos una incidencia devuelve `409` con un mensaje claro y conserva tanto el registro como sus incidencias.
   * Al editar una incidencia con `PUT`, se actualizan `titulo`, `descripcion`, `estado` (con transición libre), `prioridad`, `usuario_id`, `equipo_id` y `actualizado_en`, manteniendo intactos `id` y `creado_en`.
   * `GET /api/incidencias` devuelve los registros ordenados por `creado_en DESC, id DESC` y combina correctamente cualquiera de los 4 filtros (`estado`, `prioridad`, `usuario_id`, `equipo_id`).
4. **Frontend SPA:**
   * Al abrir `http://localhost:3000`, se carga `index.html` con las 3 pestañas funcionando sin errores en la consola del navegador ni peticiones fallidas inesperadas.
   * Se pueden crear, editar, filtrar (en incidencias) y eliminar registros de las 3 entidades desde la UI.
   * Al crear/editar/eliminar un usuario o equipo, los desplegables de la pestaña Incidencias reflejan los cambios sin recargar la página.
   * Al intentar eliminar un usuario o equipo con incidencias desde la interfaz, se muestra de forma visible el mensaje de error `409` devuelto por el servidor.

---

## 8. Fases de desarrollo en orden

1. **Fase 1 — Planificación (completada):** Definición y aprobación de `PLAN.md`.
2. **Fase 2 — Skills del proyecto (`.agents/skills/`):** Creación de las skills específicas del repositorio antes de escribir código (convenciones de API/validación/SQLite, arquitectura del frontend vanilla SPA y pautas de testing con `node --test` + `supertest`).
3. **Fase 3 — Base del proyecto y capa de datos:** Inicialización de `package.json` con `"type": "module"` y scripts (`start`, `test`, `seed`), instalación de `express`, `better-sqlite3` y `supertest`, creación de `src/config/db.js` (con creación automática de `data/`), `src/db/schema.sql` y el archivo obligatorio `src/db/seed.sql` ejecutable mediante `npm run seed`.
4. **Fase 4 — Backend API REST:** Implementación de validadores propios (`src/validators/`), middlewares (`validate.js`, `errorHandler.js`), repositorios (`src/repositories/`), controladores (`src/controllers/`), rutas (`src/routes/`), `src/app.js` y `src/server.js`.
5. **Fase 5 — Pruebas automatizadas de la API:** Implementación de `tests/helpers/testContext.js` y las suites `usuarios.test.js`, `equipos.test.js` e `incidencias.test.js` ejecutadas con `node --test` sobre BD separada.
6. **Fase 6 — Frontend SPA sin framework:** Implementación de `public/index.html`, `public/css/styles.css` y los módulos JS (`api.js`, `components.js`, `usuarios.js`, `equipos.js`, `incidencias.js`, `main.js`).
7. **Fase 7 — Verificación integral y documentación:** Ejecución completa de `npm test`, comprobación manual de todos los flujos y casos de error en navegador y redacción de `README.md` con instrucciones de instalación, arranque y pruebas.
