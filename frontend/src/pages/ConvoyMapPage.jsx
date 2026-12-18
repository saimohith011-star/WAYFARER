import React, { useState } from 'react';
import { useConvoy } from '../context/ConvoyContext';

export const ConvoyMapPage = () => {
  const { convoy, triggerSOS, setRiderToKick, showNotification } = useConvoy();
  const [selectedRider, setSelectedRider] = useState(null);

  const riders = convoy?.riders || [];

  return (
    <div class="flex flex-col w-full max-w-[1440px] mx-auto px-4 md:px-gutter-lg py-space-md space-y-space-md pb-24">
      
      {/* Status & Environmental Telemetry Bar */}
      <div class="flex flex-col gap-2">
        <div class="flex items-center justify-between gap-2">
          <div class="inline-flex items-center gap-2 bg-surface-container-high px-3.5 py-1.5 rounded-full shadow-sm">
            <span class="w-2 h-2 rounded-full bg-primary animate-ping"></span>
            <span class="font-label-md text-label-md text-primary font-semibold">Telemetry Live</span>
            <span class="text-on-surface-variant font-label-sm text-label-sm">·</span>
            <span class="font-label-sm text-label-sm text-on-surface font-medium">Day 3 of 5</span>
          </div>

          {/* High-visibility SOS Beacon with safety trigger */}
          <button
            onClick={() => triggerSOS('Convoy Map Distress Alert')}
            class="h-10 px-4 rounded-full bg-error text-on-error flex items-center gap-1.5 font-label-md text-label-md shadow-md active:scale-95 transition-transform"
          >
            <span class="material-symbols-outlined text-[18px]">e911_emergency</span>
            <span class="tracking-wide font-bold">SOS</span>
          </button>
        </div>

        {/* Weather & Road Condition Strip */}
        <div class="flex items-center justify-between px-4 py-2.5 rounded-xl bg-surface-container-low shadow-sm border border-outline-variant/30">
          <div class="flex items-center gap-2 min-w-0">
            <span class="material-symbols-outlined text-secondary text-[22px] shrink-0">wb_sunny</span>
            <span class="font-label-md text-label-md text-on-surface font-semibold truncate">
              19°C Dry Asphalt • Perfect Riding Conditions
            </span>
          </div>
          <div class="flex items-center gap-1 text-on-surface-variant font-mono-data text-mono-data shrink-0">
            <span class="material-symbols-outlined text-[16px]">air</span>
            <span>Wind 8kt WNW</span>
          </div>
        </div>
      </div>

      {/* Hero Interactive Map Viewport */}
      <div class="relative w-full h-[420px] md:h-[540px] rounded-2xl overflow-hidden shadow-md bg-surface-container border border-outline-variant/30">
        
        {/* Background GIS backplane */}
        <div
          class="absolute inset-0 w-full h-full bg-cover bg-center"
          style={{
            backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuAZVABuNeg_m3fmvm2Kn3zYsbokR92EHCtx2oIekknD1fghq-ByqdVl2HT1aFEHWXHgyDaAh5UvJZERmnl8dORbV6uRAnyuObEF_dqFMaUYW_M-wE5XOV_oK0_9qoPoyha1_svWBmaI_lenv8oUdqz0a8OzrpSMcfZvAc6osbA7t6A00gDb7HWNqZ1MpHDuKAinzGo2HekOkC3SwkgKi0SrjF1WbN2KyMc98axAiGT8GnoTzhUj98A')`,
          }}
        ></div>

        {/* Topographic Route Contour Gradient Overlay */}
        <div class="absolute inset-0 bg-gradient-to-t from-inverse-surface/90 via-inverse-surface/30 to-transparent pointer-events-none"></div>

        {/* Top Corridor Tag & Route Pill */}
        <div class="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none z-20">
          <div class="pointer-events-auto bg-surface-container-lowest/90 backdrop-blur-md px-3.5 py-1.5 rounded-full shadow-sm flex items-center gap-2 border border-outline-variant/30">
            <span class="material-symbols-outlined text-primary text-[18px]">alt_route</span>
            <span class="font-label-md text-label-md text-on-surface font-semibold">SR-120 West Corridor</span>
          </div>
          <div class="pointer-events-auto bg-surface-container-lowest/90 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm flex items-center gap-1 font-mono-data text-mono-data text-primary border border-outline-variant/30">
            <span class="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
            <span>CH-4 ACTIVE</span>
          </div>
        </div>

        {/* Dynamic Rider Pins Overlay on Corridor */}
        <div class="absolute inset-0 pointer-events-none flex items-center justify-center">
          
          {/* Lead Rider Marcus (A) */}
          <div
            onClick={() => setSelectedRider(riders[0])}
            class="absolute top-1/4 left-1/3 flex flex-col items-center pointer-events-auto transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-30"
          >
            <div class="px-2 py-0.5 rounded bg-primary text-on-primary font-mono-data text-[10px] shadow-sm mb-1 whitespace-nowrap">
              Marcus (Lead)
            </div>
            <div class="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-lg transform active:scale-90 transition-transform ring-2 ring-white">
              <span class="material-symbols-outlined text-[18px]">sports_motorsports</span>
            </div>
          </div>

          {/* Pack Riders */}
          <div
            onClick={() => showNotification('Focused on Main Pack Formation: 5 Riders (Clara, Elena, Julian, Chloe, Tariq)', 'info')}
            class="absolute top-1/2 left-1/2 flex flex-col items-center pointer-events-auto transform -translate-x-1/2 -translate-y-1/2 cursor-pointer z-30"
          >
            <div class="px-2 py-0.5 rounded bg-surface-container-lowest text-on-surface font-mono-data text-[10px] shadow-sm mb-1 whitespace-nowrap font-bold">
              Main Pack ({Math.max(1, riders.length - 2)})
            </div>
            <div class="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shadow-md ring-2 ring-white">
              <span class="font-headline-sm text-label-sm font-bold">{Math.max(1, riders.length - 2)}</span>
            </div>
          </div>

          {/* Sweep David Pin */}
          <div
            onClick={() => setSelectedRider(riders[riders.length - 1])}
            class="absolute bottom-1/3 right-1/4 flex flex-col items-center pointer-events-auto transform -translate-x-1/2 -translate-y-1/2 cursor-pointer z-30"
          >
            <div class="px-2 py-0.5 rounded bg-surface-container-highest text-on-surface font-mono-data text-[10px] shadow-sm mb-1 whitespace-nowrap font-bold">
              Dave (Sweep)
            </div>
            <div class="w-8 h-8 rounded-full bg-surface-variant text-on-surface flex items-center justify-center shadow-md ring-2 ring-white">
              <span class="material-symbols-outlined text-[16px]">navigation</span>
            </div>
          </div>
        </div>

        {/* Bottom Floating Telemetry Hud */}
        <div class="absolute bottom-4 left-4 right-4 bg-surface-container-lowest/90 backdrop-blur-md rounded-xl p-space-md shadow-lg flex flex-wrap items-center justify-between gap-space-sm border border-outline-variant/30 z-20">
          <div class="flex items-center gap-space-md">
            <div>
              <span class="font-label-sm text-[11px] text-on-surface-variant uppercase">Pace</span>
              <span class="font-mono-data text-headline-sm font-bold text-on-surface block">54 mph</span>
            </div>
            <div class="h-6 w-px bg-outline-variant/40"></div>
            <div>
              <span class="font-label-sm text-[11px] text-on-surface-variant uppercase">Convoy Span</span>
              <span class="font-mono-data text-headline-sm font-bold text-primary block">2.1 km</span>
            </div>
            <div class="h-6 w-px bg-outline-variant/40"></div>
            <div>
              <span class="font-label-sm text-[11px] text-on-surface-variant uppercase">Target Muster</span>
              <span class="font-mono-data text-headline-sm font-bold text-secondary block">14.2 km</span>
            </div>
          </div>

          <button
            onClick={() => showNotification('PTT Open Channel Broadcast: Connecting to all 8 helmets...', 'info')}
            class="px-4 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold flex items-center gap-2 shadow-xs transition-colors"
          >
            <span class="material-symbols-outlined text-[18px]">radio</span>
            <span>PTT Comms Channel 4</span>
          </button>
        </div>
      </div>

      {/* Rider Quick Cards Grid */}
      <div>
        <h3 class="font-headline-sm text-headline-sm font-bold text-on-surface mb-space-sm">
          Convoy Active Telemetry Roster ({riders.length} Riders)
        </h3>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-space-sm">
          {riders.map((r) => (
            <div
              key={r.id}
              class="p-space-sm rounded-xl bg-surface-container-lowest border border-outline-variant/30 flex items-center justify-between gap-space-sm shadow-xs"
            >
              <div class="flex items-center gap-space-sm min-w-0">
                <img
                  src={r.avatar}
                  alt={r.name}
                  class="w-10 h-10 rounded-full object-cover ring-2 ring-primary/20 flex-shrink-0"
                />
                <div class="flex flex-col min-w-0">
                  <span class="font-label-md font-bold text-on-surface truncate">{r.name}</span>
                  <span class="text-[11px] text-on-surface-variant truncate">{r.vehicle}</span>
                  <div class="flex items-center gap-1 text-[10px] font-mono-data text-primary mt-0.5">
                    <span>{r.speed}</span>
                    <span>•</span>
                    <span>🔋 {r.battery}%</span>
                  </div>
                </div>
              </div>

              <div class="flex flex-col items-end gap-1 flex-shrink-0">
                <span class="text-[11px] font-mono-data font-semibold text-secondary">{r.gap}</span>
                <button
                  onClick={() => showNotification(`Calling ${r.name} over SatLink audio...`, 'info')}
                  class="p-1 rounded-full hover:bg-surface-container text-on-surface-variant hover:text-primary transition-colors"
                >
                  <span class="material-symbols-outlined text-[18px]">call</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
