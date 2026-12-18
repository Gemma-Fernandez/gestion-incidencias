const USUARIO_COLUMNS = 'id, nombre, email, departamento, creado_en';

export function findAll(db) {
  return db
    .prepare(`SELECT ${USUARIO_COLUMNS} FROM usuarios ORDER BY nombre ASC`)
    .all();
}

export function findById(db, id) {
  return db
    .prepare(`SELECT ${USUARIO_COLUMNS} FROM usuarios WHERE id = ?`)
    .get(id);
}

export function findByEmail(db, email) {
  return db
    .prepare(`SELECT ${USUARIO_COLUMNS} FROM usuarios WHERE lower(email) = lower(?)`)
    .get(email);
}

export function create(db, { nombre, email, departamento }) {
  const result = db
    .prepare('INSERT INTO usuarios (nombre, email, departamento) VALUES (?, ?, ?)')
    .run(nombre, email, departamento);
  return findById(db, result.lastInsertRowid);
}

export function update(db, id, { nombre, email, departamento }) {
  db.prepare(
    'UPDATE usuarios SET nombre = ?, email = ?, departamento = ? WHERE id = ?'
  ).run(nombre, email, departamento, id);
  return findById(db, id);
}

export function countIncidencias(db, usuarioId) {
  const row = db
    .prepare('SELECT COUNT(*) AS total FROM incidencias WHERE usuario_id = ?')
    .get(usuarioId);
  return row.total;
}

export function remove(db, id) {
  const result = db.prepare('DELETE FROM usuarios WHERE id = ?').run(id);
  return result.changes > 0;
}
