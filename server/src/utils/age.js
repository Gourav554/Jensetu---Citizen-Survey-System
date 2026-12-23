// Completed years between two dates.
export function completedYears(from, to = new Date()) {
  const years = to.getUTCFullYear() - from.getUTCFullYear();
  const beforeAnniversary =
    to.getUTCMonth() < from.getUTCMonth() ||
    (to.getUTCMonth() === from.getUTCMonth() && to.getUTCDate() < from.getUTCDate());
  return Math.max(0, beforeAnniversary ? years - 1 : years);
}

// The same calendar day a number of years earlier, at midnight UTC.
export function yearsBefore(years, date = new Date()) {
  const month = date.getUTCMonth();
  const result = new Date(Date.UTC(date.getUTCFullYear() - years, month, date.getUTCDate()));
  // 29 February does not exist in most years.
  if (result.getUTCMonth() !== month) result.setUTCDate(0);
  return result;
}
