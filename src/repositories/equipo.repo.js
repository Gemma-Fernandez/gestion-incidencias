const EQUIPO_COLUMNS = 'id, codigo, nombre, tipo, ubicacion, creado_en';

export function findAll(db) {
  return db
    .prepare(`SELECT ${EQUIPO_COLUMNS} FROM equipos ORDER BY codigo ASC`)
    .all();
}

export function findById(db, id) {
  return db
    .prepare(`SELECT ${EQUIPO_COLUMNS} FROM equipos WHERE id = ?`)
    .get(id);
}

export function findByCodigo(db, codigo) {
  return db
    .prepare(`SELECT ${EQUIPO_COLUMNS} FROM equipos WHERE lower(codigo) = lower(?)`)
    .get(codigo);
}

export function create(db, { codigo, nombre, tipo, ubicacion }) {
  const result = db
    .prepare(
      'INSERT INTO equipos (codigo, nombre, tipo, ubicacion) VALUES (?, ?, ?, ?)'
    )
    .run(codigo, nombre, tipo, ubicacion);
  return findById(db, result.lastInsertRowid);
}

export function update(db, id, { codigo, nombre, tipo, ubicacion }) {
  db.prepare(
    'UPDATE equipos SET codigo = ?, nombre = ?, tipo = ?, ubicacion = ? WHERE id = ?'
  ).run(codigo, nombre, tipo, ubicacion, id);
  return findById(db, id);
}

export function countIncidencias(db, equipoId) {
  const row = db
    .prepare('SELECT COUNT(*) AS total FROM incidencias WHERE equipo_id = ?')
    .get(equipoId);
  return row.total;
}

export function remove(db, id) {
  const result = db.prepare('DELETE FROM equipos WHERE id = ?').run(id);
  return result.changes > 0;
}
