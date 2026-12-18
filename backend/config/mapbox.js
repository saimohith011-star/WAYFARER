const MAPBOX_DIRECTIONS_BASE = 'https://api.mapbox.com/directions/v5/mapbox';
const REQUEST_TIMEOUT_MS = 10000;

function getServerMapboxToken() {
  return (process.env.MAPBOX_ACCESS_TOKEN || '').trim();
}

function assertMapboxConfigured() {
  const token = getServerMapboxToken();
  if (!token) {
    const err = new Error(
      'MAPBOX_ACCESS_TOKEN is not configured on the backend server. Add it to backend/.env to enable Mapbox Directions routing.'
    );
    err.status = 503;
    throw err;
  }
  return token;
}

function isValidCoordinate(lat, lng) {
  const numLat = Number(lat);
  const numLng = Number(lng);
  return (
    Number.isFinite(numLat) &&
    Number.isFinite(numLng) &&
    numLat >= -90 &&
    numLat <= 90 &&
    numLng >= -180 &&
    numLng <= 180
  );
}

/**
 * Calls Mapbox Directions API v5 (driving) with alternatives=true and full GeoJSON geometry.
 * GeoJSON coordinates are returned in [longitude, latitude] order.
 */
async function calculateDirections({ origin, destination, alternatives = true }) {
  const token = assertMapboxConfigured();

  if (
    !origin ||
    !destination ||
    !isValidCoordinate(origin.latitude, origin.longitude) ||
    !isValidCoordinate(destination.latitude, destination.longitude)
  ) {
    const err = new Error('Valid origin and destination coordinates are required for Directions.');
    err.status = 400;
    throw err;
  }

  const coordsPart = `${Number(origin.longitude)},${Number(origin.latitude)};${Number(
    destination.longitude
  )},${Number(destination.latitude)}`;
  const params = new URLSearchParams({
    alternatives: alternatives ? 'true' : 'false',
    geometries: 'geojson',
    overview: 'full',
    steps: 'false',
    access_token: token,
  });

  const url = `${MAPBOX_DIRECTIONS_BASE}/driving/${coordsPart}?${params.toString()}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let res;
  try {
    res = await fetch(url, { signal: controller.signal });
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Mapbox Directions API request timed out.');
      timeoutErr.status = 504;
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok || data.code !== 'Ok' || !Array.isArray(data.routes) || data.routes.length === 0) {
    const err = new Error(
      data.message || `No drivable route found between selected locations (${data.code || res.status}).`
    );
    err.status = res.status >= 400 && res.status < 500 ? 400 : 502;
    throw err;
  }

  const routes = data.routes.map((route, idx) => ({
    routeIndex: idx,
    distanceMeters: Math.round(route.distance || 0),
    distanceKm: Number(((route.distance || 0) / 1000).toFixed(1)),
    durationSeconds: Math.round(route.duration || 0),
    estimatedTravelTimeMinutes: Math.max(1, Math.round((route.duration || 0) / 60)),
    summary: route.legs?.map((l) => l.summary).filter(Boolean).join(' → ') || `Route ${idx + 1}`,
    geometry: route.geometry, // GeoJSON LineString { type: 'LineString', coordinates: [[lng, lat], ...] }
  }));

  return {
    routes,
    primaryRoute: routes[0],
  };
}

module.exports = {
  getServerMapboxToken,
  isValidCoordinate,
  calculateDirections,
};
