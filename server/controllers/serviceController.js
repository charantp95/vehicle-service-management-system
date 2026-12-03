const { query } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const listServices = asyncHandler(async (req, res) => {
  const includeInactive = req.query.all === 'true';
  const sql = includeInactive
    ? 'SELECT * FROM service_categories ORDER BY id ASC'
    : 'SELECT * FROM service_categories WHERE is_active = 1 ORDER BY id ASC';
  const rows = await query(sql);
  res.json({ success: true, data: rows });
});

const createService = asyncHandler(async (req, res) => {
  const { name, description, base_price, estimated_duration_mins, icon_name, is_active } = req.body;
  if (!name || !description || base_price === undefined) {
    throw new ApiError(400, 'Service name, description, and base price are required.');
  }
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const result = await query(
    `INSERT INTO service_categories (name, slug, description, base_price, estimated_duration_mins, icon_name, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      name.trim(),
      slug,
      description.trim(),
      Number(base_price),
      Number(estimated_duration_mins) || 90,
      icon_name || 'Wrench',
      is_active !== undefined ? (is_active ? 1 : 0) : 1
    ]
  );

  const [created] = await query('SELECT * FROM service_categories WHERE id = ?', [result.insertId]);
  res.status(201).json({ success: true, message: 'Service category created.', data: created });
});

const updateService = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const rows = await query('SELECT * FROM service_categories WHERE id = ?', [id]);
  if (!rows.length) throw new ApiError(404, 'Service category not found.');
  const existing = rows[0];

  const { name, description, base_price, estimated_duration_mins, icon_name, is_active } = req.body;
  const nextName = name ? name.trim() : existing.name;
  const nextSlug = nextName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  await query(
    `UPDATE service_categories
     SET name = ?, slug = ?, description = ?, base_price = ?, estimated_duration_mins = ?, icon_name = ?, is_active = ?
     WHERE id = ?`,
    [
      nextName,
      nextSlug,
      description !== undefined ? description.trim() : existing.description,
      base_price !== undefined ? Number(base_price) : existing.base_price,
      estimated_duration_mins !== undefined ? Number(estimated_duration_mins) : existing.estimated_duration_mins,
      icon_name || existing.icon_name,
      is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
      id
    ]
  );

  const [updated] = await query('SELECT * FROM service_categories WHERE id = ?', [id]);
  res.json({ success: true, message: 'Service category updated.', data: updated });
});

const deleteService = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const linked = await query('SELECT COUNT(*) AS cnt FROM bookings WHERE service_category_id = ?', [id]);
  if (linked[0].cnt > 0) {
    await query('UPDATE service_categories SET is_active = 0 WHERE id = ?', [id]);
    return res.json({ success: true, message: 'Service category archived because it has historical bookings.' });
  }
  await query('DELETE FROM service_categories WHERE id = ?', [id]);
  res.json({ success: true, message: 'Service category deleted.' });
});

module.exports = { listServices, createService, updateService, deleteService };
