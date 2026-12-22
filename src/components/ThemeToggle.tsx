/**
 * ThemeToggle — Preact component that toggles light/dark theme.
 *
 * Persists the user's choice in localStorage. Defaults to system
 * preference via `prefers-color-scheme`.
 *
 * Task 2.4.
 */

import type { JSX } from 'preact';
import { useState, useEffect } from 'preact/hooks';

type Theme = 'light' | 'dark';

const STORAGE_KEY = 'calculanf-theme';

/**
 * Detects the current theme from localStorage or system preference.
 */
function getInitialTheme(): Theme {
  if (typeof window === 'undefined') {
    return 'light';
  }

  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === 'dark' || stored === 'light') {
    return stored;
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Applies the theme to the document's data-theme attribute.
 */
function applyTheme(theme: Theme): void {
  if (theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
}

/**
 * ThemeToggle — renders a button that switches between light and dark themes.
 * The choice is persisted in localStorage.
 */
export default function ThemeToggle(): JSX.Element {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const toggle = (): void => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  // Render nothing but side-effects; the button is injected via a portal-like approach.
  // Instead, we render a simple button styled as a theme toggle icon.
  return (
    <button
      class="theme-toggle"
      onClick={toggle}
      aria-label={theme === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro'}
      title={theme === 'light' ? 'Tema escuro' : 'Tema claro'}
    >
      {theme === 'light' ? '🌙' : '☀️'}
    </button>
  );
}
