export const Card = ({ children, className = '', ...props }) => (
  <div className={`bg-white dark:bg-gray-800/95 rounded-xl shadow-sm dark:shadow-none border border-gray-200/80 dark:border-gray-700/80 ${className}`} {...props}>
    {children}
  </div>
);

export const CardHeader = ({ children, className = '' }) => (
  <div className={`px-4 py-3 sm:px-5 sm:py-4 border-b border-gray-100 dark:border-gray-700/80 ${className}`}>{children}</div>
);

export const CardBody = ({ children, className = '' }) => (
  <div className={`p-4 sm:p-5 ${className}`}>{children}</div>
);

export const CardFooter = ({ children, className = '' }) => (
  <div className={`px-4 py-3 sm:px-5 sm:py-4 border-t border-gray-100 dark:border-gray-700/80 ${className}`}>{children}</div>
);

export default Card;
