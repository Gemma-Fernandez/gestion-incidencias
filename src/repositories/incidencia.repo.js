const INCIDENCIA_SELECT = `
  SELECT
    i.id,
    i.titulo,
    i.descripcion,
    i.estado,
    i.prioridad,
    i.usuario_id,
    u.nombre AS usuario_nombre,
    i.equipo_id,
    e.codigo AS equipo_codigo,
    e.nombre AS equipo_nombre,
    i.creado_en,
    i.actualizado_en
  FROM incidencias i
  INNER JOIN usuarios u ON u.id = i.usuario_id
  INNER JOIN equipos e ON e.id = i.equipo_id
`;

export function findAll(db, filters = {}) {
  const conditions = [];
  const params = [];

  if (filters.estado !== undefined) {
    conditions.push('i.estado = ?');
    params.push(filters.estado);
  }
  if (filters.prioridad !== undefined) {
    conditions.push('i.prioridad = ?');
    params.push(filters.prioridad);
  }
  if (filters.usuario_id !== undefined) {
    conditions.push('i.usuario_id = ?');
    params.push(filters.usuario_id);
  }
  if (filters.equipo_id !== undefined) {
    conditions.push('i.equipo_id = ?');
    params.push(filters.equipo_id);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `${INCIDENCIA_SELECT} ${whereClause} ORDER BY i.creado_en DESC, i.id DESC`;

  return db.prepare(sql).all(...params);
}

export function findById(db, id) {
  return db.prepare(`${INCIDENCIA_SELECT} WHERE i.id = ?`).get(id);
}

export function create(
  db,
  { titulo, descripcion, estado, prioridad, usuario_id, equipo_id }
) {
  const result = db
    .prepare(
      `INSERT INTO incidencias (titulo, descripcion, estado, prioridad, usuario_id, equipo_id)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(titulo, descripcion, estado, prioridad, usuario_id, equipo_id);

  return findById(db, result.lastInsertRowid);
}

export function update(
  db,
  id,
  { titulo, descripcion, estado, prioridad, usuario_id, equipo_id }
) {
  db.prepare(
    `UPDATE incidencias
     SET titulo = ?,
         descripcion = ?,
         estado = ?,
         prioridad = ?,
         usuario_id = ?,
         equipo_id = ?,
         actualizado_en = datetime('now')
     WHERE id = ?`
  ).run(titulo, descripcion, estado, prioridad, usuario_id, equipo_id, id);

  return findById(db, id);
}

export function remove(db, id) {
  const result = db.prepare('DELETE FROM incidencias WHERE id = ?').run(id);
  return result.changes > 0;
}
