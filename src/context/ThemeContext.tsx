import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppTheme } from '../types';
import {
  applyDocumentTheme,
  getNextTheme,
  getThemeOption,
  getStoredTheme,
  isProfessionalTheme,
  normalizeAppTheme,
  saveThemeToStorage
} from '../utils/themeStorage';

interface ThemeContextValue {
  theme: AppTheme;
  isClay: boolean;
  isProfessional: boolean;
  isDark: boolean;
  setTheme: (nextTheme: AppTheme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'obsidian-gold',
  isClay: false,
  isProfessional: true,
  isDark: true,
  setTheme: () => {},
  toggleTheme: () => {}
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<AppTheme>(() => getStoredTheme());

  useEffect(() => {
    applyDocumentTheme(theme);
    saveThemeToStorage(theme);
  }, [theme]);

  const setTheme = useCallback((nextTheme: AppTheme) => {
    const resolved = normalizeAppTheme(nextTheme);
    setThemeState(resolved);
    applyDocumentTheme(resolved);
    saveThemeToStorage(resolved);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = getNextTheme(prev);
      applyDocumentTheme(next);
      saveThemeToStorage(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      theme,
      isClay: theme === 'claymorphism',
      isProfessional: isProfessionalTheme(theme),
      isDark: getThemeOption(theme).colorScheme === 'dark',
      setTheme,
      toggleTheme
    }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
