import React, { createContext, useState, useContext, useCallback, useEffect } from 'react';
import { translations } from '../i18n/translations';

const LanguageContext = createContext(null);

const STORAGE_KEY = 'insightai_lang';

const normalizeLang = (value) => (value === 'tr' ? 'tr' : 'en');

const resolvePath = (obj, path) => {
  if (!obj || !path) return undefined;
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
};

export const LanguageProvider = ({ children }) => {
  const [lang, setLangState] = useState(() => normalizeLang(localStorage.getItem(STORAGE_KEY)));

  const setLang = useCallback((nextLang) => {
    const normalized = normalizeLang(nextLang);
    localStorage.setItem(STORAGE_KEY, normalized);
    setLangState(normalized);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next = prev === 'en' ? 'tr' : 'en';
      localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
  }, [lang]);

  const t = useCallback(
    (key, vars = {}) => {
      const value =
        resolvePath(translations[lang], key) ?? resolvePath(translations.en, key) ?? key;
      if (typeof value !== 'string') return value;
      return value.replace(/\{\{(\w+)\}\}/g, (_, name) =>
        vars[name] !== undefined ? String(vars[name]) : ''
      );
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
