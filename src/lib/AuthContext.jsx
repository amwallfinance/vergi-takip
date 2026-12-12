import React, { createContext, useState, useContext, useEffect, useCallback, useRef } from 'react';
import { base44, supabase } from '@/api/base44Client';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const sonOturum = useRef(undefined);

  const checkUserAuth = useCallback(async () => {
    setIsLoadingAuth(true);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        setUser(null);
        setIsAuthenticated(false);
        setAuthError(null);
        return;
      }
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      setIsAuthenticated(true);
      setAuthError(null);
    } catch (error) {
      setUser(null);
      setIsAuthenticated(false);
      if (error.reason === 'user_disabled') {
        setAuthError({ type: 'user_disabled', message: error.message });
      } else if (error.reason === 'user_not_registered') {
        setAuthError({ type: 'user_not_registered', message: error.message });
      } else {
        setAuthError({ type: 'auth_required', message: error.message || 'Authentication required' });
      }
    } finally {
      setIsLoadingAuth(false);
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    checkUserAuth();
    const { data: dinleyici } = supabase.auth.onAuthStateChange((olay, oturum) => {
      const kimlik = oturum?.user?.id || null;
      // yalnızca oturum sahibi değiştiğinde yeniden yükle (token yenilemelerinde değil)
      if (olay === 'SIGNED_IN' || olay === 'SIGNED_OUT' || olay === 'USER_UPDATED') {
        if (sonOturum.current !== kimlik) {
          sonOturum.current = kimlik;
          if (olay === 'SIGNED_IN') supabase.rpc('giris_kaydet').then(() => {}, () => {});
          setTimeout(checkUserAuth, 0);
        }
      }
    });
    return () => dinleyici.subscription.unsubscribe();
  }, [checkUserAuth]);

  const logout = (shouldRedirect = true) => {
    setUser(null);
    setIsAuthenticated(false);
    base44.auth.logout(shouldRedirect);
  };

  const navigateToLogin = () => {
    base44.auth.redirectToLogin(window.location.href);
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated,
      isLoadingAuth,
      isLoadingPublicSettings: false,
      authError,
      appPublicSettings: null,
      authChecked,
      logout,
      navigateToLogin,
      checkUserAuth,
      checkAppState: checkUserAuth,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
