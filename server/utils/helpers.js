const jwt = require('jsonwebtoken');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'apexdrive_default_jwt_secret_configure_in_env';
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, email: user.email },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function generateBookingRef() {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `APX-${datePart}-${rand}`;
}

function generateInvoiceNumber() {
  const year = new Date().getFullYear();
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `INV-${year}-${rand}`;
}

function generateTransactionRef() {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `TXN-${ts}-${rand}`;
}

function calculateInvoiceTotals({
  serviceCharges = 0,
  labourCharges = 0,
  partsCharges = 0,
  additionalCharges = 0,
  discountAmount = 0,
  taxRate = 8.5
}) {
  const subtotal =
    Number(serviceCharges) +
    Number(labourCharges) +
    Number(partsCharges) +
    Number(additionalCharges);
  const discounted = Math.max(0, subtotal - Number(discountAmount));
  const taxAmount = Number(((discounted * Number(taxRate)) / 100).toFixed(2));
  const totalAmount = Number((discounted + taxAmount).toFixed(2));
  return {
    subtotal: Number(subtotal.toFixed(2)),
    taxAmount,
    totalAmount
  };
}

const VALID_TIME_SLOTS = [
  '08:30 AM',
  '09:30 AM',
  '10:30 AM',
  '11:30 AM',
  '01:00 PM',
  '02:00 PM',
  '03:30 PM',
  '04:30 PM'
];

const BOOKING_STATUSES = [
  'Pending',
  'Confirmed',
  'Inspection',
  'In Progress',
  'Quality Check',
  'Completed',
  'Cancelled'
];

module.exports = {
  getJwtSecret,
  signToken,
  generateBookingRef,
  generateInvoiceNumber,
  generateTransactionRef,
  calculateInvoiceTotals,
  VALID_TIME_SLOTS,
  BOOKING_STATUSES
};
