import React, { useState } from 'react';
import { useConvoy } from '../context/ConvoyContext';
import { useAuth } from '../context/AuthContext';

export const SOSModal = () => {
  const { isSOSOpen, setIsSOSOpen, activeGroup } = useConvoy();
  const { user } = useAuth();
  const [beaconSilenced, setBeaconSilenced] = useState(false);

  if (!isSOSOpen) return null;

  const myRider = (activeGroup?.riders || []).find(
    (r) => r.email?.toLowerCase() === user?.email?.toLowerCase()
  );
  const liveLat = myRider?.liveLocation?.latitude ?? myRider?.liveLocation?.lat;
  const liveLng = myRider?.liveLocation?.longitude ?? myRider?.liveLocation?.lng;
  const hasGps = myRider?.liveLocation?.isSharing && liveLat != null && liveLng != null;
  const gpsText = hasGps
    ? `${Number(liveLat).toFixed(5)}, ${Number(liveLng).toFixed(5)}`
    : 'Live GPS not active (enable Share My Live Location)';
  const sectorName =
    activeGroup?.destinationLocation?.placeName || activeGroup?.destination || 'Active Group';
  const riderCount = activeGroup?.riders?.length || 1;

  return (
    <div class="fixed inset-0 bg-error/40 backdrop-blur-md z-50 flex items-center justify-center p-gutter animate-fadeIn">
      <div class="bg-surface-container-lowest rounded-2xl max-w-lg w-full p-space-lg shadow-2xl relative border-2 border-error">
        
        {/* Pulsing Beacon Header */}
        <div class="flex items-center gap-space-sm pb-space-sm border-b border-outline-variant/30">
          <div class="w-12 h-12 rounded-xl bg-error text-on-error flex items-center justify-center shadow-lg animate-ping">
            <span class="material-symbols-outlined text-[28px]">e911_emergency</span>
          </div>
          <div>
            <div class="flex items-center gap-2">
              <span class="px-2 py-0.5 rounded-full bg-error text-on-error font-mono-data text-[11px] font-bold">
                BEACON ARMED &amp; BROADCAST
              </span>
            </div>
            <h2 class="font-headline-lg text-headline-lg font-bold text-error mt-0.5">
              Emergency SOS Active
            </h2>
          </div>
        </div>

        {/* Telemetry and Mesh coordinates */}
        <div class="my-space-md space-y-space-sm">
          <div class="bg-surface-container-low rounded-xl p-space-md border border-outline-variant/30 flex flex-col gap-2">
            <div class="flex justify-between items-center text-label-sm">
              <span class="text-on-surface-variant uppercase font-semibold">Group Destination</span>
              <span class="font-mono-data font-bold text-on-surface">{sectorName}</span>
            </div>
            <div class="flex justify-between items-center text-label-sm">
              <span class="text-on-surface-variant uppercase font-semibold">GPS Fix</span>
              <span class="font-mono-data font-bold text-primary">{gpsText}</span>
            </div>
            <div class="flex justify-between items-center text-label-sm">
              <span class="text-on-surface-variant uppercase font-semibold">Mesh Relay</span>
              <span class="font-mono-data font-bold text-on-surface">146.520 MHz CTCSS 100.0</span>
            </div>
            <div class="flex justify-between items-center text-label-sm">
              <span class="text-on-surface-variant uppercase font-semibold">Group Alerted</span>
              <span class="font-mono-data text-error font-bold">{riderCount} Riders in Convoy</span>
            </div>
          </div>

          <p class="font-body-sm text-body-sm text-on-surface-variant">
            All convoy riders have received your distress ping and vector azimuth. Stay stationary if safe to do so. Search &amp; Rescue telemetry relayed via Starlink uplink.
          </p>
        </div>

        {/* Actions */}
        <div class="flex items-center justify-between pt-space-xs">
          <button
            onClick={() => setBeaconSilenced(!beaconSilenced)}
            class="px-space-md py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors"
          >
            {beaconSilenced ? 'Unmute Beacon Siren' : 'Mute Audio Siren'}
          </button>
          <button
            onClick={() => setIsSOSOpen(false)}
            class="px-space-lg py-2 rounded-lg bg-error hover:bg-error/90 text-on-error font-label-md text-label-md font-bold transition-all shadow-md active:scale-95"
          >
            Stand Down Beacon
          </button>
        </div>
      </div>
    </div>
  );
};
