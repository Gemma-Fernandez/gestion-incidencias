import {
  isPlainObject,
  validateEnum,
  validateIdParam,
  validateRequiredString
} from './common.validator.js';

export const TIPOS_EQUIPO = ['sobremesa', 'portatil', 'impresora', 'red', 'otro'];

export function validateEquipoId(params) {
  return validateIdParam(params);
}

export function validateEquipoBody(body) {
  if (!isPlainObject(body)) {
    return [{ campo: 'body', mensaje: 'El cuerpo de la petición debe ser un objeto JSON' }];
  }

  const details = [];

  const codigoError = validateRequiredString(body.codigo, 'codigo', 'código', 50);
  if (codigoError) details.push(codigoError);

  const nombreError = validateRequiredString(body.nombre, 'nombre', 'nombre', 120);
  if (nombreError) details.push(nombreError);

  const tipoError = validateEnum(body.tipo, 'tipo', TIPOS_EQUIPO, 'tipo');
  if (tipoError) details.push(tipoError);

  const ubicacionError = validateRequiredString(
    body.ubicacion,
    'ubicacion',
    'ubicación',
    120
  );
  if (ubicacionError) details.push(ubicacionError);

  return details;
}
