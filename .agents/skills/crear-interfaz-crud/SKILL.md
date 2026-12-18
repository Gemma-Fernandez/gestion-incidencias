---
name: crear-interfaz-crud
description: >-
  Guía paso a paso para construir pantallas CRUD en el frontend SPA sin frameworks (HTML5, CSS3 y
  ES Modules nativos con fetch), siguiendo la arquitectura de public/ y el formato de errores de la API.
  Úsala siempre que vayas a crear o modificar pestañas, formularios, tablas, componentes comunes o llamadas en api.js.
---

# Crear o modificar una interfaz CRUD en el frontend SPA

## 1. Objetivo y cuándo usarla

Esta skill estandariza cómo implementar la interfaz web de cualquier entidad dentro de la SPA en `public/` sin usar frameworks, garantizando coherencia con `PLAN.md` y con la skill `crear-endpoint-rest`: código modular en ES Modules, consumo centralizado con `fetch`, seguridad frente a XSS (`textContent`), accesibilidad básica y manejo homogéneo de errores `{ error, details }`.

**Úsala siempre que:**
* Añadas una nueva pestaña o entidad CRUD en `public/`.
* Modifiques `public/index.html`, `public/js/api.js`, `public/js/components.js`, `public/js/main.js` o cualquier módulo de entidad en `public/js/`.

---

## 2. Pasos en orden para añadir una pantalla nueva

Sigue siempre este orden:

1. **HTML en `public/index.html`:** Añade el botón de pestaña en la barra de navegación y su `<section>` asociada con:
   * Un único `<form>` para crear/editar, con `<label for="...">` asociado a cada campo y un contenedor de error por campo.
   * Zona de estado de carga / lista vacía y una `<table>` con `<thead>` y `<tbody>` para el listado.
2. **Cliente HTTP en `public/js/api.js`:** Añade o reutiliza los métodos CRUD del recurso (`/api/<recursos>`) sobre el helper común de `fetch`.
3. **Componentes comunes en `public/js/components.js`:** Reutiliza alertas, modal de confirmación, pintado de errores de formulario y formateador de fechas UTC → local (o añade allí cualquier pieza genérica nueva).
4. **Módulo de entidad en `public/js/<entidad>.js`:** Implementa el estado local de la vista (`editingId`, registros), carga de tabla, envío de formulario (creación `POST` o edición completa `PUT`), validaciones en cliente, mapeo de `details` de la API y confirmación de borrado.
5. **Coordinación en `public/js/main.js`:** Registra la nueva pestaña, inicializa su módulo y conecta la recarga de datos al cambiar de pestaña o cuando otra entidad dependiente cambie.
6. **Estilos en `public/css/styles.css`:** Añade únicamente las reglas CSS específicas que necesite la pantalla, reutilizando las clases comunes de tablas, formularios, botones y alertas.

---

## 3. Tabla de registros y estados de carga y lista vacía

* Renderiza los registros en una `<table>` semántica (`<thead>` + `<tbody>`) construida con nodos DOM y `textContent`.
* Incluye en cada fila una columna de **Acciones** con dos botones explícitos: **Editar** y **Eliminar**.
* **Estado de carga:** Antes de lanzar la petición en `api.js`, muestra un indicador claro de carga (y deshabilita controles si es necesario para evitar doble envío). Ocúltalo siempre en un bloque `finally`.
* **Estado de lista vacía:** Cuando el array devuelto por la API esté vacío (`[]`), muestra un mensaje descriptivo en un contenedor de estado vacío (o fila única ocupando todas las columnas) en lugar de dejar una tabla en blanco.
* **Recarga tras mutaciones:** Después de crear, editar o eliminar un registro, **recarga siempre la tabla desde la API** (`GET /api/<recursos>`) para garantizar que el listado muestre datos, fechas y ordenación reales del servidor.

---

## 4. Un único formulario para crear y editar

* Usa **un solo `<form>`** por entidad tanto para dar de alta como para editar un registro existente.
* Mantén una variable de estado (por ejemplo `editingId = null`):
  * Cuando `editingId === null` (modo crear): el envío ejecuta `POST /api/<recursos>` y el botón principal muestra algo como `"Crear"`.
  * Cuando `editingId !== null` (modo editar): al pulsar **Editar** en una fila, rellena todos los campos del formulario con sus datos actuales, cambia el título/botón a `"Guardar cambios"`, muestra un botón **"Cancelar edición"**, y al enviar ejecuta **`PUT /api/<recursos>/:id` con el registro completo** (nunca `PATCH`).
* **Función `resetForm()`:** Tras guardar con éxito o al pulsar cancelar, llama a una función `resetForm()` que vacíe el formulario, limpie los errores de campo, ponga `editingId = null` y restaure el título y el texto del botón principal (ocultando el botón de cancelar). También debe llamarse si se elimina el registro que se estaba editando (`editingId === idEliminado`).
* **Bloqueo del botón al guardar:** Mientras dure la petición de guardado (`POST`/`PUT`), desactiva el botón de envío (`disabled = true`) y vuelve a activarlo en un bloque `finally` para evitar envíos duplicados.
* **Etiquetas obligatorias:** Cada `<input>`, `<select>` o `<textarea>` debe tener un `<label for="id-del-campo">` con `for` coincidiendo exactamente con el `id` del control.

---

## 5. Validación en formulario y errores `details` de la API

* **Antes de llamar a `api.js`:** Valida los campos en el cliente con funciones propias (obligatorios, formato de email, longitudes, valores permitidos en `<select>`). Si hay fallos, muéstralos junto a cada campo y no envíes la petición.
* **Errores devueltos por la API (`400`):** Según la skill `crear-endpoint-rest`, el backend responde con:
  ```json
  {
    "error": "Mensaje resumen del error",
    "details": [
      { "campo": "nombre_campo", "mensaje": "Motivo concreto del error" }
    ]
  }
  ```
* Cada campo del formulario tendrá debajo un elemento de error dedicado (por ejemplo `<small class="field-error" data-error-for="nombre_campo"></small>`).
* Al recibir un error con `details`:
  1. Limpia todos los errores previos del formulario.
  2. Recorre `details` y muestra cada `mensaje` junto al campo correspondiente (`campo`), usando `textContent`.
  3. Muestra además el mensaje general `error` en la zona de alertas si hay errores sin campo asociado o para resumir el fallo.

---

## 6. Confirmación antes de eliminar

* Al pulsar **Eliminar**, **nunca borres directamente**.
* Abre el diálogo de confirmación común definido en `components.js` (por ejemplo, un `<dialog>` accesible) indicando **qué registro concreto se va a borrar** (su nombre, código o título, nunca solo "este registro").
* Solo tras confirmar el usuario en dicho diálogo se invoca el método `DELETE` en `api.js`.

---

## 7. Mensajes de éxito y error visibles (incluidos los `409`)

* Toda acción de creación, actualización o borrado debe mostrar un mensaje visible en la zona de notificaciones común de `components.js`:
  * **Éxito:** Confirmación clara tras completar `POST`, `PUT` o `DELETE` (p. ej. `"Registro creado correctamente"`).
  * **Error:** Muestra el mensaje recibido del servidor (`err.message`, procedente de `error` en el JSON de la API) para códigos `400`, `404`, `409`, `500` o fallos de red.
* **Especial atención al `409 Conflict`:** Cuando el backend rechace un duplicado (`email` o `codigo` repetidos) o un borrado por integridad referencial (usuario o equipo con incidencias asociadas), la UI **debe mostrar visiblemente el texto exacto del `409`** devuelto por la API para que el usuario entienda por qué no se pudo completar la operación.

---

## 8. Reutilización: `api.js` y `components.js`

* **`public/js/api.js`:** Es el **único archivo** que puede llamar a `fetch()`. Centraliza:
  * La cabecera `Content-Type: application/json` cuando hay cuerpo.
  * El control de `res.status === 204` (devolver `null` sin intentar hacer `res.json()`).
  * El parseo de respuestas de error lanzando un objeto `Error` enriquecido con `status`, `message` (`data.error`) y `details` (`data.details || []`).
* **`public/js/components.js`:** Centraliza todos los elementos reutilizables entre pestañas:
  * Banner/toast de alertas de éxito y error.
  * Diálogo de confirmación de borrado.
  * Limpieza y pintado de errores por campo a partir de `details`.
  * Badges visuales (estados, prioridades), estado de carga/vacío y formateo de fechas.

---

## 9. Fechas: UTC en base de datos, hora local en la interfaz

* SQLite (`datetime('now')`) almacena las fechas (`creado_en`, `actualizado_en`) en **UTC**, normalmente con formato `'YYYY-MM-DD HH:MM:SS'` (sin zona horaria explícita).
* Si se pasa `'YYYY-MM-DD HH:MM:SS'` directamente a `new Date()`, JavaScript lo interpretará erróneamente como hora local.
* Por ello, el helper de fechas en `components.js` debe **normalizar primero la cadena como UTC** (reemplazando el espacio por `T` y añadiendo `Z` si no incluye zona horaria) y después formatearla en **hora local del navegador** con `Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short' })` (o `toLocaleString`).

---

## 10. Prohibiciones

* **Prohibido usar frameworks o librerías UI externas:** Nada de React, Vue, Angular, Svelte, jQuery ni similares. Solo HTML5, CSS3 y JS nativo con ES Modules.
* **Prohibido insertar datos del usuario o de la API con `innerHTML`:** Para evitar vulnerabilidades XSS, todo texto dinámico (nombres, descripciones, mensajes de error, etc.) debe insertarse con **`textContent`** (creando los nodos con `document.createElement` o clonando `<template>`).
* **Prohibido usar `alert()`** (ni `confirm()` o `prompt()` nativos del navegador): todas las notificaciones y confirmaciones deben renderizarse en la propia interfaz mediante `components.js`.
* **Prohibido llamar a `fetch()` fuera de `public/js/api.js`.**

---

## 11. Ejemplo corto con una entidad genérica (`productos`)

Ejemplo ilustrativo para una pestaña genérica de `productos` (`codigo`, `nombre`, `creado_en`) mostrando carga segura con `textContent`, formulario único con `PUT`, mapeo de `details`, confirmación antes de borrar y fecha local:

```js
// En public/js/productos.js (ejemplo ilustrativo)
import { api } from './api.js';
import { showAlert, confirmDelete, setFieldErrors, formatUtcToLocal } from './components.js';

let editingId = null;

function validateProducto(payload) {
  const details = [];
  if (!payload.codigo.trim()) details.push({ campo: 'codigo', mensaje: 'El código es obligatorio' });
  if (!payload.nombre.trim()) details.push({ campo: 'nombre', mensaje: 'El nombre es obligatorio' });
  return details;
}

function resetForm(ui) {
  ui.form.reset();
  setFieldErrors(ui.form, []);
  editingId = null;
  ui.titleEl.textContent = 'Nuevo producto';
  ui.submitBtn.textContent = 'Crear';
  ui.cancelBtn.hidden = true;
}

async function loadProductos(ui) {
  const productos = await api.getProductos();
  renderRows(productos, ui);
}

function renderRows(productos, ui) {
  ui.tbody.replaceChildren();
  for (const item of productos) {
    const tr = document.createElement('tr');
    const tdCodigo = document.createElement('td');
    tdCodigo.textContent = item.codigo;

    const tdNombre = document.createElement('td');
    tdNombre.textContent = item.nombre;

    const tdFecha = document.createElement('td');
    tdFecha.textContent = formatUtcToLocal(item.creado_en);

    const tdAcciones = document.createElement('td');
    const btnEdit = document.createElement('button');
    btnEdit.type = 'button';
    btnEdit.textContent = 'Editar';
    btnEdit.addEventListener('click', () => loadIntoForm(item, ui));

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.textContent = 'Eliminar';
    btnDel.addEventListener('click', async () => {
      const ok = await confirmDelete(`el producto "${item.codigo} - ${item.nombre}"`);
      if (!ok) return;
      try {
        await api.deleteProducto(item.id);
        if (editingId === item.id) resetForm(ui);
        await loadProductos(ui);
        showAlert('success', 'Producto eliminado correctamente');
      } catch (err) {
        showAlert('error', err.message); // Muestra también errores 409
      }
    });

    tdAcciones.append(btnEdit, btnDel);
    tr.append(tdCodigo, tdNombre, tdFecha, tdAcciones);
    ui.tbody.appendChild(tr);
  }
}

async function handleSubmit(payload, ui) {
  setFieldErrors(ui.form, []);
  const clientErrors = validateProducto(payload);
  if (clientErrors.length > 0) {
    setFieldErrors(ui.form, clientErrors);
    return;
  }

  ui.submitBtn.disabled = true;
  try {
    if (editingId === null) {
      await api.createProducto(payload);
      showAlert('success', 'Producto creado correctamente');
    } else {
      await api.updateProducto(editingId, payload); // PUT completo
      showAlert('success', 'Producto actualizado correctamente');
    }
    resetForm(ui);
    await loadProductos(ui);
  } catch (err) {
    if (err.details?.length) setFieldErrors(ui.form, err.details);
    showAlert('error', err.message);
  } finally {
    ui.submitBtn.disabled = false;
  }
}
```

### Lista de comprobación final

* [ ] Pasos seguidos en orden: `index.html` → `api.js` → `components.js` → módulo de entidad → `main.js` → `styles.css`.
* [ ] Tabla con acciones **Editar** y **Eliminar**, estado de carga y mensaje de lista vacía.
* [ ] Tras crear, editar o eliminar, se recarga la tabla desde la API.
* [ ] Un único formulario para crear y editar (`PUT` completo al editar), con `<label for="...">` en cada campo.
* [ ] Existe `resetForm()` que vacía el formulario, limpia errores, pone `editingId = null` y restaura título y botón al guardar, cancelar o eliminar el registro en edición.
* [ ] El botón de envío se desactiva mientras se guarda (reactivándose en `finally`) para evitar envíos duplicados.
* [ ] Validación en cliente antes de enviar y pintado junto a cada campo de los errores `details` devueltos por la API.
* [ ] Confirmación mediante componente propio antes de eliminar, indicando exactamente qué registro se va a borrar.
* [ ] Alertas visibles de éxito y error, mostrando íntegramente los mensajes de errores `409`.
* [ ] `fetch()` usado únicamente en `public/js/api.js` y utilidades compartidas en `public/js/components.js`.
* [ ] Fechas guardadas en UTC mostradas correctamente en hora local.
* [ ] Sin frameworks, sin `innerHTML` con datos de usuario/API (solo `textContent`) y sin `alert()`/`confirm()` nativos.
