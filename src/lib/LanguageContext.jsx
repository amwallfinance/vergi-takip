import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { LANGUAGES, DEFAULT_LANGUAGE, translate } from "@/lib/i18n";

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [lang, setLangState] = useState(DEFAULT_LANGUAGE);

  const dir = LANGUAGES.find((l) => l.code === lang)?.dir || "ltr";

  // Apply lang/dir to the document element
  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = dir;
  }, [lang, dir]);

  // Load the user's saved language once authenticated
  useEffect(() => {
    if (isAuthenticated && user?.language) {
      setLangState(user.language);
    }
  }, [isAuthenticated, user?.language]);

  const setLang = useCallback(
    async (newLang) => {
      setLangState(newLang);
      const html = document.documentElement;
      html.lang = newLang;
      html.dir = LANGUAGES.find((l) => l.code === newLang)?.dir || "ltr";
      // Persist on the user profile so it survives across sessions/devices
      try {
        await base44.auth.updateMe({ language: newLang });
      } catch (e) {
        // non-blocking; selection still applies for this session
      }
    },
    []
  );

  const t = useCallback((key) => translate(lang, key), [lang]);

  return (
    <LanguageContext.Provider value={{ lang, dir, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLang = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLang must be used within LanguageProvider");
  return ctx;
};