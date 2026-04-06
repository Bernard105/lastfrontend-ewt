import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { translations } from '../i18n/translations';

const STORAGE_KEY = 'ewt_language';
const LanguageContext = createContext(null);

function getInitialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'vi' || saved === 'en') return saved;
  } catch {
    // ignore localStorage read issues
  }

  if (typeof navigator !== 'undefined') {
    const language = String(navigator.language || '').toLowerCase();
    if (language.startsWith('vi')) return 'vi';
  }

  return 'en';
}

function readPath(source, path) {
  return path.split('.').reduce((current, key) => (current && current[key] !== undefined ? current[key] : undefined), source);
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(getInitialLanguage);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // ignore localStorage write issues
    }
    document.documentElement.lang = language === 'vi' ? 'vi' : 'en';
  }, [language]);

  const value = useMemo(() => {
    const dictionary = translations[language] || translations.en;
    return {
      language,
      setLanguage,
      options: [
        { value: 'vi', label: 'Tiếng Việt' },
        { value: 'en', label: 'English' },
      ],
      t: (path, fallback = '', variables = {}) => {
        const template = readPath(dictionary, path) ?? readPath(translations.en, path) ?? fallback ?? path;
        return String(template).replace(/\{(.*?)\}/g, (_, key) => `${variables[key] ?? ''}`);
      },
    };
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
}
