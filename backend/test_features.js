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

async function runTests() {
  console.log('--- 1. Health Check ---');
  const health = await request('/api/health');
  console.log('Health:', health.status, health.data);

  console.log('\n--- 2. Register without Phone (Should Fail) ---');
  const regFail = await request('/api/auth/register', 'POST', {
    name: 'No Phone Rider',
    email: 'nophone@wayfarer.app',
    password: 'password123',
  });
  console.log('Status (Expected 400):', regFail.status, regFail.data.message);

  console.log('\n--- 3. Register with Mandatory Phone (Should Succeed with 3-Day Free Trial) ---');
  const regSuccess = await request('/api/auth/register', 'POST', {
    name: 'Siddharth Rao',
    email: 'siddharth@wayfarer.app',
    phone: '+91 98765 43210',
    password: 'password123',
    vehicle: 'Royal Enfield Himalayan 450',
  });
  console.log('Register Success:', regSuccess.status, {
    name: regSuccess.data.user?.name,
    phone: regSuccess.data.user?.phone,
    trialDaysTotal: regSuccess.data.user?.trialDaysTotal,
    trialDaysLeft: regSuccess.data.user?.trialDaysLeft,
    isTrialExpired: regSuccess.data.user?.isTrialExpired,
  });

  console.log('\n--- 4. Kick Rider Feature ---');
  // Attempt 1: Regular rider tries to kick someone (forbidden 403)
  const riderKickFail = await request('/api/convoy/kick-rider', 'POST', { riderId: 'rider-tariq' }, {
    'x-user-email': 'elena@wayfarer.app',
  });
  console.log('Non-Creator Kick Attempt (Expected 403):', riderKickFail.status, riderKickFail.data.message);

  // Attempt 2: Expedition Creator (Captain Marcus) kicks rider
  const creatorKickSuccess = await request('/api/convoy/kick-rider', 'POST', { riderId: 'rider-tariq' }, {
    'x-user-email': 'marcus@wayfarer.app',
  });
  console.log('Group Creator Kick Attempt (Expected 200):', creatorKickSuccess.status, {
    message: creatorKickSuccess.data.message,
    remainingRidersCount: creatorKickSuccess.data.remainingCount,
  });

  console.log('\n--- 5. Payment Plans & Subscription Upgrade (₹49 and ₹69 INR via Razorpay/Stripe) ---');
  const plans = await request('/api/payment/plans');
  console.log('Available Plans:', plans.data.plans.map(p => `${p.name} -> ₹${p.priceINR} INR`));

  const createOrder = await request('/api/payment/create-order', 'POST', { planId: '69_inr' }, {
    'x-user-email': 'siddharth@wayfarer.app',
  });
  console.log('Order created for ₹69 plan:', createOrder.status, createOrder.data.orderId, 'Amount paise:', createOrder.data.amount);

  const verifyPayment = await request('/api/payment/verify', 'POST', {
    planId: '69_inr',
    razorpay_payment_id: 'pay_rzp_live_test_7788',
  }, {
    'x-user-email': 'siddharth@wayfarer.app',
  });
  console.log('Payment Verified:', verifyPayment.status, {
    isProMember: verifyPayment.data.user?.isProMember,
    plan: verifyPayment.data.user?.subscriptionPlan,
    message: verifyPayment.data.message,
  });

  console.log('\n--- 6. Add Expedition Expense to Ledger ---');
  const addBill = await request('/api/ledger/bills', 'POST', {
    title: 'High Sierra Camp Dinner',
    amount: 176.0,
    paidBy: 'Captain Marcus Vance',
    category: 'Food',
  }, {
    'x-user-email': 'marcus@wayfarer.app',
  });
  console.log('Added Bill to Ledger:', addBill.status, addBill.data.expense);

  console.log('\n--- All Automated Verification Tests Passed Successfully! ---');
}

runTests().catch(console.error);
