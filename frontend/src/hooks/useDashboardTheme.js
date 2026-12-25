import { useCallback, useEffect, useState } from 'react';

export const THEME_STORAGE_KEYS = {
  learner: 'skillspath_theme_learner',
  admin: 'skillspath_theme_admin',
};

const THEME_CHANGE_EVENT = 'skillspath-dashboard-theme-change';

export function normalizeDashboardTheme(value) {
  return value === 'dark' ? 'dark' : 'light';
}

export function getDashboardThemeStorageKey(scope) {
  return scope === 'admin' ? THEME_STORAGE_KEYS.admin : THEME_STORAGE_KEYS.learner;
}

export function readStoredDashboardTheme(scope) {
  if (typeof window === 'undefined') return 'light';
  try {
    const key = getDashboardThemeStorageKey(scope);
    const saved = window.localStorage.getItem(key);
    return normalizeDashboardTheme(saved);
  } catch {
    return 'light';
  }
}

export function writeStoredDashboardTheme(scope, theme) {
  const normalized = normalizeDashboardTheme(theme);
  if (typeof window === 'undefined') return normalized;
  try {
    const key = getDashboardThemeStorageKey(scope);
    window.localStorage.setItem(key, normalized);
    window.dispatchEvent(
      new CustomEvent(THEME_CHANGE_EVENT, {
        detail: { scope: scope === 'admin' ? 'admin' : 'learner', theme: normalized },
      })
    );
  } catch {
    // Ignore storage errors (e.g. private mode restrictions)
  }
  return normalized;
}

/**
 * Manages independent Light/Dark theme state for Learner vs Admin dashboards.
 * Syncs with localStorage, cross-component events, and <html data-dashboard-theme>.
 */
export function useDashboardTheme(scope = 'learner') {
  const normalizedScope = scope === 'admin' ? 'admin' : 'learner';
  const [theme, setThemeState] = useState(() => readStoredDashboardTheme(normalizedScope));

  useEffect(() => {
    setThemeState(readStoredDashboardTheme(normalizedScope));
  }, [normalizedScope]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const root = document.documentElement;
    root.setAttribute('data-dashboard-theme', theme);
    root.setAttribute('data-dashboard-scope', normalizedScope);
    return () => {
      if (root.getAttribute('data-dashboard-scope') === normalizedScope) {
        root.removeAttribute('data-dashboard-theme');
        root.removeAttribute('data-dashboard-scope');
      }
    };
  }, [theme, normalizedScope]);

  useEffect(() => {
    const onThemeEvent = (event) => {
      const detail = event?.detail;
      if (detail && detail.scope === normalizedScope) {
        setThemeState(normalizeDashboardTheme(detail.theme));
      }
    };
    const onStorage = (event) => {
      const key = getDashboardThemeStorageKey(normalizedScope);
      if (event.key === key) {
        setThemeState(normalizeDashboardTheme(event.newValue));
      }
    };
    window.addEventListener(THEME_CHANGE_EVENT, onThemeEvent);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, onThemeEvent);
      window.removeEventListener('storage', onStorage);
    };
  }, [normalizedScope]);

  const setTheme = useCallback(
    (nextTheme) => {
      const normalized = writeStoredDashboardTheme(normalizedScope, nextTheme);
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-dashboard-theme', normalized);
        document.documentElement.setAttribute('data-dashboard-scope', normalizedScope);
      }
      setThemeState(normalized);
    },
    [normalizedScope]
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  return {
    scope: normalizedScope,
    theme,
    isDark: theme === 'dark',
    setTheme,
    toggleTheme,
  };
}
