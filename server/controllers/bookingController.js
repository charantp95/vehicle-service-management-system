const { query, withTransaction } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { generateBookingRef, generateInvoiceNumber, calculateInvoiceTotals, VALID_TIME_SLOTS, BOOKING_STATUSES } = require('../utils/helpers');

const getAvailableSlots = asyncHandler(async (req, res) => {
  const { date } = req.query;
  if (!date) throw new ApiError(400, 'Date parameter (YYYY-MM-DD) is required.');

  const bookedRows = await query(
    `SELECT time_slot, COUNT(*) AS cnt
     FROM bookings
     WHERE appointment_date = ? AND status != 'Cancelled'
     GROUP BY time_slot`,
    [date]
  );
  const countMap = Object.fromEntries(bookedRows.map((r) => [r.time_slot, r.cnt]));

  // Allow up to 3 concurrent bay slots per time window
  const slots = VALID_TIME_SLOTS.map((slot) => {
    const used = countMap[slot] || 0;
    return {
      time_slot: slot,
      booked_count: used,
      available: used < 3
    };
  });

  res.json({ success: true, data: slots });
});

const listBookings = asyncHandler(async (req, res) => {
  const { status, search = '', mechanic_id } = req.query;
  let sql = `
    SELECT b.*,
           v.make, v.model, v.year, v.license_plate, v.fuel_type,
           sc.name AS service_name, sc.base_price, sc.estimated_duration_mins,
           cu.name AS customer_name, cu.email AS customer_email, cu.phone AS customer_phone,
           mu.name AS mechanic_name, m.specialization AS mechanic_specialization,
           i.id AS invoice_id, i.invoice_number, i.total_amount AS invoice_total, i.payment_status,
           r.id AS review_id, r.rating AS review_rating
    FROM bookings b
    JOIN vehicles v ON v.id = b.vehicle_id
    JOIN service_categories sc ON sc.id = b.service_category_id
    JOIN customers c ON c.id = b.customer_id
    JOIN users cu ON cu.id = c.user_id
    LEFT JOIN mechanics m ON m.id = b.mechanic_id
    LEFT JOIN users mu ON mu.id = m.user_id
    LEFT JOIN invoices i ON i.booking_id = b.id
    LEFT JOIN reviews r ON r.booking_id = b.id
    WHERE 1=1
  `;
  const params = [];

  if (req.user.role === 'CUSTOMER') {
    sql += ' AND b.customer_id = ?';
    params.push(req.user.customer_id);
  } else if (req.user.role === 'MECHANIC') {
    sql += ' AND b.mechanic_id = ?';
    params.push(req.user.mechanic_id);
  } else if (mechanic_id) {
    sql += ' AND b.mechanic_id = ?';
    params.push(Number(mechanic_id));
  }

  if (status && status !== 'ALL') {
    sql += ' AND b.status = ?';
    params.push(status);
  }

  if (search) {
    sql += ' AND (b.booking_ref LIKE ? OR v.make LIKE ? OR v.model LIKE ? OR v.license_plate LIKE ? OR cu.name LIKE ? OR sc.name LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like, like, like, like);
  }

  sql += ' ORDER BY b.created_at DESC';
  const rows = await query(sql, params);
  res.json({ success: true, data: rows });
});

const getBookingById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const rows = await query(
    `SELECT b.*,
            v.make, v.model, v.year, v.license_plate, v.vin, v.color, v.fuel_type, v.transmission, v.mileage,
            sc.name AS service_name, sc.description AS service_description, sc.base_price, sc.estimated_duration_mins,
            cu.name AS customer_name, cu.email AS customer_email, cu.phone AS customer_phone, c.address AS customer_address,
            mu.name AS mechanic_name, mu.phone AS mechanic_phone, m.specialization AS mechanic_specialization,
            sr.id AS service_record_id, sr.inspection_notes, sr.repair_details, sr.diagnostics_summary,
            sr.labour_hours, sr.labour_charges, sr.parts_total, sr.recommendations, sr.completed_at,
            i.id AS invoice_id, i.invoice_number, i.total_amount, i.payment_status
     FROM bookings b
     JOIN vehicles v ON v.id = b.vehicle_id
     JOIN service_categories sc ON sc.id = b.service_category_id
     JOIN customers c ON c.id = b.customer_id
     JOIN users cu ON cu.id = c.user_id
     LEFT JOIN mechanics m ON m.id = b.mechanic_id
     LEFT JOIN users mu ON mu.id = m.user_id
     LEFT JOIN service_records sr ON sr.booking_id = b.id
     LEFT JOIN invoices i ON i.booking_id = b.id
     WHERE b.id = ?`,
    [id]
  );

  if (!rows.length) throw new ApiError(404, 'Booking not found.');
  const booking = rows[0];

  if (req.user.role === 'CUSTOMER' && booking.customer_id !== req.user.customer_id) {
    throw new ApiError(403, 'Access denied.');
  }
  if (req.user.role === 'MECHANIC' && booking.mechanic_id !== req.user.mechanic_id) {
    throw new ApiError(403, 'Access denied.');
  }

  if (booking.service_record_id) {
    booking.parts_used = await query(
      `SELECT srp.*, sp.name AS part_name, sp.part_number
       FROM service_record_parts srp
       JOIN spare_parts sp ON sp.id = srp.spare_part_id
       WHERE srp.service_record_id = ?`,
      [booking.service_record_id]
    );
  } else {
    booking.parts_used = [];
  }

  res.json({ success: true, data: booking });
});

const createBooking = asyncHandler(async (req, res) => {
  const { vehicle_id, service_category_id, appointment_date, time_slot, problem_description, priority, customer_id, mechanic_id } = req.body;

  const targetCustomerId = req.user.role === 'CUSTOMER' ? req.user.customer_id : Number(customer_id);
  if (!targetCustomerId || !vehicle_id || !service_category_id || !appointment_date || !time_slot || !problem_description) {
    throw new ApiError(400, 'Vehicle, service category, date, time slot, and problem description are required.');
  }

  const vehicles = await query('SELECT * FROM vehicles WHERE id = ?', [vehicle_id]);
  if (!vehicles.length) throw new ApiError(404, 'Vehicle not found.');
  if (req.user.role === 'CUSTOMER' && vehicles[0].customer_id !== req.user.customer_id) {
    throw new ApiError(403, 'You can only book services for your own vehicles.');
  }

  const categories = await query('SELECT * FROM service_categories WHERE id = ?', [service_category_id]);
  if (!categories.length) throw new ApiError(404, 'Service category not found.');

  const bookingRef = generateBookingRef();

  // Auto-assign least-loaded available mechanic if not explicitly provided
  let assignedMechanicId = mechanic_id && req.user.role === 'ADMIN' ? Number(mechanic_id) : null;
  if (!assignedMechanicId) {
    const availMechs = await query(
      `SELECT m.id,
              (SELECT COUNT(*) FROM bookings b WHERE b.mechanic_id = m.id AND b.status NOT IN ('Completed', 'Cancelled')) AS open_count
       FROM mechanics m
       JOIN users u ON u.id = m.user_id
       WHERE u.is_active = 1
       ORDER BY (m.availability_status = 'AVAILABLE') DESC, open_count ASC, m.id ASC
       LIMIT 1`
    );
    if (availMechs.length) {
      assignedMechanicId = availMechs[0].id;
    }
  }

  const initialStatus = assignedMechanicId ? 'Confirmed' : 'Pending';

  const result = await query(
    `INSERT INTO bookings (booking_ref, customer_id, vehicle_id, service_category_id, mechanic_id, appointment_date, time_slot, problem_description, priority, status, estimated_cost)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      bookingRef,
      targetCustomerId,
      Number(vehicle_id),
      Number(service_category_id),
      assignedMechanicId,
      appointment_date,
      time_slot,
      problem_description.trim(),
      priority || 'STANDARD',
      initialStatus,
      categories[0].base_price
    ]
  );

  // Auto-generate initial invoice so customer can pay immediately at checkout
  const serviceCharge = Number(categories[0].base_price);
  const totals = calculateInvoiceTotals({ serviceCharges: serviceCharge, labourCharges: 0, partsCharges: 0 });
  const invNum = generateInvoiceNumber();
  const invRes = await query(
    `INSERT INTO invoices (invoice_number, booking_id, customer_id, service_charges, labour_charges, parts_charges, tax_rate, tax_amount, total_amount, payment_status, due_date)
     VALUES (?, ?, ?, ?, 0, 0, 8.50, ?, ?, 'UNPAID', DATE_ADD(CURDATE(), INTERVAL 14 DAY))`,
    [invNum, result.insertId, targetCustomerId, serviceCharge, totals.taxAmount, totals.totalAmount]
  );

  const [created] = await query(
    `SELECT b.*, v.make, v.model, v.year, v.license_plate, sc.name AS service_name, sc.base_price,
            mu.name AS mechanic_name, m.upi_id AS mechanic_upi_id, m.upi_address AS mechanic_upi_address, m.upi_qr_image AS mechanic_upi_qr_image,
            ? AS invoice_id, ? AS invoice_number, ? AS invoice_total
     FROM bookings b
     JOIN vehicles v ON v.id = b.vehicle_id
     JOIN service_categories sc ON sc.id = b.service_category_id
     LEFT JOIN mechanics m ON m.id = b.mechanic_id
     LEFT JOIN users mu ON mu.id = m.user_id
     WHERE b.id = ?`,
    [invRes.insertId, invNum, totals.totalAmount, result.insertId]
  );

  res.status(201).json({
    success: true,
    message: `Booking confirmed with reference ${bookingRef}`,
    data: created
  });
});

const updateBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const rows = await query(
    `SELECT b.*, sc.base_price FROM bookings b
     JOIN service_categories sc ON sc.id = b.service_category_id
     WHERE b.id = ?`,
    [id]
  );
  if (!rows.length) throw new ApiError(404, 'Booking not found.');
  const booking = rows[0];

  if (req.user.role === 'CUSTOMER') {
    if (booking.customer_id !== req.user.customer_id) throw new ApiError(403, 'Access denied.');
    if (req.body.status && req.body.status !== 'Cancelled') {
      throw new ApiError(403, 'Customers can only cancel bookings.');
    }
    if (!['Pending', 'Confirmed'].includes(booking.status)) {
      throw new ApiError(400, 'Cannot cancel a booking that is already in workshop progress.');
    }
  }

  const { mechanic_id, status, admin_notes, appointment_date, time_slot } = req.body;
  if (status && !BOOKING_STATUSES.includes(status)) {
    throw new ApiError(400, 'Invalid booking status.');
  }

  await withTransaction(async (conn) => {
    const nextMechanic = mechanic_id !== undefined ? (mechanic_id ? Number(mechanic_id) : null) : booking.mechanic_id;
    let nextStatus = status || booking.status;
    if (mechanic_id && booking.status === 'Pending' && !status) {
      nextStatus = 'Confirmed';
    }

    await conn.execute(
      `UPDATE bookings
       SET mechanic_id = ?, status = ?, admin_notes = COALESCE(?, admin_notes),
           appointment_date = COALESCE(?, appointment_date), time_slot = COALESCE(?, time_slot)
       WHERE id = ?`,
      [nextMechanic, nextStatus, admin_notes ?? null, appointment_date ?? null, time_slot ?? null, id]
    );

    if (nextStatus === 'Completed') {
      await conn.execute('UPDATE vehicles SET last_service_date = CURDATE() WHERE id = ?', [booking.vehicle_id]);
      const [existingInv] = await conn.execute('SELECT id FROM invoices WHERE booking_id = ?', [id]);
      if (!existingInv.length) {
        const [rec] = await conn.execute('SELECT * FROM service_records WHERE booking_id = ?', [id]);
        const labour = rec.length ? Number(rec[0].labour_charges) : 0;
        const parts = rec.length ? Number(rec[0].parts_total) : 0;
        const serviceCharges = Number(booking.base_price);
        const totals = calculateInvoiceTotals({ serviceCharges, labourCharges: labour, partsCharges: parts });
        await conn.execute(
          `INSERT INTO invoices (invoice_number, booking_id, customer_id, service_charges, labour_charges, parts_charges, tax_rate, tax_amount, total_amount, payment_status, due_date)
           VALUES (?, ?, ?, ?, ?, ?, 8.50, ?, ?, 'UNPAID', DATE_ADD(CURDATE(), INTERVAL 14 DAY))`,
          [generateInvoiceNumber(), id, booking.customer_id, serviceCharges, labour, parts, totals.taxAmount, totals.totalAmount]
        );
      }
    }
  });

  const [updated] = await query('SELECT * FROM bookings WHERE id = ?', [id]);
  res.json({ success: true, message: 'Booking updated.', data: updated });
});

module.exports = {
  getAvailableSlots,
  listBookings,
  getBookingById,
  createBooking,
  updateBooking
};
