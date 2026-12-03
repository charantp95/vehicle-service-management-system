const bcrypt = require('bcryptjs');
const { query, withTransaction } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const listCustomers = asyncHandler(async (req, res) => {
  const { search = '' } = req.query;
  let sql = `
    SELECT c.*, u.name, u.email, u.phone, u.is_active, u.created_at AS joined_at,
           (SELECT COUNT(*) FROM vehicles v WHERE v.customer_id = c.id) AS vehicle_count,
           (SELECT COUNT(*) FROM bookings b WHERE b.customer_id = c.id) AS booking_count,
           (SELECT COALESCE(SUM(i.total_amount), 0) FROM invoices i WHERE i.customer_id = c.id AND i.payment_status = 'PAID') AS total_spent
    FROM customers c
    JOIN users u ON u.id = c.user_id
    WHERE 1=1
  `;
  const params = [];
  if (search) {
    sql += ' AND (u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ? OR c.city LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }
  sql += ' ORDER BY c.created_at DESC';
  const rows = await query(sql, params);
  res.json({ success: true, data: rows });
});

const getCustomerById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (req.user.role === 'CUSTOMER' && Number(id) !== req.user.customer_id) {
    throw new ApiError(403, 'Access denied.');
  }
  const rows = await query(
    `SELECT c.*, u.name, u.email, u.phone, u.is_active
     FROM customers c JOIN users u ON u.id = c.user_id WHERE c.id = ?`,
    [id]
  );
  if (!rows.length) throw new ApiError(404, 'Customer not found.');
  res.json({ success: true, data: rows[0] });
});

const createCustomer = asyncHandler(async (req, res) => {
  const { name, email, password, phone, address, city, state, postal_code, emergency_contact } = req.body;
  if (!name || !email) throw new ApiError(400, 'Name and email are required.');

  const normalizedEmail = email.trim().toLowerCase();
  const exists = await query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
  if (exists.length) throw new ApiError(409, 'Email is already registered.');

  const hash = await bcrypt.hash(password || 'Password@123', 10);

  const customerId = await withTransaction(async (conn) => {
    const [uRes] = await conn.execute(
      `INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, 'CUSTOMER', ?)`,
      [name.trim(), normalizedEmail, hash, phone || null]
    );
    const [cRes] = await conn.execute(
      `INSERT INTO customers (user_id, address, city, state, postal_code, emergency_contact) VALUES (?, ?, ?, ?, ?, ?)`,
      [uRes.insertId, address || null, city || null, state || null, postal_code || null, emergency_contact || null]
    );
    return cRes.insertId;
  });

  const [created] = await query(
    `SELECT c.*, u.name, u.email, u.phone, u.is_active FROM customers c JOIN users u ON u.id = c.user_id WHERE c.id = ?`,
    [customerId]
  );
  res.status(201).json({ success: true, message: 'Customer created.', data: created });
});

const updateCustomer = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const rows = await query('SELECT * FROM customers WHERE id = ?', [id]);
  if (!rows.length) throw new ApiError(404, 'Customer not found.');

  const { name, phone, address, city, state, postal_code, emergency_contact, is_active } = req.body;
  await withTransaction(async (conn) => {
    await conn.execute(
      `UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone), is_active = COALESCE(?, is_active) WHERE id = ?`,
      [name || null, phone ?? null, is_active !== undefined ? (is_active ? 1 : 0) : null, rows[0].user_id]
    );
    await conn.execute(
      `UPDATE customers SET address = COALESCE(?, address), city = COALESCE(?, city), state = COALESCE(?, state), postal_code = COALESCE(?, postal_code), emergency_contact = COALESCE(?, emergency_contact) WHERE id = ?`,
      [address ?? null, city ?? null, state ?? null, postal_code ?? null, emergency_contact ?? null, id]
    );
  });

  const [updated] = await query(
    `SELECT c.*, u.name, u.email, u.phone, u.is_active FROM customers c JOIN users u ON u.id = c.user_id WHERE c.id = ?`,
    [id]
  );
  res.json({ success: true, message: 'Customer updated.', data: updated });
});

const deleteCustomer = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const rows = await query('SELECT user_id FROM customers WHERE id = ?', [id]);
  if (!rows.length) throw new ApiError(404, 'Customer not found.');
  await query('DELETE FROM users WHERE id = ?', [rows[0].user_id]);
  res.json({ success: true, message: 'Customer deleted.' });
});

const getCustomerDashboard = asyncHandler(async (req, res) => {
  const customerId = req.user.customer_id;
  if (!customerId) throw new ApiError(400, 'Customer profile not found.');

  const [vehicleCount] = await query('SELECT COUNT(*) AS count FROM vehicles WHERE customer_id = ?', [customerId]);
  const [bookingStats] = await query(
    `SELECT
       COUNT(*) AS total_bookings,
       SUM(CASE WHEN status NOT IN ('Completed', 'Cancelled') THEN 1 ELSE 0 END) AS active_bookings,
       SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_bookings
     FROM bookings WHERE customer_id = ?`,
    [customerId]
  );
  const [billingStats] = await query(
    `SELECT
       COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN total_amount ELSE 0 END), 0) AS total_spent,
       COALESCE(SUM(CASE WHEN payment_status IN ('UNPAID', 'PARTIAL') THEN total_amount ELSE 0 END), 0) AS pending_due,
       SUM(CASE WHEN payment_status IN ('UNPAID', 'PARTIAL') THEN 1 ELSE 0 END) AS unpaid_invoices
     FROM invoices WHERE customer_id = ?`,
    [customerId]
  );

  const activeBookings = await query(
    `SELECT b.*, v.make, v.model, v.year, v.license_plate, sc.name AS service_name, sc.base_price,
            mu.name AS mechanic_name
     FROM bookings b
     JOIN vehicles v ON v.id = b.vehicle_id
     JOIN service_categories sc ON sc.id = b.service_category_id
     LEFT JOIN mechanics m ON m.id = b.mechanic_id
     LEFT JOIN users mu ON mu.id = m.user_id
     WHERE b.customer_id = ?
     ORDER BY b.created_at DESC LIMIT 5`,
    [customerId]
  );

  const vehicles = await query('SELECT * FROM vehicles WHERE customer_id = ? ORDER BY created_at DESC', [customerId]);

  res.json({
    success: true,
    data: {
      stats: {
        vehicles: vehicleCount.count,
        total_bookings: bookingStats.total_bookings || 0,
        active_bookings: bookingStats.active_bookings || 0,
        completed_bookings: bookingStats.completed_bookings || 0,
        total_spent: Number(billingStats.total_spent || 0),
        pending_due: Number(billingStats.pending_due || 0),
        unpaid_invoices: billingStats.unpaid_invoices || 0
      },
      activeBookings,
      vehicles
    }
  });
});

module.exports = {
  listCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerDashboard
};
