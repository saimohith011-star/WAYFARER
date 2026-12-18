import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '../utils/toast';

const ToastContext = createContext(null);

const TYPE_META = {
  success: {
    label: 'Success',
    icon: 'check_circle',
    role: 'status',
    ariaLive: 'polite',
    containerClass:
      'bg-slate-900/95 text-white border-emerald-400/40 shadow-emerald-950/30',
    iconWrapClass: 'bg-emerald-500/20 text-emerald-300',
    badgeClass: 'text-emerald-300',
    progressClass: 'bg-emerald-400',
  },
  error: {
    label: 'Error',
    icon: 'error',
    role: 'alert',
    ariaLive: 'assertive',
    containerClass:
      'bg-rose-950/95 text-white border-rose-400/50 shadow-rose-950/40',
    iconWrapClass: 'bg-rose-500/25 text-rose-200',
    badgeClass: 'text-rose-200',
    progressClass: 'bg-rose-400',
  },
  warning: {
    label: 'Warning',
    icon: 'warning',
    role: 'alert',
    ariaLive: 'assertive',
    containerClass:
      'bg-amber-950/95 text-white border-amber-400/50 shadow-amber-950/35',
    iconWrapClass: 'bg-amber-500/25 text-amber-200',
    badgeClass: 'text-amber-200',
    progressClass: 'bg-amber-400',
  },
  info: {
    label: 'Notice',
    icon: 'info',
    role: 'status',
    ariaLive: 'polite',
    containerClass:
      'bg-slate-900/95 text-white border-sky-400/40 shadow-slate-950/40',
    iconWrapClass: 'bg-sky-500/20 text-sky-300',
    badgeClass: 'text-sky-300',
    progressClass: 'bg-sky-400',
  },
};

function ToastContainer({ activeToast, onDismiss }) {
  const cardRef = useRef(null);

  useEffect(() => {
    if (!activeToast) return undefined;

    const handleOutsidePointerDown = (event) => {
      if (!cardRef.current) return;
      if (!cardRef.current.contains(event.target)) {
        onDismiss(activeToast.id);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onDismiss(activeToast.id);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown, { capture: true, passive: true });
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown, { capture: true });
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeToast?.id, onDismiss]);

  if (!activeToast) return null;

  const meta = TYPE_META[activeToast.type] || TYPE_META.info;

  return (
    <div
      data-wayfarer-toast-overlay="true"
      className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[9999] pointer-events-none w-full max-w-md px-4"
    >
      <div
        ref={cardRef}
        key={activeToast.id}
        data-wayfarer-toast="true"
        data-toast-type={activeToast.type}
        role={meta.role}
        aria-live={meta.ariaLive}
        aria-atomic="true"
        tabIndex={-1}
        className={`pointer-events-auto relative w-full rounded-2xl border px-4 py-3.5 shadow-2xl backdrop-blur-md transition-all focus:outline-none ${meta.containerClass} ${
          activeToast.isExiting ? 'wayfarer-toast-exit' : 'wayfarer-toast-enter'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            aria-hidden="true"
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.iconWrapClass}`}
          >
            <span className="material-symbols-outlined text-[20px]">{meta.icon}</span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${meta.badgeClass}`}>
                {meta.label}
              </span>
            </div>
            <p className="mt-0.5 break-words text-sm font-semibold leading-snug text-white">
              {activeToast.message}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onDismiss(activeToast.id)}
            aria-label="Dismiss notification"
            className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="mt-2.5 h-0.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full origin-left wayfarer-toast-progress ${meta.progressClass}`}
            style={{ animationDuration: `${activeToast.duration}ms` }}
          />
        </div>
      </div>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [activeToast, setActiveToast] = useState(() => toast.getSnapshot());

  useEffect(() => {
    const unsubscribe = toast.subscribe(setActiveToast);
    return unsubscribe;
  }, []);

  const dismiss = useCallback((id) => {
    toast.dismiss(id);
  }, []);

  const contextValue = useMemo(
    () => ({
      activeToast,
      toast,
      success: toast.success,
      error: toast.error,
      warning: toast.warning,
      info: toast.info,
      show: toast.show,
      dismiss: toast.dismiss,
      clear: toast.clear,
    }),
    [activeToast]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <ToastContainer activeToast={activeToast} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      activeToast: null,
      toast,
      success: toast.success,
      error: toast.error,
      warning: toast.warning,
      info: toast.info,
      show: toast.show,
      dismiss: toast.dismiss,
      clear: toast.clear,
    };
  }
  return ctx;
}
