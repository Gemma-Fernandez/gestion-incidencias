import { AppError } from './errorHandler.js';

/**
 * Crea un middleware Express que ejecuta validadores sobre params, query y body,
 * acumulando todos los errores encontrados antes de responder con 400.
 */
export function validate({ params, query, body } = {}) {
  return (req, _res, next) => {
    const details = [];

    if (params) {
      details.push(...params(req.params));
    }
    if (query) {
      details.push(...query(req.query));
    }
    if (body) {
      details.push(...body(req.body));
    }

    if (details.length > 0) {
      return next(new AppError(400, 'Datos de entrada inválidos', details));
    }

    return next();
  };
}
