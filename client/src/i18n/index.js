import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { readPreference, savePreference } from '../utils/storage.js';
import en from './locales/en.json';
import hi from './locales/hi.json';

const STORAGE_KEY = 'jansetu.language';

export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'हिन्दी' },
];

const isSupported = (code) => LANGUAGES.some((language) => language.code === code);
const saved = readPreference(STORAGE_KEY);
const preferred = navigator.language.split('-')[0];

function setDocumentLanguage(code) {
  document.documentElement.lang = code;
}

i18n.on('languageChanged', setDocumentLanguage);

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, hi: { translation: hi } },
  lng: [saved, preferred].find(isSupported) ?? 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false }, // React escapes values already
});

export function changeLanguage(code) {
  savePreference(STORAGE_KEY, code);
  return i18n.changeLanguage(code);
}

export default i18n;
