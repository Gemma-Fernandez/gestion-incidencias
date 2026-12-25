import { api } from './api.js';
import {
  clearAlert,
  clearFieldErrors,
  confirmDelete,
  formatUtcToLocal,
  setFieldErrors,
  showAlert,
  updateListState
} from './components.js';

let editingId = null;
let ui = null;
let onChangeCallback = null;

function validateUsuarioForm(payload) {
  const details = [];

  if (!payload.nombre) {
    details.push({ campo: 'nombre', mensaje: 'El nombre es obligatorio' });
  } else if (payload.nombre.length > 120) {
    details.push({ campo: 'nombre', mensaje: 'El nombre no puede superar los 120 caracteres' });
  }

  if (!payload.email) {
    details.push({ campo: 'email', mensaje: 'El email es obligatorio' });
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    details.push({ campo: 'email', mensaje: 'El formato del email no es válido' });
  }

  if (!payload.departamento) {
    details.push({ campo: 'departamento', mensaje: 'El departamento es obligatorio' });
  } else if (payload.departamento.length > 100) {
    details.push({
      campo: 'departamento',
      mensaje: 'El departamento no puede superar los 100 caracteres'
    });
  }

  return details;
}

function resetForm() {
  ui.form.reset();
  clearFieldErrors(ui.form);
  editingId = null;
  ui.formTitle.textContent = 'Nuevo usuario';
  ui.submitBtn.textContent = 'Crear usuario';
  ui.cancelBtn.hidden = true;
}

function loadIntoForm(usuario) {
  clearFieldErrors(ui.form);
  editingId = usuario.id;
  ui.nombreInput.value = usuario.nombre;
  ui.emailInput.value = usuario.email;
  ui.departamentoInput.value = usuario.departamento;
  ui.formTitle.textContent = `Editar usuario: ${usuario.nombre}`;
  ui.submitBtn.textContent = 'Guardar cambios';
  ui.cancelBtn.hidden = false;
  ui.nombreInput.focus();
}

function renderRows(usuarios) {
  ui.tbody.replaceChildren();

  for (const usuario of usuarios) {
    const tr = document.createElement('tr');

    const tdNombre = document.createElement('td');
    tdNombre.textContent = usuario.nombre;

    const tdEmail = document.createElement('td');
    tdEmail.textContent = usuario.email;

    const tdDepto = document.createElement('td');
    tdDepto.textContent = usuario.departamento;

    const tdFecha = document.createElement('td');
    tdFecha.textContent = formatUtcToLocal(usuario.creado_en);

    const tdAcciones = document.createElement('td');
    tdAcciones.className = 'actions-col';
    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'row-actions';

    const btnEdit = document.createElement('button');
    btnEdit.type = 'button';
    btnEdit.className = 'btn btn-secondary btn-sm';
    btnEdit.textContent = 'Editar';
    btnEdit.addEventListener('click', () => loadIntoForm(usuario));

    const btnDelete = document.createElement('button');
    btnDelete.type = 'button';
    btnDelete.className = 'btn btn-danger btn-sm';
    btnDelete.textContent = 'Eliminar';
    btnDelete.addEventListener('click', () => handleDelete(usuario));

    actionsWrap.append(btnEdit, btnDelete);
    tdAcciones.appendChild(actionsWrap);

    tr.append(tdNombre, tdEmail, tdDepto, tdFecha, tdAcciones);
    ui.tbody.appendChild(tr);
  }
}

async function handleDelete(usuario) {
  const confirmed = await confirmDelete(`al usuario "${usuario.nombre}" (${usuario.email})`);
  if (!confirmed) return;

  clearAlert();
  try {
    await api.deleteUsuario(usuario.id);
    if (editingId === usuario.id) {
      resetForm();
    }
    await loadUsuarios();
    if (onChangeCallback) await onChangeCallback();
    showAlert('success', `Usuario "${usuario.nombre}" eliminado correctamente`);
  } catch (err) {
    showAlert('error', err.message);
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  clearAlert();
  clearFieldErrors(ui.form);

  const payload = {
    nombre: ui.nombreInput.value.trim(),
    email: ui.emailInput.value.trim(),
    departamento: ui.departamentoInput.value.trim()
  };

  const clientErrors = validateUsuarioForm(payload);
  if (clientErrors.length > 0) {
    setFieldErrors(ui.form, clientErrors);
    return;
  }

  ui.submitBtn.disabled = true;
  try {
    if (editingId === null) {
      await api.createUsuario(payload);
      showAlert('success', 'Usuario creado correctamente');
    } else {
      await api.updateUsuario(editingId, payload);
      showAlert('success', 'Usuario actualizado correctamente');
    }
    resetForm();
    await loadUsuarios();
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

export async function loadUsuarios() {
  updateListState({
    loadingEl: ui.loadingEl,
    emptyEl: ui.emptyEl,
    tableWrapperEl: ui.tableWrapperEl,
    isLoading: true,
    count: 0
  });

  try {
    const usuarios = await api.getUsuarios();
    renderRows(usuarios);
    ui.countBadge.textContent = `${usuarios.length} ${usuarios.length === 1 ? 'registro' : 'registros'}`;
    updateListState({
      loadingEl: ui.loadingEl,
      emptyEl: ui.emptyEl,
      tableWrapperEl: ui.tableWrapperEl,
      isLoading: false,
      count: usuarios.length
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

export function initUsuarios({ onChange } = {}) {
  onChangeCallback = onChange || null;
  ui = {
    form: document.getElementById('usuario-form'),
    formTitle: document.getElementById('usuario-form-title'),
    nombreInput: document.getElementById('usuario-nombre'),
    emailInput: document.getElementById('usuario-email'),
    departamentoInput: document.getElementById('usuario-departamento'),
    submitBtn: document.getElementById('usuario-submit-btn'),
    cancelBtn: document.getElementById('usuario-cancel-btn'),
    tbody: document.getElementById('usuarios-tbody'),
    loadingEl: document.getElementById('usuarios-loading'),
    emptyEl: document.getElementById('usuarios-empty'),
    tableWrapperEl: document.getElementById('usuarios-table-wrapper'),
    countBadge: document.getElementById('usuarios-count')
  };

  ui.form.addEventListener('submit', handleSubmit);
  ui.cancelBtn.addEventListener('click', () => {
    clearAlert();
    resetForm();
  });
}
