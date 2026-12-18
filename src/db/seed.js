import fs from 'node:fs';
import path from 'node:path';
import { applySchema, DEFAULT_DB_PATH, openDatabase, PROJECT_ROOT } from '../config/db.js';

const SEED_PATH = path.join(PROJECT_ROOT, 'src', 'db', 'seed.sql');

function runSeed() {
  const db = openDatabase(DEFAULT_DB_PATH);

  try {
    const seedSql = fs.readFileSync(SEED_PATH, 'utf8');

    const resetAndSeed = db.transaction(() => {
      db.exec(`
        DROP TABLE IF EXISTS incidencias;
        DROP TABLE IF EXISTS equipos;
        DROP TABLE IF EXISTS usuarios;
      `);
      applySchema(db);
      db.exec(seedSql);
    });

    resetAndSeed();

    const usuarios = db.prepare('SELECT COUNT(*) AS total FROM usuarios').get().total;
    const equipos = db.prepare('SELECT COUNT(*) AS total FROM equipos').get().total;
    const incidencias = db.prepare('SELECT COUNT(*) AS total FROM incidencias').get().total;

    console.log(`Base de datos inicializada en: ${DEFAULT_DB_PATH}`);
    console.log(`Registros cargados -> usuarios: ${usuarios}, equipos: ${equipos}, incidencias: ${incidencias}`);
  } finally {
    db.close();
  }
}

runSeed();
