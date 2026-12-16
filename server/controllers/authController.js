const bcrypt = require('bcryptjs');
const { query, withTransaction } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { signToken } = require('../utils/helpers');

const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, address, city, state, postal_code } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required.');
  }
  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
  if (existing.length) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const created = await withTransaction(async (conn) => {
    const [userResult] = await conn.execute(
      `INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, 'CUSTOMER', ?)`,
      [name.trim(), normalizedEmail, passwordHash, phone || null]
    );
    const userId = userResult.insertId;

    const [custResult] = await conn.execute(
      `INSERT INTO customers (user_id, address, city, state, postal_code) VALUES (?, ?, ?, ?, ?)`,
      [userId, address || null, city || null, state || null, postal_code || null]
    );

    return {
      id: userId,
      name: name.trim(),
      email: normalizedEmail,
      role: 'CUSTOMER',
      phone: phone || null,
      customer_id: custResult.insertId,
      mechanic_id: null
    };
  });

  const token = signToken(created);
  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    data: { token, user: created }
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required.');
  }

  const rows = await query(
    `SELECT u.id, u.name, u.email, u.password_hash, u.role, u.phone, u.avatar_url, u.is_active,
            c.id AS customer_id, m.id AS mechanic_id
     FROM users u
     LEFT JOIN customers c ON c.user_id = u.id
     LEFT JOIN mechanics m ON m.user_id = u.id
     WHERE u.email = ? LIMIT 1`,
    [email.trim().toLowerCase()]
  );

  if (!rows.length) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const user = rows[0];
  if (!user.is_active) {
    throw new ApiError(403, 'Account is deactivated. Contact support.');
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  delete user.password_hash;
  const token = signToken(user);

  res.json({
    success: true,
    message: 'Signed in successfully.',
    data: { token, user }
  });
});

const getMe = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const [user] = await query(
    `SELECT u.id, u.name, u.email, u.role, u.phone, u.avatar_url, u.created_at,
            c.id AS customer_id, c.address, c.city, c.state, c.postal_code, c.emergency_contact, c.loyalty_points,
            m.id AS mechanic_id, m.specialization, m.experience_years, m.certification, m.hourly_rate, m.availability_status, m.bio, m.upi_id, m.upi_address, m.upi_qr_image
     FROM users u
     LEFT JOIN customers c ON c.user_id = u.id
     LEFT JOIN mechanics m ON m.user_id = u.id
     WHERE u.id = ? LIMIT 1`,
    [userId]
  );

  res.json({ success: true, data: user });
});

const updateProfile = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { name, phone, address, city, state, postal_code, emergency_contact, specialization, bio, availability_status, upi_id, upi_address, upi_qr_image } = req.body;

  await withTransaction(async (conn) => {
    if (name !== undefined || phone !== undefined) {
      await conn.execute(
        `UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone) WHERE id = ?`,
        [name || null, phone ?? null, userId]
      );
    }

    if (req.user.role === 'CUSTOMER') {
      await conn.execute(
        `UPDATE customers
         SET address = COALESCE(?, address),
             city = COALESCE(?, city),
             state = COALESCE(?, state),
             postal_code = COALESCE(?, postal_code),
             emergency_contact = COALESCE(?, emergency_contact)
         WHERE user_id = ?`,
        [address ?? null, city ?? null, state ?? null, postal_code ?? null, emergency_contact ?? null, userId]
      );
    }

    if (req.user.role === 'MECHANIC') {
      await conn.execute(
        `UPDATE mechanics
         SET specialization = COALESCE(?, specialization),
             bio = COALESCE(?, bio),
             availability_status = COALESCE(?, availability_status),
             upi_id = COALESCE(?, upi_id),
             upi_address = COALESCE(?, upi_address),
             upi_qr_image = COALESCE(?, upi_qr_image)
         WHERE user_id = ?`,
        [
          specialization ?? null,
          bio ?? null,
          availability_status ?? null,
          upi_id !== undefined ? (upi_id || null) : null,
          upi_address !== undefined ? (upi_address || null) : null,
          upi_qr_image !== undefined ? (upi_qr_image || null) : null,
          userId
        ]
      );
    }
  });

  const [updated] = await query(
    `SELECT u.id, u.name, u.email, u.role, u.phone,
            c.id AS customer_id, c.address, c.city, c.state, c.postal_code, c.emergency_contact, c.loyalty_points,
            m.id AS mechanic_id, m.specialization, m.experience_years, m.certification, m.hourly_rate, m.availability_status, m.bio, m.upi_id, m.upi_address, m.upi_qr_image
     FROM users u
     LEFT JOIN customers c ON c.user_id = u.id
     LEFT JOIN mechanics m ON m.user_id = u.id
     WHERE u.id = ? LIMIT 1`,
    [userId]
  );

  res.json({ success: true, message: 'Profile updated.', data: updated });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || newPassword.length < 6) {
    throw new ApiError(400, 'Provide current password and a new password (min 6 chars).');
  }

  const rows = await query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!valid) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  const hash = await bcrypt.hash(newPassword, 10);
  await query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);

  res.json({ success: true, message: 'Password updated successfully.' });
});

module.exports = { register, login, getMe, updateProfile, changePassword };
