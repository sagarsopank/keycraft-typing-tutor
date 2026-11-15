import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { returnFocusToActiveTyping } from '../hooks/useActivityFocus';

interface ThemeSwitcherProps {
  className?: string;
}

/** One appearance control shared by the application and marketing headers. */
export function ThemeSwitcher({ className = '' }: ThemeSwitcherProps) {
  const { isDark, toggleMode } = useTheme();

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    toggleMode();
    // Blur button and return focus to active typing area so keyboard focus does not linger on button
    e.currentTarget.blur();
    requestAnimationFrame(() => {
      returnFocusToActiveTyping();
    });
  };

  return (
    <button
      type="button"
      data-return-to-typing
      className={`kc-mode-toggle inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${className}`}
      onClick={handleClick}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? <Sun className="h-[18px] w-[18px]" aria-hidden="true" /> : <Moon className="h-[18px] w-[18px]" aria-hidden="true" />}
    </button>
  );
}
