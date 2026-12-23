import * as userService from '../services/userService.js';
import { sendSuccess } from '../utils/apiResponse.js';

const context = (req) => ({ user: req.user, request: req });

export async function listUsers(req, res) {
  const { items, meta } = await userService.listUsers(req.valid.query);
  sendSuccess(res, items, { meta });
}

export async function getUser(req, res) {
  sendSuccess(res, await userService.getUser(req.valid.params.id));
}

export async function changeStatus(req, res) {
  sendSuccess(res, await userService.changeStatus(req.valid.params.id, req.valid.body, context(req)));
}
