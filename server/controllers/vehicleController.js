const { query } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const listVehicles = asyncHandler(async (req, res) => {
  const { search = '', customer_id } = req.query;
  let sql = `
    SELECT v.*, u.name AS owner_name, u.email AS owner_email, u.phone AS owner_phone,
           (SELECT COUNT(*) FROM bookings b WHERE b.vehicle_id = v.id) AS total_services
    FROM vehicles v
    JOIN customers c ON c.id = v.customer_id
    JOIN users u ON u.id = c.user_id
    WHERE 1=1
  `;
  const params = [];

  if (req.user.role === 'CUSTOMER') {
    sql += ' AND v.customer_id = ?';
    params.push(req.user.customer_id);
  } else if (customer_id) {
    sql += ' AND v.customer_id = ?';
    params.push(Number(customer_id));
  }

  if (search) {
    sql += ' AND (v.make LIKE ? OR v.model LIKE ? OR v.license_plate LIKE ? OR u.name LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }

  sql += ' ORDER BY v.created_at DESC';
  const rows = await query(sql, params);
  res.json({ success: true, data: rows });
});

const createVehicle = asyncHandler(async (req, res) => {
  const { customer_id, make, model, year, license_plate, vin, color, fuel_type, transmission, mileage } = req.body;

  const targetCustomerId = req.user.role === 'CUSTOMER' ? req.user.customer_id : Number(customer_id);
  if (!targetCustomerId || !make || !model || !year || !license_plate) {
    throw new ApiError(400, 'Customer, make, model, year, and license plate are required.');
  }

  const [result] = [
    await query(
      `INSERT INTO vehicles (customer_id, make, model, year, license_plate, vin, color, fuel_type, transmission, mileage)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        targetCustomerId,
        make.trim(),
        model.trim(),
        Number(year),
        license_plate.trim().toUpperCase(),
        vin ? vin.trim().toUpperCase() : null,
        color || null,
        fuel_type || 'PETROL',
        transmission || 'AUTOMATIC',
        Number(mileage) || 0
      ]
    )
  ];

  const [vehicle] = await query('SELECT * FROM vehicles WHERE id = ?', [result.insertId]);
  res.status(201).json({ success: true, message: 'Vehicle added.', data: vehicle });
});

const updateVehicle = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const rows = await query('SELECT * FROM vehicles WHERE id = ?', [id]);
  if (!rows.length) {
    throw new ApiError(404, 'Vehicle not found.');
  }
  const existing = rows[0];

  if (req.user.role === 'CUSTOMER' && existing.customer_id !== req.user.customer_id) {
    throw new ApiError(403, 'You can only update your own vehicles.');
  }

  const { make, model, year, license_plate, vin, color, fuel_type, transmission, mileage } = req.body;
  await query(
    `UPDATE vehicles
     SET make = ?, model = ?, year = ?, license_plate = ?, vin = ?, color = ?, fuel_type = ?, transmission = ?, mileage = ?
     WHERE id = ?`,
    [
      make || existing.make,
      model || existing.model,
      year ? Number(year) : existing.year,
      license_plate ? license_plate.trim().toUpperCase() : existing.license_plate,
      vin !== undefined ? (vin ? vin.trim().toUpperCase() : null) : existing.vin,
      color !== undefined ? color : existing.color,
      fuel_type || existing.fuel_type,
      transmission || existing.transmission,
      mileage !== undefined ? Number(mileage) : existing.mileage,
      id
    ]
  );

  const [updated] = await query('SELECT * FROM vehicles WHERE id = ?', [id]);
  res.json({ success: true, message: 'Vehicle updated.', data: updated });
});

const deleteVehicle = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const rows = await query('SELECT * FROM vehicles WHERE id = ?', [id]);
  if (!rows.length) {
    throw new ApiError(404, 'Vehicle not found.');
  }
  if (req.user.role === 'CUSTOMER' && rows[0].customer_id !== req.user.customer_id) {
    throw new ApiError(403, 'You can only remove your own vehicles.');
  }

  await query('DELETE FROM vehicles WHERE id = ?', [id]);
  res.json({ success: true, message: 'Vehicle removed.' });
});

module.exports = { listVehicles, createVehicle, updateVehicle, deleteVehicle };
