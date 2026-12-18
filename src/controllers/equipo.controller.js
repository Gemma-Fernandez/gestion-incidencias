import { AppError } from '../middlewares/errorHandler.js';
import * as equipoRepo from '../repositories/equipo.repo.js';
import { parsePositiveInt } from '../validators/common.validator.js';

function normalizeEquipoBody(body) {
  return {
    codigo: body.codigo.trim(),
    nombre: body.nombre.trim(),
    tipo: body.tipo.trim(),
    ubicacion: body.ubicacion.trim()
  };
}

export function getAll(req, res, next) {
  try {
    const equipos = equipoRepo.findAll(req.app.locals.db);
    res.json(equipos);
  } catch (err) {
    next(err);
  }
}

export function getById(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    const equipo = equipoRepo.findById(req.app.locals.db, id);
    if (!equipo) {
      return next(new AppError(404, 'Equipo no encontrado'));
    }
    return res.json(equipo);
  } catch (err) {
    return next(err);
  }
}

export function create(req, res, next) {
  try {
    const db = req.app.locals.db;
    const payload = normalizeEquipoBody(req.body);

    const existing = equipoRepo.findByCodigo(db, payload.codigo);
    if (existing) {
      return next(
        new AppError(409, 'Ya existe un equipo con ese código', [
          { campo: 'codigo', mensaje: 'El código ya está registrado' }
        ])
      );
    }

    const created = equipoRepo.create(db, payload);
    return res.status(201).json(created);
  } catch (err) {
    return next(err);
  }
}

export function update(req, res, next) {
  try {
    const db = req.app.locals.db;
    const id = parsePositiveInt(req.params.id);

    const current = equipoRepo.findById(db, id);
    if (!current) {
      return next(new AppError(404, 'Equipo no encontrado'));
    }

    const payload = normalizeEquipoBody(req.body);
    const existingWithCodigo = equipoRepo.findByCodigo(db, payload.codigo);
    if (existingWithCodigo && existingWithCodigo.id !== id) {
      return next(
        new AppError(409, 'Ya existe otro equipo con ese código', [
          { campo: 'codigo', mensaje: 'El código ya está registrado por otro equipo' }
        ])
      );
    }

    const updated = equipoRepo.update(db, id, payload);
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
}

export function remove(req, res, next) {
  try {
    const db = req.app.locals.db;
    const id = parsePositiveInt(req.params.id);

    const current = equipoRepo.findById(db, id);
    if (!current) {
      return next(new AppError(404, 'Equipo no encontrado'));
    }

    const totalIncidencias = equipoRepo.countIncidencias(db, id);
    if (totalIncidencias > 0) {
      const etiqueta = totalIncidencias === 1 ? 'incidencia asociada' : 'incidencias asociadas';
      return next(
        new AppError(
          409,
          `No se puede eliminar el equipo porque tiene ${totalIncidencias} ${etiqueta}`
        )
      );
    }

    equipoRepo.remove(db, id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}
