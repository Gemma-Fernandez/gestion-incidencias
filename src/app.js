import express from 'express';
import { AppError, errorHandler } from './middlewares/errorHandler.js';
import usuarioRoutes from './routes/usuario.routes.js';

export function createApp(db) {
  const app = express();
  app.locals.db = db;

  app.use(express.json());

  app.use('/api/usuarios', usuarioRoutes);

  app.use('/api', (_req, _res, next) => {
    next(new AppError(404, 'Ruta de API no encontrada'));
  });

  app.use(errorHandler);

  return app;
}
