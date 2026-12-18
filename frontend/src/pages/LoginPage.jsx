import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useConvoy } from '../context/ConvoyContext';

export const LoginPage = ({ onSwitchToRegister }) => {
  const { login } = useAuth();
  const { showNotification } = useConvoy();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [inviteCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('joinCode') || localStorage.getItem('wayfarer_pending_join_code') || '';
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    try {
      await login(email, password);
      showNotification('Signed in successfully!', 'success');
    } catch (err) {
      const msg = err.message || 'Login failed. Please check your email and password.';
      setErrorMsg(msg);
      showNotification(msg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div class="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div class="max-w-md w-full bg-surface-container-lowest rounded-2xl p-8 shadow-xl border border-outline-variant/30 relative overflow-hidden">
        
        {/* Glow */}
        <div class="absolute -right-12 -top-12 w-44 h-44 bg-primary-fixed/30 rounded-full blur-2xl pointer-events-none"></div>

        <div class="text-center mb-6">
          <div class="w-12 h-12 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center mx-auto mb-3 shadow-sm">
            <span class="material-symbols-outlined text-[28px]">explore</span>
          </div>
          <h1 class="font-headline-xl text-headline-xl font-bold text-on-surface">
            Sign In to Wayfarer
          </h1>
          <p class="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Group Travel Coordination Hub • Enter your email and password
          </p>
        </div>

        {inviteCode && (
          <div class="mb-5 p-3 rounded-xl bg-primary/10 border border-primary/30 flex items-center gap-3">
            <div class="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center flex-shrink-0">
              <span class="material-symbols-outlined text-[18px]">group_add</span>
            </div>
            <div class="text-[12px] text-on-surface">
              <div class="font-bold text-primary">Convoy Invitation: {inviteCode}</div>
              <div class="text-on-surface-variant">Sign in below to automatically join your friend's group!</div>
            </div>
          </div>
        )}

        {errorMsg && (
          <div class="p-3 mb-4 rounded-xl bg-error-container text-on-error-container text-label-sm font-semibold flex items-center gap-2">
            <span class="material-symbols-outlined text-[18px]">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleLogin} class="space-y-4">
          <div>
            <label class="font-label-sm text-label-sm font-semibold text-on-surface block mb-1">
              Email Address
            </label>
            <div class="relative flex items-center">
              <span class="material-symbols-outlined absolute left-3 text-on-surface-variant text-[20px]">
                mail
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rider@example.com"
                class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-on-surface font-body-md outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <div>
            <label class="font-label-sm text-label-sm font-semibold text-on-surface block mb-1">
              Password
            </label>
            <div class="relative flex items-center">
              <span class="material-symbols-outlined absolute left-3 text-on-surface-variant text-[20px]">
                lock
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-on-surface font-body-md outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            class="w-full py-3 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-headline-sm text-label-md font-bold transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 mt-4"
          >
            {isLoading ? (
              <span class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <span>Sign In</span>
                <span class="material-symbols-outlined text-[18px]">arrow_forward</span>
              </>
            )}
          </button>
        </form>

        <div class="mt-6 pt-5 border-t border-outline-variant/30 text-center text-body-sm text-on-surface-variant">
          Don't have an account yet?{' '}
          <button
            onClick={onSwitchToRegister}
            class="text-primary font-bold hover:underline"
          >
            Create an Account with 3-Day Free Trial
          </button>
        </div>
      </div>
    </div>
  );
};
