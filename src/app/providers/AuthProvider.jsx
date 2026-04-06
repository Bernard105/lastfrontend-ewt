import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../../shared/lib/services';
import { STORAGE_KEYS } from '../../shared/constants/storageKeys';

const AuthContext = createContext(null);

function readInitialSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.authSession);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readInitialSession);
  const [hydrating, setHydrating] = useState(Boolean(readInitialSession()?.token));

  const persist = (nextSession) => {
    setSession(nextSession);
    try {
      if (nextSession) {
        localStorage.setItem(STORAGE_KEYS.authSession, JSON.stringify(nextSession));
      } else {
        localStorage.removeItem(STORAGE_KEYS.authSession);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let active = true;

    if (!session?.token) {
      setHydrating(false);
      return undefined;
    }

    setHydrating(true);
    authService
      .getProfile()
      .then((profile) => {
        if (!active) return;
        persist({ token: session.token, user: profile.user || profile });
      })
      .catch(() => {
        if (!active) return;
        persist(null);
      })
      .finally(() => {
        if (active) setHydrating(false);
      });

    return () => {
      active = false;
    };
  }, [session?.token]);

  const register = async (payload) => authService.register(payload);

  const login = async (email, password) => {
    const response = await authService.login({ email, password });
    persist({ token: response.token, user: response.user });
    return response;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // ignore API logout failure and clear client session anyway
    }
    persist(null);
  };

  const completeSession = (token, user) => persist({ token, user });

  const refreshProfile = async () => {
    const profile = await authService.getProfile();
    persist({ token: session?.token || '', user: profile.user || profile });
    return profile;
  };

  const value = useMemo(
    () => ({
      user: session?.user || null,
      token: session?.token || '',
      isAuthenticated: Boolean(session?.token),
      hydrating,
      register,
      login,
      logout,
      completeSession,
      refreshProfile,
      isDemoMode: false,
    }),
    [session, hydrating]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
