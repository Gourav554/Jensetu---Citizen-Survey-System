const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_MOBILE = /^[6-9]\d{9}$/;

// A date-only value entered just after midnight in India is still "tomorrow" in UTC.
const TIMEZONE_ALLOWANCE_MS = 14 * 60 * 60 * 1000;

export const isEmail = (value) => EMAIL.test(value);
export const isMobileNumber = (value) => INDIAN_MOBILE.test(value);
export const isNotFutureDate = (value) => value.getTime() <= Date.now() + TIMEZONE_ALLOWANCE_MS;

// Reduces "+91 98xxx-xxxxx" and "098xxxxxxxx" to ten digits; blank input becomes undefined.
export function normalizeMobileNumber(value) {
  if (value === null || value === undefined) return undefined;
  const compact = String(value).replace(/[\s()-]/g, '');
  if (!compact) return undefined;
  return compact.replace(/^(?:\+91|91(?=\d{10}$)|0(?=\d{10}$))/, '');
}
