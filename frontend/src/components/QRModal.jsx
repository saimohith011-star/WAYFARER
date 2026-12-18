import React, { useState } from 'react';
import { useConvoy } from '../context/ConvoyContext';

export const QRModal = () => {
  const { isQROpen, setIsQROpen, activeGroup, shareInviteLink, generateInviteLink } = useConvoy();
  const [copied, setCopied] = useState(false);

  if (!isQROpen || !activeGroup) return null;

  const inviteUrl = generateInviteLink(activeGroup.code);

  const copyLink = () => {
    navigator.clipboard.writeText(inviteUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    });
  };

  return (
    <div class="fixed inset-0 bg-inverse-surface/40 backdrop-blur-sm z-50 flex items-center justify-center p-gutter animate-fadeIn">
      <div class="bg-surface-container-lowest rounded-2xl max-w-sm w-full p-6 md:p-8 shadow-2xl relative text-center border border-outline-variant/30">
        <div class="flex justify-between items-center mb-4">
          <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-primary text-[22px]">share</span>
            <span class="font-headline-sm text-headline-sm font-bold text-on-surface">Invite Convoy Riders</span>
          </div>
          <button
            class="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"
            onClick={() => setIsQROpen(false)}
          >
            <span class="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Vector QR Code */}
        <div class="w-44 h-44 mx-auto bg-white p-3 rounded-2xl border-2 border-primary/20 flex items-center justify-center shadow-inner">
          <svg class="w-full h-full text-on-surface" fill="currentColor" viewBox="0 0 100 100">
            <path d="M0 0h30v30H0z m5 5h20v20H5z m5 5h10v10H10z M70 0h30v30H70z m5 5h20v20H75z m5 5h10v10H80z M0 70h30v30H0z m5 5h20v20H5z m5 5h10v10H10z M40 10h10v10H40z M50 20h10v10H50z M40 40h20v10H40z M20 40h10v20H20z M70 40h10v10H70z M80 50h10v20H80z M40 70h10v10H40z M60 70h10v20H60z M40 90h20v10H40z M70 80h20v10H70z"></path>
          </svg>
        </div>

        {/* Group Code Card */}
        <div class="mt-4 p-3 bg-surface-container-low rounded-xl border border-outline-variant/30">
          <span class="text-[11px] text-on-surface-variant font-semibold block uppercase">Join Code</span>
          <span class="font-mono-data text-[24px] font-bold text-primary block tracking-wider select-all">
            {activeGroup.code}
          </span>
        </div>

        <p class="font-body-sm text-[12px] text-on-surface-variant mt-2">
          Share this link with your friends. Clicking the link will let them join <strong>{activeGroup.title}</strong> directly after logging in or signing up!
        </p>

        {/* Action Buttons: Native Share + Copy Link */}
        <div class="mt-4 space-y-2">
          <button
            onClick={() => shareInviteLink(activeGroup)}
            class="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-headline-sm text-label-sm font-bold flex items-center justify-center gap-2 transition-all shadow-md active:scale-95"
          >
            <span class="material-symbols-outlined text-[18px]">share</span>
            <span>Share Link via WhatsApp / Apps</span>
          </button>

          <button
            onClick={copyLink}
            class="w-full py-2 px-4 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <span class="material-symbols-outlined text-[16px]">content_copy</span>
            <span>{copied ? 'Link Copied to Clipboard!' : 'Copy Direct Invite Link'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
