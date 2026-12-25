import { api } from './api.js';
import {
  clearAlert,
  clearFieldErrors,
  confirmDelete,
  createBadge,
  ESTADO_LABELS,
  formatUtcToLocal,
  populateSelect,
  PRIORIDAD_LABELS,
  setFieldErrors,
  showAlert,
  updateListState
} from './components.js';

const ESTADOS_PERMITIDOS = Object.keys(ESTADO_LABELS);
const PRIORIDADES_PERMITIDAS = Object.keys(PRIORIDAD_LABELS);

let editingId = null;
let ui = null;

function validateIncidenciaForm(payload) {
  const details = [];

  if (!payload.titulo) {
    details.push({ campo: 'titulo', mensaje: 'El título es obligatorio' });
  } else if (payload.titulo.length > 150) {
    details.push({ campo: 'titulo', mensaje: 'El título no puede superar los 150 caracteres' });
  }

  if (!payload.descripcion) {
    details.push({ campo: 'descripcion', mensaje: 'La descripción es obligatoria' });
  } else if (payload.descripcion.length > 2000) {
    details.push({
      campo: 'descripcion',
      mensaje: 'La descripción no puede superar los 2000 caracteres'
    });
  }

  if (!ESTADOS_PERMITIDOS.includes(payload.estado)) {
    details.push({ campo: 'estado', mensaje: 'Selecciona un estado válido' });
  }

  if (!PRIORIDADES_PERMITIDAS.includes(payload.prioridad)) {
    details.push({ campo: 'prioridad', mensaje: 'Selecciona una prioridad válida' });
  }

  if (!Number.isInteger(payload.usuario_id) || payload.usuario_id <= 0) {
    details.push({ campo: 'usuario_id', mensaje: 'Selecciona un usuario' });
  }

  if (!Number.isInteger(payload.equipo_id) || payload.equipo_id <= 0) {
    details.push({ campo: 'equipo_id', mensaje: 'Selecciona un equipo' });
  }

  return details;
}

function resetForm() {
  ui.form.reset();
  ui.estadoSelect.value = 'abierta';
  ui.prioridadSelect.value = 'media';
  clearFieldErrors(ui.form);
  editingId = null;
  ui.formTitle.textContent = 'Nueva incidencia';
  ui.submitBtn.textContent = 'Crear incidencia';
  ui.cancelBtn.hidden = true;
}

function loadIntoForm(incidencia) {
  clearFieldErrors(ui.form);
  editingId = incidencia.id;
  ui.tituloInput.value = incidencia.titulo;
  ui.descripcionInput.value = incidencia.descripcion;
  ui.estadoSelect.value = incidencia.estado;
  ui.prioridadSelect.value = incidencia.prioridad;
  ui.usuarioSelect.value = String(incidencia.usuario_id);
  ui.equipoSelect.value = String(incidencia.equipo_id);
  ui.formTitle.textContent = `Editar incidencia #${incidencia.id}`;
  ui.submitBtn.textContent = 'Guardar cambios';
  ui.cancelBtn.hidden = false;
  ui.tituloInput.focus();
}

function getActiveFilters() {
  return {
    estado: ui.filtroEstado.value,
    prioridad: ui.filtroPrioridad.value,
    usuario_id: ui.filtroUsuario.value,
    equipo_id: ui.filtroEquipo.value
  };
}

function renderRows(incidencias) {
  ui.tbody.replaceChildren();

  for (const inc of incidencias) {
    const tr = document.createElement('tr');

    const tdTitulo = document.createElement('td');
    const titleDiv = document.createElement('div');
    titleDiv.className = 'cell-main';
    titleDiv.textContent = inc.titulo;
    const descDiv = document.createElement('div');
    descDiv.className = 'cell-subtext';
    descDiv.textContent = inc.descripcion;
    tdTitulo.append(titleDiv, descDiv);

    const tdEstado = document.createElement('td');
    tdEstado.appendChild(
      createBadge(ESTADO_LABELS[inc.estado] || inc.estado, `badge-estado-${inc.estado}`)
    );

    const tdPrioridad = document.createElement('td');
    tdPrioridad.appendChild(
      createBadge(
        PRIORIDAD_LABELS[inc.prioridad] || inc.prioridad,
        `badge-prioridad-${inc.prioridad}`
      )
    );

    const tdUsuario = document.createElement('td');
    tdUsuario.textContent = inc.usuario_nombre;

    const tdEquipo = document.createElement('td');
    tdEquipo.textContent = inc.equipo_codigo;
    tdEquipo.title = inc.equipo_nombre;

    const tdFecha = document.createElement('td');
    tdFecha.textContent = formatUtcToLocal(inc.actualizado_en);

    const tdAcciones = document.createElement('td');
    tdAcciones.className = 'actions-col';
    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'row-actions';

    const btnEdit = document.createElement('button');
    btnEdit.type = 'button';
    btnEdit.className = 'btn btn-secondary btn-sm';
    btnEdit.textContent = 'Editar';
    btnEdit.addEventListener('click', () => loadIntoForm(inc));

    const btnDelete = document.createElement('button');
    btnDelete.type = 'button';
    btnDelete.className = 'btn btn-danger btn-sm';
    btnDelete.textContent = 'Eliminar';
    btnDelete.addEventListener('click', () => handleDelete(inc));

    actionsWrap.append(btnEdit, btnDelete);
    tdAcciones.appendChild(actionsWrap);

    tr.append(tdTitulo, tdEstado, tdPrioridad, tdUsuario, tdEquipo, tdFecha, tdAcciones);
    ui.tbody.appendChild(tr);
  }
}

async function handleDelete(incidencia) {
  const confirmed = await confirmDelete(`la incidencia "${incidencia.titulo}"`);
  if (!confirmed) return;

  clearAlert();
  try {
    await api.deleteIncidencia(incidencia.id);
    if (editingId === incidencia.id) {
      resetForm();
    }
    await loadIncidencias();
    showAlert('success', 'Incidencia eliminada correctamente');
  } catch (err) {
    showAlert('error', err.message);
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  clearAlert();
  clearFieldErrors(ui.form);

  const payload = {
    titulo: ui.tituloInput.value.trim(),
    descripcion: ui.descripcionInput.value.trim(),
    estado: ui.estadoSelect.value,
    prioridad: ui.prioridadSelect.value,
    usuario_id: Number(ui.usuarioSelect.value),
    equipo_id: Number(ui.equipoSelect.value)
  };

  const clientErrors = validateIncidenciaForm(payload);
  if (clientErrors.length > 0) {
    setFieldErrors(ui.form, clientErrors);
    return;
  }

  ui.submitBtn.disabled = true;
  try {
    if (editingId === null) {
      await api.createIncidencia(payload);
      showAlert('success', 'Incidencia creada correctamente');
    } else {
      await api.updateIncidencia(editingId, payload);
      showAlert('success', 'Incidencia actualizada correctamente');
    }
    resetForm();
    await loadIncidencias();
  } catch (err) {
    if (err.details?.length) {
      setFieldErrors(ui.form, err.details);
    }
    showAlert('error', err.message);
  } finally {
    ui.submitBtn.disabled = false;
  }
}

export async function refreshIncidenciaCatalogs() {
  try {
    const [usuarios, equipos] = await Promise.all([api.getUsuarios(), api.getEquipos()]);

    populateSelect(ui.usuarioSelect, usuarios, {
      emptyLabel: 'Selecciona un usuario...',
      getValue: (u) => u.id,
      getLabel: (u) => `${u.nombre} (${u.departamento})`
    });

    populateSelect(ui.equipoSelect, equipos, {
      emptyLabel: 'Selecciona un equipo...',
      getValue: (e) => e.id,
      getLabel: (e) => `${e.codigo} — ${e.nombre}`
    });

    populateSelect(ui.filtroUsuario, usuarios, {
      emptyLabel: 'Todos',
      getValue: (u) => u.id,
      getLabel: (u) => u.nombre
    });

    populateSelect(ui.filtroEquipo, equipos, {
      emptyLabel: 'Todos',
      getValue: (e) => e.id,
      getLabel: (e) => `${e.codigo} — ${e.nombre}`
    });
  } catch (err) {
    showAlert('error', err.message);
  }
}

export async function loadIncidencias() {
  updateListState({
    loadingEl: ui.loadingEl,
    emptyEl: ui.emptyEl,
    tableWrapperEl: ui.tableWrapperEl,
    isLoading: true,
    count: 0
  });

  try {
    const incidencias = await api.getIncidencias(getActiveFilters());
    renderRows(incidencias);
    ui.countBadge.textContent = `${incidencias.length} ${incidencias.length === 1 ? 'registro' : 'registros'}`;
    updateListState({
      loadingEl: ui.loadingEl,
      emptyEl: ui.emptyEl,
      tableWrapperEl: ui.tableWrapperEl,
      isLoading: false,
      count: incidencias.length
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

export function initIncidencias() {
  ui = {
    form: document.getElementById('incidencia-form'),
    formTitle: document.getElementById('incidencia-form-title'),
    tituloInput: document.getElementById('incidencia-titulo'),
    descripcionInput: document.getElementById('incidencia-descripcion'),
    estadoSelect: document.getElementById('incidencia-estado'),
    prioridadSelect: document.getElementById('incidencia-prioridad'),
    usuarioSelect: document.getElementById('incidencia-usuario'),
    equipoSelect: document.getElementById('incidencia-equipo'),
    submitBtn: document.getElementById('incidencia-submit-btn'),
    cancelBtn: document.getElementById('incidencia-cancel-btn'),
    filtroEstado: document.getElementById('filtro-estado'),
    filtroPrioridad: document.getElementById('filtro-prioridad'),
    filtroUsuario: document.getElementById('filtro-usuario'),
    filtroEquipo: document.getElementById('filtro-equipo'),
    filtroLimpiarBtn: document.getElementById('filtro-limpiar-btn'),
    tbody: document.getElementById('incidencias-tbody'),
    loadingEl: document.getElementById('incidencias-loading'),
    emptyEl: document.getElementById('incidencias-empty'),
    tableWrapperEl: document.getElementById('incidencias-table-wrapper'),
    countBadge: document.getElementById('incidencias-count')
  };

  ui.form.addEventListener('submit', handleSubmit);
  ui.cancelBtn.addEventListener('click', () => {
    clearAlert();
    resetForm();
  });

  for (const filterSelect of [
    ui.filtroEstado,
    ui.filtroPrioridad,
    ui.filtroUsuario,
    ui.filtroEquipo
  ]) {
    filterSelect.addEventListener('change', () => {
      clearAlert();
      loadIncidencias();
    });
  }

  ui.filtroLimpiarBtn.addEventListener('click', () => {
    clearAlert();
    ui.filtroEstado.value = '';
    ui.filtroPrioridad.value = '';
    ui.filtroUsuario.value = '';
    ui.filtroEquipo.value = '';
    loadIncidencias();
  });

  resetForm();
}
