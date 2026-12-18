
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useConvoy } from '../context/ConvoyContext';

export const Navbar = () => {
  const { user, logout, simulateTrial, setShowPaymentModal } = useAuth();
  const { activeGroup, exitToGroupSelect, setIsQROpen } = useConvoy();

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [trialMenuOpen, setTrialMenuOpen] = useState(false);

  // Refs for dropdown containers
  const userMenuRef = useRef(null);
  const trialMenuRef = useRef(null);

  // Close dropdowns when clicking outside or pressing Escape
  useEffect(() => {
    const handlePointerDown = (event) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target)
      ) {
        setUserMenuOpen(false);
      }

      if (
        trialMenuRef.current &&
        !trialMenuRef.current.contains(event.target)
      ) {
        setTrialMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setUserMenuOpen(false);
        setTrialMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 w-full z-50 bg-surface/90 backdrop-blur-xl border-b border-outline-variant/30 shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      <div className="h-16 w-full px-4 md:px-gutter-lg max-w-[1440px] mx-auto flex items-center justify-between gap-space-md">

        {/* Left: Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={exitToGroupSelect}
            className="flex items-center gap-space-sm text-left group"
          >
            <div className="w-9 h-9 rounded-lg bg-primary-container flex items-center justify-center text-on-primary-container shadow-sm group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[20px]">explore</span>
            </div>

            <span className="font-headline-sm text-headline-sm text-on-surface tracking-tight font-bold group-hover:text-primary transition-colors">
              Wayfarer
            </span>
          </button>

          {/* Active Group Indicator */}
          {activeGroup && (
            <>
              <div className="h-5 w-px bg-outline-variant/40 hidden md:block"></div>

              <button
                type="button"
                onClick={exitToGroupSelect}
                className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-left"
                title="Click to Switch Group"
              >
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div>

                <div className="flex flex-col">
                  <span className="font-label-md text-label-md font-bold text-on-surface truncate max-w-[180px]">
                    {activeGroup.title}
                  </span>

                  <span className="font-mono-data text-[10px] text-primary font-bold">
                    Code: {activeGroup.code}
                  </span>
                </div>

                <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
                  unfold_more
                </span>
              </button>
            </>
          )}
        </div>

        {/* Right Section */}
        {user ? (
          <div className="flex items-center gap-2 md:gap-space-sm">

            {/* Free Trial / Pro Status */}
            {user.isProMember ? (
              <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed text-[12px] font-bold shadow-xs">
                <span className="material-symbols-outlined text-[15px]">verified</span>
                <span>PRO PASS ACTIVE</span>
              </div>
            ) : (
              <div className="relative" ref={trialMenuRef}>
                <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-primary-fixed/30 border border-primary/20 text-on-primary-fixed-variant text-[12px] font-semibold">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>

                  <span className="hidden sm:inline">Free Trial:</span>
                  <span>Day {Math.min(3, (user.trialDaysUsed || 0) + 1)} of 3</span>

                  {/* Menu to test trial expiry */}
                  <button
                    type="button"
                    onClick={() => setTrialMenuOpen((prev) => !prev)}
                    className="ml-1 text-on-surface-variant hover:text-on-surface"
                    title="Trial Options"
                    aria-expanded={trialMenuOpen}
                    aria-haspopup="true"
                  >
                    <span className="material-symbols-outlined text-[15px]">tune</span>
                  </button>
                </div>

                {/* Trial Options Popover */}
                {trialMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-surface-container-lowest rounded-xl shadow-2xl border border-outline-variant/30 p-3 z-50 flex flex-col gap-2">
                    <div className="flex items-center justify-between pb-1 border-b border-outline-variant/20">
                      <span className="font-label-sm text-label-sm font-bold text-on-surface">
                        3-Day Trial Status
                      </span>

                      <button
                        type="button"
                        onClick={() => setTrialMenuOpen(false)}
                        className="text-on-surface-variant hover:text-on-surface"
                      >
                        <span className="material-symbols-outlined text-[16px]">close</span>
                      </button>
                    </div>

                    <p className="text-[11px] text-on-surface-variant">
                      Pricing only activates after 3-day trial completion. You can test the ₹49 / ₹69 paywall here:
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        simulateTrial('expire');
                        setTrialMenuOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg bg-error-container/40 hover:bg-error-container text-error text-[12px] font-semibold transition-colors flex items-center justify-between"
                    >
                      <span>Simulate Trial Completed</span>
                      <span className="material-symbols-outlined text-[16px]">timer_off</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        simulateTrial('reset');
                        setTrialMenuOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-[12px] font-semibold transition-colors flex items-center justify-between"
                    >
                      <span>Reset 3-Day Trial</span>
                      <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Switch Group Button */}
            <button
              type="button"
              onClick={exitToGroupSelect}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-sm font-semibold transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">swap_horiz</span>
              <span>Groups</span>
            </button>

            {/* User Dropdown */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-1 group focus:outline-none"
                aria-expanded={userMenuOpen}
                aria-haspopup="true"
                aria-label="Open user menu"
              >
                <div className="hidden lg:flex flex-col text-right">
                  <span className="font-label-md text-label-md text-on-surface leading-tight font-bold">
                    {user.name}
                  </span>

                  <span className="font-mono-data text-[11px] text-on-surface-variant">
                    {user.phone}
                  </span>
                </div>

                <img
                  src={
                    user.avatar ||
                    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.name)}`
                  }
                  alt={user.name}
                  className="w-9 h-9 rounded-full object-cover ring-2 ring-primary/20 group-hover:ring-primary transition-all"
                />
              </button>

              {/* User Dropdown Menu */}
              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-surface-container-lowest rounded-2xl shadow-2xl border border-outline-variant/30 p-3 z-50 flex flex-col gap-2">
                  <div className="p-2 border-b border-outline-variant/20 flex flex-col">
                    <span className="font-headline-sm text-label-md font-bold text-on-surface">
                      {user.name}
                    </span>

                    <span className="text-[12px] text-on-surface-variant truncate">
                      {user.email}
                    </span>

                    <span className="font-mono-data text-[11px] text-primary font-bold mt-0.5">
                      📞 {user.phone}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      exitToGroupSelect();
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-surface-container text-label-sm text-on-surface flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">group_add</span>
                    <span>Create or Join Group</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      logout({ showToast: true, message: 'Signed out successfully.' });
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-error-container/40 text-label-sm text-error font-semibold flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">logout</span>
                    <span>Log Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-label-sm text-on-surface-variant font-medium">
              Please sign in
            </span>
          </div>
        )}
      </div>
    </header>
  );
};
