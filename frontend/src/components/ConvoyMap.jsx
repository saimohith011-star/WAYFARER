import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  MAPBOX_STYLES,
  getMapboxToken,
  saveMapboxToken,
  formatDuration,
} from '../services/mapbox';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildRiderPopupHtml({ rider, journey, gpsStatusText }) {
  const startLabel = journey?.startingLocation?.placeName || 'Not set';
  const startAddr = journey?.startingLocation?.fullAddress || '';
  const destLabel = journey?.destination?.placeName || 'Not set';
  const destAddr = journey?.destination?.fullAddress || '';
  const distanceText = journey?.routeDistance ? `${journey.routeDistance} km` : '—';
  const durationText = journey?.estimatedTravelTime
    ? formatDuration(journey.estimatedTravelTime)
    : '—';
  const color = journey?.routeColor || rider?.routeColor || '#006948';

  return `
    <div style="font-family:Inter,sans-serif; min-width:225px; max-width:270px; padding:2px;">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; margin-bottom:6px;">
        <span style="background:${escapeHtml(color)}; color:#fff; font-weight:700; font-size:11px; padding:2px 8px; border-radius:999px;">
          ${escapeHtml(rider?.markerCode || 'R')} • ${escapeHtml(rider?.name || journey?.riderName || 'Rider')}
        </span>
      </div>
      <div style="font-size:11.5px; color:#131b2e; margin-bottom:4px;">
        <strong>Start:</strong> ${escapeHtml(startLabel)}
        ${startAddr && startAddr !== startLabel ? `<div style="font-size:10.5px; color:#526058;">${escapeHtml(startAddr)}</div>` : ''}
      </div>
      <div style="font-size:11.5px; color:#131b2e; margin-bottom:6px;">
        <strong>Destination:</strong> ${escapeHtml(destLabel)}
        ${destAddr && destAddr !== destLabel ? `<div style="font-size:10.5px; color:#526058;">${escapeHtml(destAddr)}</div>` : ''}
      </div>
      <div style="display:flex; justify-content:space-between; gap:8px; font-size:11px; padding:5px 0; border-top:1px solid #e2e7ff; border-bottom:1px solid #e2e7ff;">
        <span>Distance: <strong>${escapeHtml(distanceText)}</strong></span>
        <span>ETA: <strong>${escapeHtml(durationText)}</strong></span>
      </div>
      <div style="font-size:10.5px; margin-top:5px; color:${rider?.liveLocation?.isSharing ? '#006948' : '#6d7a72'}; font-weight:600;">
        ${escapeHtml(gpsStatusText)}
      </div>
    </div>
  `;
}

export const ConvoyMap = ({
  activeGroup,
  focusedRiderId = null, // null = View All Group Journeys
  hiddenRiderIds = [],
  onSelectRider = null,
}) => {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const addedLayerIdsRef = useRef([]);
  const addedSourceIdsRef = useRef([]);
  const lastCameraKeyRef = useRef('');
  const lastAppliedStyleUrlRef = useRef('');

  const [token, setToken] = useState(() => getMapboxToken());
  const [tokenInput, setTokenInput] = useState(() => getMapboxToken());
  const [showTokenEditor, setShowTokenEditor] = useState(false);
  const [mapError, setMapError] = useState('');
  const [selectedStyleId, setSelectedStyleId] = useState('outdoors');
  const [isMapReady, setIsMapReady] = useState(false);

  const selectedStyle =
    MAPBOX_STYLES.find((s) => s.id === selectedStyleId) || MAPBOX_STYLES[0];

  const riders = activeGroup?.riders || [];
  const journeys = activeGroup?.journeys || [];
  const groupDest = activeGroup?.destinationLocation || null;

  const visibleJourneys = journeys.filter((j) => {
    if (focusedRiderId) {
      return j.riderId === focusedRiderId;
    }
    return !hiddenRiderIds.includes(j.riderId);
  });

  const visibleRiders = riders.filter((r) => {
    if (focusedRiderId) {
      return r.userId === focusedRiderId || r.id === focusedRiderId;
    }
    return !hiddenRiderIds.includes(r.userId);
  });

  const clearDynamicLayers = useCallback((map) => {
    if (!map) return;
    addedLayerIdsRef.current.forEach((layerId) => {
      if (map.getLayer(layerId)) {
        map.removeLayer(layerId);
      }
    });
    addedSourceIdsRef.current.forEach((sourceId) => {
      if (map.getSource(sourceId)) {
        map.removeSource(sourceId);
      }
    });
    addedLayerIdsRef.current = [];
    addedSourceIdsRef.current = [];
  }, []);

  const fitRelevantBounds = useCallback(() => {
    const map = mapRef.current;
    const mapboxgl = window.mapboxgl;
    if (!map || !mapboxgl) return;

    const bounds = new mapboxgl.LngLatBounds();
    let count = 0;

    if (!focusedRiderId && groupDest?.longitude != null && groupDest?.latitude != null) {
      bounds.extend([groupDest.longitude, groupDest.latitude]);
      count += 1;
    }

    visibleJourneys.forEach((j) => {
      if (j.startingLocation) {
        bounds.extend([j.startingLocation.longitude, j.startingLocation.latitude]);
        count += 1;
      }
      if (j.destination) {
        bounds.extend([j.destination.longitude, j.destination.latitude]);
        count += 1;
      }
      if (Array.isArray(j.routeGeometry?.coordinates)) {
        j.routeGeometry.coordinates.forEach((coord) => {
          bounds.extend(coord);
          count += 1;
        });
      }
    });

    visibleRiders.forEach((r) => {
      const liveLat = r.liveLocation?.latitude ?? r.liveLocation?.lat;
      const liveLng = r.liveLocation?.longitude ?? r.liveLocation?.lng;
      if (r.liveLocation?.isSharing && liveLat != null && liveLng != null) {
        bounds.extend([liveLng, liveLat]);
        count += 1;
      }
    });

    if (count === 0 && groupDest?.longitude != null && groupDest?.latitude != null) {
      bounds.extend([groupDest.longitude, groupDest.latitude]);
      count += 1;
    }

    if (count >= 1) {
      if (count === 1) {
        map.flyTo({ center: bounds.getCenter(), zoom: 11, duration: 700 });
      } else {
        map.fitBounds(bounds, {
          padding: { top: 72, bottom: 60, left: 55, right: 55 },
          maxZoom: 14,
          duration: 800,
        });
      }
    }
  }, [focusedRiderId, groupDest, visibleJourneys, visibleRiders]);

  // Initialize Mapbox GL JS instance when token is available
  useEffect(() => {
    if (!token || !mapContainerRef.current) return;

    const mapboxgl = window.mapboxgl;
    if (!mapboxgl) {
      setMapError('Mapbox GL JS failed to load. Check your network connection and refresh.');
      return;
    }

    setMapError('');
    setIsMapReady(false);
    mapboxgl.accessToken = token;
    lastAppliedStyleUrlRef.current = selectedStyle.url;

    const initialCenter =
      groupDest?.longitude != null && groupDest?.latitude != null
        ? [groupDest.longitude, groupDest.latitude]
        : [78.9629, 20.5937]; // India viewport center only if group has no coords yet

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: selectedStyle.url,
      center: initialCenter,
      zoom: groupDest ? 9 : 4.2,
      pitch: 25,
      attributionControl: true,
    });

    mapRef.current = map;

    map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), 'top-right');
    map.addControl(new mapboxgl.FullscreenControl(), 'top-right');
    map.addControl(new mapboxgl.ScaleControl({ maxWidth: 100, unit: 'metric' }), 'bottom-left');

    map.on('style.load', () => {
      setIsMapReady(true);
    });

    map.on('error', (event) => {
      const status = event?.error?.status;
      if (status === 401 || status === 403) {
        setMapError(
          'Mapbox rejected this browser token (401/403). Please enter a valid public pk.* token.'
        );
      }
    });

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      clearDynamicLayers(map);
      map.remove();
      mapRef.current = null;
      setIsMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Switch Mapbox style dynamically
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !token) return;
    if (lastAppliedStyleUrlRef.current === selectedStyle.url) return;
    lastAppliedStyleUrlRef.current = selectedStyle.url;
    setIsMapReady(false);
    addedLayerIdsRef.current = [];
    addedSourceIdsRef.current = [];
    map.setStyle(selectedStyle.url);
  }, [selectedStyle.url, token]);

  // Render Group Destination, Per-Rider Routes, Start/Dest Markers, and Separate Live GPS Markers
  useEffect(() => {
    const map = mapRef.current;
    const mapboxgl = window.mapboxgl;
    if (!map || !mapboxgl || !token || !activeGroup || !isMapReady || !map.isStyleLoaded()) {
      return;
    }

    // 1. Clear old dynamic route layers & markers
    clearDynamicLayers(map);
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // 2. Render Group Shared Destination Marker
    if (groupDest?.longitude != null && groupDest?.latitude != null) {
      const groupDestEl = document.createElement('div');
      groupDestEl.innerHTML = `
        <div style="background:#ba1a1a; color:#fff; padding:4px 10px; border-radius:999px; border:2.5px solid #fff; box-shadow:0 4px 14px rgba(0,0,0,0.35); font-size:11px; font-weight:800; display:flex; align-items:center; gap:4px; cursor:pointer; white-space:nowrap;">
          <span>🏁</span>
          <span>Group Goal</span>
        </div>`;

      const groupDestPopup = new mapboxgl.Popup({ offset: 22 }).setHTML(`
        <div style="font-family:Inter,sans-serif; max-width:240px; padding:2px;">
          <div style="font-size:10px; font-weight:800; color:#ba1a1a; text-transform:uppercase; margin-bottom:2px;">
            Group Destination
          </div>
          <strong style="font-size:13px; color:#131b2e; display:block;">${escapeHtml(groupDest.placeName)}</strong>
          <div style="font-size:11px; color:#526058; margin-top:2px;">${escapeHtml(groupDest.fullAddress)}</div>
        </div>
      `);

      const marker = new mapboxgl.Marker({ element: groupDestEl })
        .setLngLat([groupDest.longitude, groupDest.latitude])
        .setPopup(groupDestPopup)
        .addTo(map);
      markersRef.current.push(marker);
    }

    // 3. Draw each visible rider's planned route & markers
    visibleJourneys.forEach((journey, jIdx) => {
      const rider = riders.find(
        (r) => r.userId === journey.riderId || r.email === journey.riderEmail
      );
      const color = journey.routeColor || rider?.routeColor || '#006948';
      const liveLat = rider?.liveLocation?.latitude ?? rider?.liveLocation?.lat;
      const liveLng = rider?.liveLocation?.longitude ?? rider?.liveLocation?.lng;
      const gpsSharing = Boolean(
        rider?.liveLocation?.isSharing && liveLat != null && liveLng != null
      );
      const accuracyText =
        rider?.liveLocation?.accuracy != null ? ` (±${Math.round(rider.liveLocation.accuracy)}m)` : '';
      const gpsStatusText = gpsSharing
        ? `Live GPS Active: ${Number(liveLat).toFixed(4)}, ${Number(liveLng).toFixed(4)}${accuracyText}`
        : 'Live GPS Offline (showing planned journey)';

      // 3a. Alternative routes (dashed) when focusing on an individual rider
      if (focusedRiderId && Array.isArray(journey.alternativeRoutes)) {
        journey.alternativeRoutes.forEach((altRoute, altIdx) => {
          if (altIdx === journey.selectedRouteIndex || !altRoute?.geometry) return;
          const altSourceId = `alt-route-src-${journey.riderId}-${altIdx}`;
          const altLayerId = `alt-route-lyr-${journey.riderId}-${altIdx}`;

          map.addSource(altSourceId, {
            type: 'geojson',
            data: {
              type: 'Feature',
              properties: {},
              geometry: altRoute.geometry,
            },
          });
          map.addLayer({
            id: altLayerId,
            type: 'line',
            source: altSourceId,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': color,
              'line-width': 3.5,
              'line-opacity': 0.45,
              'line-dasharray': [2, 2],
            },
          });
          addedSourceIdsRef.current.push(altSourceId);
          addedLayerIdsRef.current.push(altLayerId);
        });
      }

      // 3b. Primary selected route GeoJSON layer
      if (journey.routeGeometry?.coordinates?.length >= 2) {
        const sourceId = `route-src-${journey.riderId}`;
        const casingId = `route-casing-${journey.riderId}`;
        const lineId = `route-line-${journey.riderId}`;
        const offsetPx = focusedRiderId ? 0 : (jIdx - (visibleJourneys.length - 1) / 2) * 2.5;

        map.addSource(sourceId, {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {
              riderName: rider?.name || journey.riderName,
            },
            geometry: journey.routeGeometry,
          },
        });

        map.addLayer({
          id: casingId,
          type: 'line',
          source: sourceId,
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#ffffff',
            'line-width': focusedRiderId ? 9 : 7.5,
            'line-opacity': 0.9,
            'line-offset': offsetPx,
          },
        });

        map.addLayer({
          id: lineId,
          type: 'line',
          source: sourceId,
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': color,
            'line-width': focusedRiderId ? 5.5 : 4.2,
            'line-opacity': 0.92,
            'line-offset': offsetPx,
          },
        });

        addedSourceIdsRef.current.push(sourceId);
        addedLayerIdsRef.current.push(casingId, lineId);
      }

      const popupHtml = buildRiderPopupHtml({ rider, journey, gpsStatusText });

      // 3c. Planned Starting Point Marker
      if (journey.startingLocation) {
        const startEl = document.createElement('div');
        const labelCode = rider?.markerCode || journey.markerCode || 'S';
        startEl.innerHTML = `
          <div style="display:flex; flex-direction:column; align-items:center; cursor:pointer;">
            <div style="width:32px; height:32px; border-radius:50%; background:${escapeHtml(color)}; color:#fff; border:2.5px solid #fff; box-shadow:0 3px 10px rgba(0,0,0,0.35); font-weight:800; font-size:12px; display:flex; align-items:center; justify-content:center;">
              ${escapeHtml(labelCode)}
            </div>
            <span style="margin-top:2px; background:rgba(255,255,255,0.92); color:#131b2e; padding:1px 6px; border-radius:6px; font-size:10px; font-weight:700; box-shadow:0 1px 4px rgba(0,0,0,0.2); white-space:nowrap;">
              Start: ${escapeHtml((rider?.name || journey.riderName || '').split(' ')[0])}
            </span>
          </div>`;

        startEl.addEventListener('click', () => {
          if (onSelectRider && rider) onSelectRider(rider.userId);
        });

        const startMarker = new mapboxgl.Marker({ element: startEl, anchor: 'top' })
          .setLngLat([journey.startingLocation.longitude, journey.startingLocation.latitude])
          .setPopup(new mapboxgl.Popup({ offset: 20 }).setHTML(popupHtml))
          .addTo(map);
        markersRef.current.push(startMarker);
      }

      // 3d. Rider's Own Planned Destination Marker (if distinct from Group Goal or when focused)
      if (journey.destination) {
        const sameAsGroupGoal =
          groupDest &&
          Math.abs(journey.destination.latitude - groupDest.latitude) < 0.002 &&
          Math.abs(journey.destination.longitude - groupDest.longitude) < 0.002;

        if (!sameAsGroupGoal || focusedRiderId) {
          const destEl = document.createElement('div');
          destEl.innerHTML = `
            <div style="width:28px; height:28px; border-radius:8px; background:#fff; color:${escapeHtml(color)}; border:2.5px solid ${escapeHtml(color)}; box-shadow:0 3px 10px rgba(0,0,0,0.25); font-weight:900; font-size:13px; display:flex; align-items:center; justify-content:center; cursor:pointer;">
              ⚑
            </div>`;
          const destMarker = new mapboxgl.Marker({ element: destEl })
            .setLngLat([journey.destination.longitude, journey.destination.latitude])
            .setPopup(new mapboxgl.Popup({ offset: 18 }).setHTML(popupHtml))
            .addTo(map);
          markersRef.current.push(destMarker);
        }
      }
    });

    // 4. Separate Live GPS Location Markers (NEVER falls back to planned startingLocation)
    visibleRiders.forEach((rider) => {
      const liveLat = rider.liveLocation?.latitude ?? rider.liveLocation?.lat;
      const liveLng = rider.liveLocation?.longitude ?? rider.liveLocation?.lng;
      if (!rider.liveLocation?.isSharing || liveLat == null || liveLng == null) {
        return;
      }

      const journey = journeys.find(
        (j) => j.riderId === rider.userId || j.riderEmail === rider.email
      );
      const color = rider.routeColor || journey?.routeColor || '#006948';
      const tsValue = rider.liveLocation.timestamp || rider.liveLocation.updatedAt;
      const updatedTime = tsValue ? new Date(tsValue).toLocaleTimeString() : 'Just now';
      const accuracyNote =
        rider.liveLocation.accuracy != null ? ` • ±${Math.round(rider.liveLocation.accuracy)}m` : '';

      const gpsEl = document.createElement('div');
      gpsEl.innerHTML = `
        <div style="position:relative; display:flex; flex-direction:column; align-items:center; cursor:pointer;">
          <div style="width:38px; height:38px; border-radius:50%; background:#131b2e; color:#fff; border:3px solid ${escapeHtml(color)}; box-shadow:0 0 0 5px rgba(0,105,72,0.28), 0 4px 12px rgba(0,0,0,0.4); font-weight:800; font-size:12px; display:flex; align-items:center; justify-content:center;">
            📡
          </div>
          <span style="margin-top:2px; background:#131b2e; color:#fff; padding:1px 6px; border-radius:999px; font-size:10px; font-weight:700; white-space:nowrap;">
            ${escapeHtml((rider.name || '').split(' ')[0])} (Live GPS)
          </span>
        </div>`;

      const gpsPopupHtml = buildRiderPopupHtml({
        rider,
        journey,
        gpsStatusText: `Live GPS (${updatedTime}${accuracyNote})${
          rider.liveLocation.speed ? ` • ${rider.liveLocation.speed}` : ''
        }`,
      });

      const gpsMarker = new mapboxgl.Marker({ element: gpsEl })
        .setLngLat([liveLng, liveLat])
        .setPopup(new mapboxgl.Popup({ offset: 22 }).setHTML(gpsPopupHtml))
        .addTo(map);
      markersRef.current.push(gpsMarker);
    });

    // 5. Auto-fit bounds when route selection or focus changes
    const cameraKey = JSON.stringify([
      activeGroup.id,
      focusedRiderId,
      hiddenRiderIds,
      visibleJourneys.map((j) => `${j.riderId}:${j.lastUpdated}`),
    ]);
    if (lastCameraKeyRef.current !== cameraKey) {
      lastCameraKeyRef.current = cameraKey;
      fitRelevantBounds();
    }
  }, [
    token,
    activeGroup,
    isMapReady,
    groupDest,
    riders,
    journeys,
    visibleJourneys,
    visibleRiders,
    focusedRiderId,
    hiddenRiderIds,
    clearDynamicLayers,
    fitRelevantBounds,
    onSelectRider,
  ]);

  const handleSaveToken = (e) => {
    e.preventDefault();
    const saved = saveMapboxToken(tokenInput);
    setToken(saved);
    setMapError('');
    setShowTokenEditor(false);
  };

  return (
    <div class="relative w-full h-[460px] md:h-[560px] bg-surface-container">
      {/* Mapbox GL JS Canvas */}
      <div
        ref={mapContainerRef}
        class="w-full h-full z-10"
        style={{ minHeight: '460px' }}
      />

      {/* Top-Left Mapbox Style Switcher & Fit Control */}
      {token && !showTokenEditor && (
        <div class="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5 bg-surface-container-lowest/90 backdrop-blur-md px-2 py-1.5 rounded-xl border border-outline-variant/30 shadow-md max-w-[calc(100%-64px)]">
          {MAPBOX_STYLES.map((style) => (
            <button
              key={style.id}
              type="button"
              onClick={() => setSelectedStyleId(style.id)}
              class={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
                selectedStyleId === style.id
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
              title={`Switch Mapbox style to ${style.label}`}
            >
              <span class="material-symbols-outlined text-[14px]">{style.icon}</span>
              <span class="hidden sm:inline">{style.label}</span>
            </button>
          ))}

          <div class="w-px h-4 bg-outline-variant/40 mx-0.5"></div>

          <button
            type="button"
            onClick={fitRelevantBounds}
            class="px-2 py-1 rounded-lg text-[11px] font-semibold text-on-surface hover:bg-surface-container flex items-center gap-1"
            title="Fit all visible journeys in view"
          >
            <span class="material-symbols-outlined text-[14px] text-primary">fit_screen</span>
            <span class="hidden md:inline">Fit Bounds</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTokenEditor(true)}
            class="px-2 py-1 rounded-lg text-[11px] font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container flex items-center gap-1"
            title="Configure Mapbox Browser Token"
          >
            <span class="material-symbols-outlined text-[14px]">key</span>
          </button>
        </div>
      )}

      {/* Mapbox Legend Pill (Bottom Right above Mapbox Attribution) */}
      {token && !showTokenEditor && (
        <div class="absolute bottom-8 right-3 z-20 hidden sm:flex items-center gap-3 bg-surface-container-lowest/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-outline-variant/30 shadow-md text-[11px] text-on-surface">
          <span class="flex items-center gap-1 font-semibold">
            <span class="w-2.5 h-2.5 rounded-full bg-primary inline-block"></span>
            Planned Start &amp; Route
          </span>
          <span class="flex items-center gap-1 font-semibold">
            <span>📡</span>
            Live GPS Pin
          </span>
          <span class="flex items-center gap-1 font-semibold">
            <span>🏁</span>
            Group Goal
          </span>
        </div>
      )}

      {/* Mapbox Public Token Setup / Error Overlay */}
      {(!token || showTokenEditor || mapError) && (
        <div class="absolute inset-0 z-30 bg-inverse-surface/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-surface-container-lowest rounded-2xl max-w-md w-full p-6 shadow-2xl border border-outline-variant/30">
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center gap-2.5">
                <div class="w-10 h-10 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center">
                  <span class="material-symbols-outlined text-[22px]">map</span>
                </div>
                <div>
                  <h3 class="font-headline-md text-headline-sm font-bold text-on-surface">
                    Configure Mapbox GL JS
                  </h3>
                  <p class="text-[11px] text-on-surface-variant">
                    Browser-scoped public token (pk.*) for interactive map rendering
                  </p>
                </div>
              </div>
              {token && (
                <button
                  type="button"
                  onClick={() => {
                    setShowTokenEditor(false);
                    setMapError('');
                  }}
                  class="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                >
                  <span class="material-symbols-outlined text-[20px]">close</span>
                </button>
              )}
            </div>

            {mapError && (
              <div class="mb-3 p-2.5 rounded-xl bg-error-container text-on-error-container text-[12px] font-semibold flex items-center gap-2">
                <span class="material-symbols-outlined text-[18px]">error</span>
                <span>{mapError}</span>
              </div>
            )}

            <p class="text-[12px] text-on-surface-variant mb-3 leading-relaxed">
              Enter a URL-restricted Mapbox public token (<code class="font-mono-data text-primary">pk.eyJ1...</code>) below, or configure{' '}
              <code class="font-mono-data text-primary">VITE_MAPBOX_ACCESS_TOKEN</code> in{' '}
              <code class="font-mono-data">frontend/.env</code>.
            </p>

            <form onSubmit={handleSaveToken} class="space-y-3">
              <input
                type="text"
                required
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="pk.eyJ1Ijoi..."
                class="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-on-surface font-mono-data text-[12px] outline-none focus:ring-2 focus:ring-primary"
              />
              <div class="flex items-center justify-between gap-2">
                <a
                  href="https://account.mapbox.com/access-tokens/"
                  target="_blank"
                  rel="noreferrer"
                  class="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1"
                >
                  <span>Get Public Token</span>
                  <span class="material-symbols-outlined text-[14px]">open_in_new</span>
                </a>

                <button
                  type="submit"
                  class="px-4 py-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-headline-sm text-[12px] font-bold shadow-sm transition-all"
                >
                  Save &amp; Load Map
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
