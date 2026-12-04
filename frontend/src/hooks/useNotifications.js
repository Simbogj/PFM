import { useState, useEffect, useCallback } from 'react';
import { notificationsAPI, paymentsAPI, budgetsAPI, accountsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/formatters';

const getStorageKey = (prefix, userId) => `${prefix}_${userId || 'anon'}`;

const readJsonSet = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
};

const writeJsonSet = (key, set) => {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {
    // ignore storage quota errors
  }
};

const alertKey = (n) => `${n.type}:${n.reference_id || n.id}`;

// Fallback synthesis if backend /api/notifications endpoint is unavailable
const synthesizeFallbackNotifications = async (user) => {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const [payRes, budRes, accRes] = await Promise.allSettled([
    paymentsAPI.getAll(),
    budgetsAPI.getAll({ month, year }),
    accountsAPI.getAll(),
  ]);

  const generated = [];

  if (payRes.status === 'fulfilled' && user?.notify_overdue_payments !== false) {
    const payments = payRes.value?.data?.data?.payments || [];
    for (const p of payments) {
      if (p.status === 'overdue') {
        generated.push({
          id: `local-pay-overdue-${p.id}`,
          type: 'overdue_payment',
          title: `Overdue payment: ${p.payment_name}`,
          message: `${formatCurrency(p.amount, p.currency || 'ETB')} is overdue.`,
          reference_type: 'payment',
          reference_id: p.id,
          is_read: false,
          created_at: p.due_date || p.next_due_date || now.toISOString(),
        });
      } else if (p.status === 'due_today' && user?.notify_upcoming_bills !== false) {
        generated.push({
          id: `local-pay-today-${p.id}`,
          type: 'payment_due_today',
          title: `Payment due today: ${p.payment_name}`,
          message: `${formatCurrency(p.amount, p.currency || 'ETB')} is due today.`,
          reference_type: 'payment',
          reference_id: p.id,
          is_read: false,
          created_at: now.toISOString(),
        });
      }
    }
  }

  if (budRes.status === 'fulfilled' && user?.notify_budget_exceeded !== false) {
    const budgets = budRes.value?.data?.data?.budgets || [];
    for (const b of budgets) {
      if (b.percent_used >= 100) {
        generated.push({
          id: `local-budget-over-${b.id}`,
          type: 'budget_exceeded',
          title: `Budget exceeded: ${b.name}`,
          message: `${b.percent_used}% used (${formatCurrency(b.spent_amount, b.currency || 'ETB')} of ${formatCurrency(b.amount, b.currency || 'ETB')}).`,
          reference_type: 'budget',
          reference_id: b.id,
          is_read: false,
          created_at: now.toISOString(),
        });
      } else if (b.percent_used >= 80) {
        generated.push({
          id: `local-budget-warn-${b.id}`,
          type: 'budget_warning',
          title: `Budget alert: ${b.name}`,
          message: `${b.percent_used}% of budget used.`,
          reference_type: 'budget',
          reference_id: b.id,
          is_read: false,
          created_at: now.toISOString(),
        });
      }
    }
  }

  if (accRes.status === 'fulfilled' && user?.notify_low_balance !== false) {
    const threshold = parseFloat(user?.low_balance_threshold ?? 1000);
    const accounts = accRes.value?.data?.data?.accounts || [];
    for (const a of accounts) {
      if (a.status === 'active' && a.is_asset && parseFloat(a.current_balance) <= threshold) {
        generated.push({
          id: `local-acc-low-${a.id}`,
          type: 'low_balance',
          title: `Low balance: ${a.account_name}`,
          message: `Current balance is ${formatCurrency(a.current_balance, a.currency || 'ETB')}.`,
          reference_type: 'account',
          reference_id: a.id,
          is_read: false,
          created_at: now.toISOString(),
        });
      }
    }
  }

  return generated;
};

export const useNotifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [usingFallback, setUsingFallback] = useState(false);

  const dismissedKey = getStorageKey('pfm_dismissed_notifs', user?.id);
  const localReadKey = getStorageKey('pfm_read_notifs', user?.id);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    const dismissed = readJsonSet(dismissedKey);

    try {
      const res = await notificationsAPI.getAll();
      const raw = res.data?.data?.notifications || [];
      setUsingFallback(false);
      setNotifications(raw.filter((n) => !dismissed.has(alertKey(n))));
    } catch (err) {
      if (err.response?.status === 404) {
        try {
          const fallbackList = await synthesizeFallbackNotifications(user);
          const localRead = readJsonSet(localReadKey);
          setUsingFallback(true);
          setNotifications(
            fallbackList
              .filter((n) => !dismissed.has(alertKey(n)))
              .map((n) => ({ ...n, is_read: n.is_read || localRead.has(n.id) }))
          );
        } catch {
          setError('Unable to load notifications');
        }
      } else {
        setError(err.response?.data?.message || 'Unable to load notifications');
      }
    } finally {
      setLoading(false);
    }
  }, [user, dismissedKey, localReadKey]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return undefined;
    }
    load();
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, 60000);
    return () => clearInterval(interval);
  }, [user, load]);

  const markAsRead = async (notification) => {
    if (!notification || notification.is_read) return;
    setNotifications((prev) =>
      prev.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n))
    );

    if (usingFallback || String(notification.id).startsWith('local-')) {
      const localRead = readJsonSet(localReadKey);
      localRead.add(notification.id);
      writeJsonSet(localReadKey, localRead);
      return;
    }

    try {
      await notificationsAPI.markRead(notification.id);
    } catch {
      // Keep UI responsive; next sync reconciles if request failed
    }
  };

  const markAllAsRead = async () => {
    const hasUnread = notifications.some((n) => !n.is_read);
    if (!hasUnread) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));

    if (usingFallback) {
      const localRead = readJsonSet(localReadKey);
      notifications.forEach((n) => localRead.add(n.id));
      writeJsonSet(localReadKey, localRead);
      return;
    }

    try {
      await notificationsAPI.markAllRead();
    } catch {
      load();
    }
  };

  const dismissNotification = async (notification) => {
    if (!notification) return;
    const dismissed = readJsonSet(dismissedKey);
    dismissed.add(alertKey(notification));
    writeJsonSet(dismissedKey, dismissed);

    setNotifications((prev) => prev.filter((n) => n.id !== notification.id));

    if (!usingFallback && !String(notification.id).startsWith('local-')) {
      try {
        await notificationsAPI.remove(notification.id);
      } catch {
        // Ignore network failure on dismiss since locally hidden
      }
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return {
    notifications,
    unreadCount,
    loading,
    error,
    refresh: load,
    markAsRead,
    markAllAsRead,
    dismissNotification,
  };
};

export default useNotifications;
