const http = require('http');
const assert = require('assert');
const { Store } = require('./models/store');

const PORT = process.env.PORT || 5000;

function request(path, method = 'GET', data = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const postData = data ? JSON.stringify(data) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: PORT,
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

async function run() {
  console.log('1. Checking /api/health...');
  const health = await request('/api/health');
  assert.strictEqual(health.status, 200);
  assert.strictEqual(health.data.status, 'ok');
  assert(health.data.features.googlePlacesSearch);
  assert(health.data.features.mapboxDirections);
  console.log('   OK:', health.data.features);

  console.log('2. Registering Creator (Rider 1), Joining Rider (Rider 2), and Outsider (Rider 3)...');
  const ts = Date.now();
  const r1 = await request('/api/auth/register', 'POST', {
    name: 'Rider One',
    email: `r1_${ts}@wayfarer.test`,
    phone: '+91 98000 00001',
    password: 'password123',
  });
  assert.strictEqual(r1.status, 201);

  const r2 = await request('/api/auth/register', 'POST', {
    name: 'Rider Two',
    email: `r2_${ts}@wayfarer.test`,
    phone: '+91 98000 00002',
    password: 'password123',
  });
  assert.strictEqual(r2.status, 201);

  const r3 = await request('/api/auth/register', 'POST', {
    name: 'Outsider Three',
    email: `r3_${ts}@wayfarer.test`,
    phone: '+91 98000 00003',
    password: 'password123',
  });
  assert.strictEqual(r3.status, 201);

  const h1 = { Authorization: `Bearer ${r1.data.token}` };
  const h2 = { Authorization: `Bearer ${r2.data.token}` };
  const h3 = { Authorization: `Bearer ${r3.data.token}` };

  console.log('3. Testing /api/locations/* and /api/mapbox/* status & input validation...');
  const locStatus = await request('/api/locations/status', 'GET', null, h1);
  assert.strictEqual(locStatus.status, 200);
  assert.strictEqual(typeof locStatus.data.configured, 'boolean');

  const mapboxStatus = await request('/api/mapbox/status', 'GET', null, h1);
  assert.strictEqual(mapboxStatus.status, 200);
  assert.strictEqual(typeof mapboxStatus.data.configured, 'boolean');

  const shortAuto = await request('/api/locations/autocomplete?input=a', 'GET', null, h1);
  assert([400, 503].includes(shortAuto.status));

  const invalidPin = await request('/api/locations/pincode/000000', 'GET', null, h1);
  assert.strictEqual(invalidPin.status, 400);

  const invalidDetails = await request('/api/locations/details/bad!id', 'GET', null, h1);
  assert([400, 503].includes(invalidDetails.status));

  const invalidReverse = await request('/api/locations/reverse?lat=999&lng=77', 'GET', null, h1);
  assert([400, 503].includes(invalidReverse.status));

  const invalidDirs = await request(
    '/api/mapbox/directions',
    'POST',
    {
      origin: { latitude: 999, longitude: 77 },
      destination: { latitude: 13.3409, longitude: 74.7421 },
    },
    h1
  );
  assert([400, 503].includes(invalidDirs.status));

  console.log('4. Creating Group with verified Udupi destination...');
  const groupRes = await request(
    '/api/convoy/create',
    'POST',
    {
      title: 'Bangalore to Udupi Expedition',
      destinationLocation: {
        placeName: 'Udupi',
        fullAddress: 'Udupi, Karnataka, India',
        latitude: 13.3409,
        longitude: 74.7421,
        placeId: 'test-udupi',
        city: 'Udupi',
        state: 'Karnataka',
        country: 'India',
      },
      daysTotal: 3,
    },
    h1
  );
  assert.strictEqual(groupRes.status, 201);
  const group = groupRes.data.group;
  assert.strictEqual(group.riders[0].liveLocation.isSharing, false);
  assert.strictEqual(group.riders[0].liveLocation.latitude, null);

  console.log('5. Joining Group as Rider 2 without forcing creator start...');
  const joinRes = await request('/api/convoy/join', 'POST', { code: group.code }, h2);
  assert.strictEqual(joinRes.status, 200);
  assert.strictEqual(joinRes.data.group.riders.length, 2);
  assert.strictEqual(joinRes.data.group.riders[1].liveLocation.isSharing, false);
  assert.strictEqual(joinRes.data.group.riders[1].liveLocation.latitude, null);

  console.log('6. Verifying authorization on /api/journeys...');
  const outsiderView = await request(`/api/journeys/group/${group.id}`, 'GET', null, h3);
  assert.strictEqual(outsiderView.status, 403);

  const outsiderEdit = await request(
    `/api/journeys/group/${group.id}`,
    'PUT',
    {
      startingLocation: {
        placeName: 'Bengaluru',
        fullAddress: 'Bengaluru, Karnataka, India',
        latitude: 12.9716,
        longitude: 77.5946,
      },
      destination: {
        placeName: 'Udupi',
        fullAddress: 'Udupi, Karnataka, India',
        latitude: 13.3409,
        longitude: 74.7421,
      },
    },
    h3
  );
  assert.strictEqual(outsiderEdit.status, 403);

  console.log('7. Testing Live GPS accuracy/timestamp & separation from Planned Journey...');
  const gpsTimestamp = new Date().toISOString();
  const gpsRes = await request(
    `/api/convoy/${group.id}/rider-location`,
    'PUT',
    {
      latitude: 12.715,
      longitude: 77.281,
      accuracy: 14,
      timestamp: gpsTimestamp,
      speed: 64,
      heading: 220,
      isSharing: true,
    },
    h2
  );
  assert.strictEqual(gpsRes.status, 200);
  assert.strictEqual(gpsRes.data.rider.liveLocation.isSharing, true);
  assert.strictEqual(gpsRes.data.rider.liveLocation.latitude, 12.715);
  assert.strictEqual(gpsRes.data.rider.liveLocation.longitude, 77.281);
  assert.strictEqual(gpsRes.data.rider.liveLocation.accuracy, 14);
  assert.strictEqual(gpsRes.data.rider.liveLocation.timestamp, gpsTimestamp);

  const gpsStopRes = await request(
    `/api/convoy/${group.id}/rider-location`,
    'PUT',
    { isSharing: false },
    h2
  );
  assert.strictEqual(gpsStopRes.status, 200);
  assert.strictEqual(gpsStopRes.data.rider.liveLocation.isSharing, false);
  assert.strictEqual(gpsStopRes.data.rider.liveLocation.latitude, null);

  console.log('8. Testing Creator Group Destination update preserves riders & records timestamp...');
  const destUpdateRes = await request(
    `/api/convoy/${group.id}/destination`,
    'PUT',
    {
      destinationLocation: {
        placeName: 'Manipal',
        fullAddress: 'Manipal, Udupi, Karnataka, India',
        latitude: 13.3525,
        longitude: 74.7928,
        pincode: '576104',
        city: 'Udupi',
        state: 'Karnataka',
        country: 'India',
      },
    },
    h1
  );
  assert.strictEqual(destUpdateRes.status, 200);
  assert(destUpdateRes.data.group.destinationUpdatedAt);

  console.log('9. Verifying Store independent journeys unit behavior...');
  const mockRoute = {
    routes: [
      {
        routeIndex: 0,
        distanceKm: 405.2,
        estimatedTravelTimeMinutes: 465,
        summary: 'NH75',
        geometry: {
          type: 'LineString',
          coordinates: [
            [77.5946, 12.9716],
            [74.7421, 13.3409],
          ],
        },
      },
    ],
  };
  const ug = await Store.createGroup({
    title: 'Unit Group',
    destinationLocation: {
      placeName: 'Udupi',
      fullAddress: 'Udupi, Karnataka',
      latitude: 13.3409,
      longitude: 74.7421,
    },
    user: { id: 'u1', email: 'u1@test.com', name: 'U1', phone: '1111111' },
  });
  await Store.joinGroupByCode({
    code: ug.code,
    user: { id: 'u2', email: 'u2@test.com', name: 'U2', phone: '2222222' },
  });
  await Store.saveRiderJourney({
    groupId: ug.id,
    user: { id: 'u1', email: 'u1@test.com', name: 'U1' },
    startingLocation: {
      placeName: 'Bengaluru',
      fullAddress: 'Bengaluru, Karnataka',
      latitude: 12.9716,
      longitude: 77.5946,
    },
    destination: {
      placeName: 'Udupi',
      fullAddress: 'Udupi, Karnataka',
      latitude: 13.3409,
      longitude: 74.7421,
    },
    routeResult: mockRoute,
  });
  await Store.saveRiderJourney({
    groupId: ug.id,
    user: { id: 'u2', email: 'u2@test.com', name: 'U2' },
    startingLocation: {
      placeName: 'Mysore',
      fullAddress: 'Mysuru, Karnataka',
      latitude: 12.2958,
      longitude: 76.6394,
    },
    destination: {
      placeName: 'Udupi',
      fullAddress: 'Udupi, Karnataka',
      latitude: 13.3409,
      longitude: 74.7421,
    },
    routeResult: mockRoute,
  });
  // Update U2's destination and verify U1 stays untouched
  await Store.saveRiderJourney({
    groupId: ug.id,
    user: { id: 'u2', email: 'u2@test.com', name: 'U2' },
    startingLocation: {
      placeName: 'Mysore',
      fullAddress: 'Mysuru, Karnataka',
      latitude: 12.2958,
      longitude: 76.6394,
    },
    destination: {
      placeName: 'Mangalore',
      fullAddress: 'Mangaluru, Karnataka',
      latitude: 12.9141,
      longitude: 74.856,
    },
    routeResult: mockRoute,
  });
  const j1 = await Store.getRiderJourney(ug.id, 'u1');
  const j2 = await Store.getRiderJourney(ug.id, 'u2');
  assert.strictEqual(j1.startingLocation.placeName, 'Bengaluru');
  assert.strictEqual(j1.destination.placeName, 'Udupi');
  assert.strictEqual(j2.startingLocation.placeName, 'Mysore');
  assert.strictEqual(j2.destination.placeName, 'Mangalore');

  console.log('10. Testing preserved Ledger, CSV, SOS, Payment, and Kick Rider APIs...');
  const billRes = await request(
    `/api/ledger/${group.id}/bills`,
    'POST',
    { title: 'Highway Fuel', amount: 1500, category: 'Fuel' },
    h1
  );
  assert.strictEqual(billRes.status, 201);

  const csvRes = await request(`/api/ledger/${group.id}/export-csv`, 'GET', null, h1);
  assert.strictEqual(csvRes.status, 200);
  assert(csvRes.raw.includes('Highway Fuel'));

  const sosRes = await request(`/api/convoy/${group.id}/sos`, 'POST', {}, h1);
  assert.strictEqual(sosRes.status, 200);
  assert.strictEqual(sosRes.data.status, 'ARMED_AND_BROADCAST');

  const plansRes = await request('/api/payment/plans', 'GET', null, h1);
  assert.strictEqual(plansRes.status, 200);
  assert.strictEqual(plansRes.data.plans.length, 2);

  const rider2Id = joinRes.data.group.riders[1].id;
  const kickRes = await request(
    `/api/convoy/${group.id}/kick-rider`,
    'POST',
    { riderId: rider2Id },
    h1
  );
  assert.strictEqual(kickRes.status, 200);
  assert.strictEqual(kickRes.data.remainingCount, 1);

  console.log('\nALL BACKEND, LOCATION VALIDATION, & JOURNEY TESTS PASSED!');
}

run().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
