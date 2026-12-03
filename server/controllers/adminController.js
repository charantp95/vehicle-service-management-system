const bcrypt = require('bcryptjs');
const { query, withTransaction } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const getDashboardAnalytics = asyncHandler(async (_req, res) => {
  const [counts] = await query(`
    SELECT
      (SELECT COUNT(*) FROM customers) AS total_customers,
      (SELECT COUNT(*) FROM vehicles) AS total_vehicles,
      (SELECT COUNT(*) FROM mechanics) AS total_mechanics,
      (SELECT COUNT(*) FROM bookings) AS total_bookings,
      (SELECT COUNT(*) FROM bookings WHERE status IN ('Pending', 'Confirmed', 'Inspection', 'In Progress', 'Quality Check')) AS pending_services,
      (SELECT COUNT(*) FROM bookings WHERE status = 'Completed') AS completed_services,
      (SELECT COALESCE(SUM(total_amount), 0) FROM invoices WHERE payment_status = 'PAID') AS total_revenue,
      (SELECT COALESCE(SUM(total_amount), 0) FROM invoices WHERE payment_status = 'PAID' AND MONTH(issued_at) = MONTH(CURDATE()) AND YEAR(issued_at) = YEAR(CURDATE())) AS monthly_revenue,
      (SELECT COALESCE(SUM(total_amount), 0) FROM invoices WHERE payment_status IN ('UNPAID', 'PARTIAL')) AS unpaid_amount
  `);

  const monthlyRevenueSeries = await query(`
    SELECT
      DATE_FORMAT(issued_at, '%b %Y') AS month_label,
      DATE_FORMAT(issued_at, '%Y-%m') AS month_key,
      COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN total_amount ELSE 0 END), 0) AS revenue,
      COUNT(*) AS invoice_count
    FROM invoices
    GROUP BY month_key, month_label
    ORDER BY month_key ASC
    LIMIT 12
  `);

  const statusBreakdown = await query(`
    SELECT status, COUNT(*) AS count
    FROM bookings
    GROUP BY status
    ORDER BY count DESC
  `);

  const categoryBreakdown = await query(`
    SELECT sc.name, COUNT(b.id) AS bookings_count, COALESCE(SUM(i.total_amount), 0) AS revenue
    FROM service_categories sc
    LEFT JOIN bookings b ON b.service_category_id = sc.id
    LEFT JOIN invoices i ON i.booking_id = b.id AND i.payment_status = 'PAID'
    GROUP BY sc.id, sc.name
    ORDER BY bookings_count DESC
  `);

  const recentBookings = await query(`
    SELECT b.id, b.booking_ref, b.appointment_date, b.time_slot, b.status, b.priority, b.estimated_cost,
           cu.name AS customer_name, v.make, v.model, v.license_plate, sc.name AS service_name,
           mu.name AS mechanic_name
    FROM bookings b
    JOIN customers c ON c.id = b.customer_id
    JOIN users cu ON cu.id = c.user_id
    JOIN vehicles v ON v.id = b.vehicle_id
    JOIN service_categories sc ON sc.id = b.service_category_id
    LEFT JOIN mechanics m ON m.id = b.mechanic_id
    LEFT JOIN users mu ON mu.id = m.user_id
    ORDER BY b.created_at DESC
    LIMIT 6
  `);

  const recentCustomers = await query(`
    SELECT c.id, u.name, u.email, u.phone, c.city, c.loyalty_points, u.created_at,
           (SELECT COUNT(*) FROM vehicles v WHERE v.customer_id = c.id) AS vehicle_count
    FROM customers c
    JOIN users u ON u.id = c.user_id
    ORDER BY u.created_at DESC
    LIMIT 5
  `);

  const mechanicPerformance = await query(`
    SELECT m.id, u.name, m.specialization, m.availability_status,
           COUNT(b.id) AS assigned_count,
           SUM(CASE WHEN b.status = 'Completed' THEN 1 ELSE 0 END) AS completed_count,
           ROUND(COALESCE(AVG(r.rating), 5.0), 1) AS avg_rating
    FROM mechanics m
    JOIN users u ON u.id = m.user_id
    LEFT JOIN bookings b ON b.mechanic_id = m.id
    LEFT JOIN reviews r ON r.mechanic_id = m.id
    GROUP BY m.id, u.name, m.specialization, m.availability_status
    ORDER BY completed_count DESC
  `);

  res.json({
    success: true,
    data: {
      kpis: counts,
      monthlyRevenueSeries,
      statusBreakdown,
      categoryBreakdown,
      recentBookings,
      recentCustomers,
      mechanicPerformance
    }
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const { role, search = '' } = req.query;
  let sql = `
    SELECT u.id, u.name, u.email, u.role, u.phone, u.is_active, u.created_at,
           c.id AS customer_id, m.id AS mechanic_id
    FROM users u
    LEFT JOIN customers c ON c.user_id = u.id
    LEFT JOIN mechanics m ON m.user_id = u.id
    WHERE 1=1
  `;
  const params = [];
  if (role && role !== 'ALL') {
    sql += ' AND u.role = ?';
    params.push(role);
  }
  if (search) {
    sql += ' AND (u.name LIKE ? OR u.email LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like);
  }
  sql += ' ORDER BY u.created_at DESC';
  const rows = await query(sql, params);
  res.json({ success: true, data: rows });
});

const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, specialization } = req.body;
  if (!name || !email || !role) throw new ApiError(400, 'Name, email, and role are required.');

  const normalizedEmail = email.trim().toLowerCase();
  const exists = await query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
  if (exists.length) throw new ApiError(409, 'Email is already registered.');

  const hash = await bcrypt.hash(password || 'Password@123', 10);

  const userId = await withTransaction(async (conn) => {
    const [uRes] = await conn.execute(
      `INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)`,
      [name.trim(), normalizedEmail, hash, role, phone || null]
    );
    const id = uRes.insertId;
    if (role === 'CUSTOMER') {
      await conn.execute('INSERT INTO customers (user_id) VALUES (?)', [id]);
    } else if (role === 'MECHANIC') {
      await conn.execute(
        'INSERT INTO mechanics (user_id, specialization) VALUES (?, ?)',
        [id, specialization || 'General Diagnostics & Maintenance']
      );
    }
    return id;
  });

  const [created] = await query('SELECT id, name, email, role, phone, is_active, created_at FROM users WHERE id = ?', [userId]);
  res.status(201).json({ success: true, message: 'User created.', data: created });
});

const toggleUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (Number(id) === req.user.id) {
    throw new ApiError(400, 'You cannot deactivate your own active admin session.');
  }
  const rows = await query('SELECT id, is_active FROM users WHERE id = ?', [id]);
  if (!rows.length) throw new ApiError(404, 'User not found.');
  const nextActive = rows[0].is_active ? 0 : 1;
  await query('UPDATE users SET is_active = ? WHERE id = ?', [nextActive, id]);
  res.json({ success: true, message: `User ${nextActive ? 'activated' : 'deactivated'}.`, data: { is_active: nextActive } });
});

const getNotifications = asyncHandler(async (req, res) => {
  const items = [];
  if (req.user.role === 'ADMIN') {
    const pending = await query(
      `SELECT b.id, b.booking_ref, b.status, b.created_at, cu.name AS customer_name, sc.name AS service_name
       FROM bookings b
       JOIN customers c ON c.id = b.customer_id
       JOIN users cu ON cu.id = c.user_id
       JOIN service_categories sc ON sc.id = b.service_category_id
       WHERE b.status = 'Pending'
       ORDER BY b.created_at DESC LIMIT 5`
    );
    for (const p of pending) {
      items.push({
        id: `bk-${p.id}`,
        title: `New Booking ${p.booking_ref}`,
        message: `${p.customer_name} requested ${p.service_name}`,
        time: p.created_at,
        type: 'booking'
      });
    }
    const lowStock = await query('SELECT id, name, stock_quantity FROM spare_parts WHERE stock_quantity <= reorder_level LIMIT 3');
    for (const lp of lowStock) {
      items.push({
        id: `part-${lp.id}`,
        title: 'Low Inventory Alert',
        message: `${lp.name} has ${lp.stock_quantity} units left`,
        time: new Date(),
        type: 'warning'
      });
    }
  } else if (req.user.role === 'CUSTOMER') {
    const updates = await query(
      `SELECT b.id, b.booking_ref, b.status, b.updated_at, sc.name AS service_name
       FROM bookings b
       JOIN service_categories sc ON sc.id = b.service_category_id
       WHERE b.customer_id = ?
       ORDER BY b.updated_at DESC LIMIT 5`,
      [req.user.customer_id]
    );
    for (const u of updates) {
      items.push({
        id: `cust-bk-${u.id}`,
        title: `Service ${u.booking_ref}: ${u.status}`,
        message: u.service_name,
        time: u.updated_at,
        type: 'status'
      });
    }
  } else if (req.user.role === 'MECHANIC') {
    const jobs = await query(
      `SELECT b.id, b.booking_ref, b.status, b.appointment_date, v.make, v.model
       FROM bookings b
       JOIN vehicles v ON v.id = b.vehicle_id
       WHERE b.mechanic_id = ? AND b.status != 'Completed' AND b.status != 'Cancelled'
       ORDER BY b.appointment_date ASC LIMIT 5`,
      [req.user.mechanic_id]
    );
    for (const j of jobs) {
      items.push({
        id: `mech-bk-${j.id}`,
        title: `Assigned ${j.booking_ref} (${j.status})`,
        message: `${j.make} ${j.model} scheduled for ${String(j.appointment_date).slice(0, 10)}`,
        time: j.appointment_date,
        type: 'job'
      });
    }
  }

  res.json({ success: true, data: items });
});

module.exports = {
  getDashboardAnalytics,
  listUsers,
  createUser,
  toggleUserStatus,
  getNotifications
};
