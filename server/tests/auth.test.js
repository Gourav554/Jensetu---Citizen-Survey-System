import './helpers/env.js';
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import app from '../src/app.js';
import { AuditLog, LoginHistory, User } from '../src/models/index.js';
import { startDatabase, stopDatabase } from './helpers/database.js';
import { createUser, TEST_PASSWORD } from './helpers/factories.js';
import { createClient, listen } from './helpers/http.js';

const NEW_PASSWORD = 'Another-Password-456';
const registration = {
  fullName: 'Test Applicant',
  email: 'applicant@example.test',
  phone: '+91 90000 00001',
  password: TEST_PASSWORD,
  confirmPassword: TEST_PASSWORD,
};

let api;
let client;
const newClient = () => createClient(`${api.url}/api/v1`);
const login = (who, portal, email, password = TEST_PASSWORD) =>
  who.post(`/auth/${portal}/login`, { email, password });

before(async () => {
  await startDatabase();
  api = await listen(app);
});
after(async () => {
  api.server.close();
  await stopDatabase();
});
beforeEach(() => {
  client = newClient();
});

describe('Registration', () => {
  test('creates a pending survey officer and does not sign them in', async () => {
    const response = await client.post('/auth/register', registration);
    assert.equal(response.status, 201);
    assert.deepEqual(response.data, { status: 'PENDING' });
    assert.equal(response.setCookie, undefined);

    const user = await User.findOne({ email: registration.email }).select('+password');
    assert.equal(user.role, 'USER');
    assert.equal(user.status, 'PENDING');
    assert.equal(user.phone, '9000000001');
    assert.match(user.password, /^\$2[aby]\$/);
    assert.ok(await AuditLog.exists({ action: 'USER_REGISTERED', entity: user._id }));
  });

  test('refuses attempts to choose a role, status or areas', async () => {
    for (const extra of [{ role: 'ADMINISTRATOR' }, { status: 'ACTIVE' }, { lastLoginAt: '2020-01-01' }]) {
      const email = 'escalate@example.test';
      const response = await client.post('/auth/register', { ...registration, email, ...extra });
      assert.equal(response.status, 400);
      assert.deepEqual(response.fields, [`${Object.keys(extra)[0]}:UNKNOWN_FIELD`]);
      assert.equal(await User.exists({ email }), null);
    }
  });

  test('explains each invalid field', async () => {
    const empty = await client.post('/auth/register', {});
    for (const field of Object.keys(registration)) {
      assert.ok(empty.fields.includes(`${field}:REQUIRED`), field);
    }
    const invalid = await client.post('/auth/register', {
      ...registration, email: 'nope', phone: '123', password: 'weak',
    });
    assert.ok(invalid.fields.includes('email:INVALID_EMAIL'));
    assert.ok(invalid.fields.includes('phone:INVALID_PHONE'));
    assert.ok(invalid.fields.includes('password:WEAK_PASSWORD'));
    const mismatch = await client.post('/auth/register', { ...registration, confirmPassword: 'x' });
    assert.deepEqual(mismatch.fields, ['confirmPassword:PASSWORD_MISMATCH']);
  });

  test('refuses an email already in use', async () => {
    const response = await client.post('/auth/register', {
      ...registration, email: registration.email.toUpperCase(),
    });
    assert.equal(response.status, 409);
    assert.deepEqual(response.fields, ['email:IN_USE']);
  });
});

describe('Login', () => {
  test('is refused for pending, rejected and inactive accounts, with the reason', async () => {
    for (const status of ['PENDING', 'REJECTED', 'INACTIVE']) {
      const { _id, email } = await createUser({ status });
      const response = await login(client, 'user', email);
      assert.equal(response.status, 403);
      assert.equal(response.code, `ACCOUNT_${status}`);
      assert.equal(response.setCookie, undefined);
      assert.ok(await LoginHistory.exists({ user: _id, failureReason: `ACCOUNT_${status}` }));
      // Without the password, the status stays hidden.
      assert.equal((await login(client, 'user', email, 'wrong')).code, 'INVALID_CREDENTIALS');
    }
  });

  test('sets a protected cookie, returns a safe profile and records the attempt', async () => {
    const user = await createUser();
    const response = await login(client, 'user', user.email);
    assert.equal(response.status, 200);
    assert.match(response.setCookie, /HttpOnly/);
    assert.match(response.setCookie, /SameSite=Strict/);
    assert.equal(response.data.role, 'USER');
    const body = JSON.stringify(response.data);
    assert.doesNotMatch(body, /password|\$2b\$|eyJ/);

    assert.equal((await client.get('/auth/me')).data.userId, user.userId);
    assert.ok((await User.findById(user._id)).lastLoginAt);
    assert.ok(await LoginHistory.exists({ user: user._id, status: 'SUCCESS' }));
  });

  test('gives one answer for unknown email, wrong password and wrong portal', async () => {
    const officer = await createUser();
    const admin = await createUser({ role: 'ADMINISTRATOR' });
    const answers = await Promise.all([
      login(client, 'user', 'nobody@example.test'),
      login(client, 'user', officer.email, 'wrong'),
      login(client, 'admin', officer.email),
      login(client, 'user', admin.email),
    ]);
    for (const { status, code } of answers) {
      assert.deepEqual([status, code], [401, 'INVALID_CREDENTIALS']);
    }
    assert.equal(await LoginHistory.countDocuments({ failureReason: 'WRONG_PORTAL' }), 2);
    assert.equal((await login(client, 'admin', admin.email)).status, 200);
  });

  test('rejects query operators in place of text', async () => {
    const body = { email: { $gt: '' }, password: { $gt: '' } };
    assert.equal((await client.post('/auth/admin/login', body)).code, 'VALIDATION_ERROR');
  });

  test('is limited after repeated failures, for that email only', async () => {
    const [target, other] = [await createUser(), await createUser()];
    for (let i = 0; i < 10; i += 1) await login(client, 'user', target.email, 'wrong');
    const limited = await login(client, 'user', target.email);
    assert.deepEqual([limited.status, limited.code], [429, 'RATE_LIMITED']);
    assert.equal((await login(client, 'user', other.email)).status, 200);
  });

  test('never stores a password or token in history', async () => {
    const records = JSON.stringify([
      await LoginHistory.find().lean(),
      await AuditLog.find().lean(),
    ]);
    assert.ok(records.length > 1000);
    assert.doesNotMatch(records, new RegExp(`${TEST_PASSWORD}|\\$2b\\$|eyJ`));
  });
});

describe('Session', () => {
  test('logout ends the session on the server, not only in the browser', async () => {
    const { email } = await createUser();
    await login(client, 'user', email);
    const copied = newClient();
    copied.cookie = client.cookie;
    assert.equal((await copied.get('/auth/me')).status, 200);

    assert.equal((await client.post('/auth/logout')).status, 200);
    assert.equal(client.cookie, undefined);
    assert.equal((await copied.get('/auth/me')).code, 'SESSION_ENDED');
    assert.equal((await client.get('/auth/me')).code, 'UNAUTHORIZED');
    assert.equal((await client.post('/auth/logout')).status, 200);
  });

  test('refuses writes from other sites', async () => {
    const { email } = await createUser();
    await login(client, 'user', email);
    const from = (Origin) => client.patch('/auth/me', { fullName: 'Renamed' }, { Origin });
    assert.equal((await from('http://evil.test')).code, 'FORBIDDEN');
    assert.equal((await from('http://localhost:5173')).status, 200);
  });

  test('password change needs the current password and signs out other devices', async () => {
    const { email } = await createUser();
    const other = newClient();
    await login(client, 'user', email);
    await login(other, 'user', email);
    const change = (currentPassword, newPassword, confirmPassword = newPassword) =>
      client.post('/auth/me/password', { currentPassword, newPassword, confirmPassword });

    assert.deepEqual((await change('wrong', NEW_PASSWORD)).fields, ['currentPassword:WRONG_PASSWORD']);
    assert.deepEqual((await change(TEST_PASSWORD, TEST_PASSWORD)).fields, ['newPassword:SAME_PASSWORD']);
    assert.deepEqual((await change(TEST_PASSWORD, NEW_PASSWORD, 'x')).fields, ['confirmPassword:PASSWORD_MISMATCH']);
    assert.equal((await change(TEST_PASSWORD, NEW_PASSWORD)).status, 200);

    assert.equal((await client.get('/auth/me')).status, 200);
    assert.equal((await other.get('/auth/me')).code, 'SESSION_ENDED');
    assert.equal((await login(other, 'user', email)).status, 401);
    assert.equal((await login(other, 'user', email, NEW_PASSWORD)).status, 200);
  });

  test('profile updates cannot change role, status, email or areas', async () => {
    const { _id, email } = await createUser();
    await login(client, 'user', email);
    for (const body of [{ role: 'ADMINISTRATOR' }, { status: 'ACTIVE' }, { email: 'x@example.test' }, { lastLoginAt: '2020-01-01' }]) {
      assert.equal((await client.patch('/auth/me', body)).status, 400);
    }
    const changed = await client.patch('/auth/me', { fullName: 'New Name', preferredLanguage: 'hi' });
    assert.equal(changed.data.fullName, 'New Name');
    const audit = await AuditLog.findOne({ action: 'PROFILE_UPDATED', entity: _id });
    assert.deepEqual(audit.changes, { fields: ['fullName'] });
  });
});
