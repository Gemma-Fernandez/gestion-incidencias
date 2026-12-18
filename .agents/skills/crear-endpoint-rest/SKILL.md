---
name: crear-endpoint-rest
description: >-
  Guía paso a paso para diseñar e implementar endpoints REST en el backend Node.js/Express con ES Modules,
  validación propia sin librerías, repositorios SQLite (better-sqlite3) y manejo centralizado de errores.
  Úsala siempre que vayas a crear o modificar endpoints, validadores, controladores o repositorios de la API.
---

# Crear o modificar un endpoint REST

## 1. Objetivo y cuándo usarla

Esta skill estandariza cómo construir o actualizar cualquier recurso de la API REST en `src/`, garantizando coherencia con `PLAN.md`: arquitectura por capas, ES Modules (`"type": "module"`), validación propia en JavaScript puro, SQL parametrizado en repositorios y respuestas HTTP uniformes.

**Úsala siempre que:**
* Añadas una nueva entidad o un nuevo endpoint bajo `/api/`.
* Modifiques rutas, controladores, validadores, repositorios o reglas de error existentes.

---

## 2. Pasos en orden

Sigue siempre este orden de capas, de datos hacia HTTP:

1. **Repositorio (`src/repositories/<recurso>.repo.js`):** Define las consultas SQL parametrizadas contra `better-sqlite3` (listado, búsqueda por `id`, inserción, actualización completa, borrado y comprobaciones de existencia o dependencias).
2. **Validador (`src/validators/<recurso>.validator.js`):** Escribe las funciones puras propias (reutilizando `src/validators/common.validator.js`) para validar `:id`, `req.query` (filtros) y `req.body` (creación/actualización), acumulando todos los errores en un array.
3. **Controlador (`src/controllers/<recurso>.controller.js`):** Orquesta la petición: lee parámetros validados, llama al repositorio, verifica existencia o conflictos de integridad (`404`, `409`, `400`), devuelve el JSON/código HTTP en caso de éxito y delega cualquier error a `next(err)`.
4. **Rutas (`src/routes/<recurso>.routes.js`):** Declara los endpoints del recurso con `express.Router()`, encadenando el middleware `validate(...)` antes del controlador.
5. **Registro en `src/app.js`:** Importa el router (con extensión `.js`, al usar ES Modules) y móntalo en `app.use('/api/<recurso-plural>', <recurso>Routes)` antes del middleware global `errorHandler`.

---

## 3. Estructura de rutas

* Todas las rutas de la API llevan el prefijo `/api/` seguido del **nombre del recurso en plural y minúsculas** (ej. `/api/productos`).
* Las operaciones sobre la colección usan la ruta base: `/api/<recursos>`.
* Las operaciones sobre un registro concreto añaden el parámetro `:id`: `/api/<recursos>/:id`.

---

## 4. Métodos HTTP

Cada entidad expone el CRUD completo con estos métodos:

* **`GET /api/<recursos>`**: Devuelve el listado completo (y admite filtros opcionales por query string cuando aplique, con ordenación determinista).
* **`GET /api/<recursos>/:id`**: Devuelve un único registro por su `id`.
* **`POST /api/<recursos>`**: Crea un nuevo registro a partir del cuerpo JSON validado.
* **`PUT /api/<recursos>/:id`**: Actualiza **el registro completo** (no usar `PATCH`). El cuerpo debe incluir todos los campos editables de la entidad; nunca se modifican `id` ni `creado_en`, y se actualiza `actualizado_en` si la tabla dispone de ese campo.
* **`DELETE /api/<recursos>/:id`**: Elimina el registro si no incumple restricciones de integridad referencial.

---

## 5. Validación con funciones propias

Las validaciones se implementan con **funciones propias en JavaScript puro** (apoyadas en `src/validators/common.validator.js` y ejecutadas mediante `src/middlewares/validate.js`), validando siempre tres orígenes:

1. **Parámetro `:id` (`req.params.id`):** Entero positivo válido (`> 0`).
2. **Parámetros de consulta (`req.query`):** Tipos, enteros positivos para claves foráneas y valores permitidos en enums para cualquier filtro admitido.
3. **Cuerpo de la petición (`req.body`):** Comprueba que el body sea un objeto plano, valida campos obligatorios, tipos, longitudes, formatos (ej. email) y listas cerradas (`enum`).

**Regla clave:** Nunca te detengas en el primer fallo. Recorre todas las comprobaciones y acumula **todos los errores juntos** en un array `details` con la forma `{ "campo": "...", "mensaje": "..." }` antes de responder con `400`.

---

## 6. Formato de respuesta

* **En caso de éxito:** Devuelve directamente el **objeto** o el **array** JSON (sin envoltorios tipo `{ data: ... }` ni `{ ok: true }`), salvo en `DELETE`, que responde sin cuerpo (`204`).
* **En caso de error:** Devuelve siempre un objeto JSON con esta estructura uniforme:

```json
{
  "error": "Mensaje resumen del error",
  "details": [
    { "campo": "nombre_campo", "mensaje": "Motivo concreto del error" }
  ]
}
```

*(Si el error no corresponde a un campo concreto de validación, por ejemplo un `404` o `500`, `details` puede ser un array vacío `[]` o indicar el campo afectado en conflictos `409` como `email` o `codigo`).*

---

## 7. Códigos de estado HTTP

| Código | Cuándo usarlo |
| :--- | :--- |
| **`200`** | `GET` (colección o `:id`) y `PUT` ejecutados correctamente. |
| **`201`** | `POST` ejecutado correctamente tras crear el nuevo registro. |
| **`204`** | `DELETE` ejecutado correctamente (sin cuerpo en la respuesta). |
| **`400`** | Errores de validación en `:id`, `req.query` o `req.body`, JSON malformado, o claves foráneas (`*_id`) inexistentes en `POST`/`PUT`. |
| **`404`** | El recurso identificado por `:id` no existe en `GET /:id`, `PUT /:id` o `DELETE /:id`. |
| **`409`** | Conflicto de integridad: valor duplicado en columna `UNIQUE` en `POST`/`PUT`, o intento de `DELETE` sobre un registro con registros hijos asociados (`ON DELETE RESTRICT`). |
| **`500`** | Error inesperado del servidor o fallo no controlado. |

---

## 8. Errores centralizados en `errorHandler`

* Ningún controlador debe construir respuestas `500` ni repetir `try/catch` con formatos distintos; los errores se envían con `next(err)` a `src/middlewares/errorHandler.js`.
* `errorHandler` distingue:
  * Errores operacionales/HTTP conocidos (con su `status`, `message` y `details` -> `400`, `404`, `409`).
  * Errores nativos de SQLite y de parseo JSON (`express.json()` -> `400`). Como **regla general**, los controladores y repositorios deben hacer primero las comprobaciones explícitas (existencia de `:id`, existencia de referencias externas, duplicados o hijos asociados) para devolver mensajes claros y específicos; la traducción en `errorHandler` actúa como **segunda protección**:
    * `SQLITE_CONSTRAINT_UNIQUE` → `409 Conflict` (valor único duplicado).
    * `SQLITE_CONSTRAINT_TRIGGER` → `409 Conflict` (código que lanza `better-sqlite3` al intentar borrar un registro padre con registros hijos y `ON DELETE RESTRICT`).
    * `SQLITE_CONSTRAINT_FOREIGNKEY` → `400 Bad Request` (clave foránea inexistente al insertar o actualizar).
  * Errores inesperados (`500`): se registran en consola del servidor para depuración, pero **el JSON enviado al cliente nunca debe mostrar stack traces, consultas SQL, rutas internas ni detalles técnicos**.

---

## 9. Prohibiciones

* **Prohibido concatenar valores en el SQL:** Toda consulta en repositorios debe usar marcadores `?` parametrizados de `better-sqlite3` (incluidas las cláusulas `WHERE` dinámicas de filtros).
* **Prohibido escribir SQL fuera de `src/repositories/`:** Ni rutas, ni controladores, ni validadores pueden importar ni ejecutar SQL directamente.
* **Prohibido usar librerías de validación externas:** Nada de `zod`, `joi`, `yup`, `express-validator` ni similares.
* **Prohibido usar CommonJS:** Todo el backend usa ES Modules (`import` / `export` con extensión `.js` en rutas relativas).

---

## 10. Ejemplo corto con una entidad genérica (`productos`)

A modo ilustrativo, añadir el recurso genérico `/api/productos` (`codigo`, `nombre`, `precio`) sigue exactamente este flujo:

1. **Repositorio (`src/repositories/producto.repo.js`):**
   ```js
   export function findAll(db) {
     return db.prepare('SELECT id, codigo, nombre, precio, creado_en FROM productos ORDER BY codigo ASC').all();
   }
   export function findById(db, id) {
     return db.prepare('SELECT id, codigo, nombre, precio, creado_en FROM productos WHERE id = ?').get(id);
   }
   ```
2. **Validador (`src/validators/producto.validator.js`):**
   ```js
   export function validateProductoBody(body) {
     const details = [];
     if (!body || typeof body !== 'object' || Array.isArray(body)) {
       return [{ campo: 'body', mensaje: 'El cuerpo debe ser un objeto JSON' }];
     }
     if (typeof body.codigo !== 'string' || !body.codigo.trim()) {
       details.push({ campo: 'codigo', mensaje: 'El código es obligatorio' });
     }
     if (typeof body.nombre !== 'string' || !body.nombre.trim()) {
       details.push({ campo: 'nombre', mensaje: 'El nombre es obligatorio' });
     }
     if (typeof body.precio !== 'number' || Number.isNaN(body.precio) || body.precio < 0) {
       details.push({ campo: 'precio', mensaje: 'El precio debe ser un número mayor o igual que 0' });
     }
     return details;
   }
   ```
3. **Controlador, rutas y registro en `src/app.js`:**
   * Controlador `src/controllers/producto.controller.js`: `getAll` (`200`), `getById` (`200`/`404`), `create` (`201`/`400`/`409`), `update` con `PUT` completo (`200`/`400`/`404`/`409`) y `remove` (`204`/`404`/`409`), delegando excepciones a `next(err)`.
   * Rutas `src/routes/producto.routes.js`: conecta `validate` para `:id` y `body` con cada handler del controlador.
   * Registro en `src/app.js`: `app.use('/api/productos', productoRoutes);` antes de `app.use(errorHandler);`.

### Lista de comprobación final

* [ ] Se respetó el orden: repositorio → validador → controlador → rutas → registro en `src/app.js`.
* [ ] Todos los archivos del backend usan ES Modules (`import`/`export` con `.js`).
* [ ] Las rutas siguen `/api/<recurso-plural>` y `/api/<recurso-plural>/:id`, usando `PUT` completo (sin `PATCH`).
* [ ] No hay SQL fuera de `src/repositories/` y todas las consultas usan parámetros `?`.
* [ ] No se han usado librerías de validación; `:id`, `query` y `body` acumulan todos los errores en `details`.
* [ ] Respuestas de éxito devuelven el objeto o array directamente; las de error usan `{ "error", "details" }`.
* [ ] Códigos `200`, `201`, `204`, `400`, `404`, `409` y `500` aplicados correctamente.
* [ ] Se comprueban explícitamente duplicados, claves foráneas e hijos asociados para dar mensajes claros, manteniendo en `errorHandler` la segunda protección SQLite (`SQLITE_CONSTRAINT_UNIQUE` → `409`, `SQLITE_CONSTRAINT_TRIGGER` → `409`, `SQLITE_CONSTRAINT_FOREIGNKEY` → `400`).
* [ ] Los errores `500` pasan por `errorHandler` sin filtrar detalles internos ni stack traces.
