import './helpers/env.js';
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import app from '../src/app.js';
import { AuditLog, LoginHistory } from '../src/models/index.js';
import { startDatabase, stopDatabase } from './helpers/database.js';
import { createUser, TEST_PASSWORD } from './helpers/factories.js';
import { createClient, listen } from './helpers/http.js';

let api;
let admin;

async function signIn(user) {
  const client = createClient(`${api.url}/api/v1`);
  const portal = user.role === 'USER' ? 'user' : 'admin';
  const response = await client.post(`/auth/${portal}/login`, { email: user.email, password: TEST_PASSWORD });
  return Object.assign(client, { login: response });
}
const setStatus = (id, action, reason) =>
  admin.patch(`/admin/users/${id}/status`, { action, ...(reason && { reason }) });

before(async () => {
  await startDatabase();
  api = await listen(app);
  admin = await signIn(await createUser({ role: 'ADMINISTRATOR', fullName: 'Test Admin' }));
});
after(async () => {
  api.server.close();
  await stopDatabase();
});

describe('Account approval', () => {
  test('register, wait, get approved, sign in, get deactivated', async () => {
    const visitor = createClient(`${api.url}/api/v1`);
    const email = 'journey@example.test';
    await visitor.post('/auth/register', {
      fullName: 'Journey Test', email, phone: '9000000002',
      password: TEST_PASSWORD, confirmPassword: TEST_PASSWORD,
    });
    const credentials = { email, password: TEST_PASSWORD };
    assert.equal((await visitor.post('/auth/user/login', credentials)).code, 'ACCOUNT_PENDING');

    const pending = await admin.get('/admin/users?status=PENDING&search=journey');
    assert.equal(pending.meta.total, 1);
    const { _id } = pending.data[0];
    const approved = await setStatus(_id, 'APPROVE');
    assert.equal(approved.data.status, 'ACTIVE');
    assert.equal(approved.data.statusChangedBy.fullName, 'Test Admin');
    assert.equal((await visitor.post('/auth/user/login', credentials)).status, 200);
    assert.equal((await visitor.get('/citizens')).status, 200);

    assert.equal((await setStatus(_id, 'DEACTIVATE', 'Left the survey')).status, 200);
    const blocked = await visitor.get('/citizens');
    assert.deepEqual([blocked.status, blocked.code], [401, 'ACCOUNT_INACTIVE']);
    assert.equal((await visitor.post('/auth/user/login', credentials)).code, 'ACCOUNT_INACTIVE');

    // Reactivation needs a fresh sign-in: the old session stays closed.
    await setStatus(_id, 'ACTIVATE');
    assert.equal((await visitor.get('/citizens')).code, 'SESSION_ENDED');
    assert.equal((await visitor.post('/auth/user/login', credentials)).status, 200);

    const audit = await AuditLog.find({ entity: _id }).sort({ createdAt: 1 });
    assert.deepEqual(audit.map((entry) => entry.action), [
      'USER_REGISTERED', 'USER_APPROVED', 'USER_DEACTIVATED', 'USER_ACTIVATED',
    ]);
    assert.deepEqual(audit[2].changes, {
      status: { from: 'ACTIVE', to: 'INACTIVE' }, reason: { to: 'Left the survey' },
    });
    assert.ok(await LoginHistory.exists({ user: _id, endReason: 'ACCOUNT_DEACTIVATED' }));
  });

  test('only allows sensible status changes', async () => {
    const { id } = await createUser({ status: 'PENDING' });
    assert.equal((await setStatus(id, 'DEACTIVATE')).code, 'STATUS_CONFLICT');
    assert.equal((await setStatus(id, 'DELETE')).status, 400);
    assert.equal((await setStatus(id, 'REJECT')).data.status, 'REJECTED');
    assert.equal((await setStatus(id, 'REJECT')).code, 'STATUS_CONFLICT');
    assert.equal((await setStatus(id, 'APPROVE')).data.status, 'ACTIVE');
  });

  test('two administrators acting at once cannot both succeed', async () => {
    const { id } = await createUser({ status: 'PENDING' });
    const results = await Promise.all([setStatus(id, 'REJECT'), setStatus(id, 'REJECT')]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  });

  test('administrators cannot be viewed or changed here', async () => {
    const { id } = await createUser({ role: 'ADMINISTRATOR' });
    assert.equal((await admin.get(`/admin/users/${id}`)).status, 404);
    assert.equal((await setStatus(id, 'DEACTIVATE')).status, 404);
  });

  test('lists, searches and pages without exposing passwords', async () => {
    await Promise.all(['Findme A', 'Findme B', 'Findme (C)'].map((fullName) => createUser({ fullName })));
    const page = await admin.get('/admin/users?search=findme&limit=2');
    assert.deepEqual(page.meta, { page: 1, limit: 2, total: 3, pages: 2 });
    assert.equal((await admin.get('/admin/users?search=(c)')).meta.total, 1);
    assert.equal((await admin.get('/admin/users?search=.*')).meta.total, 0);
    assert.equal((await admin.get('/admin/users?status=NOPE')).status, 400);
    const details = await admin.get(`/admin/users/${page.data[0]._id}`);
    assert.equal(details.data.citizens, 0);
    assert.doesNotMatch(JSON.stringify([page.data, details.data]), /"password":|\$2b\$/);
  });
});

describe('Role isolation', () => {
  test('survey officers and visitors cannot use administrator routes', async () => {
    const user = await createUser();
    const officer = await signIn(user);
    const visitor = createClient(`${api.url}/api/v1`);
    const attempts = [
      ['get', '/admin/users'],
      ['get', `/admin/users/${user.id}`],
      ['patch', `/admin/users/${user.id}/status`, { action: 'APPROVE' }],
      ['get', '/surveys/officers'],
    ];
    for (const [method, path, body] of attempts) {
      assert.equal((await officer[method](path, body)).status, 403, `${method} ${path}`);
      assert.equal((await visitor[method](path, body)).status, 401, `${method} ${path}`);
    }
  });
});
