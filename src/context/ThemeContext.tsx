import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppTheme } from '../types';
import {
  applyDocumentTheme,
  getStoredTheme,
  normalizeAppTheme,
  saveThemeToStorage
} from '../utils/themeStorage';

interface ThemeContextValue {
  theme: AppTheme;
  isDarkNeon: boolean;
  isClay: boolean;
  setTheme: (nextTheme: AppTheme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'dark-neon',
  isDarkNeon: true,
  isClay: false,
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
      const next: AppTheme =
        prev === 'dark-neon'
          ? 'glass-light'
          : prev === 'glass-light'
          ? 'claymorphism'
          : 'dark-neon';
      applyDocumentTheme(next);
      saveThemeToStorage(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      theme,
      isDarkNeon: theme === 'dark-neon',
      isClay: theme === 'claymorphism',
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
