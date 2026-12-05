import React, { createContext, useContext, useEffect } from "react";
import { useTranslation } from "react-i18next";
import "../lib/i18n";

export type Language = "en" | "pt";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string, replacements?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t: i18nT, i18n } = useTranslation();

  // Normalize language code (e.g. "pt-AO" or "pt-PT" -> "pt")
  const rawLang = (i18n.resolvedLanguage || i18n.language || "en").slice(0, 2).toLowerCase();
  const language: Language = rawLang === "pt" ? "pt" : "en";

  // Keep <html lang="..."> synchronized; URL routing (/$lang under BASE_URL) is owned by TanStack Router
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = (lang: Language) => {
    i18n.changeLanguage(lang);
  };

  const toggleLanguage = () => {
    setLanguage(language === "pt" ? "en" : "pt");
  };

  const t = (key: string, replacements?: Record<string, string | number>): string => {
    return i18nT(key, replacements as Record<string, unknown>) as string;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};
