import { api } from './api';

export const MAPBOX_TOKEN_STORAGE_KEY = 'wayfarer_mapbox_token';

export const MAPBOX_STYLES = [
  {
    id: 'outdoors',
    label: 'Outdoors',
    icon: 'terrain',
    url: 'mapbox://styles/mapbox/outdoors-v12',
  },
  {
    id: 'streets',
    label: 'Streets',
    icon: 'map',
    url: 'mapbox://styles/mapbox/streets-v12',
  },
  {
    id: 'satellite',
    label: 'Satellite',
    icon: 'satellite_alt',
    url: 'mapbox://styles/mapbox/satellite-streets-v12',
  },
  {
    id: 'navigation-night',
    label: 'Night Nav',
    icon: 'dark_mode',
    url: 'mapbox://styles/mapbox/navigation-night-v1',
  },
];

/**
 * Resolves the browser-scoped Mapbox public access token (pk.*) for Mapbox GL JS rendering.
 */
export function getMapboxToken() {
  const envToken = (import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || '').trim();
  if (envToken && envToken.startsWith('pk.')) {
    return envToken;
  }
  const savedToken = (localStorage.getItem(MAPBOX_TOKEN_STORAGE_KEY) || '').trim();
  if (savedToken && savedToken.startsWith('pk.')) {
    return savedToken;
  }
  return envToken || savedToken || '';
}

/**
 * Persists a browser-scoped Mapbox public token in localStorage.
 */
export function saveMapboxToken(token) {
  const cleaned = (token || '').trim();
  if (cleaned) {
    localStorage.setItem(MAPBOX_TOKEN_STORAGE_KEY, cleaned);
  } else {
    localStorage.removeItem(MAPBOX_TOKEN_STORAGE_KEY);
  }
  return cleaned;
}

/**
 * Generates a UUIDv4 session token for Google Places Autocomplete (New) session billing.
 */
export function createSearchSessionToken() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `wf-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Formats duration in minutes to a readable string (e.g., "2h 15m").
 */
export function formatDuration(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  if (total === 0) return '—';
  const hrs = Math.floor(total / 60);
  const mins = total % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

/**
 * Google Places API (New) via Backend Proxy: India-restricted Autocomplete.
 */
export async function autocompleteIndianLocations(input, sessionToken) {
  const params = new URLSearchParams({
    input,
    sessionToken,
  });
  const res = await api.get(`/locations/autocomplete?${params.toString()}`);
  return res.predictions || [];
}

/**
 * Google Places API (New) via Backend Proxy: Place Details by placeId.
 */
export async function fetchPlaceDetails(placeId, sessionToken) {
  const params = new URLSearchParams({ sessionToken });
  const res = await api.get(`/locations/details/${encodeURIComponent(placeId)}?${params.toString()}`);
  return res.location;
}

/**
 * Backend Proxy: Six-digit Indian PIN code lookup.
 */
export async function lookupIndianPincode(pincode) {
  const res = await api.get(`/locations/pincode/${encodeURIComponent(pincode)}`);
  return res.location;
}

/**
 * Backend Proxy: Reverse geocode live GPS coordinates into Indian address details.
 */
export async function reverseGeocodeIndianCoords(lat, lng) {
  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
  });
  const res = await api.get(`/locations/reverse?${params.toString()}`);
  return res.location;
}

/**
 * Proxied Mapbox Directions API: Calculate driving routes between two locations.
 */
export async function calculateMapboxDirections(origin, destination) {
  return api.post('/mapbox/directions', {
    origin,
    destination,
    alternatives: true,
  });
}
