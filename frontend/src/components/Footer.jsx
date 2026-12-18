import React from 'react';
import { useConvoy } from '../context/ConvoyContext';

export const Footer = () => {
  const { setActiveTab } = useConvoy();

  return (
    <footer class="w-full bg-surface-container-low border-t border-outline-variant/20 py-space-lg mt-auto">
      <div class="w-full px-4 md:px-gutter-lg max-w-[1440px] mx-auto flex flex-col md:flex-row items-center justify-between gap-space-md">
        
        {/* Left Status */}
        <div class="flex items-center gap-space-sm text-on-surface-variant font-label-sm text-label-sm">
          <span class="material-symbols-outlined text-[16px] text-primary">satellite_alt</span>
          <span class="font-mono-data text-mono-data">
            GPS Uplink Active • Oregon &amp; Sierra Cascades Sector • MongoDB &amp; Cloudinary Live
          </span>
        </div>

        {/* Center Nav Links */}
        <div class="flex items-center gap-4 text-[12px] font-medium text-on-surface-variant">
          <button onClick={() => setActiveTab('route')} class="hover:text-primary transition-colors">
            Mapbox Journeys
          </button>
          <span>•</span>
          <button onClick={() => setActiveTab('roster')} class="hover:text-primary transition-colors">
            Riders Roster
          </button>
          <span>•</span>
          <button onClick={() => setActiveTab('ledger')} class="hover:text-primary transition-colors">
            Split Ledger
          </button>
          <span>•</span>
          <button onClick={() => setActiveTab('photos')} class="hover:text-primary transition-colors">
            Shared Gallery
          </button>
        </div>

        {/* Right Copyright */}
        <div class="text-on-surface-variant font-label-sm text-label-sm text-center md:text-right">
          © 2026 Wayfarer Expeditions. Continuous Telemetry Synchronized.
        </div>
      </div>
    </footer>
  );
};
