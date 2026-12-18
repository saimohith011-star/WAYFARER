import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useConvoy } from '../context/ConvoyContext';

export const RegisterPage = ({ onSwitchToLogin }) => {
  const { register } = useAuth();
  const { showNotification } = useConvoy();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState(''); // As explicitly requested: ask phone number of every person
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [inviteCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('joinCode') || localStorage.getItem('wayfarer_pending_join_code') || '';
  });

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!phone || phone.trim().length < 7) {
      const msg = 'Please enter a valid phone number. Phone number is required for all convoy riders.';
      setErrorMsg(msg);
      showNotification(msg, 'warning');
      return;
    }

    setIsLoading(true);
    try {
      await register({
        name,
        email,
        phone,
        password,
      });

      showNotification('Account registered! 3-Day Free Trial activated.', 'success');
    } catch (err) {
      const msg = err.message || 'Registration failed';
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
            <span class="material-symbols-outlined text-[28px]">person_add</span>
          </div>
          <h1 class="font-headline-xl text-headline-xl font-bold text-on-surface">
            Create Rider Account
          </h1>
          <p class="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Join the expedition with an instant <strong class="text-primary font-bold">3-Day Free Trial</strong>
          </p>
        </div>

        {inviteCode && (
          <div class="mb-5 p-3 rounded-xl bg-primary/10 border border-primary/30 flex items-center gap-3">
            <div class="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center flex-shrink-0">
              <span class="material-symbols-outlined text-[18px]">group_add</span>
            </div>
            <div class="text-[12px] text-on-surface">
              <div class="font-bold text-primary">Convoy Invitation: {inviteCode}</div>
              <div class="text-on-surface-variant">Sign up below to instantly join your friend's group!</div>
            </div>
          </div>
        )}

        {/* Free Trial Banner */}
        <div class="mb-5 p-3 rounded-xl bg-primary-fixed/30 border border-primary/20 flex items-center gap-3">
          <div class="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-[13px] flex-shrink-0">
            3d
          </div>
          <div class="flex flex-col text-[12px] text-on-surface">
            <span class="font-bold">Includes 3-Day Free Trial</span>
            <span class="text-on-surface-variant">
              Full access to telemetry, INR ledger &amp; photos. After trial, upgrade for ₹49 or ₹69 INR.
            </span>
          </div>
        </div>

        {errorMsg && (
          <div class="p-3 mb-4 rounded-xl bg-error-container text-on-error-container text-label-sm font-semibold flex items-center gap-2">
            <span class="material-symbols-outlined text-[18px]">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleRegister} class="space-y-4">
          <div>
            <label class="font-label-sm text-label-sm font-semibold text-on-surface block mb-1">
              Full Name
            </label>
            <div class="relative flex items-center">
              <span class="material-symbols-outlined absolute left-3 text-on-surface-variant text-[20px]">
                badge
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Alex Henderson"
                class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-on-surface font-body-md outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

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
                placeholder="alex@wayfarer.app"
                class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-on-surface font-body-md outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          {/* MANDATORY PHONE NUMBER FIELD - As requested by user */}
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="font-label-sm text-label-sm font-semibold text-on-surface">
                Phone Number (Required for SAR &amp; Mesh Comm)
              </label>
              <span class="text-[11px] font-mono-data text-primary font-bold">Mandatory</span>
            </div>
            <div class="relative flex items-center">
              <span class="material-symbols-outlined absolute left-3 text-on-surface-variant text-[20px]">
                phone
              </span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-on-surface font-body-md outline-none focus:ring-2 focus:ring-primary font-mono-data"
              />
            </div>
            <span class="text-[11px] text-on-surface-variant mt-1 block">
              Required for emergency SatLink coordination and SMS ledger updates.
            </span>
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
                <span>Complete Registration &amp; Start 3-Day Trial</span>
                <span class="material-symbols-outlined text-[18px]">check</span>
              </>
            )}
          </button>
        </form>

        <div class="mt-6 text-center text-body-sm text-on-surface-variant">
          Already registered?{' '}
          <button
            onClick={onSwitchToLogin}
            class="text-primary font-bold hover:underline"
          >
            Log in with Email
          </button>
        </div>
      </div>
    </div>
  );
};
