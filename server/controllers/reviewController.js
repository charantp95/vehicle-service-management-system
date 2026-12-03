const { query } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const listPublicReviews = asyncHandler(async (_req, res) => {
  const rows = await query(
    `SELECT r.id, r.rating, r.title, r.comment, r.created_at,
            cu.name AS customer_name,
            v.make, v.model, v.year,
            sc.name AS service_name,
            mu.name AS mechanic_name
     FROM reviews r
     JOIN bookings b ON b.id = r.booking_id
     JOIN vehicles v ON v.id = b.vehicle_id
     JOIN service_categories sc ON sc.id = b.service_category_id
     JOIN customers c ON c.id = r.customer_id
     JOIN users cu ON cu.id = c.user_id
     LEFT JOIN mechanics m ON m.id = r.mechanic_id
     LEFT JOIN users mu ON mu.id = m.user_id
     WHERE r.is_featured = 1
     ORDER BY r.created_at DESC
     LIMIT 6`
  );
  res.json({ success: true, data: rows });
});

const listReviews = asyncHandler(async (req, res) => {
  let sql = `
    SELECT r.*, b.booking_ref, v.make, v.model, v.year, sc.name AS service_name,
           cu.name AS customer_name, mu.name AS mechanic_name
    FROM reviews r
    JOIN bookings b ON b.id = r.booking_id
    JOIN vehicles v ON v.id = b.vehicle_id
    JOIN service_categories sc ON sc.id = b.service_category_id
    JOIN customers c ON c.id = r.customer_id
    JOIN users cu ON cu.id = c.user_id
    LEFT JOIN mechanics m ON m.id = r.mechanic_id
    LEFT JOIN users mu ON mu.id = m.user_id
    WHERE 1=1
  `;
  const params = [];
  if (req.user.role === 'CUSTOMER') {
    sql += ' AND r.customer_id = ?';
    params.push(req.user.customer_id);
  } else if (req.user.role === 'MECHANIC') {
    sql += ' AND r.mechanic_id = ?';
    params.push(req.user.mechanic_id);
  }
  sql += ' ORDER BY r.created_at DESC';
  const rows = await query(sql, params);
  res.json({ success: true, data: rows });
});

const createReview = asyncHandler(async (req, res) => {
  const { booking_id, rating, title, comment } = req.body;
  if (!booking_id || !rating || !comment) {
    throw new ApiError(400, 'Booking, rating (1-5), and comment are required.');
  }

  const bookingRows = await query('SELECT * FROM bookings WHERE id = ?', [booking_id]);
  if (!bookingRows.length) throw new ApiError(404, 'Booking not found.');
  const booking = bookingRows[0];

  if (req.user.role === 'CUSTOMER' && booking.customer_id !== req.user.customer_id) {
    throw new ApiError(403, 'You can only review your own service bookings.');
  }
  if (booking.status !== 'Completed') {
    throw new ApiError(400, 'Reviews can only be submitted after the service is completed.');
  }

  const existing = await query('SELECT id FROM reviews WHERE booking_id = ?', [booking_id]);
  if (existing.length) throw new ApiError(409, 'You have already submitted a review for this booking.');

  const result = await query(
    `INSERT INTO reviews (booking_id, customer_id, mechanic_id, rating, title, comment)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [booking_id, booking.customer_id, booking.mechanic_id, Number(rating), title || null, comment.trim()]
  );

  const [created] = await query('SELECT * FROM reviews WHERE id = ?', [result.insertId]);
  res.status(201).json({ success: true, message: 'Thank you for your review.', data: created });
});

module.exports = { listPublicReviews, listReviews, createReview };
