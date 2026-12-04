import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  AlertCircle,
  CalendarClock,
  PieChart,
  Wallet,
  CheckCheck,
  X,
  Settings,
  BellOff,
} from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { formatDate } from '../../utils/formatters';

const TYPE_META = {
  overdue_payment: {
    icon: AlertCircle,
    bg: 'bg-red-100 dark:bg-red-500/15',
    color: 'text-red-600 dark:text-red-400',
    route: '/payments',
  },
  payment_due_today: {
    icon: CalendarClock,
    bg: 'bg-amber-100 dark:bg-amber-500/15',
    color: 'text-amber-600 dark:text-amber-400',
    route: '/payments',
  },
  upcoming_bill: {
    icon: CalendarClock,
    bg: 'bg-blue-100 dark:bg-blue-500/15',
    color: 'text-blue-600 dark:text-blue-400',
    route: '/payments',
  },
  budget_exceeded: {
    icon: PieChart,
    bg: 'bg-red-100 dark:bg-red-500/15',
    color: 'text-red-600 dark:text-red-400',
    route: '/budgets',
  },
  budget_warning: {
    icon: PieChart,
    bg: 'bg-amber-100 dark:bg-amber-500/15',
    color: 'text-amber-600 dark:text-amber-400',
    route: '/budgets',
  },
  low_balance: {
    icon: Wallet,
    bg: 'bg-primary-100 dark:bg-primary-500/15',
    color: 'text-primary-600 dark:text-primary-400',
    route: '/accounts',
  },
  overdue_lending: {
    icon: AlertCircle,
    bg: 'bg-purple-100 dark:bg-purple-500/15',
    color: 'text-purple-600 dark:text-purple-400',
    route: '/lending',
  },
  overdue_borrowing: {
    icon: AlertCircle,
    bg: 'bg-rose-100 dark:bg-rose-500/15',
    color: 'text-rose-600 dark:text-rose-400',
    route: '/borrowing',
  },
};

const ROUTE_BY_REF = {
  payment: '/payments',
  budget: '/budgets',
  account: '/accounts',
  lending: '/lending',
  borrowing: '/borrowing',
  goal: '/goals',
};

const formatRelativeTime = (isoDate) => {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return formatDate(isoDate);
};

const NotificationsMenu = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const containerRef = useRef(null);
  const {
    notifications,
    unreadCount,
    loading,
    error,
    refresh,
    markAsRead,
    markAllAsRead,
    dismissNotification,
  } = useNotifications();

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) refresh();
  };

  const handleSelect = async (item) => {
    await markAsRead(item);
    const meta = TYPE_META[item.type];
    const targetRoute = meta?.route || ROUTE_BY_REF[item.reference_type] || '/';
    setOpen(false);
    navigate(targetRoute);
  };

  const visibleItems = filter === 'unread'
    ? notifications.filter((n) => !n.is_read)
    : notifications;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 ${
          open
            ? 'bg-gray-100 dark:bg-gray-700 text-primary-600 dark:text-primary-400'
            : 'hover:bg-gray-100 dark:hover:bg-gray-700/70 active:bg-gray-200 dark:active:bg-gray-700 text-gray-500 dark:text-gray-300'
        }`}
      >
        <span className="relative inline-flex">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span
              className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold leading-none flex items-center justify-center ring-2 ring-white dark:ring-gray-800 tabular-nums"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-3 top-[60px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96 z-50 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700/90 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-gray-100 dark:border-gray-700/80">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                Notifications
              </h2>
              {unreadCount > 0 && (
                <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary-50 dark:bg-primary-500/15 text-primary-600 dark:text-primary-400 tabular-nums">
                  {unreadCount} new
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 flex-shrink-0">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="inline-flex items-center gap-1 px-2.5 min-h-[36px] rounded-lg text-xs font-medium text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-500/10 transition-colors"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="sm:hidden min-w-[40px] min-h-[40px] -mr-1.5 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700/70 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filter tabs */}
          <div className="flex items-center gap-1 px-4 py-2 border-b border-gray-100 dark:border-gray-700/70 bg-gray-50/70 dark:bg-gray-900/40">
            {[
              { id: 'all', label: `All (${notifications.length})` },
              { id: 'unread', label: `Unread (${unreadCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 min-h-[32px] rounded-lg text-xs font-medium transition-colors ${
                  filter === tab.id
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Notification list */}
          <div className="overflow-y-auto max-h-[min(65vh,400px)] divide-y divide-gray-100 dark:divide-gray-700/70">
            {loading && notifications.length === 0 ? (
              <div className="py-10 text-center text-xs text-gray-500 dark:text-gray-400">
                Loading notifications...
              </div>
            ) : error ? (
              <div className="p-4 text-center text-xs text-red-500 dark:text-red-400">
                {error}
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="py-10 px-4 text-center">
                <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-700/50 flex items-center justify-center mx-auto mb-2.5">
                  <BellOff className="w-5 h-5 text-gray-400" />
                </div>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  {filter === 'unread' ? 'No unread notifications' : "You're all caught up"}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Bill reminders, budget alerts, and low-balance warnings appear here.
                </p>
              </div>
            ) : (
              visibleItems.map((item) => {
                const meta = TYPE_META[item.type] || {
                  icon: Bell,
                  bg: 'bg-gray-100 dark:bg-gray-700',
                  color: 'text-gray-600 dark:text-gray-300',
                };
                const Icon = meta.icon;

                return (
                  <div
                    key={item.id}
                    className={`group flex items-start gap-3 px-4 py-3 transition-colors ${
                      item.is_read
                        ? 'hover:bg-gray-50 dark:hover:bg-gray-700/30'
                        : 'bg-primary-50/40 dark:bg-primary-500/10 hover:bg-primary-50/70 dark:hover:bg-primary-500/15'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelect(item)}
                      className="flex items-start gap-3 flex-1 min-w-0 text-left"
                    >
                      <div className={`w-9 h-9 rounded-xl ${meta.bg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                        <Icon className={`w-4 h-4 ${meta.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={`text-xs sm:text-[13px] font-semibold leading-snug break-words ${
                            item.is_read ? 'text-gray-700 dark:text-gray-200' : 'text-gray-900 dark:text-white'
                          }`}>
                            {item.title}
                          </p>
                          {!item.is_read && (
                            <span className="w-2 h-2 rounded-full bg-primary-500 flex-shrink-0" aria-label="Unread" />
                          )}
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-snug break-words">
                          {item.message}
                        </p>
                        {item.created_at && (
                          <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">
                            {formatRelativeTime(item.created_at)}
                          </p>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => dismissNotification(item)}
                      aria-label={`Dismiss notification: ${item.title}`}
                      className="min-w-[36px] min-h-[36px] -mr-1.5 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex-shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-gray-100 dark:border-gray-700/80 bg-gray-50/70 dark:bg-gray-900/40 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate('/settings?tab=preferences');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 py-1 transition-colors"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Notification preferences</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationsMenu;
