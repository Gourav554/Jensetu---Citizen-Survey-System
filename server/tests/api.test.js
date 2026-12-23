import './helpers/env.js';
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import express from 'express';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { disconnectDatabase } from '../src/config/database.js';
import { ROLES } from '../src/constants/enums.js';
import { authenticate, authorize } from '../src/middleware/auth.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { AuditLog, User } from '../src/models/index.js';
import { seedAdministrator } from '../src/services/adminSeedService.js';
import { startSession } from '../src/services/sessionService.js';
import { startDatabase, stopDatabase } from './helpers/database.js';
import { createUser, TEST_PASSWORD } from './helpers/factories.js';
import { listen } from './helpers/http.js';

// Exercises middleware on routes that exist only in this test.
const probe = express();
probe.use(express.json());
probe.get('/me', authenticate, (req, res) => res.json({ userId: req.user.userId }));
probe.get('/admin', authenticate, authorize(ROLES.ADMINISTRATOR), (_req, res) => res.json({}));
probe.post('/users', async (req, res) => res.json(await User.create(req.body)));
probe.get('/users/:id', async (req, res) => res.json(await User.findById(req.params.id)));
probe.get('/crash', () => {
  throw new Error('secret internal detail');
});
probe.use(errorHandler);

let api;
let aux;

before(async () => {
  await startDatabase();
  [api, aux] = await Promise.all([listen(app), listen(probe)]);
});
after(async () => {
  api.server.close();
  aux.server.close();
  await stopDatabase();
});

const withToken = (token) => ({ headers: { Cookie: `jansetu_session=${token}` } });
const post = (url, body) =>
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });

describe('API foundation', () => {
  test('health reports a connected database', async () => {
    const response = await fetch(`${api.url}/api/v1/health`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.database, 'connected');
  });

  test('sends security headers and a request id', async () => {
    const { headers } = await fetch(`${api.url}/api/v1/health`);
    assert.equal(headers.get('x-powered-by'), null);
    assert.equal(headers.get('x-content-type-options'), 'nosniff');
    assert.ok(headers.get('content-security-policy'));
    assert.ok(headers.get('x-request-id'));
  });

  test('allows only configured origins', async () => {
    const allowedFor = async (origin) => {
      const { headers } = await fetch(`${api.url}/api/v1/health`, { headers: { Origin: origin } });
      return headers.get('access-control-allow-origin');
    };
    assert.equal(await allowedFor('http://localhost:5173'), 'http://localhost:5173');
    assert.ok(!['*', 'http://evil.test'].includes(await allowedFor('http://evil.test')));
  });

  test('has no administrator registration and returns JSON for unknown routes', async () => {
    const response = await post(`${api.url}/api/v1/auth/admin/register`, '{}');
    assert.equal(response.status, 404);
    assert.equal((await response.json()).error.code, 'NOT_FOUND');
  });

  test('rejects malformed and oversized JSON', async () => {
    assert.equal((await post(`${api.url}/api/v1/health`, '{bad')).status, 400);
    const large = JSON.stringify({ text: 'x'.repeat(200_000) });
    assert.equal((await post(`${api.url}/api/v1/health`, large)).status, 413);
  });
});

describe('Error handler', () => {
  test('maps database errors to clear responses', async () => {
    const invalid = await post(`${aux.url}/users`, '{}');
    assert.equal(invalid.status, 400);
    const { error } = await invalid.json();
    assert.equal(error.code, 'VALIDATION_ERROR');
    assert.deepEqual(error.details.map((d) => d.field).sort(), ['email', 'fullName', 'password']);

    const account = JSON.stringify({ fullName: 'Dup', email: 'dup@example.test', password: TEST_PASSWORD });
    assert.equal((await post(`${aux.url}/users`, account)).status, 200);
    const conflict = await post(`${aux.url}/users`, account);
    assert.equal(conflict.status, 409);
    assert.deepEqual((await conflict.json()).error.details.map((d) => d.field), ['email']);

    assert.equal((await fetch(`${aux.url}/users/not-an-id`)).status, 400);
  });

  test('hides unexpected error details', async () => {
    const response = await fetch(`${aux.url}/crash`);
    assert.equal(response.status, 500);
    assert.doesNotMatch(await response.text(), /secret internal detail/);
  });
});

describe('Authentication and roles', () => {
  test('accepts a valid token and enforces the role', async () => {
    const officer = await createUser();
    const admin = await createUser({ role: ROLES.ADMINISTRATOR });
    const me = await fetch(`${aux.url}/me`, withToken(await startSession(officer)));
    assert.deepEqual(await me.json(), { userId: officer.userId });
    assert.equal((await fetch(`${aux.url}/admin`, withToken(await startSession(officer)))).status, 403);
    assert.equal((await fetch(`${aux.url}/admin`, withToken(await startSession(admin)))).status, 200);
  });

  test('rejects missing, forged, unsigned and expired tokens', async () => {
    const { id } = await createUser();
    const claims = { subject: id, issuer: 'jansetu-api', jwtid: id };
    const tokens = [
      'garbage',
      jwt.sign({}, 'a-different-secret-of-enough-length!!', claims),
      jwt.sign({}, '', { ...claims, algorithm: 'none' }),
      jwt.sign({}, process.env.JWT_SECRET, { ...claims, expiresIn: -10 }),
      jwt.sign({}, process.env.JWT_SECRET, claims), // signed correctly, but no such session
      jwt.sign({}, process.env.JWT_SECRET, { subject: id, issuer: 'jansetu-api' }),
    ];
    assert.equal((await fetch(`${aux.url}/me`)).status, 401);
    for (const token of tokens) {
      assert.equal((await fetch(`${aux.url}/me`, withToken(token))).status, 401);
    }
  });

  test('ends sessions on deactivation, deletion or password change', async () => {
    const statusAfter = async (change) => {
      const user = await createUser();
      const token = await startSession(user);
      await change(user);
      return (await fetch(`${aux.url}/me`, withToken(token))).status;
    };
    assert.equal(await statusAfter((u) => u.set({ status: 'INACTIVE' }).save()), 401);
    assert.equal(await statusAfter((u) => u.softDelete()), 401);
    const later = new Date(Date.now() + 5000);
    assert.equal(await statusAfter((u) => u.set({ passwordChangedAt: later }).save()), 401);
  });

  test('authorize refuses to be set up without a valid role', () => {
    assert.throws(() => authorize());
    assert.throws(() => authorize(ROLES.MISSPELLED));
  });
});

describe('Administrator seed', () => {
  const input = { fullName: 'Seed Admin', email: 'seed@example.test', password: TEST_PASSWORD };

  before(() => User.deleteMany({}));

  test('needs complete settings and never promotes an existing account', async () => {
    await assert.rejects(seedAdministrator({ ...input, password: '' }), /SEED_ADMIN_PASSWORD/);
    await assert.rejects(seedAdministrator({ ...input, password: 'weak' }), /at least 12/);
    const taken = 'taken@example.test';
    await createUser({ email: taken });
    await assert.rejects(seedAdministrator({ ...input, email: taken }), /another account/);
    assert.equal(await User.countDocuments({ role: ROLES.ADMINISTRATOR }), 0);
  });

  test('creates one administrator and records it', async () => {
    assert.equal((await seedAdministrator(input)).created, true);
    const again = await seedAdministrator({ ...input, email: 'second@example.test' });
    assert.equal(again.created, false);
    assert.equal(await User.countDocuments({ role: ROLES.ADMINISTRATOR, status: 'ACTIVE' }), 1);
    assert.equal(await AuditLog.countDocuments({ action: 'ADMINISTRATOR_SEEDED' }), 1);
  });
});

test('health returns 503 when the database is down', async () => {
  await disconnectDatabase();
  const response = await fetch(`${api.url}/api/v1/health`);
  assert.equal(response.status, 503);
  assert.equal((await response.json()).data.database, 'disconnected');
  // Reconnect so the test database can be dropped afterwards.
  await startDatabase();
});
