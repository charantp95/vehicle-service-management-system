const { query } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { generateInvoiceNumber, calculateInvoiceTotals } = require('../utils/helpers');

const listInvoices = asyncHandler(async (req, res) => {
  const { status, search = '' } = req.query;
  let sql = `
    SELECT i.*,
           b.booking_ref, b.appointment_date, b.status AS booking_status,
           v.make, v.model, v.year, v.license_plate,
           sc.name AS service_name,
           cu.name AS customer_name, cu.email AS customer_email, cu.phone AS customer_phone
    FROM invoices i
    JOIN bookings b ON b.id = i.booking_id
    JOIN vehicles v ON v.id = b.vehicle_id
    JOIN service_categories sc ON sc.id = b.service_category_id
    JOIN customers c ON c.id = i.customer_id
    JOIN users cu ON cu.id = c.user_id
    WHERE 1=1
  `;
  const params = [];

  if (req.user.role === 'CUSTOMER') {
    sql += ' AND i.customer_id = ?';
    params.push(req.user.customer_id);
  }
  if (status && status !== 'ALL') {
    sql += ' AND i.payment_status = ?';
    params.push(status);
  }
  if (search) {
    sql += ' AND (i.invoice_number LIKE ? OR b.booking_ref LIKE ? OR cu.name LIKE ? OR v.license_plate LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }

  sql += ' ORDER BY i.issued_at DESC';
  const rows = await query(sql, params);
  res.json({ success: true, data: rows });
});

const getInvoiceById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const rows = await query(
    `SELECT i.*,
            b.booking_ref, b.appointment_date, b.time_slot, b.problem_description,
            v.make, v.model, v.year, v.license_plate, v.vin, v.mileage,
            sc.name AS service_name,
            cu.name AS customer_name, cu.email AS customer_email, cu.phone AS customer_phone,
            c.address AS customer_address, c.city AS customer_city, c.state AS customer_state, c.postal_code AS customer_postal,
            mu.name AS mechanic_name,
            sr.id AS service_record_id, sr.inspection_notes, sr.repair_details, sr.labour_hours
     FROM invoices i
     JOIN bookings b ON b.id = i.booking_id
     JOIN vehicles v ON v.id = b.vehicle_id
     JOIN service_categories sc ON sc.id = b.service_category_id
     JOIN customers c ON c.id = i.customer_id
     JOIN users cu ON cu.id = c.user_id
     LEFT JOIN mechanics m ON m.id = b.mechanic_id
     LEFT JOIN users mu ON mu.id = m.user_id
     LEFT JOIN service_records sr ON sr.booking_id = b.id
     WHERE i.id = ?`,
    [id]
  );

  if (!rows.length) throw new ApiError(404, 'Invoice not found.');
  const invoice = rows[0];

  if (req.user.role === 'CUSTOMER' && invoice.customer_id !== req.user.customer_id) {
    throw new ApiError(403, 'Access denied.');
  }

  if (invoice.service_record_id) {
    invoice.parts_used = await query(
      `SELECT srp.*, sp.name AS part_name, sp.part_number
       FROM service_record_parts srp
       JOIN spare_parts sp ON sp.id = srp.spare_part_id
       WHERE srp.service_record_id = ?`,
      [invoice.service_record_id]
    );
  } else {
    invoice.parts_used = [];
  }

  invoice.payments = await query(
    'SELECT * FROM payments WHERE invoice_id = ? ORDER BY paid_at DESC',
    [id]
  );

  res.json({ success: true, data: invoice });
});

const createInvoice = asyncHandler(async (req, res) => {
  const { booking_id, service_charges, labour_charges, parts_charges, additional_charges, discount_amount, tax_rate, notes } = req.body;
  if (!booking_id) throw new ApiError(400, 'Booking ID is required.');

  const bookingRows = await query(
    `SELECT b.*, sc.base_price, sr.labour_charges AS rec_labour, sr.parts_total AS rec_parts
     FROM bookings b
     JOIN service_categories sc ON sc.id = b.service_category_id
     LEFT JOIN service_records sr ON sr.booking_id = b.id
     WHERE b.id = ?`,
    [booking_id]
  );
  if (!bookingRows.length) throw new ApiError(404, 'Booking not found.');
  const b = bookingRows[0];

  const existing = await query('SELECT id FROM invoices WHERE booking_id = ?', [booking_id]);
  if (existing.length) throw new ApiError(409, 'An invoice already exists for this booking.');

  const svc = service_charges !== undefined ? Number(service_charges) : Number(b.base_price);
  const lab = labour_charges !== undefined ? Number(labour_charges) : Number(b.rec_labour || 0);
  const prt = parts_charges !== undefined ? Number(parts_charges) : Number(b.rec_parts || 0);
  const add = Number(additional_charges || 0);
  const disc = Number(discount_amount || 0);
  const rate = tax_rate !== undefined ? Number(tax_rate) : 8.5;

  const totals = calculateInvoiceTotals({
    serviceCharges: svc,
    labourCharges: lab,
    partsCharges: prt,
    additionalCharges: add,
    discountAmount: disc,
    taxRate: rate
  });

  const invNum = generateInvoiceNumber();
  const result = await query(
    `INSERT INTO invoices (invoice_number, booking_id, customer_id, service_charges, labour_charges, parts_charges, additional_charges, discount_amount, tax_rate, tax_amount, total_amount, payment_status, notes, due_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'UNPAID', ?, DATE_ADD(CURDATE(), INTERVAL 14 DAY))`,
    [invNum, booking_id, b.customer_id, svc, lab, prt, add, disc, rate, totals.taxAmount, totals.totalAmount, notes || null]
  );

  const [created] = await query('SELECT * FROM invoices WHERE id = ?', [result.insertId]);
  res.status(201).json({ success: true, message: 'Invoice generated.', data: created });
});

const updateInvoice = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const rows = await query('SELECT * FROM invoices WHERE id = ?', [id]);
  if (!rows.length) throw new ApiError(404, 'Invoice not found.');
  const existing = rows[0];

  const svc = req.body.service_charges !== undefined ? Number(req.body.service_charges) : Number(existing.service_charges);
  const lab = req.body.labour_charges !== undefined ? Number(req.body.labour_charges) : Number(existing.labour_charges);
  const prt = req.body.parts_charges !== undefined ? Number(req.body.parts_charges) : Number(existing.parts_charges);
  const add = req.body.additional_charges !== undefined ? Number(req.body.additional_charges) : Number(existing.additional_charges);
  const disc = req.body.discount_amount !== undefined ? Number(req.body.discount_amount) : Number(existing.discount_amount);
  const rate = req.body.tax_rate !== undefined ? Number(req.body.tax_rate) : Number(existing.tax_rate);

  const totals = calculateInvoiceTotals({
    serviceCharges: svc,
    labourCharges: lab,
    partsCharges: prt,
    additionalCharges: add,
    discountAmount: disc,
    taxRate: rate
  });

  await query(
    `UPDATE invoices
     SET service_charges = ?, labour_charges = ?, parts_charges = ?, additional_charges = ?,
         discount_amount = ?, tax_rate = ?, tax_amount = ?, total_amount = ?,
         payment_status = COALESCE(?, payment_status), notes = COALESCE(?, notes)
     WHERE id = ?`,
    [
      svc,
      lab,
      prt,
      add,
      disc,
      rate,
      totals.taxAmount,
      totals.totalAmount,
      req.body.payment_status || null,
      req.body.notes ?? null,
      id
    ]
  );

  const [updated] = await query('SELECT * FROM invoices WHERE id = ?', [id]);
  res.json({ success: true, message: 'Invoice updated.', data: updated });
});

module.exports = { listInvoices, getInvoiceById, createInvoice, updateInvoice };
