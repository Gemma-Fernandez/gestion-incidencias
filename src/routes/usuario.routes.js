import { Router } from 'express';
import * as usuarioController from '../controllers/usuario.controller.js';
import { validate } from '../middlewares/validate.js';
import {
  validateUsuarioBody,
  validateUsuarioId
} from '../validators/usuario.validator.js';

const router = Router();

router.get('/', usuarioController.getAll);
router.get(
  '/:id',
  validate({ params: validateUsuarioId }),
  usuarioController.getById
);
router.post(
  '/',
  validate({ body: validateUsuarioBody }),
  usuarioController.create
);
router.put(
  '/:id',
  validate({ params: validateUsuarioId, body: validateUsuarioBody }),
  usuarioController.update
);
router.delete(
  '/:id',
  validate({ params: validateUsuarioId }),
  usuarioController.remove
);

export default router;
