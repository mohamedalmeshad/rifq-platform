import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import axiosClient, {
  AUTH_EXPIRED_EVENT,
  AUTH_STORAGE_KEY,
  clearStoredSession,
  getStoredSession,
} from '../api/axiosClient';
import { clearQueryCache } from '../cache/queryCache';
import { ROLE_HOME_PATHS } from '../utils/formatters';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(() => getStoredSession());
  const [studentMeta, setStudentMeta] = useState(null);
  const [branchMeta, setBranchMeta] = useState(null);
  const [isInitializing, setIsInitializing] = useState(Boolean(getStoredSession()?.accessToken));

  const persistSession = useCallback((nextSession, remember = true) => {
    clearStoredSession();
    if (!nextSession) return;
    try {
      const targetStorage = remember ? localStorage : sessionStorage;
      targetStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextSession));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const hydrateRoleMetadata = useCallback(async (user) => {
    if (!user) {
      setStudentMeta(null);
      setBranchMeta(null);
      return;
    }

    try {
      if (user.role === 'STUDENT' && user.profileId) {
        const res = await axiosClient.get(`/students/${user.profileId}`);
        setStudentMeta(res.data?.data || null);
      } else {
        setStudentMeta(null);
      }

      if (user.role === 'MANAGER' && user.branchId) {
        const res = await axiosClient.get(`/branches/${user.branchId}`);
        setBranchMeta(res.data?.data || null);
      } else {
        setBranchMeta(null);
      }
    } catch {
      // Non-fatal metadata enrichment
    }
  }, []);

  useEffect(() => {
    const handleExpired = () => {
      clearQueryCache();
      setSession(null);
      setStudentMeta(null);
      setBranchMeta(null);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, []);

  useEffect(() => {
    let active = true;
    const stored = getStoredSession();

    if (!stored?.accessToken) {
      setIsInitializing(false);
      return undefined;
    }

    const verifySession = async () => {
      try {
        const res = await axiosClient.get('/auth/me');
        const verifiedUser = res.data?.data?.user;
        if (!active) return;

        if (verifiedUser) {
          const updatedSession = {
            ...stored,
            user: verifiedUser,
          };
          const useLocal = Boolean(localStorage.getItem(AUTH_STORAGE_KEY));
          persistSession(updatedSession, useLocal);
          setSession(updatedSession);
          await hydrateRoleMetadata(verifiedUser);
        }
      } catch {
        if (active) {
          clearStoredSession();
          setSession(null);
        }
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    };

    verifySession();
    return () => {
      active = false;
    };
  }, [hydrateRoleMetadata, persistSession]);

  const login = useCallback(
    async ({ email, password, remember = true }) => {
      clearQueryCache();
      const response = await axiosClient.post('/auth/login', {
        email: email.trim().toLowerCase(),
        password,
      });

      const payload = response.data?.data;
      const nextSession = {
        accessToken: payload.accessToken,
        expiresIn: payload.expiresIn,
        user: payload.user,
      };

      clearQueryCache();
      persistSession(nextSession, remember);
      setSession(nextSession);
      hydrateRoleMetadata(payload.user);

      return {
        user: payload.user,
        redirectPath: ROLE_HOME_PATHS[payload.user?.role] || '/login',
      };
    },
    [hydrateRoleMetadata, persistSession]
  );

  const logout = useCallback(async () => {
    try {
      if (session?.accessToken) {
        await axiosClient.post('/auth/logout', {});
      }
    } catch {
      // Ignore network/token errors during logout
    } finally {
      clearQueryCache();
      clearStoredSession();
      setSession(null);
      setStudentMeta(null);
      setBranchMeta(null);
    }
  }, [session?.accessToken]);

  const value = useMemo(
    () => ({
      user: session?.user || null,
      accessToken: session?.accessToken || null,
      isAuthenticated: Boolean(session?.accessToken && session?.user),
      isInitializing,
      studentMeta,
      branchMeta,
      login,
      logout,
      homePath: session?.user?.role ? ROLE_HOME_PATHS[session.user.role] || '/login' : '/login',
    }),
    [branchMeta, isInitializing, login, logout, session, studentMeta]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
};
