const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { ApiError, asyncHandler } = require('./errorHandler');
const { getJwtSecret } = require('../utils/helpers');

const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required. Please sign in.');
  }

  const token = authHeader.split(' ')[1];
  const decoded = jwt.verify(token, getJwtSecret());

  const users = await query(
    `SELECT u.id, u.name, u.email, u.role, u.phone, u.avatar_url, u.is_active,
            c.id AS customer_id, m.id AS mechanic_id
     FROM users u
     LEFT JOIN customers c ON c.user_id = u.id
     LEFT JOIN mechanics m ON m.user_id = u.id
     WHERE u.id = ? LIMIT 1`,
    [decoded.id]
  );

  if (!users.length) {
    throw new ApiError(401, 'User account no longer exists.');
  }

  const user = users[0];
  if (!user.is_active) {
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  req.user = user;
  next();
});

const authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action.'));
  }
  return next();
};

module.exports = { protect, authorize };
