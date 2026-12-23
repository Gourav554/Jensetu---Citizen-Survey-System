// Simplified forms of names and addresses, used only to find likely duplicates.

const DEVANAGARI_ZERO = 0x0966;
const HONORIFICS = new Set([
  'shri', 'sri', 'smt', 'shrimati', 'km', 'kumari', 'mr', 'mrs', 'ms', 'dr', 'late',
  'श्री', 'श्रीमती', 'कुमारी', 'डॉ', 'स्व',
]);

// Lower case with ASCII digits.
export const simplify = (text) =>
  String(text ?? '')
    .normalize('NFKC')
    .replace(/[०-९]/g, (digit) => String(digit.codePointAt(0) - DEVANAGARI_ZERO))
    .toLowerCase();

// Letters and digits only.
function tokens(text) {
  return simplify(text)
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);
}

// Word order and titles are ignored: "Shri Ram KUMAR" and "kumar ram" match.
export function personNameKey(name) {
  const words = tokens(name);
  const significant = words.filter((word) => !HONORIFICS.has(word));
  return (significant.length > 0 ? significant : words).sort().join(' ');
}

const localityKey = (locality) => tokens(locality).join(' ');

// "H.No. 12-A", "12 a" and "012/A" match. "1/2" and "12" stay different.
function houseNumberKey(houseNumber) {
  const text = String(houseNumber ?? '')
    .normalize('NFKC')
    .replace(/^\s*(?:(?:house|h)\b[\s.]*)?(?:(?:number|no)\b[\s.:]*)?/i, '')
    .replace(/^\s*(?:मकान|म\.?)\s*(?:नंबर|नं|न)\.?\s*/u, '');
  return tokens(text)
    .map((token) => token.replace(/^0+(?=\d)/, ''))
    .reduce((key, token) => {
      if (!key) return token;
      const bothDigits = /\d$/.test(key) && /^\d/.test(token);
      const bothLetters = !/\d$/.test(key) && !/^\d/.test(token);
      return bothDigits || bothLetters ? `${key}-${token}` : key + token;
    }, '');
}

// undefined until there is enough to compare.
export function addressKey({ locality, houseNumber }) {
  const [place, house] = [localityKey(locality), houseNumberKey(houseNumber)];
  if (!place || !house) return undefined;
  return [place, house].join('|');
}
