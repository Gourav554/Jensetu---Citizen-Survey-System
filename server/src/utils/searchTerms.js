import { simplify } from './matchKeys.js';

// Records keep their searchable words in one indexed array, `searchTerms`. A search finds records
// where every word typed is the beginning of one of them, so it stays fast however many there are.

const MAX_WORDS = 8;
const partsOf = (word) => word.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

// "12-A" becomes "12a" and "HH-000001" becomes "hh000001", but "1/2" must not become "12".
const join = (parts) =>
  parts.reduce((text, part) =>
    /\d$/.test(text) && /^\d/.test(part) ? `${text}-${part}` : text + part, '');

const words = (text) => simplify(text).split(/\s+/).map(partsOf).filter((parts) => parts.length > 0);

// whole: values also found when typed without their spaces, such as house numbers.
export function searchTermsFor(texts, whole = []) {
  const terms = new Set();
  for (const parts of [...texts, ...whole].flatMap(words)) {
    terms.add(join(parts));
    for (const part of parts) terms.add(part);
  }
  for (const value of whole) {
    const parts = words(value).flat();
    if (parts.length > 0) terms.add(join(parts));
  }
  return [...terms];
}

export function searchTermsFilter(search) {
  if (!search) return {};
  const typed = words(search).map(join).slice(0, MAX_WORDS);
  if (typed.length === 0) return { searchTerms: { $in: [] } }; // only punctuation: matches nothing
  return { $and: typed.map((word) => ({ searchTerms: new RegExp(`^${word}`, 'u') })) };
}
