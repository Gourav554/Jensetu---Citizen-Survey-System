import { z } from 'zod';
import { ACCOUNT_STATUS } from '../constants/enums.js';
import { listQuery, optionalText } from './common.js';

export const userListQuery = listQuery({
  status: z.enum(Object.values(ACCOUNT_STATUS)).optional(),
});

export const statusBody = z.strictObject({
  action: z.enum(['APPROVE', 'REJECT', 'ACTIVATE', 'DEACTIVATE']),
  reason: optionalText(500),
});
