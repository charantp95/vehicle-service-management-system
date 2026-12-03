const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

async function initDatabase() {
  const dbName = process.env.DB_NAME || 'vehicle_service_db';
  const schemaPath = path.resolve(__dirname, '../../database/schema.sql');
  const rawSchemaSql = fs.readFileSync(schemaPath, 'utf8');
  const schemaSql = rawSchemaSql
    .replace(/CREATE DATABASE IF NOT EXISTS\s+vehicle_service_db[\s\S]*?;/i, '')
    .replace(/USE\s+vehicle_service_db\s*;/i, '');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
    multipleStatements: true
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await connection.query(`USE \`${dbName}\``);
    await connection.query(schemaSql);

    const [existingUsers] = await connection.query('SELECT COUNT(*) AS cnt FROM users');
    if (existingUsers[0].cnt > 0) {
      console.log('Database already initialized with data.');
      return;
    }

    const passwordHash = await bcrypt.hash('Password@123', 10);

    // 1. Seed Users (1 Admin, 3 Mechanics, 3 Customers)
    const usersData = [
      ['Alex Vance', 'admin@apexdrive.io', passwordHash, 'ADMIN', '+1 (415) 890-1001'],
      ['Marcus Sterling', 'marcus@apexdrive.io', passwordHash, 'MECHANIC', '+1 (415) 890-2001'],
      ['Elena Rostova', 'elena@apexdrive.io', passwordHash, 'MECHANIC', '+1 (415) 890-2002'],
      ['Devon Kael', 'devon@apexdrive.io', passwordHash, 'MECHANIC', '+1 (415) 890-2003'],
      ['Liam Mercer', 'liam@client.io', passwordHash, 'CUSTOMER', '+1 (415) 890-3001'],
      ['Sophia Lin', 'sophia@client.io', passwordHash, 'CUSTOMER', '+1 (415) 890-3002'],
      ['Noah Gallagher', 'noah@client.io', passwordHash, 'CUSTOMER', '+1 (415) 890-3003']
    ];

    for (const u of usersData) {
      await connection.execute(
        'INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)',
        u
      );
    }

    const [userRows] = await connection.query('SELECT id, email, role FROM users');
    const userByEmail = Object.fromEntries(userRows.map((r) => [r.email, r.id]));

    // 2. Seed Mechanics
    const mechanicsData = [
      [
        userByEmail['marcus@apexdrive.io'],
        'Powertrain, Turbo & Performance Tuning',
        11,
        'ASE Master Automobile Technician (L1)',
        95.0,
        'AVAILABLE',
        'Lead powertrain specialist with 11 years servicing European and performance drivetrains.'
      ],
      [
        userByEmail['elena@apexdrive.io'],
        'EV High-Voltage & Telemetry Diagnostics',
        8,
        'SAE EV/Hybrid Certified Specialist',
        105.0,
        'AVAILABLE',
        'High-voltage battery diagnostics, ADAS sensor calibration, and ECU firmware specialist.'
      ],
      [
        userByEmail['devon@apexdrive.io'],
        'Carbon-Ceramic Brakes, Suspension & Chassis',
        7,
        'ASE Suspension & Steering Master',
        85.0,
        'BUSY',
        'Precision alignment, adaptive air suspension, and track-spec braking systems.'
      ]
    ];

    for (const m of mechanicsData) {
      await connection.execute(
        `INSERT INTO mechanics (user_id, specialization, experience_years, certification, hourly_rate, availability_status, bio)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        m
      );
    }

    // 3. Seed Customers
    const customersData = [
      [userByEmail['liam@client.io'], '742 Evergreen Terrace', 'San Francisco', 'CA', '94107', '+1 (415) 555-0192', 420],
      [userByEmail['sophia@client.io'], '1280 Market St, Suite 4B', 'San Francisco', 'CA', '94102', '+1 (415) 555-0148', 280],
      [userByEmail['noah@client.io'], '88 Howard Street', 'Oakland', 'CA', '94607', '+1 (510) 555-0177', 150]
    ];

    for (const c of customersData) {
      await connection.execute(
        `INSERT INTO customers (user_id, address, city, state, postal_code, emergency_contact, loyalty_points)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        c
      );
    }

    const [mechRows] = await connection.query('SELECT id, user_id FROM mechanics');
    const [custRows] = await connection.query('SELECT id, user_id FROM customers');
    const cust1 = custRows[0].id;
    const cust2 = custRows[1].id;
    const cust3 = custRows[2].id;
    const mech1 = mechRows[0].id;
    const mech2 = mechRows[1].id;
    const mech3 = mechRows[2].id;

    // 4. Seed Vehicles
    const vehiclesData = [
      [cust1, 'Porsche', '911 Carrera S', 2023, 'APX-911S', 'WP0AB2A99PS220145', 'Obsidian Black', 'PETROL', 'DCT', 14200, '2026-08-14'],
      [cust1, 'Tesla', 'Model S Plaid', 2024, 'EV-PLAID', '5YJSA1E67RF501290', 'Stealth Grey', 'ELECTRIC', 'AUTOMATIC', 9850, '2026-09-20'],
      [cust2, 'BMW', 'M4 Competition', 2023, 'M4-APEX', 'WBS43AZ04PCM88321', 'Frozen Black', 'PETROL', 'AUTOMATIC', 18400, '2026-07-10'],
      [cust2, 'Audi', 'RS e-tron GT', 2024, 'RS-TRON', 'WA1ZZZFW9R7001923', 'Kemora Grey', 'ELECTRIC', 'AUTOMATIC', 6400, null],
      [cust3, 'Mercedes-AMG', 'GT 63', 2022, 'AMG-63X', 'W1K7X8KB6NA041209', 'Graphite Metallic', 'HYBRID', 'AUTOMATIC', 27100, '2026-06-05']
    ];

    for (const v of vehiclesData) {
      await connection.execute(
        `INSERT INTO vehicles (customer_id, make, model, year, license_plate, vin, color, fuel_type, transmission, mileage, last_service_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        v
      );
    }

    // 5. Seed Service Categories
    const categoriesData = [
      ['Full Telemetry Diagnostics', 'full-telemetry-diagnostics', 'OBD-III deep ECU scan, sensor health telemetry, battery load test, and 60-point digital inspection.', 149.0, 75, 'Activity'],
      ['Synthetic Oil & Filter Precision', 'synthetic-oil-precision', 'Full-synthetic ester-blend oil exchange, OEM micro-filter replacement, and fluid top-up.', 189.0, 60, 'Droplets'],
      ['Carbon & Ceramic Brake Service', 'brake-system-overhaul', 'Rotor runout measurement, pad replacement, DOT 5.1 brake fluid flush, and caliper calibration.', 349.0, 120, 'Disc'],
      ['EV Battery & Thermal Care', 'ev-battery-thermal', 'High-voltage pack diagnostics, coolant loop flush, inverter thermal paste & regen calibration.', 279.0, 110, 'Zap'],
      ['Suspension & Laser Alignment', 'suspension-laser-alignment', '4-wheel laser camber/caster alignment, adaptive damper inspection, and road-force balancing.', 229.0, 90, 'Compass'],
      ['Engine & Turbo Performance', 'engine-turbo-performance', 'Spark plug & coil-pack optimization, boost leak pressure test, intake decarbonization.', 449.0, 180, 'Gauge'],
      ['Climate & Cabin Air Purification', 'climate-cabin-purification', 'A/C refrigerant recharge, dual-zone compressor test, HEPA activated-carbon filter swap.', 159.0, 60, 'Wind'],
      ['Annual Concierge Preservation', 'annual-concierge-preservation', 'Comprehensive bumper-to-bumper mechanical, software, underbody, and drivetrain certification.', 599.0, 240, 'ShieldCheck']
    ];

    for (const sc of categoriesData) {
      await connection.execute(
        `INSERT INTO service_categories (name, slug, description, base_price, estimated_duration_mins, icon_name)
         VALUES (?, ?, ?, ?, ?, ?)`,
        sc
      );
    }

    // 6. Seed Spare Parts
    const partsData = [
      ['OEM-OIL-0W40', 'Mobil 1 FS 0W-40 Full Synthetic (6L)', 'Lubricants', 78.0, 42, 10, 'ExxonMobil Precision'],
      ['OEM-FLT-911', 'Porsche OEM Oil Filter Kit', 'Filters', 34.5, 28, 8, 'Porsche Motorsport'],
      ['BRK-PAD-CER', 'Brembo Carbon-Ceramic Front Pad Set', 'Brakes', 320.0, 14, 4, 'Brembo S.p.A.'],
      ['BRK-DOT51', 'Motul RBF 660 Racing Brake Fluid', 'Fluids', 29.0, 35, 10, 'Motul Tech'],
      ['EV-COOL-G48', 'High-Dielectric EV Thermal Coolant (4L)', 'EV Thermal', 64.0, 20, 6, 'Valvoline EV'],
      ['IGN-COIL-M4', 'Bosch Motorsport Ignition Coil Pack', 'Ignition', 92.0, 18, 6, 'Bosch Automotive'],
      ['IGN-SPK-IR', 'NGK Laser Iridium Spark Plug (Set of 6)', 'Ignition', 114.0, 22, 6, 'NGK Spark'],
      ['AIR-HEPA-01', 'Activated Carbon HEPA Cabin Filter', 'Filters', 46.0, 30, 8, 'Mann-Filter'],
      ['SUS-ARM-GT', 'Bilstein Adaptive Damper Sensor Link', 'Suspension', 148.0, 9, 4, 'Bilstein Group'],
      ['BAT-AGM-12V', 'Varta Silver Dynamic AGM 12V Auxiliary', 'Electrical', 215.0, 11, 3, 'Clarios'],
      ['WPR-SIL-24', 'AeroTwin Silicone Wiper Blade Pair', 'Exterior', 42.0, 26, 8, 'Bosch Automotive'],
      ['TRN-DCT-7L', 'Pentosin FFL-3 DCT Transmission Fluid', 'Lubricants', 136.0, 16, 5, 'Fuchs Lubricants']
    ];

    for (const p of partsData) {
      await connection.execute(
        `INSERT INTO spare_parts (part_number, name, category, unit_price, stock_quantity, reorder_level, supplier)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        p
      );
    }

    const [vehRows] = await connection.query('SELECT id, customer_id FROM vehicles');
    const [catRows] = await connection.query('SELECT id, base_price FROM service_categories');
    const [partRows] = await connection.query('SELECT id, unit_price FROM spare_parts');

    // 7. Seed Bookings across months & statuses
    const bookingsData = [
      ['APX-261005-A1B2', cust1, vehRows[0].id, catRows[1].id, mech1, '2026-10-12', '09:30 AM', 'Scheduled 15k oil service and minor rattle under rear diffuser.', 'STANDARD', 'Completed', 301.5],
      ['APX-261108-C3D4', cust2, vehRows[2].id, catRows[2].id, mech3, '2026-11-14', '10:30 AM', 'High-speed braking vibration and front pad wear sensor warning.', 'URGENT', 'Completed', 849.0],
      ['APX-261122-E5F6', cust1, vehRows[1].id, catRows[3].id, mech2, '2026-11-24', '01:00 PM', 'Thermal preconditioning taking longer than usual before supercharging.', 'STANDARD', 'Completed', 448.0],
      ['APX-261201-G7H8', cust3, vehRows[4].id, catRows[5].id, mech1, '2026-12-03', '11:30 AM', 'Intermittent boost drop above 4,500 RPM in Sport+ mode.', 'URGENT', 'In Progress', 639.0],
      ['APX-261202-J9K0', cust2, vehRows[3].id, catRows[0].id, mech2, '2026-12-04', '02:00 PM', 'ADAS lane assist camera calibration check after windshield tint.', 'STANDARD', 'Confirmed', 149.0],
      ['APX-261203-L1M2', cust1, vehRows[0].id, catRows[4].id, null, '2026-12-06', '03:30 PM', 'Slight pull to the right under acceleration; requesting laser alignment.', 'STANDARD', 'Pending', 229.0]
    ];

    for (const b of bookingsData) {
      await connection.execute(
        `INSERT INTO bookings (booking_ref, customer_id, vehicle_id, service_category_id, mechanic_id, appointment_date, time_slot, problem_description, priority, status, estimated_cost)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        b
      );
    }

    const [bkRows] = await connection.query('SELECT id, booking_ref, customer_id, mechanic_id, status FROM bookings ORDER BY id ASC');

    // 8. Seed Service Records, Parts Used, Invoices, Payments, Reviews for completed & in-progress jobs
    const completedBookings = [
      {
        bk: bkRows[0],
        mech: mech1,
        notes: 'Underbody diffuser bolt torqued to spec. Oil analysis clean; no metallic particulates.',
        repair: 'Performed full synthetic 0W-40 oil exchange, OEM micro-filter swap, and torque-checked diffuser.',
        diag: 'ECU fault memory clear; oil pressure nominal at 4.2 bar.',
        hours: 1.2,
        labour: 114.0,
        parts: [
          { part: partRows[0], qty: 1 },
          { part: partRows[1], qty: 1 }
        ],
        serviceCharge: 189.0,
        tax: 35.32,
        total: 450.82,
        paid: true,
        method: 'CARD',
        rating: 5,
        title: 'Flawless Porsche turnaround',
        comment: 'Telemetry report was crystal clear and the diffuser rattle is completely gone.'
      },
      {
        bk: bkRows[1],
        mech: mech3,
        notes: 'Front carbon pads at 2mm; minimal rotor lip within Porsche/BMW tolerance. Brake fluid moisture at 2.8%.',
        repair: 'Installed Brembo front ceramic pads, flushed hydraulic lines with Motul RBF 660, reset CBS wear indicator.',
        diag: 'ABS wheel speed sensors verified; pedal pressure restored.',
        hours: 2.0,
        labour: 170.0,
        parts: [
          { part: partRows[2], qty: 1 },
          { part: partRows[3], qty: 2 }
        ],
        serviceCharge: 349.0,
        tax: 76.25,
        total: 973.25,
        paid: true,
        method: 'BANK_TRANSFER',
        rating: 5,
        title: 'Track-ready braking feel restored',
        comment: 'Devon documented rotor thickness down to the tenth of a millimeter. Best workshop in the Bay.'
      },
      {
        bk: bkRows[2],
        mech: mech2,
        notes: 'Coolant air pocket detected in battery chiller loop; thermal valve cycling normally.',
        repair: 'Vacuum-bled EV thermal loop, replenished high-dielectric coolant, updated BMS thermal curve.',
        diag: 'Cell delta within 6mV across all modules. Supercharging peak restored.',
        hours: 1.5,
        labour: 157.5,
        parts: [{ part: partRows[4], qty: 2 }],
        serviceCharge: 279.0,
        tax: 47.98,
        total: 612.48,
        paid: false,
        method: null,
        rating: 5,
        title: 'True EV specialists',
        comment: 'Elena diagnosed the thermal loop slowdown in under an hour. Supercharging speed is back to peak.'
      }
    ];

    for (let i = 0; i < completedBookings.length; i++) {
      const item = completedBookings[i];
      const partsTotal = item.parts.reduce((sum, p) => sum + Number(p.part.unit_price) * p.qty, 0);

      const [recRes] = await connection.execute(
        `INSERT INTO service_records (booking_id, mechanic_id, inspection_notes, repair_details, diagnostics_summary, labour_hours, labour_charges, parts_total, recommendations, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          item.bk.id,
          item.mech,
          item.notes,
          item.repair,
          item.diag,
          item.hours,
          item.labour,
          partsTotal,
          'Next inspection recommended in 6 months or 5,000 miles.'
        ]
      );

      for (const p of item.parts) {
        await connection.execute(
          `INSERT INTO service_record_parts (service_record_id, spare_part_id, quantity, unit_price, line_total)
           VALUES (?, ?, ?, ?, ?)`,
          [recRes.insertId, p.part.id, p.qty, p.part.unit_price, Number(p.part.unit_price) * p.qty]
        );
      }

      const invNum = `INV-2026-100${i + 1}`;
      const [invRes] = await connection.execute(
        `INSERT INTO invoices (invoice_number, booking_id, customer_id, service_charges, labour_charges, parts_charges, additional_charges, discount_amount, tax_rate, tax_amount, total_amount, payment_status, due_date)
         VALUES (?, ?, ?, ?, ?, ?, 0, 0, 8.50, ?, ?, ?, DATE_ADD(CURDATE(), INTERVAL 14 DAY))`,
        [
          invNum,
          item.bk.id,
          item.bk.customer_id,
          item.serviceCharge,
          item.labour,
          partsTotal,
          item.tax,
          item.total,
          item.paid ? 'PAID' : 'UNPAID'
        ]
      );

      if (item.paid) {
        await connection.execute(
          `INSERT INTO payments (invoice_id, customer_id, amount, payment_method, transaction_ref, status)
           VALUES (?, ?, ?, ?, ?, 'SUCCESS')`,
          [invRes.insertId, item.bk.customer_id, item.total, item.method, `TXN-SEED-00${i + 1}`]
        );
      }

      await connection.execute(
        `INSERT INTO reviews (booking_id, customer_id, mechanic_id, rating, title, comment, is_featured)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [item.bk.id, item.bk.customer_id, item.mech, item.rating, item.title, item.comment]
      );
    }

    // Add an initial in-progress inspection record for booking 4
    await connection.execute(
      `INSERT INTO service_records (booking_id, mechanic_id, inspection_notes, repair_details, diagnostics_summary, labour_hours, labour_charges, parts_total)
       VALUES (?, ?, ?, ?, ?, 1.0, 95.00, 0.00)`,
      [
        bkRows[3].id,
        mech1,
        'Smoke-tested charge pipes; minor diverter valve seal seepage on bank 2.',
        'Replacing cylinder 4 & 5 ignition coils and boost solenoid seal.',
        'Code P0299 Underboost logged at 4,820 RPM.'
      ]
    );

    console.log('Database initialized and seeded successfully.');
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Failed to initialize database:', err.message);
      process.exit(1);
    });
}

module.exports = { initDatabase };
