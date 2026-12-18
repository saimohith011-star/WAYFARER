import React, { useState } from 'react';
import { useConvoy } from '../context/ConvoyContext';

export const KickRiderModal = () => {
  const { riderToKick, setRiderToKick, kickRider, activeGroup } = useConvoy();
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!riderToKick || !activeGroup) return null;

  const handleConfirmKick = async () => {
    setIsSubmitting(true);
    await kickRider(riderToKick.id || riderToKick.userId);
    setIsSubmitting(false);
  };

  return (
    <div class="fixed inset-0 bg-inverse-surface/60 backdrop-blur-sm z-50 flex items-center justify-center p-gutter animate-fadeIn">
      <div class="bg-surface-container-lowest rounded-2xl max-w-md w-full p-6 md:p-8 shadow-2xl relative border border-error/30 overflow-hidden">
        
        {/* Glow Accent */}
        <div class="absolute -right-16 -top-16 w-40 h-40 bg-error/15 rounded-full blur-2xl pointer-events-none"></div>

        {/* Header */}
        <div class="flex items-start justify-between pb-3">
          <div class="flex items-center gap-3">
            <div class="w-11 h-11 rounded-xl bg-error-container text-on-error-container flex items-center justify-center shadow-sm">
              <span class="material-symbols-outlined text-[24px]">person_remove</span>
            </div>
            <div>
              <span class="px-2 py-0.5 rounded-full bg-error-container/40 text-error font-mono-data text-[10px] font-bold uppercase tracking-wider">
                Group Creator Privilege
              </span>
              <h3 class="font-headline-md text-headline-md font-bold text-on-surface mt-0.5">
                Kick Rider from Group
              </h3>
            </div>
          </div>
          <button
            onClick={() => setRiderToKick(null)}
            class="text-on-surface-variant hover:text-on-surface p-1 rounded-lg hover:bg-surface-container transition-colors"
          >
            <span class="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Rider Card to be Kicked */}
        <div class="my-4 p-4 rounded-xl bg-surface-container-low border border-outline-variant/30 flex items-center gap-3">
          <img
            src={riderToKick.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(riderToKick.name)}`}
            alt={riderToKick.name}
            class="w-12 h-12 rounded-full object-cover ring-2 ring-error/30 flex-shrink-0"
          />
          <div class="flex flex-col min-w-0">
            <span class="font-headline-sm text-label-md font-bold text-on-surface truncate">
              {riderToKick.name}
            </span>
            <span class="font-mono-data text-[12px] text-on-surface-variant">
              📞 {riderToKick.phone}
            </span>
            <span class="text-[11px] text-on-surface-variant truncate">
              {riderToKick.email}
            </span>
          </div>
        </div>

        {/* Explanation text */}
        <div class="bg-error-container/15 rounded-xl p-3 text-[12px] text-on-surface-variant space-y-1 mb-4">
          <div class="flex items-center gap-1.5 text-error font-semibold">
            <span class="material-symbols-outlined text-[16px]">warning</span>
            <span>Removal Effects</span>
          </div>
          <p>
            As the creator of <strong>{activeGroup.title}</strong>, kicking <strong>{riderToKick.name}</strong> will remove them from the group roster, revoke their access to the group ledger, and recalculate all upcoming splits.
          </p>
        </div>

        {/* Action Buttons */}
        <div class="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={() => setRiderToKick(null)}
            disabled={isSubmitting}
            class="px-4 py-2 rounded-xl hover:bg-surface-container text-on-surface font-label-md text-label-sm transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmKick}
            disabled={isSubmitting}
            class="px-5 py-2 rounded-xl bg-error text-on-error hover:bg-error/90 font-label-md text-label-sm font-bold transition-all shadow-md active:scale-95 flex items-center gap-1.5"
          >
            {isSubmitting ? (
              <span class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <span class="material-symbols-outlined text-[16px]">gavel</span>
                <span>Confirm Kick Out</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
