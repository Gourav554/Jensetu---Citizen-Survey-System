// Instant feedback only; the server checks everything again. Results are fieldErrors.<code> keys.
// Keep the password and phone rules in step with server/src/utils.

const isBlank = (value) => !String(value ?? '').trim();

export const required = (value) => (isBlank(value) ? 'REQUIRED' : undefined);

export const email = (value) =>
  required(value) ?? (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? undefined : 'INVALID_EMAIL');

export const phone = (value) => {
  if (isBlank(value)) return 'REQUIRED';
  const digits = value.replace(/[\s()-]/g, '').replace(/^(?:\+91|91(?=\d{10}$)|0(?=\d{10}$))/, '');
  return /^[6-9]\d{9}$/.test(digits) ? undefined : 'INVALID_PHONE';
};

export const newPassword = (value) => {
  if (!value) return 'REQUIRED';
  const strong =
    value.length >= 12 &&
    new TextEncoder().encode(value).length <= 72 &&
    [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9\s]/].every((rule) => rule.test(value));
  return strong ? undefined : 'WEAK_PASSWORD';
};

export const matches = (field) => (value, values) =>
  required(value) ?? (value === values[field] ? undefined : 'PASSWORD_MISMATCH');

// rules: { field: (value, values) => code | undefined }
export function validate(values, rules) {
  return Object.fromEntries(
    Object.entries(rules)
      .map(([field, rule]) => [field, rule(values[field], values)])
      .filter(([, code]) => code),
  );
}
