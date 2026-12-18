import { Router } from 'express';
import * as incidenciaController from '../controllers/incidencia.controller.js';
import { validate } from '../middlewares/validate.js';
import {
  validateIncidenciaCreateBody,
  validateIncidenciaId,
  validateIncidenciaQuery,
  validateIncidenciaUpdateBody
} from '../validators/incidencia.validator.js';

const router = Router();

router.get(
  '/',
  validate({ query: validateIncidenciaQuery }),
  incidenciaController.getAll
);
router.get(
  '/:id',
  validate({ params: validateIncidenciaId }),
  incidenciaController.getById
);
router.post(
  '/',
  validate({ body: validateIncidenciaCreateBody }),
  incidenciaController.create
);
router.put(
  '/:id',
  validate({ params: validateIncidenciaId, body: validateIncidenciaUpdateBody }),
  incidenciaController.update
);
router.delete(
  '/:id',
  validate({ params: validateIncidenciaId }),
  incidenciaController.remove
);

export default router;
