# Gestión de Incidencias Informáticas

Aplicación web para la gestión interna de incidencias informáticas desarrollada como proyecto de Grado Superior. Permite administrar **usuarios**, **equipos** e **incidencias** (CRUD completo, filtros combinables e integridad referencial) con acceso directo sin autenticación. Combina una API REST en **Node.js + Express + SQLite** con una interfaz web de página única (**SPA**) en **HTML, CSS y JavaScript nativo** sin frameworks.

---

## Requisitos previos

* **Node.js 24** (probado con `v24.11.1`) y **npm**.

---

## Instalación y arranque desde cero

1. **Descarga o clona el repositorio y entra en la carpeta del proyecto:**
   ```bash
   git clone https://github.com/Gemma-Fernandez/gestion-incidencias.git
   cd gestion-incidencias
   ```
2. **Instala las dependencias:**
   ```bash
   npm install
   ```
3. **Crea la base de datos y carga los datos iniciales de ejemplo:**
   ```bash
   npm run seed
   ```
   *(Genera automáticamente la carpeta `data/` y el archivo `data/incidencias.db` con 5 usuarios, 6 equipos y 10 incidencias).*
4. **Arranca el servidor:**
   ```bash
   npm start
   ```
5. **Abre la aplicación en el navegador:**
   * [http://localhost:3000](http://localhost:3000)

---

## Pruebas automatizadas

La aplicación incluye una batería de **41 pruebas de integración** (4 suites) con `node --test` y `supertest`. Cada prueba utiliza una base de datos SQLite nueva en memoria (`:memory:`), por lo que no altera los datos de desarrollo en `data/incidencias.db`.

Para ejecutarlas:

```bash
npm test
```

La salida completa de la última ejecución está guardada en [evidencias/resultados-pruebas.txt](evidencias/resultados-pruebas.txt).

---

## Endpoints de la API

Todas las rutas responden en JSON. Las actualizaciones usan `PUT` con el registro completo y los errores siguen el formato `{ "error": "...", "details": [...] }`.

| Recurso | Método y ruta | Descripción | Códigos habituales |
| :--- | :--- | :--- | :--- |
| **Usuarios** | `GET /api/usuarios` | Lista todos los usuarios ordenados por `nombre` | `200`, `500` |
| | `GET /api/usuarios/:id` | Obtiene un usuario por `id` | `200`, `400`, `404`, `500` |
| | `POST /api/usuarios` | Crea un usuario (`email` único) | `201`, `400`, `409`, `500` |
| | `PUT /api/usuarios/:id` | Actualiza un usuario completo | `200`, `400`, `404`, `409`, `500` |
| | `DELETE /api/usuarios/:id` | Elimina un usuario (bloqueado si tiene incidencias) | `204`, `400`, `404`, `409`, `500` |
| **Equipos** | `GET /api/equipos` | Lista todos los equipos ordenados por `codigo` | `200`, `500` |
| | `GET /api/equipos/:id` | Obtiene un equipo por `id` | `200`, `400`, `404`, `500` |
| | `POST /api/equipos` | Crea un equipo (`codigo` único, `tipo` válido) | `201`, `400`, `409`, `500` |
| | `PUT /api/equipos/:id` | Actualiza un equipo completo | `200`, `400`, `404`, `409`, `500` |
| | `DELETE /api/equipos/:id` | Elimina un equipo (bloqueado si tiene incidencias) | `204`, `400`, `404`, `409`, `500` |
| **Incidencias** | `GET /api/incidencias` | Lista incidencias (`creado_en DESC, id DESC`) con datos de usuario y equipo; admite filtros combinables `?estado=&prioridad=&usuario_id=&equipo_id=` | `200`, `400`, `500` |
| | `GET /api/incidencias/:id` | Obtiene una incidencia por `id` | `200`, `400`, `404`, `500` |
| | `POST /api/incidencias` | Crea una incidencia (`abierta` y `media` por defecto) | `201`, `400`, `500` |
| | `PUT /api/incidencias/:id` | Edita todos los campos editables y actualiza `actualizado_en` | `200`, `400`, `404`, `500` |
| | `DELETE /api/incidencias/:id` | Elimina una incidencia | `204`, `400`, `404`, `500` |

---

## Estructura de carpetas

```text
gestion-incidencias/
├── .agents/skills/    # Skills del proyecto que fijan las convenciones técnicas
├── data/              # Base de datos SQLite de desarrollo (creada automáticamente; ignorada en Git)
├── evidencias/        # Registro de interacciones con Antigravity, capturas y resultados de pruebas
├── public/            # Frontend SPA (index.html, css/styles.css y módulos JS con fetch)
├── src/
│   ├── config/        # Conexión SQLite (better-sqlite3) y activación de foreign_keys
│   ├── db/            # schema.sql, seed.sql y script seed.js
│   ├── middlewares/   # Validación centralizada (validate.js) y gestión de errores (errorHandler.js)
│   ├── validators/    # Funciones propias de validación (sin librerías externas)
│   ├── repositories/  # Consultas SQL parametrizadas contra SQLite
│   ├── controllers/   # Lógica HTTP y códigos de estado de cada entidad
│   ├── routes/        # Definición de rutas Express (/api/...)
│   ├── app.js         # Configuración de Express (estáticos, rutas y errorHandler)
│   └── server.js      # Arranque del servidor HTTP e inicialización de la BD
└── tests/             # Pruebas automatizadas de la API (helpers/testContext.js y suites por entidad)
```

---

## Skills del proyecto (`.agents/skills/`)

Las **Skills** son guías operativas reutilizables almacenadas en `.agents/skills/` que definen paso a paso las reglas y convenciones del proyecto para que el asistente mantenga un criterio uniforme en todo el desarrollo:

* **[`crear-endpoint-rest`](.agents/skills/crear-endpoint-rest/SKILL.md):** Establece el orden de creación en backend (repositorio → validador → controlador → rutas → `app.js`), el uso de ES Modules, la validación propia sin librerías, el formato de errores `{ error, details }`, la prohibición de SQL fuera de repositorios y el manejo centralizado en `errorHandler`.
* **[`crear-interfaz-crud`](.agents/skills/crear-interfaz-crud/SKILL.md):** Define cómo construir cada pantalla CRUD en `public/` sin frameworks, centralizando `fetch()` en `api.js`, los elementos compartidos en `components.js`, el uso seguro de `textContent` (sin `innerHTML`), confirmación propia antes de borrar, conversión de fechas UTC a hora local y recarga tras mutaciones.

Ambas skills se redactaron **antes de escribir código de la aplicación** a partir del diseño cerrado en `PLAN.md`, y se aplicaron directamente al implementar tanto los endpoints de la API como las tres pestañas del frontend.

---

## Planificación y evidencias

* **[PLAN.md](PLAN.md):** Recoge la planificación completa aprobada antes de empezar a programar (requisitos, arquitectura, modelo de datos con diagrama ER, endpoints, criterios de verificación y fases).
* **[evidencias/](evidencias/):** Contiene el registro de las conversaciones con Antigravity ([interacciones.md](evidencias/interacciones.md)), las capturas de pantalla del proceso y la salida completa de las pruebas ([resultados-pruebas.txt](evidencias/resultados-pruebas.txt)).

---

## Solución de problemas frecuentes

* **El puerto `3000` está ocupado:** Arranca el servidor indicando otro puerto mediante la variable de entorno `PORT`:
  ```bash
  PORT=3001 npm start
  ```
* **Error en `npm install` al compilar `better-sqlite3`:** Asegúrate de estar usando **Node.js 24** (`node -v`) y de tener instaladas las herramientas de compilación nativa del sistema (en macOS, Xcode Command Line Tools con `xcode-select --install`; en Linux, `build-essential` y `python3`). Después borra `node_modules` si quedó incompleto y vuelve a ejecutar `npm install`.
* **Quiero volver a dejar los datos como al principio:** Ejecuta de nuevo el script de carga inicial; borrará las tablas, las recreará y cargará los datos limpios de `seed.sql`:
  ```bash
  npm run seed
  ```
