import * as citizens from '../services/citizenService.js';
import * as households from '../services/householdService.js';
import { item, list } from '../utils/handlers.js';

export const householdController = {
  list: list((query, user) => households.listHouseholds(user, query)),
  get: item(({ params }, { user }) => households.getHousehold(user, params.id)),
  create: item(({ body }, ctx) => households.createHousehold(body, ctx), 201),
  update: item(({ params, body }, ctx) => households.updateHousehold(params.id, body, ctx)),
  remove: item(({ params }, ctx) => households.deleteHousehold(params.id, ctx)),
  addMember: item(({ params, body }, ctx) => citizens.addCitizen(params.id, body, ctx), 201),
  officers: item(() => households.listOfficers()),
};

export const citizenController = {
  list: list((query, user) => citizens.listCitizens(user, query)),
  get: item(({ params }, { user }) => citizens.getCitizen(user, params.id)),
  update: item(({ params, body }, ctx) => citizens.updateCitizen(params.id, body, ctx)),
  remove: item(({ params }, ctx) => citizens.deleteCitizen(params.id, ctx)),
};
