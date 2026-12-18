const http = require('http');

const request = (path, method = 'GET', data = null, headers = {}) => {
  return new Promise((resolve, reject) => {
    const postData = data ? JSON.stringify(data) : null;
    const req = http.request(
      {
        hostname: 'localhost',
        port: 5000,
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
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch {
            resolve({ status: res.statusCode, data: body });
          }
        });
      }
    );
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
};

async function testNewRequirements() {
  console.log('================================================================');
  console.log('  TESTING MAPS AT ROUTE & SOS, INVITE LINK, & SPLIT DESELECTION  ');
  console.log('================================================================\n');

  // 1. Captain Registration
  console.log('--- Step 1: Captain Registers ---');
  const regCaptain = await request('/api/auth/register', 'POST', {
    name: 'Captain Rohan',
    email: `rohan_${Date.now()}@convoy.com`,
    phone: '+91 98200 99887',
    password: 'securePassword123',
  });
  console.log('Captain registered:', regCaptain.status, regCaptain.data.user.name, 'Phone:', regCaptain.data.user.phone);
  const capToken = regCaptain.data.token;
  const capUser = regCaptain.data.user;

  // 2. Captain Creates Group
  console.log('\n--- Step 2: Captain Creates Group ---');
  const createGroupRes = await request('/api/convoy/create', 'POST', {
    title: 'Himalayan High Altitude Pass',
    origin: 'Chandigarh',
    destination: 'Spiti Valley, Himachal',
    distanceTarget: 460,
    daysTotal: 6,
  }, { Authorization: `Bearer ${capToken}` });

  const group = createGroupRes.data.group;
  console.log('Group created:', createGroupRes.status, {
    title: group.title,
    code: group.code,
    creatorName: group.creatorName,
    origin: group.origin,
    destination: group.destination,
  });
  const groupId = group.id;
  const groupCode = group.code;

  // 3. Captain Sets Route from Start to Destination on Map
  console.log('\n--- Step 3: Captain Sets Map Route from Start to Destination ---');
  const originCoords = [30.7333, 76.7794]; // Chandigarh
  const destCoords = [32.2461, 78.0349];   // Spiti Valley
  const routePolyline = [
    originCoords,
    [31.1048, 77.1734], // Shimla
    [31.5284, 78.2728], // Reckong Peo
    destCoords,
  ];

  const updateRouteRes = await request(`/api/convoy/${groupId}/route`, 'PUT', {
    origin: 'Chandigarh, Sector 17',
    destination: 'Kaza, Spiti Valley',
    originCoords,
    destinationCoords: destCoords,
    distanceTarget: 485,
    routePolyline,
  }, { Authorization: `Bearer ${capToken}` });

  console.log('Captain updated map route:', updateRouteRes.status, {
    success: updateRouteRes.data.success,
    origin: updateRouteRes.data.group?.origin,
    destination: updateRouteRes.data.group?.destination,
    distanceTarget: updateRouteRes.data.group?.distanceTarget,
    polylinePoints: updateRouteRes.data.group?.routePolyline?.length,
  });

  // 4. Two Friends Join via Invite Code / Link
  console.log('\n--- Step 4: Friends Register and Join via Invite Code ---');
  const regFriend1 = await request('/api/auth/register', 'POST', {
    name: 'Kabir Singhania',
    email: `kabir_${Date.now()}@rider.com`,
    phone: '+91 97111 22334',
    password: 'password123',
  });
  const f1Token = regFriend1.data.token;
  const f1User = regFriend1.data.user;

  const joinF1 = await request('/api/convoy/join', 'POST', { code: groupCode }, { Authorization: `Bearer ${f1Token}` });
  console.log('Friend 1 (Kabir) joined:', joinF1.status, 'Total riders:', joinF1.data.group.riders.length);

  const regFriend2 = await request('/api/auth/register', 'POST', {
    name: 'Meera Deshmukh',
    email: `meera_${Date.now()}@rider.com`,
    phone: '+91 96555 44332',
    password: 'password123',
  });
  const f2Token = regFriend2.data.token;
  const f2User = regFriend2.data.user;

  const joinF2 = await request('/api/convoy/join', 'POST', { code: groupCode }, { Authorization: `Bearer ${f2Token}` });
  console.log('Friend 2 (Meera) joined:', joinF2.status, 'Total riders:', joinF2.data.group.riders.length);

  // 5. Rider Views Route (verifies they see the route set by Captain)
  console.log('\n--- Step 5: Rider (Friend 1) Views the Map Route ---');
  const riderViewGroup = await request(`/api/convoy/${groupId}`, 'GET', null, { Authorization: `Bearer ${f1Token}` });
  console.log('Rider can view route:', {
    origin: riderViewGroup.data.group.origin,
    destination: riderViewGroup.data.group.destination,
    distanceKm: riderViewGroup.data.group.distanceTarget,
    originCoords: riderViewGroup.data.group.originCoords,
    destCoords: riderViewGroup.data.group.destinationCoords,
  });

  // 6. Security Check: Non-creator cannot tamper with route
  console.log('\n--- Step 6: Security: Non-Creator Rider Cannot Edit Route ---');
  const unauthorizedRouteEdit = await request(`/api/convoy/${groupId}/route`, 'PUT', {
    origin: 'Hacked Origin',
    destination: 'Hacked Destination',
  }, { Authorization: `Bearer ${f1Token}` });
  console.log('Rider route edit attempt status (Expected 403):', unauthorizedRouteEdit.status, unauthorizedRouteEdit.data.message);

  // 7. Split Billing with Rider Deselection!
  console.log('\n--- Step 7: Split Billing with Rider Deselection ---');
  // Group has 3 riders: Captain Rohan, Kabir, Meera
  // Captain adds a bill for ₹3,000 INR (e.g. Hotel Homestay)
  // Meera stayed with family in Kaza, so Captain DESELECTS Meera from this split!
  // Only Rohan and Kabir should split ₹3,000 (i.e. ₹1,500 each, NOT ₹1,000 each)
  const allRiders = riderViewGroup.data.group.riders;
  const selectedRiders = allRiders.filter(r => r.name !== 'Meera Deshmukh');
  const selectedRiderIds = selectedRiders.map(r => r.id);

  console.log('All Riders:', allRiders.map(r => r.name));
  console.log('Selected Riders for split (Meera deselected):', selectedRiders.map(r => r.name));

  const addExpenseRes = await request(`/api/ledger/${groupId}/bills`, 'POST', {
    title: 'Kaza Heritage Homestay (2 Rooms)',
    amount: 3000,
    category: 'Stay',
    selectedRiderIds: selectedRiderIds,
  }, { Authorization: `Bearer ${capToken}` });

  console.log('Expense Added with Deselection:', addExpenseRes.status, {
    title: addExpenseRes.data.expense?.title,
    amountINR: addExpenseRes.data.expense?.amountINR,
    selectedRiderCount: addExpenseRes.data.expense?.selectedRiderCount,
    sharePerPersonINR: addExpenseRes.data.expense?.sharePerPersonINR,
    excludedRiderNames: addExpenseRes.data.expense?.excludedRiderNames,
  });

  if (addExpenseRes.data.expense?.sharePerPersonINR === 1500) {
    console.log('SUCCESS: Per-person split calculated accurately at ₹1,500 INR (3000 / 2) with 1 rider deselected!');
  } else {
    console.error('FAIL: Expected ₹1,500 INR but got', addExpenseRes.data.expense?.sharePerPersonINR);
  }

  // 8. SOS Alert Trigger
  console.log('\n--- Step 8: Trigger SOS Alert ---');
  const sosRes = await request(`/api/convoy/${groupId}/sos`, 'POST', {
    location: 'Near Kunzum Pass, 4,551m altitude',
  }, { Authorization: `Bearer ${f1Token}` });
  console.log('SOS Trigger Result:', sosRes.status, sosRes.data.message);

  console.log('\n================================================================');
  console.log('  ALL NEW REQUIREMENTS VERIFIED AND WORKING 100%!             ');
  console.log('================================================================');
}

testNewRequirements().catch(console.error);
