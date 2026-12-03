import { TrendingUp, TrendingDown } from 'lucide-react';
import { splitCurrencyValue } from '../../utils/formatters';

const renderValue = (value, valueClassName) => {
  const { amount, currency } = splitCurrencyValue(value);

  if (currency) {
    return (
      <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0">
        <span className={`text-sm min-[375px]:text-base sm:text-lg lg:text-xl font-bold tracking-tight tabular-nums leading-tight ${valueClassName}`}>
          {amount}
        </span>
        <span className="text-[10px] min-[375px]:text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          {currency}
        </span>
      </div>
    );
  }

  return (
    <p className={`text-base min-[375px]:text-lg sm:text-xl font-bold tracking-tight tabular-nums leading-tight break-words ${valueClassName}`}>
      {amount}
    </p>
  );
};

const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  iconBg = 'bg-primary-100 dark:bg-primary-900/30',
  iconColor = 'text-primary-600 dark:text-primary-400',
  valueClassName = 'text-gray-900 dark:text-white',
  trend,
  trendLabel,
  onClick,
  className = '',
}) => (
  <div
    className={`h-full flex flex-col justify-between gap-2 sm:gap-3 bg-white dark:bg-gray-800/95 rounded-xl p-3 sm:p-4 lg:p-5 border border-gray-200/80 dark:border-gray-700/80 shadow-sm dark:shadow-none transition-colors ${
      onClick
        ? 'cursor-pointer hover:border-primary-400 dark:hover:border-primary-500/60 active:scale-[0.99] transition-all'
        : 'hover:border-gray-300 dark:hover:border-gray-600/80'
    } ${className}`}
    onClick={onClick}
  >
    <div className="flex items-center justify-between gap-2 min-w-0">
      <p className="text-[11px] min-[375px]:text-xs sm:text-[13px] font-medium text-gray-500 dark:text-gray-400 leading-snug min-w-0">
        {title}
      </p>
      {Icon && (
        <div className={`w-7 h-7 min-[375px]:w-8 min-[375px]:h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl ${iconBg} flex items-center justify-center flex-shrink-0`}>
          <Icon className={`w-3.5 h-3.5 min-[375px]:w-4 min-[375px]:h-4 sm:w-[18px] sm:h-[18px] ${iconColor}`} />
        </div>
      )}
    </div>

    <div className="min-w-0">
      {renderValue(value, valueClassName)}
      {subtitle && (
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-snug break-words">
          {subtitle}
        </p>
      )}
      {trend !== undefined && (
        <div className="flex items-center flex-wrap gap-1 mt-2">
          {trend >= 0
            ? <TrendingUp className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
            : <TrendingDown className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />}
          <span className={`text-xs font-medium ${trend >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
            {Math.abs(trend).toFixed(1)}%
          </span>
          {trendLabel && <span className="text-xs text-gray-400 dark:text-gray-500">{trendLabel}</span>}
        </div>
      )}
    </div>
  </div>
);

export default StatCard;
