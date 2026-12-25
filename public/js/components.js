const alertBox = document.getElementById('app-alert');
const alertMessage = document.getElementById('app-alert-message');
const alertCloseBtn = document.getElementById('app-alert-close');

const confirmDialog = document.getElementById('confirm-dialog');
const confirmMessageEl = document.getElementById('confirm-dialog-message');
const confirmAcceptBtn = document.getElementById('confirm-accept-btn');
const confirmCancelBtn = document.getElementById('confirm-cancel-btn');

const dateFormatter = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'short',
  timeStyle: 'short'
});

export const ESTADO_LABELS = {
  abierta: 'Abierta',
  en_proceso: 'En proceso',
  resuelta: 'Resuelta',
  cerrada: 'Cerrada'
};

export const PRIORIDAD_LABELS = {
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta',
  critica: 'Crítica'
};

export const TIPO_EQUIPO_LABELS = {
  sobremesa: 'Sobremesa',
  portatil: 'Portátil',
  impresora: 'Impresora',
  red: 'Red',
  otro: 'Otro'
};

if (alertCloseBtn) {
  alertCloseBtn.addEventListener('click', clearAlert);
}

/**
 * Muestra un aviso visible de éxito o error sin usar alert() ni innerHTML.
 */
export function showAlert(type, message) {
  alertBox.className = `alert ${type === 'success' ? 'alert-success' : 'alert-error'}`;
  alertMessage.textContent = message;
  alertBox.hidden = false;
}

export function clearAlert() {
  alertBox.hidden = true;
  alertMessage.textContent = '';
}

/**
 * Limpia todos los mensajes de error de un formulario.
 */
export function clearFieldErrors(form) {
  for (const errorEl of form.querySelectorAll('[data-error-for]')) {
    errorEl.textContent = '';
  }
  for (const inputEl of form.querySelectorAll('.input-error')) {
    inputEl.classList.remove('input-error');
    inputEl.removeAttribute('aria-invalid');
  }
}

/**
 * Pinta junto a cada campo los errores [{ campo, mensaje }] de validación o de la API.
 */
export function setFieldErrors(form, details = []) {
  clearFieldErrors(form);
  for (const detail of details) {
    const errorEl = form.querySelector(`[data-error-for="${detail.campo}"]`);
    if (errorEl) {
      errorEl.textContent = detail.mensaje;
    }
    const inputEl = form.querySelector(`[name="${detail.campo}"]`);
    if (inputEl) {
      inputEl.classList.add('input-error');
      inputEl.setAttribute('aria-invalid', 'true');
    }
  }
}

/**
 * Pide confirmación en un <dialog> propio indicando qué registro se va a borrar.
 */
export function confirmDelete(registroDescripcion) {
  return new Promise((resolve) => {
    confirmMessageEl.textContent = `¿Seguro que quieres eliminar ${registroDescripcion}? Esta acción no se puede deshacer.`;

    function cleanup(result) {
      confirmAcceptBtn.removeEventListener('click', onAccept);
      confirmCancelBtn.removeEventListener('click', onCancel);
      confirmDialog.removeEventListener('cancel', onDialogCancel);
      if (confirmDialog.open) {
        confirmDialog.close();
      }
      resolve(result);
    }

    function onAccept() {
      cleanup(true);
    }

    function onCancel() {
      cleanup(false);
    }

    function onDialogCancel(event) {
      event.preventDefault();
      cleanup(false);
    }

    confirmAcceptBtn.addEventListener('click', onAccept);
    confirmCancelBtn.addEventListener('click', onCancel);
    confirmDialog.addEventListener('cancel', onDialogCancel);
    confirmDialog.showModal();
  });
}

/**
 * Normaliza fechas UTC de SQLite ('YYYY-MM-DD HH:MM:SS') y las muestra en hora local.
 */
export function formatUtcToLocal(utcString) {
  if (!utcString) return '';
  const hasTimezone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(utcString);
  const normalized = hasTimezone
    ? utcString
    : `${utcString.replace(' ', 'T')}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return utcString;
  return dateFormatter.format(date);
}

/**
 * Gestiona la visibilidad de los estados de carga, lista vacía y tabla.
 */
export function updateListState({ loadingEl, emptyEl, tableWrapperEl, isLoading, count }) {
  loadingEl.hidden = !isLoading;
  emptyEl.hidden = isLoading || count > 0;
  tableWrapperEl.hidden = isLoading || count === 0;
}

/**
 * Crea una etiqueta visual segura con textContent.
 */
export function createBadge(text, variantClass) {
  const span = document.createElement('span');
  span.className = `badge ${variantClass}`;
  span.textContent = text;
  return span;
}

/**
 * Rellena un <select> preservando su selección actual si sigue existiendo.
 */
export function populateSelect(selectEl, items, { emptyLabel, getValue, getLabel }) {
  const previousValue = selectEl.value;
  selectEl.replaceChildren();

  const defaultOption = document.createElement('option');
  defaultOption.value = '';
  defaultOption.textContent = emptyLabel;
  selectEl.appendChild(defaultOption);

  for (const item of items) {
    const option = document.createElement('option');
    option.value = String(getValue(item));
    option.textContent = getLabel(item);
    selectEl.appendChild(option);
  }

  if (
    previousValue &&
    Array.from(selectEl.options).some((opt) => opt.value === previousValue)
  ) {
    selectEl.value = previousValue;
  } else {
    selectEl.value = '';
  }
}
