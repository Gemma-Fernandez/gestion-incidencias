import path from 'node:path';
import express from 'express';
import { PROJECT_ROOT } from './config/db.js';
import { AppError, errorHandler } from './middlewares/errorHandler.js';
import equipoRoutes from './routes/equipo.routes.js';
import incidenciaRoutes from './routes/incidencia.routes.js';
import usuarioRoutes from './routes/usuario.routes.js';

const PUBLIC_DIR = path.join(PROJECT_ROOT, 'public');

export function createApp(db) {
  const app = express();
  app.locals.db = db;

  app.use(express.json());
  app.use(express.static(PUBLIC_DIR));

  app.use('/api/usuarios', usuarioRoutes);
  app.use('/api/equipos', equipoRoutes);
  app.use('/api/incidencias', incidenciaRoutes);

  app.use('/api', (_req, _res, next) => {
    next(new AppError(404, 'Ruta de API no encontrada'));
  });

  app.use(errorHandler);

  return app;
}
