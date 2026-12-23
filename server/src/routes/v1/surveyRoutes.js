import { Router } from 'express';
import { ROLES } from '../../constants/enums.js';
import { citizenController, householdController } from '../../controllers/surveyController.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import validate from '../../middleware/validate.js';
import { idParams } from '../../validation/common.js';
import * as schemas from '../../validation/surveySchemas.js';

const byId = (body) => validate({ params: idParams, ...(body && { body }) });

// Both roles use these. The services limit an officer to the records they recorded.
export const householdRoutes = Router();
householdRoutes.use(authenticate);
householdRoutes.get('/', validate({ query: schemas.householdListQuery }), householdController.list);
householdRoutes.post('/', validate({ body: schemas.householdBody }), householdController.create);
householdRoutes.get('/:id', byId(), householdController.get);
householdRoutes.put('/:id', byId(schemas.householdUpdateBody), householdController.update);
householdRoutes.delete('/:id', byId(), householdController.remove);
householdRoutes.post('/:id/members', byId(schemas.citizenBody), householdController.addMember);

export const citizenRoutes = Router();
citizenRoutes.use(authenticate);
citizenRoutes.get('/', validate({ query: schemas.citizenListQuery }), citizenController.list);
citizenRoutes.get('/:id', byId(), citizenController.get);
citizenRoutes.put('/:id', byId(schemas.citizenBody), citizenController.update);
citizenRoutes.delete('/:id', byId(), citizenController.remove);

export const surveyRoutes = Router();
surveyRoutes.use(authenticate);
surveyRoutes.get('/officers', authorize(ROLES.ADMINISTRATOR), householdController.officers);
