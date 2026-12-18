/**
 * Error operacional HTTP con código de estado y detalle por campo opcional.
 */
export class AppError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.details = details;
  }
}

/**
 * Middleware global de gestión de errores de la API.
 */
export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: err.message,
      details: err.details
    });
  }

  if (
    err?.type === 'entity.parse.failed' ||
    (err instanceof SyntaxError && err.status === 400 && 'body' in err)
  ) {
    return res.status(400).json({
      error: 'El cuerpo de la petición no contiene un JSON válido',
      details: [{ campo: 'body', mensaje: 'JSON malformado' }]
    });
  }

  if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({
      error: 'Ya existe un registro con ese valor único',
      details: []
    });
  }

  if (err?.code === 'SQLITE_CONSTRAINT_TRIGGER') {
    return res.status(409).json({
      error: 'No se puede eliminar el registro porque tiene registros asociados',
      details: []
    });
  }

  if (err?.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    return res.status(400).json({
      error: 'La referencia asociada no existe',
      details: []
    });
  }

  console.error('Error inesperado en el servidor:', err);
  return res.status(500).json({
    error: 'Error interno del servidor',
    details: []
  });
}
