const { query, withTransaction } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { generateTransactionRef } = require('../utils/helpers');

const getPaymentSettings = asyncHandler(async (_req, res) => {
  const rows = await query('SELECT * FROM payment_settings WHERE id = 1');
  if (!rows.length) {
    return res.json({
      success: true,
      data: {
        id: 1,
        upi_id: '',
        upi_qr_image: null,
        upi_id_image: null,
        cash_on_service_note: 'Pay directly at the service center on the day of your service.'
      }
    });
  }
  res.json({ success: true, data: rows[0] });
});

const updatePaymentSettings = asyncHandler(async (req, res) => {
  const { upi_id, upi_qr_image, upi_id_image, cash_on_service_note } = req.body;

  await query(
    `INSERT INTO payment_settings (id, upi_id, upi_qr_image, upi_id_image, cash_on_service_note)
     VALUES (1, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       upi_id = VALUES(upi_id),
       upi_qr_image = VALUES(upi_qr_image),
       upi_id_image = VALUES(upi_id_image),
       cash_on_service_note = VALUES(cash_on_service_note)`,
    [
      upi_id ? upi_id.trim() : null,
      upi_qr_image || null,
      upi_id_image || null,
      cash_on_service_note || 'Pay directly at the service center on the day of your service.'
    ]
  );

  const [updated] = await query('SELECT * FROM payment_settings WHERE id = 1');
  res.json({ success: true, message: 'Payment settings saved.', data: updated });
});

const listPayments = asyncHandler(async (req, res) => {
  let sql = `
    SELECT p.*, i.invoice_number, i.total_amount AS invoice_total,
           cu.name AS customer_name, cu.email AS customer_email
    FROM payments p
    JOIN invoices i ON i.id = p.invoice_id
    JOIN customers c ON c.id = p.customer_id
    JOIN users cu ON cu.id = c.user_id
    WHERE 1=1
  `;
  const params = [];
  if (req.user.role === 'CUSTOMER') {
    sql += ' AND p.customer_id = ?';
    params.push(req.user.customer_id);
  }
  sql += ' ORDER BY p.paid_at DESC';
  const rows = await query(sql, params);
  res.json({ success: true, data: rows });
});

const recordPayment = asyncHandler(async (req, res) => {
  const { invoice_id, amount, payment_method, payer_upi_id, transaction_ref } = req.body;
  if (!invoice_id) throw new ApiError(400, 'Invoice ID is required.');

  const invRows = await query('SELECT * FROM invoices WHERE id = ?', [invoice_id]);
  if (!invRows.length) throw new ApiError(404, 'Invoice not found.');
  const invoice = invRows[0];

  if (req.user.role === 'CUSTOMER' && invoice.customer_id !== req.user.customer_id) {
    throw new ApiError(403, 'You can only pay your own invoices.');
  }
  if (invoice.payment_status === 'PAID') {
    throw new ApiError(400, 'This invoice is already paid in full.');
  }

  const paidRows = await query(
    `SELECT COALESCE(SUM(amount), 0) AS paid_sum FROM payments WHERE invoice_id = ? AND status = 'SUCCESS'`,
    [invoice_id]
  );
  const alreadyPaid = Number(paidRows[0].paid_sum || 0);
  const remaining = Math.max(0, Number(invoice.total_amount) - alreadyPaid);
  const payAmount = amount !== undefined ? Number(amount) : remaining;

  if (payAmount <= 0 || payAmount > remaining + 0.01) {
    throw new ApiError(400, `Payment amount must be between ₹0.01 and ₹${remaining.toFixed(2)}.`);
  }

  const method = payment_method || 'CARD';
  const isCashPending = method === 'CASH_ON_SERVICE' && req.user.role === 'CUSTOMER';
  const paymentStatus = isCashPending ? 'PENDING' : 'SUCCESS';
  const txRef = transaction_ref ? transaction_ref.trim() : generateTransactionRef();

  const payment = await withTransaction(async (conn) => {
    const [pRes] = await conn.execute(
      `INSERT INTO payments (invoice_id, customer_id, amount, payment_method, payer_upi_id, transaction_ref, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [invoice_id, invoice.customer_id, payAmount, method, payer_upi_id ? payer_upi_id.trim() : null, txRef, paymentStatus]
    );

    if (!isCashPending) {
      const newPaidTotal = alreadyPaid + payAmount;
      const nextStatus = newPaidTotal >= Number(invoice.total_amount) - 0.01 ? 'PAID' : 'PARTIAL';
      await conn.execute('UPDATE invoices SET payment_status = ? WHERE id = ?', [nextStatus, invoice_id]);

      if (nextStatus === 'PAID') {
        await conn.execute('UPDATE customers SET loyalty_points = loyalty_points + 50 WHERE id = ?', [invoice.customer_id]);
      }
    }

    const [created] = await conn.execute('SELECT * FROM payments WHERE id = ?', [pRes.insertId]);
    return created[0];
  });

  res.status(201).json({
    success: true,
    message: isCashPending
      ? `Cash on Service Center selected (${txRef}). Pay at the service center on your service day.`
      : `Payment recorded (${txRef}).`,
    data: payment
  });
});

const confirmPendingPayment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const rows = await query('SELECT * FROM payments WHERE id = ?', [id]);
  if (!rows.length) throw new ApiError(404, 'Payment record not found.');
  const payment = rows[0];
  if (payment.status === 'SUCCESS') {
    return res.json({ success: true, message: 'Payment is already confirmed.', data: payment });
  }

  await withTransaction(async (conn) => {
    await conn.execute(`UPDATE payments SET status = 'SUCCESS', paid_at = NOW() WHERE id = ?`, [id]);

    const [invRows] = await conn.execute('SELECT * FROM invoices WHERE id = ?', [payment.invoice_id]);
    const invoice = invRows[0];
    const [paidRows] = await conn.execute(
      `SELECT COALESCE(SUM(amount), 0) AS paid_sum FROM payments WHERE invoice_id = ? AND status = 'SUCCESS'`,
      [payment.invoice_id]
    );
    const totalPaid = Number(paidRows[0].paid_sum || 0);
    const nextStatus = totalPaid >= Number(invoice.total_amount) - 0.01 ? 'PAID' : 'PARTIAL';
    await conn.execute('UPDATE invoices SET payment_status = ? WHERE id = ?', [nextStatus, payment.invoice_id]);
    if (nextStatus === 'PAID') {
      await conn.execute('UPDATE customers SET loyalty_points = loyalty_points + 50 WHERE id = ?', [payment.customer_id]);
    }
  });

  res.json({ success: true, message: 'Cash on Service Center payment confirmed and invoice marked PAID.' });
});

module.exports = {
  getPaymentSettings,
  updatePaymentSettings,
  listPayments,
  recordPayment,
  confirmPendingPayment
};
