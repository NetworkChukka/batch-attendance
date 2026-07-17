import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import si from './si.json';

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    si: { translation: si },
  },
  lng: localStorage.getItem('batch-lang') || 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export function setLanguage(lng) {
  i18n.changeLanguage(lng);
  localStorage.setItem('batch-lang', lng);
  document.documentElement.lang = lng;
}

export default i18n;
