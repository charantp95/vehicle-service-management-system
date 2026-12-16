const bcrypt = require('bcryptjs');
const { query, withTransaction } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { generateInvoiceNumber, calculateInvoiceTotals } = require('../utils/helpers');

const listMechanics = asyncHandler(async (req, res) => {
  const { search = '', status } = req.query;
  let sql = `
    SELECT m.*, u.name, u.email, u.phone, u.is_active,
           (SELECT COUNT(*) FROM bookings b WHERE b.mechanic_id = m.id AND b.status NOT IN ('Completed', 'Cancelled')) AS active_jobs,
           (SELECT COUNT(*) FROM bookings b WHERE b.mechanic_id = m.id AND b.status = 'Completed') AS completed_jobs,
           (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.mechanic_id = m.id) AS avg_rating
    FROM mechanics m
    JOIN users u ON u.id = m.user_id
    WHERE 1=1
  `;
  const params = [];
  if (search) {
    sql += ' AND (u.name LIKE ? OR m.specialization LIKE ? OR u.email LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  if (status) {
    sql += ' AND m.availability_status = ?';
    params.push(status);
  }
  sql += ' ORDER BY m.id ASC';
  const rows = await query(sql, params);
  res.json({ success: true, data: rows });
});

const createMechanic = asyncHandler(async (req, res) => {
  const { name, email, password, phone, specialization, experience_years, certification, hourly_rate, availability_status, bio } = req.body;
  if (!name || !email) throw new ApiError(400, 'Name and email are required.');

  const normalizedEmail = email.trim().toLowerCase();
  const exists = await query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
  if (exists.length) throw new ApiError(409, 'Email is already registered.');

  const hash = await bcrypt.hash(password || 'Password@123', 10);

  const mechanicId = await withTransaction(async (conn) => {
    const [uRes] = await conn.execute(
      `INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, 'MECHANIC', ?)`,
      [name.trim(), normalizedEmail, hash, phone || null]
    );
    const [mRes] = await conn.execute(
      `INSERT INTO mechanics (user_id, specialization, experience_years, certification, hourly_rate, availability_status, bio)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        uRes.insertId,
        specialization || 'General Diagnostics & Maintenance',
        Number(experience_years) || 2,
        certification || null,
        Number(hourly_rate) || 85,
        availability_status || 'AVAILABLE',
        bio || null
      ]
    );
    return mRes.insertId;
  });

  const [created] = await query(
    `SELECT m.*, u.name, u.email, u.phone, u.is_active FROM mechanics m JOIN users u ON u.id = m.user_id WHERE m.id = ?`,
    [mechanicId]
  );
  res.status(201).json({ success: true, message: 'Mechanic added.', data: created });
});

const updateMechanic = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const rows = await query('SELECT * FROM mechanics WHERE id = ?', [id]);
  if (!rows.length) throw new ApiError(404, 'Mechanic not found.');

  const { name, phone, specialization, experience_years, certification, hourly_rate, availability_status, bio, is_active } = req.body;
  await withTransaction(async (conn) => {
    await conn.execute(
      `UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone), is_active = COALESCE(?, is_active) WHERE id = ?`,
      [name || null, phone ?? null, is_active !== undefined ? (is_active ? 1 : 0) : null, rows[0].user_id]
    );
    await conn.execute(
      `UPDATE mechanics
       SET specialization = COALESCE(?, specialization),
           experience_years = COALESCE(?, experience_years),
           certification = COALESCE(?, certification),
           hourly_rate = COALESCE(?, hourly_rate),
           availability_status = COALESCE(?, availability_status),
           bio = COALESCE(?, bio)
       WHERE id = ?`,
      [
        specialization ?? null,
        experience_years !== undefined ? Number(experience_years) : null,
        certification ?? null,
        hourly_rate !== undefined ? Number(hourly_rate) : null,
        availability_status ?? null,
        bio ?? null,
        id
      ]
    );
  });

  const [updated] = await query(
    `SELECT m.*, u.name, u.email, u.phone, u.is_active FROM mechanics m JOIN users u ON u.id = m.user_id WHERE m.id = ?`,
    [id]
  );
  res.json({ success: true, message: 'Mechanic updated.', data: updated });
});

const deleteMechanic = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const rows = await query('SELECT user_id FROM mechanics WHERE id = ?', [id]);
  if (!rows.length) throw new ApiError(404, 'Mechanic not found.');
  await query('DELETE FROM users WHERE id = ?', [rows[0].user_id]);
  res.json({ success: true, message: 'Mechanic deleted.' });
});

const getMechanicDashboard = asyncHandler(async (req, res) => {
  const mechanicId = req.user.mechanic_id;
  if (!mechanicId) throw new ApiError(400, 'Mechanic profile not found.');

  const [stats] = await query(
    `SELECT
       COUNT(*) AS total_assigned,
       SUM(CASE WHEN status NOT IN ('Completed', 'Cancelled') THEN 1 ELSE 0 END) AS active_jobs,
       SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_jobs,
       SUM(CASE WHEN appointment_date = CURDATE() AND status != 'Cancelled' THEN 1 ELSE 0 END) AS today_jobs
     FROM bookings WHERE mechanic_id = ?`,
    [mechanicId]
  );

  const [ratingRow] = await query(
    'SELECT ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS review_count FROM reviews WHERE mechanic_id = ?',
    [mechanicId]
  );

  const jobs = await query(
    `SELECT b.*,
            v.make, v.model, v.year, v.license_plate, v.vin, v.fuel_type, v.mileage,
            sc.name AS service_name, sc.base_price, sc.estimated_duration_mins,
            cu.name AS customer_name, cu.phone AS customer_phone, cu.email AS customer_email,
            sr.id AS service_record_id, sr.inspection_notes, sr.repair_details, sr.diagnostics_summary,
            sr.labour_hours, sr.labour_charges, sr.parts_total, sr.recommendations
     FROM bookings b
     JOIN vehicles v ON v.id = b.vehicle_id
     JOIN service_categories sc ON sc.id = b.service_category_id
     JOIN customers c ON c.id = b.customer_id
     JOIN users cu ON cu.id = c.user_id
     LEFT JOIN service_records sr ON sr.booking_id = b.id
     WHERE b.mechanic_id = ?
     ORDER BY FIELD(b.status, 'In Progress', 'Inspection', 'Quality Check', 'Confirmed', 'Pending', 'Completed', 'Cancelled'), b.appointment_date ASC`,
    [mechanicId]
  );

  // Attach parts used for each service record
  for (const job of jobs) {
    if (job.service_record_id) {
      job.parts_used = await query(
        `SELECT srp.*, sp.name AS part_name, sp.part_number
         FROM service_record_parts srp
         JOIN spare_parts sp ON sp.id = srp.spare_part_id
         WHERE srp.service_record_id = ?`,
        [job.service_record_id]
      );
    } else {
      job.parts_used = [];
    }
  }

  const unassignedJobs = await query(
    `SELECT b.*,
            v.make, v.model, v.year, v.license_plate, v.fuel_type, v.mileage,
            sc.name AS service_name, sc.base_price,
            cu.name AS customer_name, cu.phone AS customer_phone, cu.email AS customer_email
     FROM bookings b
     JOIN vehicles v ON v.id = b.vehicle_id
     JOIN service_categories sc ON sc.id = b.service_category_id
     JOIN customers c ON c.id = b.customer_id
     JOIN users cu ON cu.id = c.user_id
     WHERE b.mechanic_id IS NULL AND b.status NOT IN ('Completed', 'Cancelled')
     ORDER BY b.appointment_date ASC`
  );

  res.json({
    success: true,
    data: {
      stats: {
        total_assigned: stats.total_assigned || 0,
        active_jobs: stats.active_jobs || 0,
        completed_jobs: stats.completed_jobs || 0,
        today_jobs: stats.today_jobs || 0,
        avg_rating: ratingRow.avg_rating || 5.0,
        review_count: ratingRow.review_count || 0
      },
      jobs,
      unassignedJobs
    }
  });
});

const claimUnassignedJob = asyncHandler(async (req, res) => {
  const { bookingId } = req.params;
  const mechanicId = req.user.mechanic_id;
  if (!mechanicId) throw new ApiError(400, 'Mechanic profile not found.');

  const rows = await query('SELECT id, mechanic_id, status FROM bookings WHERE id = ?', [bookingId]);
  if (!rows.length) throw new ApiError(404, 'Booking not found.');
  if (rows[0].mechanic_id && rows[0].mechanic_id !== mechanicId) {
    throw new ApiError(409, 'This booking is already assigned to another mechanic.');
  }

  const nextStatus = rows[0].status === 'Pending' ? 'Confirmed' : rows[0].status;
  await query('UPDATE bookings SET mechanic_id = ?, status = ? WHERE id = ?', [mechanicId, nextStatus, bookingId]);
  res.json({ success: true, message: 'Job claimed and added to your active queue.' });
});

// Mechanic saves inspection notes, repair details, spare parts used, labour charges, and updates status
const saveJobWorklog = asyncHandler(async (req, res) => {
  const { bookingId } = req.params;
  const {
    status,
    inspection_notes,
    repair_details,
    diagnostics_summary,
    recommendations,
    labour_hours,
    labour_charges,
    parts_used = []
  } = req.body;

  const bookingRows = await query(
    `SELECT b.*, sc.base_price FROM bookings b
     JOIN service_categories sc ON sc.id = b.service_category_id
     WHERE b.id = ?`,
    [bookingId]
  );
  if (!bookingRows.length) throw new ApiError(404, 'Booking not found.');
  const booking = bookingRows[0];

  if (req.user.role === 'MECHANIC' && booking.mechanic_id !== req.user.mechanic_id) {
    throw new ApiError(403, 'This job is not assigned to you.');
  }

  const mechanicId = booking.mechanic_id || req.user.mechanic_id;
  if (!mechanicId) {
    throw new ApiError(400, 'Assign a mechanic before logging repair details.');
  }

  await withTransaction(async (conn) => {
    const nextStatus = status || booking.status;

    await conn.execute('UPDATE bookings SET status = ? WHERE id = ?', [nextStatus, bookingId]);

    // Check if service record already exists
    const [existingRec] = await conn.execute('SELECT * FROM service_records WHERE booking_id = ?', [bookingId]);
    let recordId;

    // Restore stock from old parts if re-saving parts list
    if (existingRec.length) {
      recordId = existingRec[0].id;
      const [oldParts] = await conn.execute('SELECT spare_part_id, quantity FROM service_record_parts WHERE service_record_id = ?', [recordId]);
      for (const op of oldParts) {
        await conn.execute('UPDATE spare_parts SET stock_quantity = stock_quantity + ? WHERE id = ?', [op.quantity, op.spare_part_id]);
      }
      await conn.execute('DELETE FROM service_record_parts WHERE service_record_id = ?', [recordId]);
    }

    let partsTotal = 0;
    const verifiedParts = [];
    for (const item of parts_used) {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const [partRows] = await conn.execute('SELECT * FROM spare_parts WHERE id = ?', [item.spare_part_id]);
      if (!partRows.length) throw new ApiError(404, `Spare part #${item.spare_part_id} not found.`);
      const part = partRows[0];
      if (part.stock_quantity < qty) {
        throw new ApiError(400, `Insufficient stock for ${part.name} (Available: ${part.stock_quantity}).`);
      }
      const lineTotal = Number((Number(part.unit_price) * qty).toFixed(2));
      partsTotal += lineTotal;
      verifiedParts.push({ id: part.id, qty, unit_price: part.unit_price, lineTotal });
    }
    partsTotal = Number(partsTotal.toFixed(2));

    const hours = Number(labour_hours) || 1;
    const labourCost = labour_charges !== undefined ? Number(labour_charges) : 0;
    const completedAtSql = nextStatus === 'Completed' ? new Date() : null;

    if (recordId) {
      await conn.execute(
        `UPDATE service_records
         SET mechanic_id = ?, inspection_notes = ?, repair_details = ?, diagnostics_summary = ?,
             recommendations = ?, labour_hours = ?, labour_charges = ?, parts_total = ?,
             completed_at = COALESCE(?, completed_at)
         WHERE id = ?`,
        [
          mechanicId,
          inspection_notes ?? existingRec[0].inspection_notes,
          repair_details ?? existingRec[0].repair_details,
          diagnostics_summary ?? existingRec[0].diagnostics_summary,
          recommendations ?? existingRec[0].recommendations,
          hours,
          labourCost,
          partsTotal,
          completedAtSql,
          recordId
        ]
      );
    } else {
      const [insRec] = await conn.execute(
        `INSERT INTO service_records (booking_id, mechanic_id, inspection_notes, repair_details, diagnostics_summary, recommendations, labour_hours, labour_charges, parts_total, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          bookingId,
          mechanicId,
          inspection_notes || null,
          repair_details || null,
          diagnostics_summary || null,
          recommendations || null,
          hours,
          labourCost,
          partsTotal,
          completedAtSql
        ]
      );
      recordId = insRec.insertId;
    }

    for (const vp of verifiedParts) {
      await conn.execute(
        `INSERT INTO service_record_parts (service_record_id, spare_part_id, quantity, unit_price, line_total)
         VALUES (?, ?, ?, ?, ?)`,
        [recordId, vp.id, vp.qty, vp.unit_price, vp.lineTotal]
      );
      await conn.execute('UPDATE spare_parts SET stock_quantity = stock_quantity - ? WHERE id = ?', [vp.qty, vp.id]);
    }

    // If Completed, update vehicle last_service_date and generate/update Invoice automatically
    if (nextStatus === 'Completed') {
      await conn.execute('UPDATE vehicles SET last_service_date = CURDATE() WHERE id = ?', [booking.vehicle_id]);

      const serviceCharges = Number(booking.base_price);
      const totals = calculateInvoiceTotals({
        serviceCharges,
        labourCharges: labourCost,
        partsCharges: partsTotal,
        additionalCharges: 0,
        discountAmount: 0,
        taxRate: 8.5
      });

      const [existingInv] = await conn.execute('SELECT id, additional_charges, discount_amount, tax_rate FROM invoices WHERE booking_id = ?', [bookingId]);
      if (existingInv.length) {
        const inv = existingInv[0];
        const recalc = calculateInvoiceTotals({
          serviceCharges,
          labourCharges: labourCost,
          partsCharges: partsTotal,
          additionalCharges: inv.additional_charges,
          discountAmount: inv.discount_amount,
          taxRate: inv.tax_rate
        });
        const [paidRows] = await conn.execute(
          `SELECT COALESCE(SUM(amount), 0) AS paid_sum FROM payments WHERE invoice_id = ? AND status = 'SUCCESS'`,
          [inv.id]
        );
        const alreadyPaid = Number(paidRows[0].paid_sum || 0);
        const nextPayStatus =
          alreadyPaid >= recalc.totalAmount - 0.01 ? 'PAID' : alreadyPaid > 0 ? 'PARTIAL' : 'UNPAID';
        await conn.execute(
          `UPDATE invoices SET service_charges = ?, labour_charges = ?, parts_charges = ?, tax_amount = ?, total_amount = ?, payment_status = ? WHERE id = ?`,
          [serviceCharges, labourCost, partsTotal, recalc.taxAmount, recalc.totalAmount, nextPayStatus, inv.id]
        );
      } else {
        await conn.execute(
          `INSERT INTO invoices (invoice_number, booking_id, customer_id, service_charges, labour_charges, parts_charges, additional_charges, discount_amount, tax_rate, tax_amount, total_amount, payment_status, due_date)
           VALUES (?, ?, ?, ?, ?, ?, 0, 0, 8.50, ?, ?, 'UNPAID', DATE_ADD(CURDATE(), INTERVAL 14 DAY))`,
          [
            generateInvoiceNumber(),
            bookingId,
            booking.customer_id,
            serviceCharges,
            labourCost,
            partsTotal,
            totals.taxAmount,
            totals.totalAmount
          ]
        );
      }
    }
  });

  res.json({ success: true, message: 'Service worklog saved successfully.' });
});

module.exports = {
  listMechanics,
  createMechanic,
  updateMechanic,
  deleteMechanic,
  getMechanicDashboard,
  claimUnassignedJob,
  saveJobWorklog
};
