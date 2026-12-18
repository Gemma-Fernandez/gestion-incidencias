import { AppError } from '../middlewares/errorHandler.js';
import * as equipoRepo from '../repositories/equipo.repo.js';
import * as incidenciaRepo from '../repositories/incidencia.repo.js';
import * as usuarioRepo from '../repositories/usuario.repo.js';
import { parsePositiveInt } from '../validators/common.validator.js';

function normalizeIncidenciaBody(body) {
  return {
    titulo: body.titulo.trim(),
    descripcion: body.descripcion.trim(),
    estado: body.estado !== undefined ? body.estado.trim() : 'abierta',
    prioridad: body.prioridad !== undefined ? body.prioridad.trim() : 'media',
    usuario_id: parsePositiveInt(body.usuario_id),
    equipo_id: parsePositiveInt(body.equipo_id)
  };
}

function assertReferencesExist(db, usuarioId, equipoId) {
  const details = [];
  const usuario = usuarioRepo.findById(db, usuarioId);
  const equipo = equipoRepo.findById(db, equipoId);

  if (!usuario) {
    details.push({
      campo: 'usuario_id',
      mensaje: `No existe ningún usuario con id ${usuarioId}`
    });
  }
  if (!equipo) {
    details.push({
      campo: 'equipo_id',
      mensaje: `No existe ningún equipo con id ${equipoId}`
    });
  }

  if (details.length > 0) {
    const message =
      details.length === 2
        ? 'El usuario y el equipo indicados no existen'
        : details[0].mensaje;
    throw new AppError(400, message, details);
  }
}

export function getAll(req, res, next) {
  try {
    const filters = {};
    if (req.query.estado !== undefined) filters.estado = req.query.estado.trim();
    if (req.query.prioridad !== undefined) filters.prioridad = req.query.prioridad.trim();
    if (req.query.usuario_id !== undefined) {
      filters.usuario_id = parsePositiveInt(req.query.usuario_id);
    }
    if (req.query.equipo_id !== undefined) {
      filters.equipo_id = parsePositiveInt(req.query.equipo_id);
    }

    const incidencias = incidenciaRepo.findAll(req.app.locals.db, filters);
    res.json(incidencias);
  } catch (err) {
    next(err);
  }
}

export function getById(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    const incidencia = incidenciaRepo.findById(req.app.locals.db, id);
    if (!incidencia) {
      return next(new AppError(404, 'Incidencia no encontrada'));
    }
    return res.json(incidencia);
  } catch (err) {
    return next(err);
  }
}

export function create(req, res, next) {
  try {
    const db = req.app.locals.db;
    const payload = normalizeIncidenciaBody(req.body);

    assertReferencesExist(db, payload.usuario_id, payload.equipo_id);

    const created = incidenciaRepo.create(db, payload);
    return res.status(201).json(created);
  } catch (err) {
    return next(err);
  }
}

export function update(req, res, next) {
  try {
    const db = req.app.locals.db;
    const id = parsePositiveInt(req.params.id);

    const current = incidenciaRepo.findById(db, id);
    if (!current) {
      return next(new AppError(404, 'Incidencia no encontrada'));
    }

    const payload = normalizeIncidenciaBody(req.body);
    assertReferencesExist(db, payload.usuario_id, payload.equipo_id);

    const updated = incidenciaRepo.update(db, id, payload);
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
}

export function remove(req, res, next) {
  try {
    const db = req.app.locals.db;
    const id = parsePositiveInt(req.params.id);

    const current = incidenciaRepo.findById(db, id);
    if (!current) {
      return next(new AppError(404, 'Incidencia no encontrada'));
    }

    incidenciaRepo.remove(db, id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}
