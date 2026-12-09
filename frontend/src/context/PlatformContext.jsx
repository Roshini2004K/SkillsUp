import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  checkBackendHealth,
  fetchAuthProfileApi,
  logoutUserApi,
} from '../api/backendApi';
import { getCountryConfig } from '../services/countryCurrencyService';
import { authService } from '../services/domainServices';
import { PLATFORM_SYNC_EVENT, readPlatformDb, updatePlatformDb } from '../services/platformStore';

const PlatformContext = createContext(null);

export function PlatformProvider({ children }) {
  const [tick, setTick] = useState(0);
  const [apiUser, setApiUser] = useState(null);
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
    const onSync = () => setTick((t) => t + 1);
    window.addEventListener(PLATFORM_SYNC_EVENT, onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener(PLATFORM_SYNC_EVENT, onSync);
      window.removeEventListener('storage', onSync);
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

  const db = readPlatformDb();
  const localUser = authService.getCurrentUser();
  const user = apiUser || localUser;
  const activeCountryCode = user?.countryCode || db.guestCountryCode || 'IN';
  const countryConfig = getCountryConfig(activeCountryCode);

  const setGuestCountry = useCallback((code) => {
    updatePlatformDb((draft) => {
      draft.guestCountryCode = getCountryConfig(code).code;
      return draft;
    });
  }, []);

  const value = {
    tick,
    refresh,
    refreshBackendState,
    backendHealth,
    user,
    apiUser,
    setAuthenticatedUser,
    logoutAuthenticatedUser,
    countryCode: countryConfig.code,
    currencyCode: countryConfig.currency,
    countryConfig,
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
