const { query } = require('../config/database');
const { success, error } = require('../utils/response');

const formatAmt = (amount, currency = 'ETB') => {
  const num = parseFloat(amount) || 0;
  return `${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
};

const formatDateShort = (dateVal) => {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return String(dateVal);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const insertIfMissing = async (userId, { type, title, message, reference_type, reference_id }) => {
  await query(
    `INSERT INTO notifications (user_id, type, title, message, reference_type, reference_id)
     SELECT $1, $2, $3, $4, $5, $6
     WHERE NOT EXISTS (
       SELECT 1 FROM notifications
       WHERE user_id = $1
         AND type = $2
         AND reference_id IS NOT DISTINCT FROM $6
     )`,
    [userId, type, title, message, reference_type || null, reference_id || null]
  );
};

// Synchronize automated financial alerts into notifications table
const syncUserNotifications = async (userId) => {
  const prefRes = await query(
    `SELECT currency, notify_upcoming_bills, notify_overdue_payments,
            notify_budget_exceeded, notify_low_balance, low_balance_threshold
     FROM profiles WHERE user_id = $1`,
    [userId]
  );

  const prefs = prefRes.rows[0] || {
    currency: 'ETB',
    notify_upcoming_bills: true,
    notify_overdue_payments: true,
    notify_budget_exceeded: true,
    notify_low_balance: true,
    low_balance_threshold: 1000,
  };

  // 1. Overdue & upcoming / due-today bills
  if (prefs.notify_overdue_payments !== false || prefs.notify_upcoming_bills !== false) {
    const paymentsRes = await query(
      `SELECT id, payment_name, amount, currency, status,
              COALESCE(due_date, next_due_date) AS effective_due_date,
              COALESCE(reminder_days, 3) AS reminder_days
       FROM payments
       WHERE user_id = $1
         AND status IN ('overdue', 'due_today', 'upcoming')
         AND COALESCE(due_date, next_due_date) IS NOT NULL`,
      [userId]
    );

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const p of paymentsRes.rows) {
      const due = new Date(p.effective_due_date);
      due.setHours(0, 0, 0, 0);
      const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

      if ((p.status === 'overdue' || diffDays < 0) && prefs.notify_overdue_payments !== false) {
        await insertIfMissing(userId, {
          type: 'overdue_payment',
          title: `Overdue payment: ${p.payment_name}`,
          message: `${formatAmt(p.amount, p.currency)} was due on ${formatDateShort(p.effective_due_date)}.`,
          reference_type: 'payment',
          reference_id: p.id,
        });
      } else if ((p.status === 'due_today' || diffDays === 0) && prefs.notify_upcoming_bills !== false) {
        await insertIfMissing(userId, {
          type: 'payment_due_today',
          title: `Payment due today: ${p.payment_name}`,
          message: `${formatAmt(p.amount, p.currency)} is due today.`,
          reference_type: 'payment',
          reference_id: p.id,
        });
      } else if (diffDays > 0 && diffDays <= (parseInt(p.reminder_days, 10) || 3) && prefs.notify_upcoming_bills !== false) {
        await insertIfMissing(userId, {
          type: 'upcoming_bill',
          title: `Upcoming bill: ${p.payment_name}`,
          message: `${formatAmt(p.amount, p.currency)} due in ${diffDays} day${diffDays === 1 ? '' : 's'} (${formatDateShort(p.effective_due_date)}).`,
          reference_type: 'payment',
          reference_id: p.id,
        });
      }
    }
  }

  // 2. Budget warnings & exceeded alerts
  if (prefs.notify_budget_exceeded !== false) {
    const budgetsRes = await query(
      `SELECT b.id, b.name, b.amount, b.currency, b.alert_at_80, b.alert_at_90, b.alert_at_100,
              COALESCE(
                (SELECT SUM(t.amount)
                 FROM transactions t
                 WHERE t.user_id = b.user_id
                   AND t.category_id = b.category_id
                   AND t.transaction_type = 'expense'
                   AND t.date BETWEEN b.period_start AND b.period_end
                   AND t.status = 'completed'),
                0
              ) AS spent_amount
       FROM budgets b
       WHERE b.user_id = $1
         AND b.is_active = TRUE
         AND CURRENT_DATE BETWEEN b.period_start AND b.period_end`,
      [userId]
    );

    for (const b of budgetsRes.rows) {
      const limit = parseFloat(b.amount) || 0;
      const spent = parseFloat(b.spent_amount) || 0;
      if (limit <= 0) continue;
      const pct = Math.round((spent / limit) * 100);

      if (pct >= 100 && b.alert_at_100 !== false) {
        await insertIfMissing(userId, {
          type: 'budget_exceeded',
          title: `Budget exceeded: ${b.name}`,
          message: `Spent ${formatAmt(spent, b.currency)} of ${formatAmt(limit, b.currency)} (${pct}%).`,
          reference_type: 'budget',
          reference_id: b.id,
        });
      } else if (pct >= 80 && ((pct >= 90 && b.alert_at_90 !== false) || b.alert_at_80 !== false)) {
        await insertIfMissing(userId, {
          type: 'budget_warning',
          title: `Budget alert: ${b.name}`,
          message: `${pct}% used (${formatAmt(spent, b.currency)} of ${formatAmt(limit, b.currency)}).`,
          reference_type: 'budget',
          reference_id: b.id,
        });
      }
    }
  }

  // 3. Low balance account alerts
  if (prefs.notify_low_balance !== false) {
    const threshold = parseFloat(prefs.low_balance_threshold ?? 1000);
    const lowAccRes = await query(
      `SELECT a.id, a.account_name, a.current_balance, a.currency
       FROM accounts a
       JOIN account_types at ON at.code = a.account_type_code
       WHERE a.user_id = $1
         AND a.status = 'active'
         AND at.is_asset = TRUE
         AND a.current_balance <= $2`,
      [userId, threshold]
    );

    for (const acc of lowAccRes.rows) {
      await insertIfMissing(userId, {
        type: 'low_balance',
        title: `Low balance: ${acc.account_name}`,
        message: `Current balance is ${formatAmt(acc.current_balance, acc.currency)} (below ${formatAmt(threshold, acc.currency)}).`,
        reference_type: 'account',
        reference_id: acc.id,
      });
    }
  }

  // 4. Overdue lending / borrowing reminders
  const overdueLendings = await query(
    `SELECT id, borrower_name, remaining_balance, currency, due_date
     FROM lendings
     WHERE user_id = $1
       AND status IN ('active', 'partially_paid', 'overdue')
       AND due_date IS NOT NULL
       AND due_date < CURRENT_DATE`,
    [userId]
  );

  for (const l of overdueLendings.rows) {
    await insertIfMissing(userId, {
      type: 'overdue_lending',
      title: `Overdue repayment from ${l.borrower_name}`,
      message: `${formatAmt(l.remaining_balance, l.currency)} was due on ${formatDateShort(l.due_date)}.`,
      reference_type: 'lending',
      reference_id: l.id,
    });
  }

  const overdueBorrowings = await query(
    `SELECT id, lender_name, remaining_balance, currency, due_date
     FROM borrowings
     WHERE user_id = $1
       AND status IN ('active', 'partially_repaid', 'overdue')
       AND due_date IS NOT NULL
       AND due_date < CURRENT_DATE`,
    [userId]
  );

  for (const br of overdueBorrowings.rows) {
    await insertIfMissing(userId, {
      type: 'overdue_borrowing',
      title: `Loan repayment overdue: ${br.lender_name}`,
      message: `${formatAmt(br.remaining_balance, br.currency)} was due on ${formatDateShort(br.due_date)}.`,
      reference_type: 'borrowing',
      reference_id: br.id,
    });
  }
};

// GET /api/notifications
const getNotifications = async (req, res, next) => {
  try {
    await syncUserNotifications(req.user.id);

    const result = await query(
      `SELECT id, type, title, message, reference_type, reference_id, is_read, created_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY is_read ASC, created_at DESC
       LIMIT 50`,
      [req.user.id]
    );

    const unread_count = result.rows.filter((n) => !n.is_read).length;
    return success(res, { notifications: result.rows, unread_count });
  } catch (err) {
    next(err);
  }
};

// PUT /api/notifications/read-all
const markAllAsRead = async (req, res, next) => {
  try {
    await query(
      `UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE`,
      [req.user.id]
    );
    return success(res, null, 'All notifications marked as read');
  } catch (err) {
    next(err);
  }
};

// PUT /api/notifications/:id/read
const markAsRead = async (req, res, next) => {
  try {
    const result = await query(
      `UPDATE notifications SET is_read = TRUE
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [req.params.id, req.user.id]
    );
    if (!result.rows.length) return error(res, 'Notification not found', 404);
    return success(res, result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/notifications/:id
const deleteNotification = async (req, res, next) => {
  try {
    const result = await query(
      `DELETE FROM notifications WHERE id = $1 AND user_id = $2 RETURNING id`,
      [req.params.id, req.user.id]
    );
    if (!result.rows.length) return error(res, 'Notification not found', 404);
    return success(res, null, 'Notification removed');
  } catch (err) {
    next(err);
  }
};

// DELETE /api/notifications
const clearReadNotifications = async (req, res, next) => {
  try {
    await query(
      `DELETE FROM notifications WHERE user_id = $1 AND is_read = TRUE`,
      [req.user.id]
    );
    return success(res, null, 'Read notifications cleared');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getNotifications,
  markAllAsRead,
  markAsRead,
  deleteNotification,
  clearReadNotifications,
};
