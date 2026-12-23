import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { LABELLED_ENUMS, LANGUAGES } from '../../server/src/constants/enums.js';
import { FIELD_ERRORS } from '../../server/src/constants/fieldErrors.js';

const CLIENT = fileURLToPath(new URL('../src', import.meta.url));
const SERVER = fileURLToPath(new URL('../../server/src', import.meta.url));

const load = (code) => JSON.parse(readFileSync(`${CLIENT}/i18n/locales/${code}.json`, 'utf8'));
const locales = Object.fromEntries(LANGUAGES.map((code) => [code, load(code)]));
const readSource = (cwd, pattern) =>
  globSync(pattern, { cwd }).map((file) => readFileSync(`${cwd}/${file}`, 'utf8')).join('\n');
const findAll = (source, pattern) => [...new Set([...source.matchAll(pattern)].map((match) => match[1]))];

const flatten = (node, path = '') =>
  Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'string' ? [[path + key, value]] : flatten(value, `${path}${key}.`),
  );
const english = new Map(flatten(locales.en));

test('every language has the same keys, placeholders and no empty text', () => {
  const placeholders = (text) => (text.match(/{{\w+}}/g) ?? []).sort();
  for (const [code, locale] of Object.entries(locales)) {
    const entries = flatten(locale);
    assert.deepEqual(entries.map(([key]) => key).sort(), [...english.keys()].sort(), code);
    for (const [key, text] of entries) {
      assert.ok(text.trim(), `${code}: ${key}`);
      assert.deepEqual(placeholders(text), placeholders(english.get(key)), `${code}: ${key}`);
    }
  }
});

test('every stored value has a label', () => {
  for (const [name, values] of Object.entries(LABELLED_ENUMS)) {
    assert.deepEqual(Object.keys(locales.en.enums[name]).sort(), Object.values(values).sort(), name);
  }
});

test('every key written in the code exists', () => {
  const source = readSource(CLIENT, '**/*.{js,jsx}');
  const keys = [
    ...findAll(source, /\bt\(\s*'([\w.]+)'/g),
    ...findAll(source, /\bt\([^()'`]*\? '([\w.]+)'/g),
    ...findAll(source, /(?:labelKey|crumb): '([\w.]+)'/g),
  ];
  assert.ok(keys.length > 80);
  const missing = keys.filter((key) => !english.has(key) && !english.has(`${key}_other`));
  assert.deepEqual(missing, []);
});

test('every error code the server sends has a translation', () => {
  const source = readSource(SERVER, '**/*.js');
  const errors = findAll(source, /new ApiError\(\s*\d+,\s*'([A-Z_]+)'/g);
  assert.ok(errors.length > 8);
  assert.deepEqual(errors.filter((code) => !locales.en.errors[code]), []);
  assert.deepEqual(Object.keys(FIELD_ERRORS).sort(), Object.keys(locales.en.fieldErrors).sort());
});
