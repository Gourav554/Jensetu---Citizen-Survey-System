import './helpers/env.js';
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import app from '../src/app.js';
import { Citizen, Household } from '../src/models/index.js';
import { startDatabase, stopDatabase } from './helpers/database.js';
import { createUser, TEST_PASSWORD } from './helpers/factories.js';
import { createClient, listen } from './helpers/http.js';

let api;
let admin;
let officer;
let other;
let officerUser;

async function signIn(user) {
  const client = createClient(`${api.url}/api/v1`);
  const portal = user.role === 'USER' ? 'user' : 'admin';
  const response = await client.post(`/auth/${portal}/login`, { email: user.email, password: TEST_PASSWORD });
  assert.equal(response.status, 200);
  return client;
}

const member = (overrides) => ({
  fullName: 'Asha Test',
  age: 40,
  gender: 'FEMALE',
  relationship: 'HEAD',
  education: 'GRADUATE',
  employmentCategory: 'PRIVATE',
  ...overrides,
});
const household = (overrides) => ({
  familyHeadName: 'Asha Test',
  houseNumber: '12-A',
  locality: 'Green Park',
  numberOfPeople: 2,
  members: [member(), member({ fullName: 'Ravi Test', age: 15, relationship: 'SON', gender: 'MALE', employmentCategory: 'STUDENT', category: 'OBC' })],
  ...overrides,
});

before(async () => {
  await startDatabase();
  api = await listen(app);
  officerUser = await createUser({ fullName: 'Officer One' });
  const otherUser = await createUser({ fullName: 'Officer Two' });
  admin = await signIn(await createUser({ role: 'ADMINISTRATOR', fullName: 'Test Admin' }));
  officer = await signIn(officerUser);
  other = await signIn(otherUser);
});
after(async () => {
  api.server.close();
  await stopDatabase();
});

describe('Households', () => {
  let created;

  test('are created with several members, owned by the officer', async () => {
    const response = await officer.post('/households', household({ numberOfPeople: 9 }));
    assert.equal(response.status, 201);
    assert.equal(response.data.numberOfPeople, 2); // counted from the members, head included
    created = response.data;
    assert.equal(created.members.length, 2);
    assert.equal(created.members[1].category, 'OBC');
    assert.equal(String(created.surveyOfficer._id), officerUser.id);
    assert.match(created.members[0].citizenId, /^CTZ-\d{6}$/);
  });

  test('refuse no head, two heads and unknown fields', async () => {
    const noHead = household({ houseNumber: '2', members: [member({ relationship: 'SON' }), member({ relationship: 'SON' })] });
    assert.deepEqual((await officer.post('/households', noHead)).fields, ['members:HEAD_REQUIRED']);
    const twoHeads = household({ houseNumber: '3', members: [member(), member()] });
    assert.deepEqual((await officer.post('/households', twoHeads)).fields, ['members.1.relationship:MULTIPLE_HEADS']);
    assert.equal((await officer.post('/households', { ...household({ houseNumber: '4' }), unknownField: 'x' })).status, 400);
    const badCategory = household({ houseNumber: '5', members: [member({ category: 'ROYAL' }), member({ relationship: 'SON' })] });
    assert.equal((await officer.post('/households', badCategory)).status, 400);
  });

  test('cannot be recorded twice for one house number and locality', async () => {
    const again = await other.post('/households', household({ houseNumber: 'h.no. 12a', locality: 'GREEN PARK' }));
    assert.equal(again.status, 409);
    assert.equal(await Household.countDocuments({ locality: /green park/i }), 1);
  });

  test('can be edited, and a member can be added to an existing one', async () => {
    const edited = await officer.put(`/households/${created._id}`, {
      ...household({ familyHeadName: 'Asha Edited' }),
      members: created.members.map(({ _id, fullName, age, gender, relationship, education, employmentCategory }) => ({
        _id, fullName: fullName === 'Asha Test' ? 'Asha Edited' : fullName, age, gender, relationship, education, employmentCategory,
      })),
      revision: created.revision,
    });
    assert.equal(edited.status, 200, JSON.stringify(edited.fields));
    assert.equal(edited.data.familyHeadName, 'Asha Edited');

    const added = await officer.post(`/households/${created._id}/members`, {
      ...member({ fullName: 'Meena Test', age: 70, relationship: 'MOTHER', employmentCategory: 'RETIRED' }),
      revision: edited.data.revision,
    });
    assert.equal(added.status, 201, JSON.stringify(added.fields));
    const refreshed = await officer.get(`/households/${created._id}`);
    assert.equal(refreshed.data.numberOfPeople, 3);
    assert.equal(refreshed.data.members.length, 3);
    created = refreshed.data;
  });

  test('stale edits are refused', async () => {
    const stale = await officer.put(`/households/${created._id}`, { ...household(), revision: 0 });
    assert.equal(stale.status, 409);
  });
});

describe('Citizens', () => {
  test('are searched by name, house number, locality and citizen ID', async () => {
    const [first] = (await officer.get('/citizens?search=meena')).data;
    assert.equal(first.fullName, 'Meena Test');
    assert.equal((await officer.get('/citizens?search=12a')).meta.total, 3);
    assert.equal((await officer.get('/citizens?search=green')).meta.total, 3);
    assert.equal((await officer.get(`/citizens?search=${first.citizenId}`)).meta.total, 1);
    assert.equal((await officer.get('/citizens?search=nobody')).meta.total, 0);
  });

  test('are filtered by employment and education', async () => {
    assert.equal((await officer.get('/citizens?employmentCategory=STUDENT')).meta.total, 1);
    assert.equal((await officer.get('/citizens?employmentCategory=RETIRED')).meta.total, 1);
    assert.equal((await officer.get('/citizens?education=GRADUATE')).meta.total, 3);
    assert.equal((await officer.get('/citizens?employmentCategory=NOPE')).status, 400);
  });

  test('can be edited and deleted, keeping the household size in step', async () => {
    const [student] = (await officer.get('/citizens?employmentCategory=STUDENT')).data;
    const detail = await officer.get(`/citizens/${student._id}`);
    const { fullName, age, gender, relationship, education } = detail.data;
    const updated = await officer.put(`/citizens/${student._id}`, {
      fullName, age: age + 1, gender, relationship, education, employmentCategory: 'PRIVATE',
      revision: detail.data.household.revision,
    });
    assert.equal(updated.status, 200, JSON.stringify(updated.fields));
    assert.equal(updated.data.employmentCategory, 'PRIVATE');

    assert.equal((await officer.delete(`/citizens/${student._id}`)).status, 200);
    assert.equal(await Citizen.countDocuments({ fullName: 'Ravi Test' }), 0);
    const [{ _id }] = (await officer.get('/households')).data;
    assert.equal((await officer.get(`/households/${_id}`)).data.numberOfPeople, 2);
  });
});

describe('Record access', () => {
  test('officers see only their own records; administrators see all', async () => {
    assert.equal((await other.get('/citizens')).meta.total, 0);
    assert.equal((await other.get('/households')).meta.total, 0);
    const [{ _id }] = (await officer.get('/households')).data;
    assert.equal((await other.get(`/households/${_id}`)).status, 404);
    assert.equal((await other.delete(`/households/${_id}`)).status, 404);
    const [{ _id: citizenId }] = (await officer.get('/citizens')).data;
    assert.equal((await other.get(`/citizens/${citizenId}`)).status, 404);
    assert.equal((await admin.get('/citizens')).meta.total, 2);
    assert.equal((await officer.get('/admin/users')).status, 403);
    assert.equal((await officer.get('/zones')).status, 404);
    assert.equal((await officer.get('/reports')).status, 404);
  });
});

describe('Dashboard', () => {
  test('counts the real records for the officer who owns them', async () => {
    const { data } = await officer.get('/analytics/overview');
    assert.deepEqual([data.citizens, data.households], [2, 1]);
    assert.deepEqual(
      [data.employment.PRIVATE, data.employment.RETIRED, data.employment.STUDENT, data.employment.GOVERNMENT],
      [2 - 1, 1, 0, 0],
    );
    assert.equal(data.education.GRADUATE, 2);
    assert.equal(data.officers, undefined);
    const empty = (await other.get('/analytics/overview')).data;
    assert.deepEqual([empty.citizens, empty.households, empty.employment.PRIVATE], [0, 0, 0]);
  });

  test('gives the administrator everything, with officer-wise counts', async () => {
    await createUser({ status: 'PENDING', fullName: 'Waiting Officer' });
    const { data } = await admin.get('/analytics/overview');
    assert.deepEqual([data.citizens, data.households], [2, 1]);
    assert.deepEqual(
      [data.officers.total, data.officers.pending, data.officers.active, data.officers.inactive],
      [3, 1, 2, 0],
    );
    const mine = data.officers.list.find(({ fullName }) => fullName === 'Officer One');
    assert.deepEqual([mine.citizens, mine.households], [2, 1]);
    assert.equal(data.officers.list.find(({ fullName }) => fullName === 'Officer Two').citizens, 0);
  });
});
