import { Router } from 'express';
import { ROLES } from '../../constants/enums.js';
import * as controller from '../../controllers/authController.js';
import { authenticate } from '../../middleware/auth.js';
import {
  loginAccountLimit,
  loginAddressLimit,
  passwordChangeLimit,
  registrationLimit,
} from '../../middleware/rateLimits.js';
import validate from '../../middleware/validate.js';
import { loginBody, passwordBody, profileBody, registerBody } from '../../validation/authSchemas.js';

const router = Router();
const beforeLogin = [loginAddressLimit, validate({ body: loginBody }), loginAccountLimit];

// Survey officers only. There is no registration route for administrators.
router.post('/register', registrationLimit, validate({ body: registerBody }), controller.register);
router.post('/admin/login', beforeLogin, controller.loginAs(ROLES.ADMINISTRATOR));
router.post('/user/login', beforeLogin, controller.loginAs(ROLES.USER));
router.post('/logout', controller.logout);

router.use('/me', authenticate);
router.get('/me', controller.getMe);
router.patch('/me', validate({ body: profileBody }), controller.updateMe);
router.post(
  '/me/password',
  passwordChangeLimit,
  validate({ body: passwordBody }),
  controller.changePassword,
);

export default router;
