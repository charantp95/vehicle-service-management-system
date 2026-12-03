const { query } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const listParts = asyncHandler(async (req, res) => {
  const { search = '' } = req.query;
  let sql = 'SELECT * FROM spare_parts WHERE 1=1';
  const params = [];
  if (search) {
    sql += ' AND (name LIKE ? OR part_number LIKE ? OR category LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  sql += ' ORDER BY category ASC, name ASC';
  const rows = await query(sql, params);
  res.json({ success: true, data: rows });
});

const createPart = asyncHandler(async (req, res) => {
  const { part_number, name, category, unit_price, stock_quantity, reorder_level, supplier } = req.body;
  if (!part_number || !name || unit_price === undefined) {
    throw new ApiError(400, 'Part number, name, and unit price are required.');
  }

  const result = await query(
    `INSERT INTO spare_parts (part_number, name, category, unit_price, stock_quantity, reorder_level, supplier)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      part_number.trim().toUpperCase(),
      name.trim(),
      category || 'General',
      Number(unit_price),
      Number(stock_quantity) || 0,
      Number(reorder_level) || 5,
      supplier || null
    ]
  );

  const [created] = await query('SELECT * FROM spare_parts WHERE id = ?', [result.insertId]);
  res.status(201).json({ success: true, message: 'Spare part added.', data: created });
});

const updatePart = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const rows = await query('SELECT * FROM spare_parts WHERE id = ?', [id]);
  if (!rows.length) throw new ApiError(404, 'Spare part not found.');
  const existing = rows[0];

  const { part_number, name, category, unit_price, stock_quantity, reorder_level, supplier } = req.body;
  await query(
    `UPDATE spare_parts
     SET part_number = ?, name = ?, category = ?, unit_price = ?, stock_quantity = ?, reorder_level = ?, supplier = ?
     WHERE id = ?`,
    [
      part_number ? part_number.trim().toUpperCase() : existing.part_number,
      name ? name.trim() : existing.name,
      category || existing.category,
      unit_price !== undefined ? Number(unit_price) : existing.unit_price,
      stock_quantity !== undefined ? Number(stock_quantity) : existing.stock_quantity,
      reorder_level !== undefined ? Number(reorder_level) : existing.reorder_level,
      supplier !== undefined ? supplier : existing.supplier,
      id
    ]
  );

  const [updated] = await query('SELECT * FROM spare_parts WHERE id = ?', [id]);
  res.json({ success: true, message: 'Spare part updated.', data: updated });
});

const deletePart = asyncHandler(async (req, res) => {
  const { id } = req.params;
  await query('DELETE FROM spare_parts WHERE id = ?', [id]);
  res.json({ success: true, message: 'Spare part deleted.' });
});

module.exports = { listParts, createPart, updatePart, deletePart };
