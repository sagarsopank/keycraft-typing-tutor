import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ColorMode } from '../types';
import {
  COLOR_MODE_STORAGE_KEY,
  applyDocumentColorMode,
  getStoredColorMode,
  getSystemColorMode,
  saveColorMode
} from '../utils/themeStorage';

interface ThemeContextValue {
  mode: ColorMode;
  isDark: boolean;
  setMode: (mode: ColorMode) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'light',
  isDark: false,
  setMode: () => {},
  toggleMode: () => {}
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initialPreference] = useState(getStoredColorMode);
  const [mode, setModeState] = useState<ColorMode>(() => initialPreference ?? getSystemColorMode());
  const hasExplicitPreference = useRef(initialPreference !== null);

  useEffect(() => {
    applyDocumentColorMode(mode);
  }, [mode]);

  useEffect(() => {
    const media = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;
    const followDevice = () => {
      if (!hasExplicitPreference.current) {
        const next = getSystemColorMode();
        setModeState(next);
        applyDocumentColorMode(next);
      }
    };
    const syncOtherTab = (event: StorageEvent) => {
      if (event.key !== COLOR_MODE_STORAGE_KEY && event.key !== null) return;
      const preference = getStoredColorMode();
      hasExplicitPreference.current = preference !== null;
      const next = preference ?? getSystemColorMode();
      setModeState(next);
      applyDocumentColorMode(next);
    };
    followDevice();
    media?.addEventListener('change', followDevice);
    window.addEventListener('storage', syncOtherTab);
    return () => {
      media?.removeEventListener('change', followDevice);
      window.removeEventListener('storage', syncOtherTab);
    };
  }, []);

  const setMode = useCallback((next: ColorMode) => {
    hasExplicitPreference.current = true;
    setModeState(next);
    applyDocumentColorMode(next);
    saveColorMode(next);
  }, []);
  const toggleMode = useCallback(() => setMode(mode === 'dark' ? 'light' : 'dark'), [mode, setMode]);
  const value = useMemo(() => ({ mode, isDark: mode === 'dark', setMode, toggleMode }), [mode, setMode, toggleMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
