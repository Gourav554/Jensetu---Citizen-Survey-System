import { Router } from 'express';
import { ROLES } from '../../constants/enums.js';
import * as controller from '../../controllers/userController.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import validate from '../../middleware/validate.js';
import { idParams } from '../../validation/common.js';
import { statusBody, userListQuery } from '../../validation/userSchemas.js';

const router = Router();

router.use(authenticate, authorize(ROLES.ADMINISTRATOR));

router.get('/users', validate({ query: userListQuery }), controller.listUsers);
router.get('/users/:id', validate({ params: idParams }), controller.getUser);
router.patch(
  '/users/:id/status',
  validate({ params: idParams, body: statusBody }),
  controller.changeStatus,
);

export default router;
