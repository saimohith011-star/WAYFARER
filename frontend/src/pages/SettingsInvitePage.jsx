import React, { useState } from 'react';
import { useConvoy } from '../context/ConvoyContext';
import { useAuth } from '../context/AuthContext';

export const SettingsInvitePage = () => {
  const { convoy, toggleGateMode, regenToken, setRiderToKick, showNotification } = useConvoy();
  const { isGroupCreator, user } = useAuth();
  const [copied, setCopied] = useState(false);

  const inviteUrl = convoy?.inviteUrl || 'wayfarer.app/join/pcr-ride-9042';

  const copyTripLink = () => {
    navigator.clipboard.writeText(`https://${inviteUrl}`).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    });
  };

  const riders = convoy?.riders || [];

  return (
    <div class="flex flex-col w-full max-w-[1440px] mx-auto px-4 md:px-gutter-lg py-space-md space-y-space-md pb-24">
      
      {/* Status Ribbon & Banner */}
      <div class="flex items-center justify-between bg-primary/10 rounded-2xl px-space-md py-3.5 border border-primary/20">
        <div class="flex items-center gap-space-sm min-w-0">
          <span class="flex h-3 w-3 relative flex-shrink-0">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
            <span class="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
          </span>
          <div class="flex flex-col min-w-0">
            <span class="font-headline-sm text-headline-sm text-on-surface font-bold truncate">
              {convoy?.title || 'Pacific Crest Ridge Convoy'}
            </span>
            <span class="font-label-sm text-label-sm text-on-surface-variant">
              Active Leg: Paso Robles to Big Sur • Day 3 of 5
            </span>
          </div>
        </div>

        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high text-primary font-mono-data text-label-sm font-bold shadow-sm flex-shrink-0">
          <span class="material-symbols-outlined text-[16px]">lock</span>
          <span>E2EE DISPATCH</span>
        </span>
      </div>

      {/* QR Muster Access & Invite Module */}
      <div class="bg-surface-container-lowest rounded-2xl p-6 md:p-space-lg shadow-sm flex flex-col gap-space-md border border-outline-variant/30">
        <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-space-sm">
          <div>
            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-sm text-label-sm font-semibold mb-1">
              <span class="material-symbols-outlined text-[14px]">qr_code_scanner</span>
              Muster Point Sync
            </span>
            <h2 class="font-headline-lg text-headline-lg font-bold text-on-surface">
              Rider Convoy Access &amp; Gate Control
            </h2>
            <p class="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
              Let arriving riders scan directly from helmet mounts or phones.
            </p>
          </div>

          <span class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container text-on-surface-variant font-mono-data text-label-sm font-semibold flex-shrink-0">
            <span class="material-symbols-outlined text-[16px] text-primary">schedule</span>
            <span>48h Left</span>
          </span>
        </div>

        {/* QR Display Area */}
        <div class="flex flex-col md:flex-row items-center gap-6 p-6 bg-surface-container-low rounded-xl border border-outline-variant/20">
          <div class="flex flex-col items-center bg-surface-container-lowest p-4 rounded-xl shadow-sm border border-outline-variant/30">
            <svg class="w-40 h-40 text-on-surface" fill="none" viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg">
              <rect fill="currentColor" height="40" rx="6" width="40" x="10" y="10"></rect>
              <rect fill="#ffffff" height="24" rx="3" width="24" x="18" y="18"></rect>
              <rect fill="currentColor" height="12" rx="2" width="12" x="24" y="24"></rect>
              <rect fill="currentColor" height="40" rx="6" width="40" x="110" y="10"></rect>
              <rect fill="#ffffff" height="24" rx="3" width="24" x="118" y="18"></rect>
              <rect fill="currentColor" height="12" rx="2" width="12" x="124" y="24"></rect>
              <rect fill="currentColor" height="40" rx="6" width="40" x="10" y="110"></rect>
              <rect fill="#ffffff" height="24" rx="3" width="24" x="18" y="118"></rect>
              <rect fill="currentColor" height="12" rx="2" width="12" x="24" y="124"></rect>
              <rect fill="currentColor" height="10" rx="2" width="10" x="60" y="12"></rect>
              <rect fill="currentColor" height="8" rx="2" width="8" x="76" y="12"></rect>
              <rect fill="currentColor" height="10" rx="2" width="10" x="90" y="14"></rect>
              <rect fill="currentColor" height="8" rx="2" width="16" x="60" y="28"></rect>
              <rect fill="currentColor" height="14" rx="2" width="14" x="84" y="28"></rect>
              <rect fill="currentColor" height="12" rx="2" width="12" x="14" y="60"></rect>
              <rect fill="currentColor" height="8" rx="2" width="16" x="34" y="64"></rect>
              <rect fill="currentColor" height="18" rx="2" width="10" x="60" y="56"></rect>
              <rect fill="currentColor" height="10" rx="2" width="18" x="112" y="60"></rect>
              <rect fill="currentColor" height="14" rx="2" width="14" x="136" y="60"></rect>
              <rect fill="currentColor" height="12" rx="2" width="20" x="78" y="62"></rect>
              <rect fill="currentColor" height="10" rx="2" width="18" x="20" y="80"></rect>
            </svg>
            <span class="text-[11px] font-mono-data text-on-surface-variant mt-2 font-bold">
              SCAN TO JOIN
            </span>
          </div>

          <div class="flex-1 w-full flex flex-col gap-3">
            <label class="font-label-sm text-label-sm text-on-surface-variant font-semibold">
              Convoy Shareable URL
            </label>
            <div class="flex items-center gap-2 bg-surface-container-lowest p-2 rounded-xl border border-outline-variant/30">
              <input
                readOnly
                value={`https://${inviteUrl}`}
                class="w-full bg-transparent font-mono-data text-mono-data text-on-surface px-2 outline-none font-medium"
              />
              <button
                onClick={copyTripLink}
                class="px-4 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md flex items-center gap-1.5 transition-all shadow-xs active:scale-95 flex-shrink-0"
              >
                <span class="material-symbols-outlined text-[16px]">content_copy</span>
                <span>{copied ? 'Copied!' : 'Copy Link'}</span>
              </button>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div class="flex items-center gap-2">
                <label class="relative inline-flex items-center cursor-pointer">
                  <input
                    checked={Boolean(convoy?.gateApprovalReq)}
                    onChange={(e) => toggleGateMode(e.target.checked)}
                    class="sr-only peer"
                    type="checkbox"
                  />
                  <div class="w-9 h-5 bg-surface-container peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-on-surface after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
                </label>
                <span class="font-label-sm text-label-sm text-on-surface font-semibold">
                  {convoy?.gateApprovalReq ? 'Captain Approval Req.' : 'Instant Join Enabled'}
                </span>
              </div>

              <button
                onClick={regenToken}
                class="text-[12px] text-primary hover:underline font-semibold flex items-center gap-1"
              >
                <span class="material-symbols-outlined text-[16px]">cached</span>
                <span>Force Rotate Passphrase Token</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Active Riders Roster */}
      <div class="flex flex-col gap-space-sm">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <h2 class="font-headline-md text-headline-md font-bold text-on-surface">
              Convoy Roster &amp; Membership
            </h2>
            <span class="px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-mono-data text-label-sm font-bold">
              {riders.length} Connected
            </span>
          </div>

          {isGroupCreator && (
            <span class="px-3 py-1 rounded-full bg-secondary-container/20 border border-secondary/30 text-on-secondary-container text-label-sm font-bold flex items-center gap-1">
              <span class="material-symbols-outlined text-[16px]">admin_panel_settings</span>
              <span>Creator Management Mode Active</span>
            </span>
          )}
        </div>

        {/* Notice for Creator Kick Rider Feature */}
        {isGroupCreator ? (
          <div class="p-space-sm rounded-xl bg-primary-fixed/20 border border-primary/30 flex items-center gap-2 text-body-sm text-on-surface">
            <span class="material-symbols-outlined text-primary text-[20px]">shield_person</span>
            <span>
              <strong>Group Creator Privilege Enabled:</strong> You created this convoy group. You have the authority to remove / kick out any rider if not required.
            </span>
          </div>
        ) : (
          <div class="p-space-sm rounded-xl bg-surface-container-low border border-outline-variant/30 flex items-center gap-2 text-body-sm text-on-surface-variant">
            <span class="material-symbols-outlined text-[20px]">info</span>
            <span>
              Convoy created by <strong>Captain Marcus Vance</strong>. Only the group creator has admin kick privileges.
            </span>
          </div>
        )}

        {/* Roster Cards List */}
        <div class="flex flex-col gap-2">
          {riders.map((r) => {
            const isLead = r.role === 'captain' || r.status === 'Lead';
            return (
              <div
                key={r.id}
                class="bg-surface-container-lowest rounded-xl p-space-md shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm border border-outline-variant/30 hover:border-primary/40 transition-colors"
              >
                <div class="flex items-center gap-space-md min-w-0">
                  <div class="relative flex-shrink-0">
                    <img
                      src={r.avatar}
                      alt={r.name}
                      class="w-12 h-12 rounded-full object-cover ring-2 ring-primary/20"
                    />
                    {isLead && (
                      <span
                        class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-label-sm text-label-sm shadow-sm"
                        title="Convoy Lead / Captain"
                      >
                        <span class="material-symbols-outlined text-[13px]">military_tech</span>
                      </span>
                    )}
                  </div>

                  <div class="flex flex-col min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="font-headline-sm text-label-md font-bold text-on-surface truncate">
                        {r.name}
                      </span>
                      {isLead ? (
                        <span class="px-2 py-0.5 rounded bg-primary/10 text-primary font-mono-data text-[10px] font-bold">
                          LEAD / CREATOR
                        </span>
                      ) : r.status === 'Sweep' ? (
                        <span class="px-2 py-0.5 rounded bg-secondary/10 text-secondary font-mono-data text-[10px] font-bold">
                          SWEEP
                        </span>
                      ) : (
                        <span class="px-2 py-0.5 rounded bg-surface-container text-on-surface-variant font-mono-data text-[10px]">
                          RIDER
                        </span>
                      )}
                    </div>

                    <div class="flex flex-wrap items-center gap-2 text-body-sm text-on-surface-variant mt-0.5">
                      <span class="font-medium text-on-surface">{r.vehicle}</span>
                      <span>•</span>
                      <span class="font-mono-data text-[12px]">📞 {r.phone || '+1 555-019-2834'}</span>
                      <span>•</span>
                      <span class="font-mono-data text-[12px] text-primary flex items-center gap-0.5">
                        <span class="material-symbols-outlined text-[13px]">satellite_alt</span>
                        {r.network || 'SatLink'}
                      </span>
                      <span>•</span>
                      <span class="font-mono-data text-[12px]">🔋 {r.battery}%</span>
                    </div>
                  </div>
                </div>

                <div class="flex items-center justify-between sm:justify-end gap-3 flex-shrink-0 pt-2 sm:pt-0 border-t sm:border-0 border-outline-variant/20">
                  <div class="text-left sm:text-right flex flex-col">
                    <span class="font-mono-data text-label-sm font-bold text-primary">{r.gap}</span>
                    <span class="font-body-sm text-[12px] text-on-surface-variant">{r.speed}</span>
                  </div>

                  <div class="flex items-center gap-1.5">
                    <button
                      onClick={() => showNotification(`Initiating VHF voice intercom with ${r.name}...`, 'info')}
                      class="w-10 h-10 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-primary active:scale-95 transition-transform"
                      title="Audio Call / Intercom"
                    >
                      <span class="material-symbols-outlined text-[20px]">headset_mic</span>
                    </button>

                    {/* EXTRA OPTION FOR GROUP CREATOR: KICK OUT RIDER IF NOT REQUIRED */}
                    {isGroupCreator && r.canBeKicked && (
                      <button
                        onClick={() => setRiderToKick(r)}
                        class="px-3 py-2 rounded-lg bg-error-container/40 hover:bg-error-container text-error font-label-md text-label-sm font-bold flex items-center gap-1 active:scale-95 transition-all shadow-xs"
                        title="Kick out this rider from convoy"
                      >
                        <span class="material-symbols-outlined text-[16px]">person_remove</span>
                        <span>Kick Out</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Emergency & SAR Dispatch Card */}
      <div class="bg-surface-container-lowest rounded-2xl p-6 md:p-space-lg shadow-sm flex flex-col gap-space-md border border-outline-variant/30">
        <div class="flex items-start justify-between">
          <div class="flex items-center gap-space-xs">
            <div class="w-9 h-9 rounded-lg bg-error-container/40 flex items-center justify-center text-error">
              <span class="material-symbols-outlined text-[22px]">emergency</span>
            </div>
            <div>
              <h2 class="font-headline-sm text-headline-sm font-bold text-on-surface">
                Emergency &amp; SAR Dispatch
              </h2>
              <p class="font-body-sm text-body-sm text-on-surface-variant">Autonomous mesh beacon triggers offline</p>
            </div>
          </div>
          <span class="px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container font-label-sm text-label-sm font-bold flex-shrink-0">
            ARMED
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-space-sm">
          <div class="bg-surface-container-low rounded-xl p-space-sm flex flex-col gap-1 border border-outline-variant/20">
            <span class="font-label-sm text-label-sm text-on-surface-variant uppercase font-semibold">
              VHF Mesh Relay
            </span>
            <span class="font-mono-data text-mono-data text-on-surface font-bold">146.520 MHz</span>
            <span class="font-body-sm text-body-sm text-on-surface-variant">Sub-channel CTCSS 100.0</span>
          </div>
          <div class="bg-surface-container-low rounded-xl p-space-sm flex flex-col gap-1 border border-outline-variant/20">
            <span class="font-label-sm text-label-sm text-on-surface-variant uppercase font-semibold">
              Local SAR Sector
            </span>
            <span class="font-mono-data text-mono-data text-on-surface font-bold">35.912° N, 121.432° W</span>
            <span class="font-body-sm text-body-sm text-on-surface-variant">Ventana Wilderness Base</span>
          </div>
        </div>

        <button
          onClick={() => showNotification('Silent SAR beacon ping transmitted across 8 helmet radios.', 'info')}
          class="w-full h-12 rounded-xl bg-error-container text-on-error-container font-label-md text-label-md font-bold flex items-center justify-center gap-2 active:scale-98 transition-transform shadow-sm"
        >
          <span class="material-symbols-outlined text-[20px]">cell_tower</span>
          <span>Broadcast Silent Mesh Ping to Convoy</span>
        </button>
      </div>
    </div>
  );
};
