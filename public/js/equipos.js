import { api } from './api.js';
import {
  clearAlert,
  clearFieldErrors,
  confirmDelete,
  formatUtcToLocal,
  setFieldErrors,
  showAlert,
  TIPO_EQUIPO_LABELS,
  updateListState
} from './components.js';

const TIPOS_PERMITIDOS = Object.keys(TIPO_EQUIPO_LABELS);

let editingId = null;
let ui = null;
let onChangeCallback = null;

function validateEquipoForm(payload) {
  const details = [];

  if (!payload.codigo) {
    details.push({ campo: 'codigo', mensaje: 'El código es obligatorio' });
  } else if (payload.codigo.length > 50) {
    details.push({ campo: 'codigo', mensaje: 'El código no puede superar los 50 caracteres' });
  }

  if (!payload.nombre) {
    details.push({ campo: 'nombre', mensaje: 'El nombre es obligatorio' });
  } else if (payload.nombre.length > 120) {
    details.push({ campo: 'nombre', mensaje: 'El nombre no puede superar los 120 caracteres' });
  }

  if (!TIPOS_PERMITIDOS.includes(payload.tipo)) {
    details.push({
      campo: 'tipo',
      mensaje: `El tipo debe ser uno de: ${TIPOS_PERMITIDOS.join(', ')}`
    });
  }

  if (!payload.ubicacion) {
    details.push({ campo: 'ubicacion', mensaje: 'La ubicación es obligatoria' });
  } else if (payload.ubicacion.length > 120) {
    details.push({
      campo: 'ubicacion',
      mensaje: 'La ubicación no puede superar los 120 caracteres'
    });
  }

  return details;
}

function resetForm() {
  ui.form.reset();
  clearFieldErrors(ui.form);
  editingId = null;
  ui.formTitle.textContent = 'Nuevo equipo';
  ui.submitBtn.textContent = 'Crear equipo';
  ui.cancelBtn.hidden = true;
}

function loadIntoForm(equipo) {
  clearFieldErrors(ui.form);
  editingId = equipo.id;
  ui.codigoInput.value = equipo.codigo;
  ui.nombreInput.value = equipo.nombre;
  ui.tipoSelect.value = equipo.tipo;
  ui.ubicacionInput.value = equipo.ubicacion;
  ui.formTitle.textContent = `Editar equipo: ${equipo.codigo}`;
  ui.submitBtn.textContent = 'Guardar cambios';
  ui.cancelBtn.hidden = false;
  ui.codigoInput.focus();
}

function renderRows(equipos) {
  ui.tbody.replaceChildren();

  for (const equipo of equipos) {
    const tr = document.createElement('tr');

    const tdCodigo = document.createElement('td');
    tdCodigo.className = 'cell-main';
    tdCodigo.textContent = equipo.codigo;

    const tdNombre = document.createElement('td');
    tdNombre.textContent = equipo.nombre;

    const tdTipo = document.createElement('td');
    tdTipo.textContent = TIPO_EQUIPO_LABELS[equipo.tipo] || equipo.tipo;

    const tdUbicacion = document.createElement('td');
    tdUbicacion.textContent = equipo.ubicacion;

    const tdFecha = document.createElement('td');
    tdFecha.textContent = formatUtcToLocal(equipo.creado_en);

    const tdAcciones = document.createElement('td');
    tdAcciones.className = 'actions-col';
    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'row-actions';

    const btnEdit = document.createElement('button');
    btnEdit.type = 'button';
    btnEdit.className = 'btn btn-secondary btn-sm';
    btnEdit.textContent = 'Editar';
    btnEdit.addEventListener('click', () => loadIntoForm(equipo));

    const btnDelete = document.createElement('button');
    btnDelete.type = 'button';
    btnDelete.className = 'btn btn-danger btn-sm';
    btnDelete.textContent = 'Eliminar';
    btnDelete.addEventListener('click', () => handleDelete(equipo));

    actionsWrap.append(btnEdit, btnDelete);
    tdAcciones.appendChild(actionsWrap);

    tr.append(tdCodigo, tdNombre, tdTipo, tdUbicacion, tdFecha, tdAcciones);
    ui.tbody.appendChild(tr);
  }
}

async function handleDelete(equipo) {
  const confirmed = await confirmDelete(`el equipo "${equipo.codigo} - ${equipo.nombre}"`);
  if (!confirmed) return;

  clearAlert();
  try {
    await api.deleteEquipo(equipo.id);
    if (editingId === equipo.id) {
      resetForm();
    }
    await loadEquipos();
    if (onChangeCallback) await onChangeCallback();
    showAlert('success', `Equipo "${equipo.codigo}" eliminado correctamente`);
  } catch (err) {
    showAlert('error', err.message);
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  clearAlert();
  clearFieldErrors(ui.form);

  const payload = {
    codigo: ui.codigoInput.value.trim(),
    nombre: ui.nombreInput.value.trim(),
    tipo: ui.tipoSelect.value.trim(),
    ubicacion: ui.ubicacionInput.value.trim()
  };

  const clientErrors = validateEquipoForm(payload);
  if (clientErrors.length > 0) {
    setFieldErrors(ui.form, clientErrors);
    return;
  }

  ui.submitBtn.disabled = true;
  try {
    if (editingId === null) {
      await api.createEquipo(payload);
      showAlert('success', 'Equipo creado correctamente');
    } else {
      await api.updateEquipo(editingId, payload);
      showAlert('success', 'Equipo actualizado correctamente');
    }
    resetForm();
    await loadEquipos();
    if (onChangeCallback) await onChangeCallback();
  } catch (err) {
    if (err.details?.length) {
      setFieldErrors(ui.form, err.details);
    }
    showAlert('error', err.message);
  } finally {
    ui.submitBtn.disabled = false;
  }
}

export async function loadEquipos() {
  updateListState({
    loadingEl: ui.loadingEl,
    emptyEl: ui.emptyEl,
    tableWrapperEl: ui.tableWrapperEl,
    isLoading: true,
    count: 0
  });

  try {
    const equipos = await api.getEquipos();
    renderRows(equipos);
    ui.countBadge.textContent = `${equipos.length} ${equipos.length === 1 ? 'registro' : 'registros'}`;
    updateListState({
      loadingEl: ui.loadingEl,
      emptyEl: ui.emptyEl,
      tableWrapperEl: ui.tableWrapperEl,
      isLoading: false,
      count: equipos.length
    });
  } catch (err) {
    updateListState({
      loadingEl: ui.loadingEl,
      emptyEl: ui.emptyEl,
      tableWrapperEl: ui.tableWrapperEl,
      isLoading: false,
      count: 0
    });
    showAlert('error', err.message);
  }
}

export function initEquipos({ onChange } = {}) {
  onChangeCallback = onChange || null;
  ui = {
    form: document.getElementById('equipo-form'),
    formTitle: document.getElementById('equipo-form-title'),
    codigoInput: document.getElementById('equipo-codigo'),
    nombreInput: document.getElementById('equipo-nombre'),
    tipoSelect: document.getElementById('equipo-tipo'),
    ubicacionInput: document.getElementById('equipo-ubicacion'),
    submitBtn: document.getElementById('equipo-submit-btn'),
    cancelBtn: document.getElementById('equipo-cancel-btn'),
    tbody: document.getElementById('equipos-tbody'),
    loadingEl: document.getElementById('equipos-loading'),
    emptyEl: document.getElementById('equipos-empty'),
    tableWrapperEl: document.getElementById('equipos-table-wrapper'),
    countBadge: document.getElementById('equipos-count')
  };

  ui.form.addEventListener('submit', handleSubmit);
  ui.cancelBtn.addEventListener('click', () => {
    clearAlert();
    resetForm();
  });
}
