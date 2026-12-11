import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  checkBackendHealth,
  fetchAuthProfileApi,
  logoutUserApi,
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

  const refreshBackendState = useCallback(async () => {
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
        if (profile?.user) {
          setApiUser(profile.user);
        }
      } catch {
        setApiUser(null);
      }
    }
  }, []);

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

  const setAuthenticatedUser = useCallback((nextUser) => {
    setApiUser(nextUser || null);
    setTick((t) => t + 1);
  }, []);

  const logoutAuthenticatedUser = useCallback(async () => {
    try {
      await logoutUserApi();
    } catch {
      // Ignore network failure during local session cleanup
    } finally {
      setApiUser(null);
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

  const localUser = authService.getCurrentUser();
  const user = apiUser || localUser;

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
    backendHealth,
    user,
    apiUser,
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
