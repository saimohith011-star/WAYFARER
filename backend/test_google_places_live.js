require('dotenv').config();
const http = require('http');
const crypto = require('crypto');

const BACKEND_PORT = process.env.PORT || 5000;
const FRONTEND_PORT = 5173;

function redactCredentials(text) {
  let out = String(text ?? '');
  const secrets = [
    process.env.GOOGLE_MAPS_API_KEY,
    process.env.MAPBOX_ACCESS_TOKEN,
    process.env.JWT_SECRET,
  ].filter((s) => s && s.length >= 6);

  for (const s of secrets) {
    out = out.split(s).join('[REDACTED]');
  }
  out = out.replace(/AIza[0-9A-Za-z_-]{15,}/g, '[REDACTED_GOOGLE_KEY]');
  out = out.replace(/pk\.[0-9A-Za-z._-]{15,}/g, '[REDACTED_MAPBOX_PK]');
  out = out.replace(/sk\.[0-9A-Za-z._-]{15,}/g, '[REDACTED_MAPBOX_SK]');
  out = out.replace(/key=[^&\s]+/gi, 'key=[REDACTED]');
  out = out.replace(/access_token=[^&\s]+/gi, 'access_token=[REDACTED]');
  return out;
}

function request(port, path, method = 'GET', data = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const postData = data ? JSON.stringify(data) : null;
    const req = http.request(
      {
        hostname: 'localhost',
        port,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(postData ? { 'Content-Length': Buffer.byteLength(postData) } : {}),
          ...headers,
        },
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body), raw: body });
          } catch {
            resolve({ status: res.statusCode, data: body, raw: body });
          }
        });
      }
    );
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

function classifyGoogleError(status, message) {
  const m = String(message || '').toLowerCase();
  if (
    m.includes('billing') ||
    m.includes('enable billing') ||
    m.includes('must enable billing')
  ) {
    return 'BILLING_ERROR';
  }
  if (
    m.includes('quota') ||
    m.includes('rate limit') ||
    m.includes('over_query_limit') ||
    m.includes('resource_exhausted') ||
    status === 429
  ) {
    return 'QUOTA_ERROR';
  }
  if (
    m.includes('permission') ||
    m.includes('not enabled') ||
    m.includes('has not been used') ||
    m.includes('api key not valid') ||
    m.includes('api_key_invalid') ||
    m.includes('request_denied') ||
    m.includes('referer') ||
    m.includes('ip address') ||
    status === 403
  ) {
    return 'API_PERMISSION_ERROR';
  }
  if (
    m.includes('timeout') ||
    m.includes('timed out') ||
    m.includes('enotfound') ||
    m.includes('econn') ||
    m.includes('fetch failed') ||
    status === 504
  ) {
    return 'NETWORK_ERROR';
  }
  return 'OTHER_ERROR';
}

async function runVerification() {
  const report = {
    envLoaded: false,
    backendHealth: null,
    directDiagnostics: {
      placesAutocompleteNew: null,
      placesDetailsNew: null,
      geocodingApi: null,
    },
    autocompleteTests: [],
    placeDetailsTests: [],
    pincodeTests: [],
    reverseGeocodeTest: null,
    viteProxyTests: [],
  };

  // 1. Confirm dotenv loads GOOGLE_MAPS_API_KEY without printing it
  const gKey = (process.env.GOOGLE_MAPS_API_KEY || '').trim();
  report.envLoaded = Boolean(gKey);
  console.log('1. ENV Check -> GOOGLE_MAPS_API_KEY present:', report.envLoaded, `(length=${gKey.length})`);

  // 2. Check /api/health & register test user
  const healthRes = await request(BACKEND_PORT, '/api/health');
  report.backendHealth = {
    status: healthRes.status,
    googlePlacesSearch: healthRes.data?.features?.googlePlacesSearch,
    mapboxDirections: healthRes.data?.features?.mapboxDirections,
  };
  console.log('2. Health Check ->', JSON.stringify(report.backendHealth));

  const regRes = await request(BACKEND_PORT, '/api/auth/register', 'POST', {
    name: 'Live Verify Rider',
    email: `verify_${Date.now()}@wayfarer.test`,
    phone: '+91 98111 22334',
    password: 'password123',
  });
  if (regRes.status !== 201 || !regRes.data?.token) {
    throw new Error(`Auth registration failed (${regRes.status}): ${redactCredentials(regRes.raw)}`);
  }
  const authHeaders = { Authorization: `Bearer ${regRes.data.token}` };

  // 3. Direct provider diagnostics (billing / permissions / quota / network)
  if (gKey) {
    try {
      const acRes = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': gKey,
          'X-Goog-FieldMask':
            'suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat,suggestions.placePrediction.types',
        },
        body: JSON.stringify({
          input: 'Udupi',
          includedRegionCodes: ['IN'],
          languageCode: 'en',
          sessionToken: crypto.randomUUID(),
        }),
      });
      const acJson = await acRes.json().catch(() => ({}));
      report.directDiagnostics.placesAutocompleteNew = {
        httpStatus: acRes.status,
        ok: acRes.ok,
        errorCategory: acRes.ok ? 'NONE' : classifyGoogleError(acRes.status, acJson?.error?.message),
        errorMessage: acRes.ok ? null : redactCredentials(acJson?.error?.message || acRes.statusText),
        suggestionCount: acJson?.suggestions?.length || 0,
      };
    } catch (err) {
      report.directDiagnostics.placesAutocompleteNew = {
        httpStatus: 0,
        ok: false,
        errorCategory: 'NETWORK_ERROR',
        errorMessage: redactCredentials(err.message),
      };
    }

    try {
      const geoUrl = `https://maps.googleapis.com/maps/api/geocode/json?components=postal_code:576101|country:IN&region=in&key=${encodeURIComponent(gKey)}`;
      const geoRes = await fetch(geoUrl);
      const geoJson = await geoRes.json().catch(() => ({}));
      const geoOk = geoRes.ok && geoJson.status === 'OK';
      report.directDiagnostics.geocodingApi = {
        httpStatus: geoRes.status,
        apiStatus: geoJson.status,
        ok: geoOk,
        errorCategory: geoOk ? 'NONE' : classifyGoogleError(geoRes.status, geoJson.error_message || geoJson.status),
        errorMessage: geoOk ? null : redactCredentials(geoJson.error_message || geoJson.status),
      };
    } catch (err) {
      report.directDiagnostics.geocodingApi = {
        httpStatus: 0,
        ok: false,
        errorCategory: 'NETWORK_ERROR',
        errorMessage: redactCredentials(err.message),
      };
    }
  }
  console.log('3. Direct API Diagnostics ->', JSON.stringify(report.directDiagnostics, null, 2));

  // 4. Test backend /api/locations/autocomplete + /details for Cities & Localities
  const placeQueries = ['Udupi', 'Bangalore', 'Hyderabad', 'Manipal'];
  let sampleDetailsCoords = null;

  for (const q of placeQueries) {
    const sessionToken = crypto.randomUUID();
    const res = await request(
      BACKEND_PORT,
      `/api/locations/autocomplete?input=${encodeURIComponent(q)}&sessionToken=${encodeURIComponent(sessionToken)}`,
      'GET',
      null,
      authHeaders
    );

    const predictions = res.data?.predictions || [];
    const entry = {
      query: q,
      httpStatus: res.status,
      passed: res.status === 200 && predictions.length > 0,
      count: predictions.length,
      topSuggestion: predictions[0]
        ? `${predictions[0].mainText} (${predictions[0].secondaryText})`
        : null,
      errorMessage: res.status === 200 ? null : redactCredentials(res.data?.message || res.raw),
      errorCategory: res.status === 200 ? 'NONE' : classifyGoogleError(res.status, res.data?.message),
    };
    report.autocompleteTests.push(entry);

    if (predictions[0]?.placeId) {
      const detRes = await request(
        BACKEND_PORT,
        `/api/locations/details/${encodeURIComponent(predictions[0].placeId)}?sessionToken=${encodeURIComponent(sessionToken)}`,
        'GET',
        null,
        authHeaders
      );
      const loc = detRes.data?.location;
      const detPassed =
        detRes.status === 200 &&
        Number.isFinite(loc?.latitude) &&
        Number.isFinite(loc?.longitude) &&
        Boolean(loc?.formattedAddress);
      if (detPassed && !sampleDetailsCoords) {
        sampleDetailsCoords = loc;
      }
      report.placeDetailsTests.push({
        query: q,
        placeId: predictions[0].placeId,
        httpStatus: detRes.status,
        passed: detPassed,
        location: loc || null,
        errorMessage: detPassed ? null : redactCredentials(detRes.data?.message || detRes.raw),
        errorCategory: detPassed ? 'NONE' : classifyGoogleError(detRes.status, detRes.data?.message),
      });
    }
  }

  // Test India restriction check with a non-India query vs India-restricted endpoint behavior
  const nonIndiaSession = crypto.randomUUID();
  const nonIndiaRes = await request(
    BACKEND_PORT,
    `/api/locations/autocomplete?input=${encodeURIComponent('Mumbai')}&sessionToken=${encodeURIComponent(nonIndiaSession)}`,
    'GET',
    null,
    authHeaders
  );
  console.log('4. Autocomplete Tests ->', JSON.stringify(report.autocompleteTests, null, 2));
  console.log('5. Place Details Tests ->', JSON.stringify(report.placeDetailsTests, null, 2));
  console.log('   India check (Mumbai) status:', nonIndiaRes.status, 'count:', nonIndiaRes.data?.predictions?.length || 0);

  // 5. Test PIN code lookups: 576101, 560001, 500001 (plus invalid 999999)
  const pincodes = ['576101', '560001', '500001', '999999'];
  for (const pin of pincodes) {
    const pinRes = await request(
      BACKEND_PORT,
      `/api/locations/pincode/${encodeURIComponent(pin)}`,
      'GET',
      null,
      authHeaders
    );
    const loc = pinRes.data?.location;
    const isValidCase = pin !== '999999';
    const passed = isValidCase
      ? pinRes.status === 200 && Number.isFinite(loc?.latitude) && Number.isFinite(loc?.longitude)
      : pinRes.status === 404 || pinRes.status === 400;

    if (passed && isValidCase && !sampleDetailsCoords) {
      sampleDetailsCoords = loc;
    }

    report.pincodeTests.push({
      pincode: pin,
      expectedValid: isValidCase,
      httpStatus: pinRes.status,
      passed,
      location: loc || null,
      errorMessage: pinRes.status === 200 ? null : redactCredentials(pinRes.data?.message || pinRes.raw),
      errorCategory: pinRes.status === 200 ? 'NONE' : classifyGoogleError(pinRes.status, pinRes.data?.message),
    });
  }
  console.log('6. PIN Code Lookup Tests ->', JSON.stringify(report.pincodeTests, null, 2));

  // 6. Reverse Geocoding test (use resolved coords or standard Udupi coords if search failed)
  const revLat = sampleDetailsCoords?.latitude ?? 13.3409;
  const revLng = sampleDetailsCoords?.longitude ?? 74.7421;
  const revRes = await request(
    BACKEND_PORT,
    `/api/locations/reverse?lat=${revLat}&lng=${revLng}`,
    'GET',
    null,
    authHeaders
  );
  report.reverseGeocodeTest = {
    coordsUsed: { latitude: revLat, longitude: revLng },
    httpStatus: revRes.status,
    passed: revRes.status === 200 && Boolean(revRes.data?.location?.formattedAddress),
    location: revRes.data?.location || null,
    errorMessage: revRes.status === 200 ? null : redactCredentials(revRes.data?.message || revRes.raw),
    errorCategory: revRes.status === 200 ? 'NONE' : classifyGoogleError(revRes.status, revRes.data?.message),
  };
  console.log('7. Reverse Geocode Test ->', JSON.stringify(report.reverseGeocodeTest, null, 2));

  // 7. Confirm Frontend Vite Proxy reaches backend /api/locations/*
  const proxyTests = [
    { label: 'Vite Proxy Autocomplete (Udupi)', path: `/api/locations/autocomplete?input=Udupi&sessionToken=${encodeURIComponent(crypto.randomUUID())}` },
    { label: 'Vite Proxy PIN Lookup (576101)', path: '/api/locations/pincode/576101' },
  ];
  for (const pt of proxyTests) {
    try {
      const pRes = await request(FRONTEND_PORT, pt.path, 'GET', null, authHeaders);
      report.viteProxyTests.push({
        label: pt.label,
        httpStatus: pRes.status,
        reachedBackend: pRes.status !== 404 && pRes.status !== 502,
        passed: pRes.status === 200,
        errorMessage: pRes.status === 200 ? null : redactCredentials(pRes.data?.message || pRes.raw),
      });
    } catch (err) {
      report.viteProxyTests.push({
        label: pt.label,
        httpStatus: 0,
        reachedBackend: false,
        passed: false,
        errorMessage: redactCredentials(err.message),
      });
    }
  }
  console.log('8. Vite Frontend Proxy Tests ->', JSON.stringify(report.viteProxyTests, null, 2));
}

runVerification().catch((err) => {
  console.error('VERIFICATION SCRIPT ERROR:', redactCredentials(err.message));
  process.exit(1);
});
