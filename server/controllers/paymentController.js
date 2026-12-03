const { query, withTransaction } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { generateTransactionRef } = require('../utils/helpers');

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
  const { invoice_id, amount, payment_method } = req.body;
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
    throw new ApiError(400, `Payment amount must be between $0.01 and $${remaining.toFixed(2)}.`);
  }

  const txRef = generateTransactionRef();

  const payment = await withTransaction(async (conn) => {
    const [pRes] = await conn.execute(
      `INSERT INTO payments (invoice_id, customer_id, amount, payment_method, transaction_ref, status)
       VALUES (?, ?, ?, ?, ?, 'SUCCESS')`,
      [invoice_id, invoice.customer_id, payAmount, payment_method || 'CARD', txRef]
    );

    const newPaidTotal = alreadyPaid + payAmount;
    const nextStatus = newPaidTotal >= Number(invoice.total_amount) - 0.01 ? 'PAID' : 'PARTIAL';
    await conn.execute('UPDATE invoices SET payment_status = ? WHERE id = ?', [nextStatus, invoice_id]);

    if (nextStatus === 'PAID') {
      await conn.execute('UPDATE customers SET loyalty_points = loyalty_points + 50 WHERE id = ?', [invoice.customer_id]);
    }

    const [created] = await conn.execute('SELECT * FROM payments WHERE id = ?', [pRes.insertId]);
    return created[0];
  });

  res.status(201).json({
    success: true,
    message: `Payment recorded (${txRef}).`,
    data: payment
  });
});

module.exports = { listPayments, recordPayment };
