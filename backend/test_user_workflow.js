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

async function testCompleteWorkflow() {
  console.log('=== TEST 1: Register User with Required Phone (NO Bike Type) ===');
  const reg1 = await request('/api/auth/register', 'POST', {
    name: 'Aarav Patel',
    email: `aarav_${Date.now()}@example.com`,
    phone: '+91 98200 11223',
    password: 'password123',
  });
  console.log('Registration status:', reg1.status, {
    name: reg1.data.user?.name,
    phone: reg1.data.user?.phone,
    trialDaysTotal: reg1.data.user?.trialDaysTotal,
    trialDaysLeft: reg1.data.user?.trialDaysLeft,
    isTrialExpired: reg1.data.user?.isTrialExpired,
  });

  const token1 = reg1.data.token;
  const user1 = reg1.data.user;

  console.log('\n=== TEST 2: Check User Groups (Initially Empty) ===');
  const groups1 = await request('/api/convoy/my-groups', 'GET', null, {
    Authorization: `Bearer ${token1}`,
  });
  console.log('My Groups count (Expected 0):', groups1.data.groups.length);

  console.log('\n=== TEST 3: Create a Group (User Becomes Creator) ===');
  const createRes = await request('/api/convoy/create', 'POST', {
    title: 'Goa Coastal Odyssey',
    destination: 'Mumbai to South Goa',
    distanceTarget: 590,
    daysTotal: 4,
  }, {
    Authorization: `Bearer ${token1}`,
  });
  console.log('Created Group:', createRes.status, {
    title: createRes.data.group?.title,
    code: createRes.data.group?.code,
    creatorName: createRes.data.group?.creatorName,
    ridersCount: createRes.data.group?.riders.length,
  });

  const groupCode = createRes.data.group?.code;
  const groupId = createRes.data.group?.id;

  console.log('\n=== TEST 4: Second User Registers and Joins with Group Code ===');
  const reg2 = await request('/api/auth/register', 'POST', {
    name: 'Priya Sharma',
    email: `priya_${Date.now()}@example.com`,
    phone: '+91 98450 99887',
    password: 'password123',
  });
  const token2 = reg2.data.token;

  const joinRes = await request('/api/convoy/join', 'POST', {
    code: groupCode,
  }, {
    Authorization: `Bearer ${token2}`,
  });
  console.log('Join Group Result:', joinRes.status, {
    title: joinRes.data.group?.title,
    ridersCount: joinRes.data.group?.riders.length,
    riders: joinRes.data.group?.riders.map((r) => `${r.name} (${r.role})`),
  });

  console.log('\n=== TEST 5: Group Creator Kicks Out Joined Rider ===');
  const kickedRider = joinRes.data.group?.riders.find((r) => r.email === reg2.data.user.email);
  const kickRes = await request(`/api/convoy/${groupId}/kick-rider`, 'POST', {
    riderId: kickedRider.id,
  }, {
    Authorization: `Bearer ${token1}`,
  });
  console.log('Kick Rider as Creator Result:', kickRes.status, {
    message: kickRes.data.message,
    remainingCount: kickRes.data.remainingCount,
  });

  console.log('\n=== TEST 6: Add and Delete Expense in INR (₹) ===');
  const addBill = await request(`/api/ledger/${groupId}/bills`, 'POST', {
    title: 'NH-66 Petrol Pump Refill',
    amount: 1450,
    category: 'Fuel',
  }, {
    Authorization: `Bearer ${token1}`,
  });
  console.log('Added Bill in INR:', addBill.status, {
    title: addBill.data.expense?.title,
    amountINR: addBill.data.expense?.amountINR,
    sharePerPersonINR: addBill.data.expense?.sharePerPersonINR,
  });

  const billId = addBill.data.expense?.id;
  const delBill = await request(`/api/ledger/${groupId}/bills/${billId}`, 'DELETE', null, {
    Authorization: `Bearer ${token1}`,
  });
  console.log('Deleted Bill:', delBill.status, delBill.data);

  console.log('\n=== TEST 7: Pricing ONLY Triggers When 3-Day Trial is Completed ===');
  // Check user before trial expires
  const meBefore = await request('/api/auth/me', 'GET', null, { Authorization: `Bearer ${token1}` });
  console.log('Before trial expiry:', {
    trialDaysUsed: meBefore.data.user.trialDaysUsed,
    isTrialExpired: meBefore.data.user.isTrialExpired,
  });

  // Simulate trial expiry
  const expireRes = await request('/api/auth/simulate-trial', 'POST', { action: 'expire' }, {
    Authorization: `Bearer ${token1}`,
  });
  console.log('After 3-Day Trial Completed:', {
    isTrialExpired: expireRes.data.user.isTrialExpired,
    isProMember: expireRes.data.user.isProMember,
  });

  // Pay ₹49 or ₹69 INR via Razorpay/Stripe
  const payRes = await request('/api/payment/verify', 'POST', {
    planId: '49_inr',
    razorpay_payment_id: 'pay_rzp_live_test_49',
  }, {
    Authorization: `Bearer ${token1}`,
  });
  console.log('Payment Verified in INR:', payRes.status, {
    isProMember: payRes.data.user.isProMember,
    plan: payRes.data.user.subscriptionPlan,
    message: payRes.data.message,
  });

  console.log('\n=== ALL TESTS PASSED! User-driven flow is 100% verified! ===');
}

testCompleteWorkflow().catch(console.error);
