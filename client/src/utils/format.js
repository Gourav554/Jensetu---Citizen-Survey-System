const LOCALES = { en: 'en-IN', hi: 'hi-IN' };

export function formatDate(value, language, { withTime = false } = {}) {
  if (!value) return '–';
  return new Intl.DateTimeFormat(LOCALES[language], {
    dateStyle: 'medium',
    ...(withTime && { timeStyle: 'short' }),
  }).format(new Date(value));
}

export const formatNumber = (value, language) => new Intl.NumberFormat(LOCALES[language]).format(value);

// 66.7 becomes "66.7%". Without a target there is nothing to show a share of.
export const formatPercent = (value, language) =>
  value === null || value === undefined ? '–' : `${formatNumber(value, language)}%`;

// The translated error.
export function errorText(t, error) {
  // Outside a form there is no field to show the reasons on, so say them here.
  if (error?.code === 'VALIDATION_ERROR' && error.details?.length > 0) {
    const reasons = [...new Set(error.details.map(({ code }) => code))];
    return [
      t('errors.VALIDATION_ERROR'),
      ...reasons.map((code) => t([`fieldErrors.${code}`, 'fieldErrors.INVALID'])),
    ].join(' ');
  }
  return t([`errors.${error?.code}`, 'errors.UNEXPECTED_RESPONSE']);
}
