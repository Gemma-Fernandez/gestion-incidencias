import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const PROJECT_ROOT = path.resolve(__dirname, '../..');
export const DEFAULT_DB_PATH = path.join(PROJECT_ROOT, 'data', 'incidencias.db');
export const SCHEMA_PATH = path.join(PROJECT_ROOT, 'src', 'db', 'schema.sql');

/**
 * Abre una conexión SQLite activando siempre las claves foráneas.
 * Si no es ':memory:', crea la carpeta destino automáticamente si no existe.
 */
export function openDatabase(dbPath = DEFAULT_DB_PATH) {
  if (dbPath !== ':memory:') {
    const resolvedPath = path.isAbsolute(dbPath)
      ? dbPath
      : path.resolve(PROJECT_ROOT, dbPath);
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
    const db = new Database(resolvedPath);
    db.pragma('foreign_keys = ON');
    return db;
  }

  const db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  return db;
}

/**
 * Ejecuta el esquema DDL (schema.sql) sobre la base de datos abierta.
 */
export function applySchema(db) {
  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schemaSql);
}

/**
 * Abre la base de datos y asegura que el esquema esté creado.
 */
export function initDatabase(dbPath = DEFAULT_DB_PATH) {
  const db = openDatabase(dbPath);
  applySchema(db);
  return db;
}
