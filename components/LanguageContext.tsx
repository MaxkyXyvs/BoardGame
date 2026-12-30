'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

type Language = 'th' | 'la';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('la');

  useEffect(() => {
    // Load language from localStorage if available, defaulting to Lao ('la')
    const savedLang = localStorage.getItem('werewolf_language') as Language;
    if (savedLang && (savedLang === 'th' || savedLang === 'la')) {
      setLanguageState(savedLang);
    } else {
      setLanguageState('la');
      localStorage.setItem('werewolf_language', 'la');
    }
  }, []);

  useEffect(() => {
    // Dynamically update document lang and apply Noto Sans Lao as primary font for Lao language
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language === 'la' ? 'lo' : 'th';
      if (language === 'la') {
        document.body.style.fontFamily = 'var(--font-noto-lao), sans-serif';
      } else {
        document.body.style.fontFamily = 'var(--font-kanit), sans-serif';
      }
    }
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('werewolf_language', lang);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
