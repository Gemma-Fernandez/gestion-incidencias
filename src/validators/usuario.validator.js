import {
  isPlainObject,
  validateEmail,
  validateIdParam,
  validateRequiredString
} from './common.validator.js';

export function validateUsuarioId(params) {
  return validateIdParam(params);
}

export function validateUsuarioBody(body) {
  if (!isPlainObject(body)) {
    return [{ campo: 'body', mensaje: 'El cuerpo de la petición debe ser un objeto JSON' }];
  }

  const details = [];

  const nombreError = validateRequiredString(body.nombre, 'nombre', 'nombre', 120);
  if (nombreError) details.push(nombreError);

  const emailError = validateEmail(body.email, 'email');
  if (emailError) details.push(emailError);

  const deptoError = validateRequiredString(
    body.departamento,
    'departamento',
    'departamento',
    100
  );
  if (deptoError) details.push(deptoError);

  return details;
}
