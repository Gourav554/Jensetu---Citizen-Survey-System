import Household from '../models/Household.js';
import ApiError from '../utils/ApiError.js';
import { addressKey } from '../utils/matchKeys.js';

// Active households with the same house number and locality as this one.
async function findSameAddress(household) {
  if (!household.addressKey) return [];
  return Household.find({ addressKey: household.addressKey, _id: { $ne: household._id } }).select(
    'householdId familyHeadName',
  );
}

// Sets the address key before a save, and refuses a house number and locality already recorded.
export async function applyDuplicateRules(household) {
  const key = addressKey(household);
  household.addressKey = key;
  if (!key) {
    household.uniqueAddressKey = undefined;
    return;
  }
  const conflicts = await findSameAddress(household);
  if (conflicts.length > 0) {
    throw ApiError.duplicateHousehold(
      conflicts.map(({ _id, householdId, familyHeadName }) => ({ _id, householdId, familyHeadName })),
    );
  }
  household.uniqueAddressKey = key;
}
