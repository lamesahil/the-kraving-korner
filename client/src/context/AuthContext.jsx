import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchMe, logoutUser, signInWithGoogle } from '../lib/api';

const AuthContext = createContext(null);

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

export function AuthProvider({ children, gsiStatus = 'ready' }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetchMe();
      setUser(res && res.user ? res.user : null);
      return res && res.user ? res.user : null;
    } catch (_err) {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const signIn = useCallback(async (credential) => {
    setAuthError('');
    try {
      const res = await signInWithGoogle(credential);
      const signedInUser = res && res.user ? res.user : null;
      setUser(signedInUser);
      return signedInUser;
    } catch (err) {
      const msg = err.message || 'Google sign-in failed.';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthError('');
    try {
      await logoutUser();
    } finally {
      setUser(null);
    }
  }, []);

  const value = {
    user,
    loading,
    authError,
    setAuthError,
    googleConfigured: Boolean(GOOGLE_CLIENT_ID),
    gsiStatus: GOOGLE_CLIENT_ID ? gsiStatus : 'unconfigured',
    signIn,
    signOut,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
