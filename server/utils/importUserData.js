const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

async function importUserData() {
  const dbName = process.env.DB_NAME || 'defaultdb';
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: dbName,
    ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {})
  });

  try {
    const hash = await bcrypt.hash('Password@123', 10);

    // 1. Upsert Customers: Anu, Ravi, Priya
    const customers = [
      { name: 'Anu', email: 'anu@gmail.com', phone: '9876543210', address: 'Mysuru', city: 'Mysuru', state: 'Karnataka' },
      { name: 'Ravi', email: 'ravi@gmail.com', phone: '9876543211', address: 'Bengaluru', city: 'Bengaluru', state: 'Karnataka' },
      { name: 'Priya', email: 'priya@gmail.com', phone: '9876543212', address: 'Mandya', city: 'Mandya', state: 'Karnataka' }
    ];

    const custIdByEmail = {};
    for (const c of customers) {
      const [uRows] = await connection.execute('SELECT id FROM users WHERE email = ?', [c.email]);
      let userId;
      if (uRows.length) {
        userId = uRows[0].id;
      } else {
        const [uIns] = await connection.execute(
          `INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, 'CUSTOMER', ?)`,
          [c.name, c.email, hash, c.phone]
        );
        userId = uIns.insertId;
      }

      const [cRows] = await connection.execute('SELECT id FROM customers WHERE user_id = ?', [userId]);
      if (cRows.length) {
        custIdByEmail[c.email] = cRows[0].id;
      } else {
        const [cIns] = await connection.execute(
          `INSERT INTO customers (user_id, address, city, state) VALUES (?, ?, ?, ?)`,
          [userId, c.address, c.city, c.state]
        );
        custIdByEmail[c.email] = cIns.insertId;
      }
    }

    // 2. Upsert Vehicles: KA09AB1234, KA09CD5678, KA09EF9012, KA09GH3456
    const vehicles = [
      { owner: 'anu@gmail.com', make: 'Honda', model: 'City', year: 2023, plate: 'KA09AB1234', fuel: 'PETROL', trans: 'AUTOMATIC', lastSvc: '2026-11-20' },
      { owner: 'ravi@gmail.com', make: 'Royal Enfield', model: 'Classic 350 (Bike)', year: 2022, plate: 'KA09CD5678', fuel: 'PETROL', trans: 'MANUAL', lastSvc: '2026-11-22' },
      { owner: 'priya@gmail.com', make: 'Hyundai', model: 'Creta', year: 2024, plate: 'KA09EF9012', fuel: 'PETROL', trans: 'AUTOMATIC', lastSvc: '2026-11-25' },
      { owner: 'anu@gmail.com', make: 'Maruti', model: 'Swift', year: 2023, plate: 'KA09GH3456', fuel: 'PETROL', trans: 'MANUAL', lastSvc: null }
    ];

    const vehIdByPlate = {};
    for (const v of vehicles) {
      const [vRows] = await connection.execute('SELECT id FROM vehicles WHERE license_plate = ?', [v.plate]);
      if (vRows.length) {
        vehIdByPlate[v.plate] = vRows[0].id;
      } else {
        const [vIns] = await connection.execute(
          `INSERT INTO vehicles (customer_id, make, model, year, license_plate, fuel_type, transmission, mileage, last_service_date)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [custIdByEmail[v.owner], v.make, v.model, v.year, v.plate, v.fuel, v.trans, 12000, v.lastSvc]
        );
        vehIdByPlate[v.plate] = vIns.insertId;
      }
    }

    // 3. Upsert Service Categories in Rupees (Oil Change 1500, General Service 2000, Engine Check 2500)
    const services = [
      { name: 'Oil Change', slug: 'oil-change', desc: 'Complete engine oil drain, synthetic refill, and oil filter replacement.', price: 1500.0, mins: 45, icon: 'Droplets' },
      { name: 'General Service', slug: 'general-service', desc: 'Full periodic inspection, brake check, chain/belt tune, and fluid top-up.', price: 2000.0, mins: 90, icon: 'Wrench' },
      { name: 'Engine Check', slug: 'engine-check', desc: 'Comprehensive engine diagnostics, compression check, and ECU fault scan.', price: 2500.0, mins: 120, icon: 'Gauge' }
    ];

    const catIdBySlug = {};
    for (const s of services) {
      const [sRows] = await connection.execute('SELECT id FROM service_categories WHERE slug = ?', [s.slug]);
      if (sRows.length) {
        catIdBySlug[s.slug] = sRows[0].id;
      } else {
        const [sIns] = await connection.execute(
          `INSERT INTO service_categories (name, slug, description, base_price, estimated_duration_mins, icon_name)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [s.name, s.slug, s.desc, s.price, s.mins, s.icon]
        );
        catIdBySlug[s.slug] = sIns.insertId;
      }
    }

    // Get first mechanic for assignment
    const [mechs] = await connection.execute('SELECT id FROM mechanics ORDER BY id ASC LIMIT 1');
    const mechId = mechs.length ? mechs[0].id : null;

    // 4. Upsert Bookings, Service Records, Invoices & Payments
    const bookings = [
      {
        ref: 'APX-KA09-1001',
        owner: 'anu@gmail.com',
        plate: 'KA09AB1234',
        slug: 'oil-change',
        date: '2026-12-01',
        slot: '09:30 AM',
        problem: 'Oil Change & periodic inspection (Mysuru fleet)',
        status: 'Completed',
        total: 5000.0,
        svcCost: 1500.0,
        paid: true,
        invNum: 'INV-2026-KA01',
        txRef: 'TXN-KA09-001'
      },
      {
        ref: 'APX-KA09-1002',
        owner: 'ravi@gmail.com',
        plate: 'KA09CD5678',
        slug: 'general-service',
        date: '2026-12-02',
        slot: '11:30 AM',
        problem: 'General Service & tuning for Royal Enfield',
        status: 'Completed',
        total: 2000.0,
        svcCost: 2000.0,
        paid: true,
        invNum: 'INV-2026-KA02',
        txRef: 'TXN-KA09-002'
      },
      {
        ref: 'APX-KA09-1003',
        owner: 'priya@gmail.com',
        plate: 'KA09EF9012',
        slug: 'engine-check',
        date: '2026-12-03',
        slot: '02:00 PM',
        problem: 'Engine Check & diagnostic scan for Hyundai Creta',
        status: 'In Progress',
        total: 6000.0,
        svcCost: 2500.0,
        paid: false,
        invNum: 'INV-2026-KA03',
        txRef: null
      }
    ];

    for (const b of bookings) {
      const [bRows] = await connection.execute('SELECT id FROM bookings WHERE booking_ref = ?', [b.ref]);
      let bookingId;
      if (bRows.length) {
        bookingId = bRows[0].id;
      } else {
        const [bIns] = await connection.execute(
          `INSERT INTO bookings (booking_ref, customer_id, vehicle_id, service_category_id, mechanic_id, appointment_date, time_slot, problem_description, priority, status, estimated_cost)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'STANDARD', ?, ?)`,
          [
            b.ref,
            custIdByEmail[b.owner],
            vehIdByPlate[b.plate],
            catIdBySlug[b.slug],
            mechId,
            b.date,
            b.slot,
            b.problem,
            b.status,
            b.total
          ]
        );
        bookingId = bIns.insertId;
      }

      if (mechId) {
        const [srRows] = await connection.execute('SELECT id FROM service_records WHERE booking_id = ?', [bookingId]);
        if (!srRows.length) {
          await connection.execute(
            `INSERT INTO service_records (booking_id, mechanic_id, inspection_notes, repair_details, labour_hours, labour_charges, parts_total, completed_at)
             VALUES (?, ?, ?, ?, 1.5, ?, 0.00, ?)`,
            [
              bookingId,
              mechId,
              `Completed check for ${b.plate}`,
              b.problem,
              Math.max(0, b.total - b.svcCost),
              b.status === 'Completed' ? new Date() : null
            ]
          );
        }
      }

      if (b.status === 'Completed') {
        const [invRows] = await connection.execute('SELECT id FROM invoices WHERE booking_id = ?', [bookingId]);
        let invoiceId;
        if (invRows.length) {
          invoiceId = invRows[0].id;
        } else {
          const [invIns] = await connection.execute(
            `INSERT INTO invoices (invoice_number, booking_id, customer_id, service_charges, labour_charges, parts_charges, additional_charges, discount_amount, tax_rate, tax_amount, total_amount, payment_status, due_date)
             VALUES (?, ?, ?, ?, ?, 0, 0, 0, 0.00, 0.00, ?, ?, DATE_ADD(CURDATE(), INTERVAL 14 DAY))`,
            [
              b.invNum,
              bookingId,
              custIdByEmail[b.owner],
              b.svcCost,
              Math.max(0, b.total - b.svcCost),
              b.total,
              b.paid ? 'PAID' : 'UNPAID'
            ]
          );
          invoiceId = invIns.insertId;
        }

        if (b.paid && b.txRef) {
          const [payRows] = await connection.execute('SELECT id FROM payments WHERE transaction_ref = ?', [b.txRef]);
          if (!payRows.length) {
            await connection.execute(
              `INSERT INTO payments (invoice_id, customer_id, amount, payment_method, transaction_ref, status)
               VALUES (?, ?, ?, 'UPI', ?, 'SUCCESS')`,
              [invoiceId, custIdByEmail[b.owner], b.total, b.txRef]
            );
          }
        }
      }
    }

    const [[counts]] = await connection.query(`
      SELECT
        (SELECT COUNT(*) FROM customers) AS customers,
        (SELECT COUNT(*) FROM vehicles) AS vehicles,
        (SELECT COUNT(*) FROM service_categories) AS services,
        (SELECT COUNT(*) FROM bookings) AS bookings,
        (SELECT COUNT(*) FROM invoices) AS invoices
    `);
    console.log('User SQL data imported successfully. Totals in DB:', counts);
  } finally {
    await connection.end();
  }
}

importUserData()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Import failed:', err.message);
    process.exit(1);
  });
