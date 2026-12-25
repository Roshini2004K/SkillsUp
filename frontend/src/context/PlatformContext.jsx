import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { clearCsrfToken } from '../api/client';
import {
  checkBackendHealth,
  fetchAuthProfileApi,
  fetchNotificationsApi,
  fetchSavedCoursesApi,
  logoutUserApi,
  toggleSavedCourseApi,
} from '../api/backendApi';
import {
  CURRENCY_STORAGE_KEY,
  detectCurrencyByEnvironment,
  getCountryConfig,
  readSavedCurrency,
  saveCurrencyPreference,
} from '../services/countryCurrencyService';
import { authService } from '../services/domainServices';
import { PLATFORM_SYNC_EVENT, updatePlatformDb } from '../services/platformStore';

const PlatformContext = createContext(null);

export function PlatformProvider({ children }) {
  const [tick, setTick] = useState(0);
  const [apiUser, setApiUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [savedCourses, setSavedCourses] = useState([]);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [selectedCurrency, setSelectedCurrency] = useState(() => detectCurrencyByEnvironment());
  const [backendHealth, setBackendHealth] = useState({
    checked: false,
    ok: false,
    database: 'unknown',
    message: '',
  });

  const refresh = useCallback(() => {
    setTick((t) => t + 1);
  }, []);

  const refreshAccountSummary = useCallback(async () => {
    try {
      const [saved, notifs] = await Promise.all([
        fetchSavedCoursesApi().catch(() => []),
        fetchNotificationsApi().catch(() => []),
      ]);
      setSavedCourses(Array.isArray(saved) ? saved : []);
      setUnreadNotificationsCount(
        Array.isArray(notifs) ? notifs.filter((n) => !n.read).length : 0
      );
    } catch {
      // Ignore transient errors
    }
  }, []);

  const refreshBackendState = useCallback(async () => {
    setAuthLoading(true);
    try {
      const health = await checkBackendHealth();
      setBackendHealth({
        checked: true,
        ok: Boolean(health.ok),
        database: health.data?.database || (health.ok ? 'connected' : 'unavailable'),
        message: health.message || '',
      });

      if (health.ok) {
        try {
          const profile = await fetchAuthProfileApi();
          const authed = profile?.user || null;
          setApiUser(authed);
          if (authed) {
            await refreshAccountSummary();
          } else {
            setSavedCourses([]);
            setUnreadNotificationsCount(0);
          }
        } catch {
          setApiUser(null);
          setSavedCourses([]);
          setUnreadNotificationsCount(0);
        }
      } else {
        setApiUser(null);
        setSavedCourses([]);
        setUnreadNotificationsCount(0);
      }
    } finally {
      setAuthLoading(false);
    }
  }, [refreshAccountSummary]);

  useEffect(() => {
    const onSync = () => {
      const saved = readSavedCurrency();
      if (saved) setSelectedCurrency(saved);
      setTick((t) => t + 1);
    };
    const onStorage = (e) => {
      if (!e || e.key === CURRENCY_STORAGE_KEY) {
        onSync();
      } else {
        setTick((t) => t + 1);
      }
    };
    window.addEventListener(PLATFORM_SYNC_EVENT, onSync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(PLATFORM_SYNC_EVENT, onSync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    refreshBackendState();
  }, [refreshBackendState]);

  useEffect(() => {
    if (apiUser) {
      refreshAccountSummary();
    }
  }, [apiUser, tick, refreshAccountSummary]);

  const setAuthenticatedUser = useCallback((nextUser) => {
    setApiUser(nextUser || null);
    if (!nextUser) {
      setSavedCourses([]);
      setUnreadNotificationsCount(0);
    }
    setTick((t) => t + 1);
  }, []);

  const toggleSavedCourse = useCallback(async (courseSlug, action = 'toggle') => {
    if (!apiUser || !courseSlug) return null;
    const res = await toggleSavedCourseApi(courseSlug, action);
    if (Array.isArray(res?.savedCourses)) {
      setSavedCourses(res.savedCourses);
    }
    setTick((t) => t + 1);
    return Boolean(res?.saved);
  }, [apiUser]);

  const logoutAuthenticatedUser = useCallback(async () => {
    try {
      await logoutUserApi();
    } catch {
      // Ignore network failure during local session cleanup
    } finally {
      clearCsrfToken();
      setApiUser(null);
      setSavedCourses([]);
      setUnreadNotificationsCount(0);
      authService.logout();
      setTick((t) => t + 1);
    }
  }, []);

  const setCurrency = useCallback((currencyCode) => {
    const saved = saveCurrencyPreference(currencyCode);
    const cfg = getCountryConfig(saved);
    setSelectedCurrency(saved);
    updatePlatformDb((draft) => {
      draft.guestCountryCode = cfg.code;
      return draft;
    });
  }, []);

  const setGuestCountry = useCallback((codeOrCurrency) => {
    const cfg = getCountryConfig(codeOrCurrency);
    saveCurrencyPreference(cfg.currency);
    setSelectedCurrency(cfg.currency);
    updatePlatformDb((draft) => {
      draft.guestCountryCode = cfg.code;
      return draft;
    });
  }, []);

  // Authentication is strictly backed by the PHP API session (never fall back to localStorage users)
  const user = apiUser || null;

  // Priority: explicit user saved localStorage currency choice -> logged-in user country (only when no local override) -> environment detection
  const hasExplicitSaved = Boolean(readSavedCurrency());
  const effectiveConfig = hasExplicitSaved
    ? getCountryConfig(selectedCurrency)
    : user?.countryCode
      ? getCountryConfig(user.countryCode)
      : getCountryConfig(selectedCurrency);

  const value = {
    tick,
    refresh,
    refreshBackendState,
    refreshAccountSummary,
    backendHealth,
    authLoading,
    isApiSession: Boolean(apiUser),
    user,
    apiUser,
    savedCourses,
    unreadNotificationsCount,
    toggleSavedCourse,
    setAuthenticatedUser,
    logoutAuthenticatedUser,
    countryCode: effectiveConfig.code,
    currencyCode: effectiveConfig.currency,
    countryConfig: effectiveConfig,
    setCurrency,
    setGuestCountry,
  };

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error('usePlatform must be used within PlatformProvider');
  }
  return ctx;
}
