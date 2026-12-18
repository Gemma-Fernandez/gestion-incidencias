import { createApp } from './app.js';
import { DEFAULT_DB_PATH, initDatabase } from './config/db.js';

const PORT = Number(process.env.PORT) || 3000;

const db = initDatabase(DEFAULT_DB_PATH);
const app = createApp(db);

const server = app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
