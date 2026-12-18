import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getStoredToken } from '../services/api';
import { toast } from '../utils/toast';

const AuthContext = createContext();

function readStoredUser() {
  try {
    const token = getStoredToken();
    if (!token) {
      localStorage.removeItem('wayfarer_token');
      localStorage.removeItem('wayfarer_user');
      return null;
    }
    const saved = localStorage.getItem('wayfarer_user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    localStorage.removeItem('wayfarer_token');
    localStorage.removeItem('wayfarer_user');
    return null;
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState('49_inr');

  const logout = useCallback((options = {}) => {
    setUser(null);
    setToken('');
    localStorage.removeItem('wayfarer_token');
    localStorage.removeItem('wayfarer_user');
    localStorage.removeItem('wayfarer_active_group_id');
    if (options?.showToast) {
      toast.info(options.message || 'Signed out successfully.');
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      logout();
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      if (res.success && res.user) {
        localStorage.setItem('wayfarer_user', JSON.stringify(res.user));
        setUser(res.user);
        if (res.user.isTrialExpired && !res.user.isProMember) {
          setShowPaymentModal(true);
        }
      }
    } catch (e) {
      console.warn('Session expired or invalid:', e.message);
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshUser();
  }, [token, refreshUser]);

  // Listen for 401 responses from any protected API call and reset stale sessions cleanly
  useEffect(() => {
    const onUnauthorized = (event) => {
      logout();
      toast.error(event?.detail?.message || 'Your session has expired. Please sign in again.');
    };
    window.addEventListener('wayfarer:unauthorized', onUnauthorized);
    return () => window.removeEventListener('wayfarer:unauthorized', onUnauthorized);
  }, [logout]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.success && res.token && res.user) {
      localStorage.setItem('wayfarer_token', res.token);
      localStorage.setItem('wayfarer_user', JSON.stringify(res.user));
      setToken(res.token);
      setUser(res.user);
      if (res.user.isTrialExpired && !res.user.isProMember) {
        setShowPaymentModal(true);
      }
    }
    return res;
  };

  const register = async ({ name, email, phone, password }) => {
    const res = await api.post('/auth/register', { name, email, phone, password });
    if (res.success && res.token && res.user) {
      localStorage.setItem('wayfarer_token', res.token);
      localStorage.setItem('wayfarer_user', JSON.stringify(res.user));
      setToken(res.token);
      setUser(res.user);
    }
    return res;
  };

  const simulateTrial = async (action) => {
    try {
      const res = await api.post('/auth/simulate-trial', { action });
      if (res.success) {
        localStorage.setItem('wayfarer_user', JSON.stringify(res.user));
        setUser(res.user);
        if (res.user.isTrialExpired && !res.user.isProMember) {
          setShowPaymentModal(true);
          toast.warning('3-Day Free Trial ended. Choose a plan to continue.');
        } else {
          setShowPaymentModal(false);
          toast.info('3-Day Free Trial reset.');
        }
      }
      return res;
    } catch (e) {
      console.error('Simulate trial error:', e);
      toast.error(e.message || 'Could not update trial simulation status.');
    }
  };

  const verifyPayment = async (planId, paymentDetails) => {
    const res = await api.post('/payment/verify', {
      planId,
      ...paymentDetails,
    });
    if (res.success && res.user) {
      localStorage.setItem('wayfarer_user', JSON.stringify(res.user));
      setUser(res.user);
      setShowPaymentModal(false);
    }
    return res;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        refreshUser,
        simulateTrial,
        verifyPayment,
        showPaymentModal,
        setShowPaymentModal,
        selectedPlanId,
        setSelectedPlanId,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
