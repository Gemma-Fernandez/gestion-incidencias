/**
 * Comprueba si un valor es un objeto JSON plano (no nulo y no array).
 */
export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Parsea un entero positivo (> 0) desde número o cadena de dígitos.
 * Devuelve el entero o null si no es válido.
 */
export function parsePositiveInt(value) {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value > 0 ? value : null;
  }
  if (typeof value === 'string' && /^[1-9]\d*$/.test(value.trim())) {
    const parsed = Number(value.trim());
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

/**
 * Valida el parámetro de ruta :id.
 */
export function validateIdParam(params) {
  const details = [];
  const parsed = parsePositiveInt(params?.id);
  if (parsed === null) {
    details.push({
      campo: 'id',
      mensaje: 'El parámetro id debe ser un número entero positivo'
    });
  }
  return details;
}

/**
 * Valida una cadena de texto obligatoria y no vacía.
 */
export function validateRequiredString(value, campo, label, maxLength = 255) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { campo, mensaje: `El campo ${label} es obligatorio` };
  }
  if (value.trim().length > maxLength) {
    return {
      campo,
      mensaje: `El campo ${label} no puede superar los ${maxLength} caracteres`
    };
  }
  return null;
}

/**
 * Valida un correo electrónico obligatorio con formato básico válido.
 */
export function validateEmail(value, campo = 'email') {
  const requiredError = validateRequiredString(value, campo, 'email', 150);
  if (requiredError) return requiredError;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(value.trim())) {
    return { campo, mensaje: 'El formato del email no es válido' };
  }
  return null;
}

/**
 * Valida que un valor pertenezca a una lista cerrada de opciones.
 */
export function validateEnum(value, campo, allowedValues, label) {
  if (typeof value !== 'string' || !allowedValues.includes(value.trim())) {
    return {
      campo,
      mensaje: `El campo ${label} debe ser uno de: ${allowedValues.join(', ')}`
    };
  }
  return null;
}
