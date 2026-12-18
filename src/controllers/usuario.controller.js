import { AppError } from '../middlewares/errorHandler.js';
import * as usuarioRepo from '../repositories/usuario.repo.js';
import { parsePositiveInt } from '../validators/common.validator.js';

function normalizeUsuarioBody(body) {
  return {
    nombre: body.nombre.trim(),
    email: body.email.trim().toLowerCase(),
    departamento: body.departamento.trim()
  };
}

export function getAll(req, res, next) {
  try {
    const usuarios = usuarioRepo.findAll(req.app.locals.db);
    res.json(usuarios);
  } catch (err) {
    next(err);
  }
}

export function getById(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    const usuario = usuarioRepo.findById(req.app.locals.db, id);
    if (!usuario) {
      return next(new AppError(404, 'Usuario no encontrado'));
    }
    return res.json(usuario);
  } catch (err) {
    return next(err);
  }
}

export function create(req, res, next) {
  try {
    const db = req.app.locals.db;
    const payload = normalizeUsuarioBody(req.body);

    const existing = usuarioRepo.findByEmail(db, payload.email);
    if (existing) {
      return next(
        new AppError(409, 'Ya existe un usuario con ese email', [
          { campo: 'email', mensaje: 'El email ya está registrado' }
        ])
      );
    }

    const created = usuarioRepo.create(db, payload);
    return res.status(201).json(created);
  } catch (err) {
    return next(err);
  }
}

export function update(req, res, next) {
  try {
    const db = req.app.locals.db;
    const id = parsePositiveInt(req.params.id);

    const current = usuarioRepo.findById(db, id);
    if (!current) {
      return next(new AppError(404, 'Usuario no encontrado'));
    }

    const payload = normalizeUsuarioBody(req.body);
    const existingWithEmail = usuarioRepo.findByEmail(db, payload.email);
    if (existingWithEmail && existingWithEmail.id !== id) {
      return next(
        new AppError(409, 'Ya existe otro usuario con ese email', [
          { campo: 'email', mensaje: 'El email ya está registrado por otro usuario' }
        ])
      );
    }

    const updated = usuarioRepo.update(db, id, payload);
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
}

export function remove(req, res, next) {
  try {
    const db = req.app.locals.db;
    const id = parsePositiveInt(req.params.id);

    const current = usuarioRepo.findById(db, id);
    if (!current) {
      return next(new AppError(404, 'Usuario no encontrado'));
    }

    const totalIncidencias = usuarioRepo.countIncidencias(db, id);
    if (totalIncidencias > 0) {
      const etiqueta = totalIncidencias === 1 ? 'incidencia asociada' : 'incidencias asociadas';
      return next(
        new AppError(
          409,
          `No se puede eliminar el usuario porque tiene ${totalIncidencias} ${etiqueta}`
        )
      );
    }

    usuarioRepo.remove(db, id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}
