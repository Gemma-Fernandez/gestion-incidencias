import {
  isPlainObject,
  parsePositiveInt,
  validateEnum,
  validateIdParam,
  validateRequiredString
} from './common.validator.js';

export const ESTADOS_INCIDENCIA = ['abierta', 'en_proceso', 'resuelta', 'cerrada'];
export const PRIORIDADES_INCIDENCIA = ['baja', 'media', 'alta', 'critica'];

export function validateIncidenciaId(params) {
  return validateIdParam(params);
}

export function validateIncidenciaQuery(query) {
  const details = [];

  if (query.estado !== undefined) {
    const err = validateEnum(query.estado, 'estado', ESTADOS_INCIDENCIA, 'estado');
    if (err) details.push(err);
  }

  if (query.prioridad !== undefined) {
    const err = validateEnum(
      query.prioridad,
      'prioridad',
      PRIORIDADES_INCIDENCIA,
      'prioridad'
    );
    if (err) details.push(err);
  }

  if (query.usuario_id !== undefined && parsePositiveInt(query.usuario_id) === null) {
    details.push({
      campo: 'usuario_id',
      mensaje: 'El filtro usuario_id debe ser un número entero positivo'
    });
  }

  if (query.equipo_id !== undefined && parsePositiveInt(query.equipo_id) === null) {
    details.push({
      campo: 'equipo_id',
      mensaje: 'El filtro equipo_id debe ser un número entero positivo'
    });
  }

  return details;
}

function validateIncidenciaBody(body, { requireEstadoYPrioridad }) {
  if (!isPlainObject(body)) {
    return [{ campo: 'body', mensaje: 'El cuerpo de la petición debe ser un objeto JSON' }];
  }

  const details = [];

  const tituloError = validateRequiredString(body.titulo, 'titulo', 'título', 150);
  if (tituloError) details.push(tituloError);

  const descError = validateRequiredString(
    body.descripcion,
    'descripcion',
    'descripción',
    2000
  );
  if (descError) details.push(descError);

  if (requireEstadoYPrioridad || body.estado !== undefined) {
    const estadoError = validateEnum(
      body.estado,
      'estado',
      ESTADOS_INCIDENCIA,
      'estado'
    );
    if (estadoError) details.push(estadoError);
  }

  if (requireEstadoYPrioridad || body.prioridad !== undefined) {
    const prioridadError = validateEnum(
      body.prioridad,
      'prioridad',
      PRIORIDADES_INCIDENCIA,
      'prioridad'
    );
    if (prioridadError) details.push(prioridadError);
  }

  if (parsePositiveInt(body.usuario_id) === null) {
    details.push({
      campo: 'usuario_id',
      mensaje: 'El campo usuario_id debe ser un número entero positivo'
    });
  }

  if (parsePositiveInt(body.equipo_id) === null) {
    details.push({
      campo: 'equipo_id',
      mensaje: 'El campo equipo_id debe ser un número entero positivo'
    });
  }

  return details;
}

export function validateIncidenciaCreateBody(body) {
  return validateIncidenciaBody(body, { requireEstadoYPrioridad: false });
}

export function validateIncidenciaUpdateBody(body) {
  return validateIncidenciaBody(body, { requireEstadoYPrioridad: true });
}
