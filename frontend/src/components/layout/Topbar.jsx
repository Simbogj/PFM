import { Bell, Sun, Moon, Menu, DollarSign } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

const Topbar = ({ onMenuClick }) => {
  const { toggle, isDark } = useTheme();
  const { user } = useAuth();
  const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || 'User';

  return (
    <header className="sticky top-0 z-20 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700/80 h-14 sm:h-16 flex items-center justify-between px-3 min-[375px]:px-4 md:px-6 gap-2 sm:gap-3 flex-shrink-0">

      {/* Left: Mobile hamburger + compact mobile brand */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="md:hidden min-w-[44px] min-h-[44px] -ml-1.5 rounded-xl flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700/70 active:bg-gray-200 dark:active:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-primary-500"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex md:hidden items-center gap-2 min-w-0">
          <div className="w-7 h-7 bg-primary-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <DollarSign className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-sm tracking-tight text-gray-900 dark:text-white truncate">
            PFM
          </span>
        </div>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
        <button
          type="button"
          onClick={toggle}
          className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700/70 active:bg-gray-200 dark:active:bg-gray-700 text-gray-500 dark:text-gray-300 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500"
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        <button
          type="button"
          className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700/70 active:bg-gray-200 dark:active:bg-gray-700 text-gray-500 dark:text-gray-300 relative transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500"
          aria-label="Notifications"
        >
          <span className="relative inline-flex">
            <Bell className="w-5 h-5" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white dark:ring-gray-800" />
          </span>
        </button>

        <div
          className="w-9 h-9 bg-primary-600 rounded-full flex items-center justify-center text-white text-sm font-semibold ml-1 flex-shrink-0 ring-2 ring-primary-500/20 select-none"
          title={fullName}
          aria-label={fullName}
        >
          {user?.first_name?.[0]?.toUpperCase() || 'U'}
        </div>
      </div>
    </header>
  );
};

export default Topbar;
