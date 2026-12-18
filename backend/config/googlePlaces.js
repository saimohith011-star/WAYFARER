const GOOGLE_PLACES_BASE = 'https://places.googleapis.com/v1';
const GOOGLE_GEOCODE_BASE = 'https://maps.googleapis.com/maps/api/geocode/json';

const REQUEST_TIMEOUT_MS = 8000;

function getGoogleApiKey() {
  return (process.env.GOOGLE_MAPS_API_KEY || '').trim();
}

function assertGoogleApiConfigured() {
  const key = getGoogleApiKey();
  if (!key) {
    const err = new Error(
      'GOOGLE_MAPS_API_KEY is not configured on the backend server. Add it to backend/.env to enable Indian location search.'
    );
    err.status = 503;
    throw err;
  }
  return key;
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

function isIndianPincode(input) {
  return /^[1-9][0-9]{5}$/.test(String(input || '').trim());
}

async function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Location service request timed out. Please try again.');
      timeoutErr.status = 504;
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function extractAddressComponent(components = [], typesToMatch = [], useShort = false) {
  if (!Array.isArray(components)) return null;
  for (const comp of components) {
    const compTypes = comp.types || [];
    if (typesToMatch.some((t) => compTypes.includes(t))) {
      // Places API (New) uses longText/shortText; Geocoding API uses long_name/short_name
      return useShort
        ? comp.shortText || comp.short_name || comp.longText || comp.long_name || null
        : comp.longText || comp.long_name || null;
    }
  }
  return null;
}

function normalizeAddressComponents(components = []) {
  return {
    pincode: extractAddressComponent(components, ['postal_code']),
    city:
      extractAddressComponent(components, [
        'locality',
        'administrative_area_level_2',
        'sublocality_level_1',
      ]) || null,
    state: extractAddressComponent(components, ['administrative_area_level_1']) || null,
    country: extractAddressComponent(components, ['country']) || 'India',
  };
}

function buildPlacesError(resStatus, data, operationName) {
  const rawMsg = data?.error?.message || `${operationName} failed (${resStatus})`;
  const rpcStatus = data?.error?.status || '';

  if (resStatus === 403 || rpcStatus === 'PERMISSION_DENIED') {
    const err = new Error(
      `Google Places API (New) rejected the request (403 PERMISSION_DENIED: ${rawMsg}). Confirm in Google Cloud Console that Places API (New) is enabled, Billing is active on the project, and GOOGLE_MAPS_API_KEY is not restricted by HTTP referrers.`
    );
    err.status = 403;
    return err;
  }

  if (resStatus === 429 || rpcStatus === 'RESOURCE_EXHAUSTED') {
    const err = new Error(`Google Places API quota/rate limit exceeded (429): ${rawMsg}`);
    err.status = 429;
    return err;
  }

  const err = new Error(rawMsg);
  err.status =
    resStatus === 404 ? 404 : resStatus >= 400 && resStatus < 500 ? 400 : 502;
  return err;
}

/**
 * Google Places API (New) – Autocomplete restricted to India (includedRegionCodes: ["IN"]).
 */
async function autocompleteIndianLocations({ input, sessionToken }) {
  const apiKey = assertGoogleApiConfigured();
  const cleanInput = String(input || '').trim();

  if (cleanInput.length < 2 || cleanInput.length > 256) {
    const err = new Error('Search input must be between 2 and 256 characters.');
    err.status = 400;
    throw err;
  }

  const body = {
    input: cleanInput,
    includedRegionCodes: ['IN'],
    languageCode: 'en',
  };

  if (sessionToken && String(sessionToken).trim().length >= 8) {
    body.sessionToken = String(sessionToken).trim();
  }

  const res = await fetchWithTimeout(`${GOOGLE_PLACES_BASE}/places:autocomplete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask':
        'suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat,suggestions.placePrediction.types',
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw buildPlacesError(res.status, data, 'Google Places Autocomplete');
  }

  const predictions = (data.suggestions || [])
    .map((s) => s.placePrediction)
    .filter((p) => p && p.placeId)
    .map((p) => ({
      placeId: p.placeId,
      mainText: p.structuredFormat?.mainText?.text || p.text?.text || '',
      secondaryText: p.structuredFormat?.secondaryText?.text || '',
      description: p.text?.text || '',
      types: p.types || [],
    }));

  return predictions;
}

/**
 * Google Places API (New) – Place Details with minimal field mask.
 */
async function getPlaceDetails({ placeId, sessionToken }) {
  const apiKey = assertGoogleApiConfigured();
  const cleanPlaceId = String(placeId || '').trim();

  if (!cleanPlaceId || !/^[A-Za-z0-9_-]{8,200}$/.test(cleanPlaceId)) {
    const err = new Error('A valid Google placeId is required.');
    err.status = 400;
    throw err;
  }

  const params = new URLSearchParams({ languageCode: 'en' });
  if (sessionToken && String(sessionToken).trim().length >= 8) {
    params.set('sessionToken', String(sessionToken).trim());
  }

  const url = `${GOOGLE_PLACES_BASE}/places/${encodeURIComponent(cleanPlaceId)}?${params.toString()}`;
  const res = await fetchWithTimeout(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'id,displayName,formattedAddress,location,addressComponents',
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw buildPlacesError(res.status, data, 'Google Place Details');
  }

  if (
    !data.location ||
    !isValidCoordinate(data.location.latitude, data.location.longitude)
  ) {
    const err = new Error('Selected place did not include valid coordinates.');
    err.status = 404;
    throw err;
  }

  const parsed = normalizeAddressComponents(data.addressComponents);
  const name = data.displayName?.text || parsed.city || data.formattedAddress || 'Selected Place';

  return {
    name,
    formattedAddress: data.formattedAddress || name,
    latitude: Number(data.location.latitude),
    longitude: Number(data.location.longitude),
    placeId: data.id || cleanPlaceId,
    pincode: parsed.pincode,
    city: parsed.city,
    state: parsed.state,
    country: parsed.country,
  };
}

/**
 * Helper to fetch Google Geocoding API results.
 */
async function callGoogleGeocoding(paramsObj) {
  const apiKey = assertGoogleApiConfigured();
  const params = new URLSearchParams({
    ...paramsObj,
    key: apiKey,
  });

  const res = await fetchWithTimeout(`${GOOGLE_GEOCODE_BASE}?${params.toString()}`);
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(`Google Geocoding HTTP error (${res.status})`);
    err.status = 502;
    throw err;
  }

  if (data.status === 'REQUEST_DENIED' || data.status === 'OVER_QUERY_LIMIT' || data.status === 'INVALID_REQUEST') {
    const rawMsg = data.error_message || `Google Geocoding error: ${data.status}`;
    const err = new Error(rawMsg);
    if (data.status === 'INVALID_REQUEST') {
      err.status = 400;
    } else if (data.status === 'OVER_QUERY_LIMIT') {
      err.status = 429;
    } else {
      err.status = 503;
    }
    throw err;
  }

  return data;
}

/**
 * Resolves a 6-digit Indian PIN code using Google Places API (New) as the primary lookup
 * and validates that the returned Place Details postal_code matches the requested PIN code.
 * Falls back to Google Geocoding API (optional, when billing is enabled) if Places returns no exact match.
 */
async function lookupIndianPincode(pincode) {
  const cleanPin = String(pincode || '').trim();
  if (!isIndianPincode(cleanPin)) {
    const err = new Error('Please enter a valid 6-digit Indian PIN code (cannot start with 0).');
    err.status = 400;
    throw err;
  }

  const crypto = require('crypto');
  const sessionToken = crypto.randomUUID();

  // 1. Primary lookup via Google Places API (New): Autocomplete + Place Details + strict postal_code check
  try {
    const predictions = await autocompleteIndianLocations({
      input: cleanPin,
      sessionToken,
    });

    for (const pred of predictions.slice(0, 5)) {
      if (!pred?.placeId) continue;
      try {
        const details = await getPlaceDetails({
          placeId: pred.placeId,
          sessionToken,
        });

        // Strictly verify returned postal code matches requested 6-digit PIN code
        if (details.pincode === cleanPin) {
          const displayName =
            details.name && details.name !== cleanPin
              ? details.name
              : [details.city, details.state, cleanPin].filter(Boolean).join(', ') ||
                `PIN ${cleanPin}`;

          return {
            name: displayName,
            formattedAddress: details.formattedAddress,
            latitude: details.latitude,
            longitude: details.longitude,
            placeId: details.placeId,
            pincode: details.pincode,
            city: details.city,
            state: details.state,
            country: details.country || 'India',
          };
        }
      } catch {
        // Check next candidate prediction
      }
    }
  } catch (placesErr) {
    // Propagate configuration, permission (403), or quota (429) errors rather than masking them as 404
    if (placesErr.status === 503 || placesErr.status === 403 || placesErr.status === 429) {
      throw placesErr;
    }
  }

  // 2. Optional Fallback: Google Geocoding API (when billing is enabled)
  try {
    const geoData = await callGoogleGeocoding({
      components: `postal_code:${cleanPin}|country:IN`,
      region: 'in',
    });

    const result = geoData.results?.[0] || null;
    if (result && result.geometry?.location) {
      const parsed = normalizeAddressComponents(result.address_components);
      if (parsed.pincode === cleanPin) {
        const name =
          [parsed.city, parsed.state, cleanPin].filter(Boolean).join(', ') ||
          `PIN ${cleanPin}`;
        return {
          name,
          formattedAddress: result.formatted_address || `${name}, India`,
          latitude: Number(result.geometry.location.lat),
          longitude: Number(result.geometry.location.lng),
          placeId: result.place_id || '',
          pincode: parsed.pincode,
          city: parsed.city,
          state: parsed.state,
          country: parsed.country || 'India',
        };
      }
    }
  } catch {
    // Geocoding fallback unavailable (e.g. billing disabled); do not return unverified locations
  }

  const notFoundErr = new Error(
    `PIN code ${cleanPin} could not be verified to a valid Indian postal location.`
  );
  notFoundErr.status = 404;
  throw notFoundErr;
}

/**
 * Reverse geocodes GPS coordinates using Google Geocoding API.
 * Returns a clear 503 Service Unavailable error if Google Geocoding is unavailable (e.g. billing disabled).
 */
async function reverseGeocodeIndianCoords({ latitude, longitude }) {
  if (!isValidCoordinate(latitude, longitude)) {
    const err = new Error('Valid latitude and longitude coordinates are required.');
    err.status = 400;
    throw err;
  }

  let geoData;
  try {
    geoData = await callGoogleGeocoding({
      latlng: `${Number(latitude)},${Number(longitude)}`,
    });
  } catch (geoErr) {
    if (geoErr.status === 503) {
      const unavailableErr = new Error(
        `Reverse geocoding service is currently unavailable: ${geoErr.message}`
      );
      unavailableErr.status = 503;
      throw unavailableErr;
    }
    throw geoErr;
  }

  const result = geoData.results?.[0];
  if (!result) {
    const err = new Error('No address found for these coordinates.');
    err.status = 404;
    throw err;
  }

  const parsed = normalizeAddressComponents(result.address_components);
  const sublocality = extractAddressComponent(result.address_components, [
    'sublocality_level_1',
    'sublocality',
    'neighborhood',
    'locality',
  ]);
  const name = sublocality || parsed.city || result.formatted_address || 'Current Location';

  return {
    name,
    formattedAddress: result.formatted_address || name,
    latitude: Number(latitude),
    longitude: Number(longitude),
    placeId: result.place_id || '',
    pincode: parsed.pincode,
    city: parsed.city,
    state: parsed.state,
    country: parsed.country,
  };
}

module.exports = {
  getGoogleApiKey,
  isValidCoordinate,
  isIndianPincode,
  autocompleteIndianLocations,
  getPlaceDetails,
  lookupIndianPincode,
  reverseGeocodeIndianCoords,
};
