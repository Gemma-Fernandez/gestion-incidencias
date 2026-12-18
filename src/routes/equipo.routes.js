import { Router } from 'express';
import * as equipoController from '../controllers/equipo.controller.js';
import { validate } from '../middlewares/validate.js';
import {
  validateEquipoBody,
  validateEquipoId
} from '../validators/equipo.validator.js';

const router = Router();

router.get('/', equipoController.getAll);
router.get(
  '/:id',
  validate({ params: validateEquipoId }),
  equipoController.getById
);
router.post(
  '/',
  validate({ body: validateEquipoBody }),
  equipoController.create
);
router.put(
  '/:id',
  validate({ params: validateEquipoId, body: validateEquipoBody }),
  equipoController.update
);
router.delete(
  '/:id',
  validate({ params: validateEquipoId }),
  equipoController.remove
);

export default router;
