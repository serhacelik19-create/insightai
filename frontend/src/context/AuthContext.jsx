import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

const DEFAULT_USER = {
  email: '',
  businessName: 'My Business',
  businessType: 'general',
  currency: 'USD',
  cashBalance: 0,
  language: 'en',
};

const readStoredUser = () => ({
  email: localStorage.getItem('user_email') || '',
  businessName: localStorage.getItem('business_name') || DEFAULT_USER.businessName,
  businessType: localStorage.getItem('business_type') || DEFAULT_USER.businessType,
  currency: localStorage.getItem('business_currency') || DEFAULT_USER.currency,
  cashBalance: Number(localStorage.getItem('business_cash_balance') || 0),
  language: localStorage.getItem('insightai_lang') === 'tr' ? 'tr' : 'en',
});

const persistUser = (userObj) => {
  if (userObj.email !== undefined) localStorage.setItem('user_email', userObj.email || '');
  if (userObj.businessName !== undefined) {
    localStorage.setItem('business_name', userObj.businessName || DEFAULT_USER.businessName);
  }
  if (userObj.businessType !== undefined) {
    localStorage.setItem('business_type', userObj.businessType || DEFAULT_USER.businessType);
  }
  if (userObj.currency !== undefined) {
    localStorage.setItem('business_currency', userObj.currency || DEFAULT_USER.currency);
  }
  if (userObj.cashBalance !== undefined) {
    localStorage.setItem('business_cash_balance', String(Number(userObj.cashBalance) || 0));
  }
  if (userObj.language !== undefined) {
    localStorage.setItem('insightai_lang', userObj.language === 'tr' ? 'tr' : 'en');
  }
};

const clearStoredUser = () => {
  localStorage.removeItem('user_email');
  localStorage.removeItem('business_name');
  localStorage.removeItem('business_type');
  localStorage.removeItem('business_currency');
  localStorage.removeItem('business_cash_balance');
};

const mapBackendUser = (raw = {}) => ({
  email: raw.email || '',
  businessName: raw.business_name || DEFAULT_USER.businessName,
  businessType: raw.business_type || DEFAULT_USER.businessType,
  currency: raw.currency || DEFAULT_USER.currency,
  cashBalance: Number(raw.cash_balance ?? 0),
  language: raw.language === 'tr' ? 'tr' : 'en',
});

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState('');
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    api.logout().catch(() => {});
    clearStoredUser();
    setToken('');
    setUser(DEFAULT_USER);
  }, []);

  useEffect(() => {
    const handleAuthError = () => {
      clearStoredUser();
      setToken('');
      setUser(DEFAULT_USER);
    };
    window.addEventListener('auth-error', handleAuthError);
    return () => window.removeEventListener('auth-error', handleAuthError);
  }, []);

  useEffect(() => {
    let mounted = true;
    const verifySession = async () => {
      try {
        const data = await api.getMe();
        if (!mounted) return;
        const mapped = mapBackendUser(data);
        persistUser(mapped);
        setToken('authenticated');
        setUser(mapped);
      } catch {
        if (!mounted) return;
        setToken('');
        setUser(DEFAULT_USER);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    verifySession();
    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    try {
      const data = await api.login(email, password);
      const mapped = mapBackendUser(data.user || {});
      persistUser(mapped);
      setToken('authenticated');
      setUser(mapped);
      return data;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(
    async (
      email,
      password,
      businessName,
      businessType,
      currency = 'USD',
      cashBalance = 0,
      language = 'en'
    ) => {
      setLoading(true);
      try {
        return await api.register(
          email,
          password,
          businessName,
          businessType,
          currency,
          cashBalance,
          language
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const updateProfileState = useCallback(
    (businessNameOrObj, businessType, email, currency, cashBalance, language) => {
      setUser((prev) => {
        const updates =
          typeof businessNameOrObj === 'object' && businessNameOrObj !== null
            ? {
                ...(businessNameOrObj.businessName !== undefined
                  ? { businessName: businessNameOrObj.businessName }
                  : {}),
                ...(businessNameOrObj.businessType !== undefined
                  ? { businessType: businessNameOrObj.businessType }
                  : {}),
                ...(businessNameOrObj.email !== undefined
                  ? { email: businessNameOrObj.email }
                  : {}),
                ...(businessNameOrObj.currency !== undefined
                  ? { currency: businessNameOrObj.currency }
                  : {}),
                ...(businessNameOrObj.cashBalance !== undefined
                  ? { cashBalance: Number(businessNameOrObj.cashBalance) || 0 }
                  : {}),
                ...(businessNameOrObj.language !== undefined
                  ? { language: businessNameOrObj.language === 'tr' ? 'tr' : 'en' }
                  : {}),
              }
            : {
                ...(businessNameOrObj !== undefined ? { businessName: businessNameOrObj } : {}),
                ...(businessType !== undefined ? { businessType } : {}),
                ...(email !== undefined ? { email } : {}),
                ...(currency !== undefined ? { currency } : {}),
                ...(cashBalance !== undefined ? { cashBalance: Number(cashBalance) || 0 } : {}),
                ...(language !== undefined ? { language: language === 'tr' ? 'tr' : 'en' } : {}),
              };

        const next = { ...prev, ...updates };
        persistUser(next);
        return next;
      });
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        token,
        isAuthenticated: Boolean(token),
        user,
        loading,
        login,
        register,
        logout,
        updateProfileState,
      }}
    >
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
