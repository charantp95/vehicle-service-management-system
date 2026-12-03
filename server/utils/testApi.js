const BASE = process.env.TEST_API_URL || 'http://127.0.0.1:5000/api';

async function req(method, path, body = null, token = null) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(`${method} ${path} failed (${res.status}): ${json.message}`);
  }
  return json;
}

async function runTests() {
  console.log('1. Checking /api/health...');
  const health = await req('GET', '/health');
  console.log('   Health:', health.status, health.database);

  console.log('2. Checking public /services & /reviews/public...');
  const services = await req('GET', '/services');
  const reviews = await req('GET', '/reviews/public');
  console.log(`   Services: ${services.data.length}, Public Reviews: ${reviews.data.length}`);

  console.log('3. Logging in as Customer, Admin, Mechanic...');
  const custLogin = await req('POST', '/auth/login', { email: 'liam@client.io', password: 'Password@123' });
  const adminLogin = await req('POST', '/auth/login', { email: 'admin@apexdrive.io', password: 'Password@123' });
  const mechLogin = await req('POST', '/auth/login', { email: 'marcus@apexdrive.io', password: 'Password@123' });

  const custToken = custLogin.data.token;
  const adminToken = adminLogin.data.token;
  const mechToken = mechLogin.data.token;

  console.log('4. Testing Customer Vehicle Creation & Booking Flow...');
  const plate = `TST-${Math.floor(1000 + Math.random() * 9000)}`;
  const newVeh = await req(
    'POST',
    '/vehicles',
    { make: 'Lucid', model: 'Air Sapphire', year: 2025, license_plate: plate, fuel_type: 'ELECTRIC', mileage: 1200 },
    custToken
  );

  const slots = await req('GET', '/bookings/slots?date=2026-12-20', null, custToken);
  const openSlot = slots.data.find((s) => s.available);

  const newBooking = await req(
    'POST',
    '/bookings',
    {
      vehicle_id: newVeh.data.id,
      service_category_id: services.data[0].id,
      appointment_date: '2026-12-20',
      time_slot: openSlot.time_slot,
      problem_description: 'Automated E2E diagnostic test check.'
    },
    custToken
  );
  console.log('   Created Booking Ref:', newBooking.data.booking_ref);

  console.log('5. Admin assigns Mechanic Marcus...');
  const mechs = await req('GET', '/mechanics', null, adminToken);
  const marcus = mechs.data.find((m) => m.email === 'marcus@apexdrive.io');
  await req('PUT', `/bookings/${newBooking.data.id}`, { mechanic_id: marcus.id }, adminToken);

  console.log('6. Mechanic completes job with spare part & labour -> auto-generates invoice...');
  const parts = await req('GET', '/parts', null, mechToken);
  await req(
    'PUT',
    `/mechanics/jobs/${newBooking.data.id}/worklog`,
    {
      status: 'Completed',
      inspection_notes: 'E2E inspection clean.',
      repair_details: 'Completed diagnostics and fluid check.',
      labour_hours: 1.5,
      labour_charges: 142.5,
      parts_used: [{ spare_part_id: parts.data[0].id, quantity: 1 }]
    },
    mechToken
  );

  console.log('7. Customer views generated invoice and pays...');
  const custInvoices = await req('GET', '/invoices', null, custToken);
  const targetInv = custInvoices.data.find((i) => i.booking_id === newBooking.data.id);
  if (!targetInv) throw new Error('Auto-generated invoice not found!');
  console.log(`   Generated Invoice: ${targetInv.invoice_number} ($${targetInv.total_amount})`);

  await req('POST', '/payments', { invoice_id: targetInv.id, payment_method: 'CARD' }, custToken);

  console.log('8. Customer submits review...');
  await req(
    'POST',
    '/reviews',
    { booking_id: newBooking.data.id, rating: 5, title: 'Verified E2E Service', comment: 'Everything worked seamlessly.' },
    custToken
  );

  console.log('9. Admin Dashboard Analytics check...');
  const adminDash = await req('GET', '/admin/dashboard', null, adminToken);
  console.log('   KPIs:', JSON.stringify(adminDash.data.kpis));

  // Cleanup test vehicle (cascades test booking/record/invoice/payment/review cleanly)
  await req('DELETE', `/vehicles/${newVeh.data.id}`, null, custToken);
  console.log('ALL E2E API TESTS PASSED!');
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
