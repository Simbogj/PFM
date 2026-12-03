import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Wallet, ArrowLeftRight, TrendingUp, TrendingDown,
  Send, PiggyBank, Coins, CreditCard, CalendarClock,
  Target, BarChart3, Calendar, Settings, ChevronLeft, ChevronRight,
  DollarSign, LogOut, X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const NAV = [
  { label: 'Dashboard',    path: '/',             icon: LayoutDashboard },
  { label: 'Accounts',     path: '/accounts',     icon: Wallet },
  { label: 'Transactions', path: '/transactions', icon: ArrowLeftRight },
  { label: 'Income',       path: '/income',       icon: TrendingUp },
  { label: 'Expenses',     path: '/expenses',     icon: TrendingDown },
  { label: 'Transfers',    path: '/transfers',    icon: Send },
  { label: 'Savings',      path: '/savings',      icon: PiggyBank },
  { label: 'Lending',      path: '/lending',      icon: Coins },
  { label: 'Borrowing',    path: '/borrowing',    icon: DollarSign },
  { label: 'Payments',     path: '/payments',     icon: CalendarClock },
  { label: 'Budgets',      path: '/budgets',      icon: CreditCard },
  { label: 'Goals',        path: '/goals',        icon: Target },
  { label: 'Reports',      path: '/reports',      icon: BarChart3 },
  { label: 'Calendar',     path: '/calendar',     icon: Calendar },
  { label: 'Settings',     path: '/settings',     icon: Settings },
];

const Sidebar = ({ collapsed, onToggle, onClose }) => {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <aside className={`
      ${collapsed ? 'w-16' : 'w-64'}
      h-screen flex flex-col bg-gray-900 dark:bg-gray-950 text-white
      transition-all duration-300 flex-shrink-0
    `}>

      {/* ── Logo / Header ── */}
      <div className="flex items-center gap-3 px-4 h-14 sm:h-16 border-b border-gray-800/80 flex-shrink-0">
        <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <DollarSign className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div className="flex-1 overflow-hidden">
            <p className="font-bold text-sm text-white truncate">PFM</p>
            <p className="text-xs text-gray-400 truncate">Finance Manager</p>
          </div>
        )}
        {/* Desktop collapse toggle */}
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden md:flex min-w-[36px] min-h-[36px] items-center justify-center rounded-lg hover:bg-gray-800 active:bg-gray-700 text-gray-400 hover:text-white transition-colors flex-shrink-0"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        {/* Mobile close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="md:hidden min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg hover:bg-gray-800 active:bg-gray-700 text-gray-400 hover:text-white transition-colors flex-shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
        {NAV.map(({ label, path, icon: Icon }) => {
          const isActive = path === '/'
            ? location.pathname === '/'
            : location.pathname.startsWith(path);
          return (
            <NavLink
              key={path}
              to={path}
              title={collapsed ? label : undefined}
              className={`flex items-center gap-3 px-3 min-h-[44px] py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800/80 active:bg-gray-800'
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* ── User / Logout ── */}
      <div className="border-t border-gray-800/80 px-2 py-3 flex-shrink-0">
        {!collapsed && (
          <div className="flex items-center gap-2.5 px-2 mb-2">
            <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold">
              {user?.first_name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-white truncate">
                {user?.first_name} {user?.last_name}
              </p>
              <p className="text-xs text-gray-400 truncate">{user?.email}</p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={logout}
          title={collapsed ? 'Logout' : undefined}
          className="flex items-center gap-3 px-3 min-h-[44px] py-2 rounded-lg text-sm font-medium text-gray-400 hover:text-white hover:bg-gray-800/80 active:bg-gray-800 w-full transition-colors"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
