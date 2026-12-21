import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { initDatabase, PROJECT_ROOT } from '../../src/config/db.js';

const SEED_PATH = path.join(PROJECT_ROOT, 'src', 'db', 'seed.sql');
const seedSql = fs.readFileSync(SEED_PATH, 'utf8');

/**
 * Crea un contexto aislado por prueba con SQLite en memoria (':memory:'),
 * esquema aplicado, datos de seed.sql cargados y cliente supertest.
 */
export function createTestContext() {
  const db = initDatabase(':memory:');
  db.exec(seedSql);

  const app = createApp(db);

  return {
    db,
    app,
    api: request(app),
    close() {
      db.close();
    }
  };
}
