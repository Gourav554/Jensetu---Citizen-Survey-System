// A case-insensitive "contains" filter. Special characters are matched literally.
export function searchFilter(search, fields) {
  if (!search) return {};
  const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  return { $or: fields.map((field) => ({ [field]: pattern })) };
}

// Indexes that sort text must use the same collation, or MongoDB cannot use them.
export const TEXT_ORDER = { locale: 'en', numericOrdering: true }; // ward 2 before ward 10

// With it, MongoDB cannot use the other indexes, so it is asked for only where text is sorted.
const TEXT_FIELDS = ['code', 'wardNumber', 'fullName', 'familyHeadName'];

export async function paginate(model, filter, { page, limit, sort, populate = [], select }) {
  const sortsText = TEXT_FIELDS.some((field) => field in sort);
  const [items, total] = await Promise.all([
    model
      .find(filter)
      .sort(sort)
      .collation(sortsText ? TEXT_ORDER : undefined)
      .skip((page - 1) * limit)
      .limit(limit)
      .select(select)
      .populate(populate),
    model.countDocuments(filter),
  ]);
  return { items, meta: { page, limit, total, pages: Math.ceil(total / limit) } };
}
