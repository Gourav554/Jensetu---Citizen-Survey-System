import './helpers/env.js';
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import mongoose from 'mongoose';
import {
  AuditLog,
  Citizen,
  Household,
  LoginHistory,
  User,
} from '../src/models/index.js';
import { startDatabase, stopDatabase } from './helpers/database.js';
import {
  citizenInput,
  createCitizen,
  createHousehold,
  createUser,
  householdInput,
  TEST_PASSWORD,
} from './helpers/factories.js';

const invalidOn = (...fields) => (error) => {
  assert.equal(error.name, 'ValidationError', error.stack);
  assert.deepEqual(Object.keys(error.errors).sort(), fields.sort());
  return true;
};
const duplicate = { code: 11000 };
const DAY_MS = 86_400_000;

before(startDatabase);
after(stopDatabase);

describe('User', () => {
  test('stores a hash and never returns the password', async () => {
    const user = await createUser();
    assert.equal((await User.findById(user._id)).password, undefined);
    assert.equal('password' in user.toJSON(), false);

    const full = await User.findById(user._id).select('+password');
    assert.notEqual(full.password, TEST_PASSWORD);
    assert.equal(await full.checkPassword(TEST_PASSWORD), true);
    assert.equal(await full.checkPassword('wrong'), false);
  });

  test('keeps the hash when other fields are saved', async () => {
    const { _id } = await createUser();
    const user = await User.findById(_id).select('+password');
    const { password } = user;
    user.fullName = 'Renamed';
    await user.save();
    assert.equal((await User.findById(_id).select('+password')).password, password);
  });

  test('refuses writes that would store a plain password', async () => {
    const { _id } = await createUser();
    const refusal = /so that passwords are hashed/;
    await assert.rejects(User.updateOne({ _id }, { password: 'x' }), refusal);
    await assert.rejects(User.findByIdAndUpdate(_id, { $set: { password: 'x' } }), refusal);
    await assert.rejects(User.insertMany([{ password: 'x' }]), refusal);
  });

  test('rejects weak passwords without repeating them, and unknown roles', async () => {
    await assert.rejects(createUser({ password: 'abc' }), (error) => {
      assert.doesNotMatch(error.message, /abc/);
      return invalidOn('password')(error);
    });
    await assert.rejects(createUser({ role: 'SUPERVISOR' }), invalidOn('role'));
  });

  test('has a case-insensitive unique email, even after deletion', async () => {
    const user = await createUser({ email: 'Same@Example.test' });
    await user.softDelete();
    await assert.rejects(createUser({ email: 'same@example.TEST' }), duplicate);
  });
});

describe('Unique IDs', () => {
  test('are distinct under concurrency and permanent', async () => {
    const base = await householdInput();
    const households = await Promise.all(Array.from({ length: 20 }, () => Household.create(base)));
    const ids = new Set(households.map((h) => h.householdId));
    assert.equal(ids.size, 20);
    for (const id of ids) assert.match(id, /^HH-\d{6}$/);

    const [first] = households;
    const original = first.householdId;
    first.householdId = 'HH-999999';
    await first.save();
    assert.equal((await Household.findById(first._id)).householdId, original);
  });

  test('are assigned by insertMany too', async () => {
    const household = await createHousehold();
    const citizens = await Citizen.insertMany([
      citizenInput(household._id),
      citizenInput(household._id, { relationship: 'SON' }),
    ]);
    for (const citizen of citizens) assert.match(citizen.citizenId, /^CTZ-\d{6}$/);
  });
});

describe('Soft delete', () => {
  test('hides records from queries, and can include or restore them', async () => {
    const admin = await createUser();
    const household = await createHousehold();
    const { _id } = household;
    const aggregate = () => Household.aggregate([{ $match: { _id } }]);
    await household.softDelete(admin._id);

    assert.equal(await Household.findById(_id), null);
    assert.equal(await Household.countDocuments({ _id }), 0);
    assert.equal((await aggregate()).length, 0);
    assert.equal((await aggregate().option({ withDeleted: true })).length, 1);
    assert.equal((await Household.updateOne({ _id }, { familyHeadName: 'Changed' })).matchedCount, 0);

    const deleted = await Household.findById(_id).setOptions({ withDeleted: true });
    assert.ok(deleted.deletedAt instanceof Date);
    assert.deepEqual(deleted.deletedBy, admin._id);

    await deleted.restore();
    assert.ok(await Household.findById(_id));
  });

  test('can populate a deleted reference on request', async () => {
    const household = await createHousehold();
    const officer = await User.findById(household.surveyOfficer);
    await officer.softDelete();
    const hidden = await Household.findById(household._id).populate('surveyOfficer');
    assert.equal(hidden.surveyOfficer, null);
    const shown = await Household.findById(household._id).populate({
      path: 'surveyOfficer',
      options: { withDeleted: true },
    });
    assert.equal(shown.surveyOfficer.userId, officer.userId);
  });
});

describe('Household', () => {
  test('applies defaults and normalises the contact number', async () => {
    const household = await createHousehold({ contactNumber: '+91 90000-00000' });
    assert.equal(household.contactNumber, '9000000000');
    assert.ok(household.surveyDate && household.createdAt && household.updatedAt);
  });

  test('needs a family head, house number, locality, size and officer', async () => {
    await assert.rejects(
      Household.create({}),
      invalidOn('familyHeadName', 'houseNumber', 'locality', 'numberOfPeople', 'surveyOfficer'),
    );
  });

  test('rejects invalid values and an officer who is not a USER', async () => {
    await assert.rejects(
      createHousehold({ numberOfPeople: 0, ownership: 'LEASED', contactNumber: '12345' }),
      invalidOn('numberOfPeople', 'ownership', 'contactNumber'),
    );
    const admin = await createUser({ role: 'ADMINISTRATOR' });
    await assert.rejects(createHousehold({ surveyOfficer: admin._id }), invalidOn('surveyOfficer'));
  });
});

describe('Citizen', () => {
  test('works out age from date of birth, which overrides a typed age', async () => {
    const household = await createHousehold();
    const now = new Date();
    const twentyYearsAgo = (dayOffset) =>
      new Date(Date.UTC(now.getUTCFullYear() - 20, now.getUTCMonth(), now.getUTCDate() + dayOffset));
    const birthdayToday = await createCitizen(household._id, {
      dateOfBirth: twentyYearsAgo(0),
      age: 55,
    });
    assert.equal(birthdayToday.age, 20);
    const birthdayTomorrow = await createCitizen(household._id, {
      dateOfBirth: twentyYearsAgo(1),
      age: undefined,
      relationship: 'SON',
    });
    assert.equal(birthdayTomorrow.age, 19);
  });

  test('accepts age alone and brings it up to date', async () => {
    const household = await createHousehold();
    const citizen = await createCitizen(household._id, { age: 40 });
    assert.equal(citizen.currentAge, 40);
    citizen.ageRecordedAt = new Date(Date.now() - 800 * DAY_MS);
    assert.equal(citizen.currentAge, 42);
  });

  test('needs an age or date of birth, and a real household', async () => {
    const household = await createHousehold();
    await assert.rejects(createCitizen(household._id, { age: undefined }), invalidOn('age'));
    await assert.rejects(
      createCitizen(new mongoose.Types.ObjectId()),
      invalidOn('household', 'surveyOfficer'),
    );
  });

  test('allows one head per household', async () => {
    const household = await createHousehold();
    const head = await createCitizen(household._id);
    await createCitizen(household._id, { relationship: 'SON' });
    await createCitizen(household._id, { relationship: 'SON' });
    await assert.rejects(createCitizen(household._id), duplicate);
    await head.softDelete();
    await createCitizen(household._id);
    assert.equal((await Household.findById(household._id).populate('citizens')).citizens.length, 3);
  });

  test('accepts every specified employment category and no others', async () => {
    const { _id } = await createHousehold();
    for (const employmentCategory of [
      'PRIVATE', 'BUSINESS', 'GOVERNMENT', 'UNEMPLOYED', 'STUDENT', 'RETIRED', 'OTHER',
    ]) {
      await new Citizen(citizenInput(_id, { employmentCategory })).validate();
    }
    await assert.rejects(createCitizen(_id, { employmentCategory: 'X' }), invalidOn('employmentCategory'));
  });
});

describe('AuditLog and LoginHistory', () => {
  test('audit entries cannot be changed or deleted', async () => {
    const entry = await AuditLog.create({ actorRole: 'SYSTEM', action: 'USER_APPROVED', entityType: 'User' });
    const refusal = /cannot be changed or deleted/;
    entry.action = 'USER_REJECTED';
    await assert.rejects(entry.save(), refusal);
    await assert.rejects(async () => entry.deleteOne(), refusal);
    await assert.rejects(AuditLog.updateOne({ _id: entry._id }, { action: 'USER_REJECTED' }), refusal);
    await assert.rejects(AuditLog.deleteMany({}), refusal);
    assert.equal((await AuditLog.findById(entry._id)).action, 'USER_APPROVED');
    await assert.rejects(
      AuditLog.create({ actorRole: 'SYSTEM', action: 'SOMETHING_ELSE', entityType: 'User' }),
      invalidOn('action'),
    );
  });

  test('a failed login needs a reason', async () => {
    const input = { email: 'nobody@example.test', status: 'FAILED' };
    await assert.rejects(LoginHistory.create(input), invalidOn('failureReason'));
    await LoginHistory.create({ ...input, failureReason: 'INVALID_CREDENTIALS' });
  });
});

test('a filter on an unknown field is an error, not a wider match', async () => {
  await assert.rejects(async () => Household.deleteMany({ notAField: 1 }), /notAField/);
});
