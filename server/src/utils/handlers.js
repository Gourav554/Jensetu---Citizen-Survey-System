import { sendSuccess } from './apiResponse.js';

// Turn a service call into a request handler: work receives (validated input, context).
export const item = (work, statusCode = 200) => async (req, res) => {
  const result = await work(req.valid, { user: req.user, request: req });
  sendSuccess(res, result ?? null, { statusCode });
};

// work receives (validated query, user) and returns { items, meta }.
export const list = (work) => async (req, res) => {
  const { items, meta } = await work(req.valid.query, req.user);
  sendSuccess(res, items, { meta });
};
