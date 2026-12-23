import { cn } from '../../utils/cn.js';

export const Button = ({
  children,
  className,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  type = 'button',
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-medium rounded-xl transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#00a884]/35 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 select-none cursor-pointer';

  const variants = {
    primary:
      'bg-[#00a884] hover:bg-[#02ba92] text-[#0b141a] font-semibold border-none',
    secondary:
      'bg-[#2a3942] hover:bg-[#33444e] text-[#e9edef] border-none',
    danger:
      'bg-[#d9384e] hover:bg-[#e5485d] text-white border-none',
    outline:
      'bg-transparent hover:bg-[#2a3942]/70 text-[#e9edef] border border-[#303d45]',
    ghost:
      'bg-transparent hover:bg-[#2a3942]/60 text-[#aebac1] hover:text-[#e9edef] border-none',
  };

  const sizes = {
    sm: 'px-3.5 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-5 py-3 text-base rounded-2xl',
  };

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      {...props}
    >
      {isLoading ? (
        <>
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          Loading...
        </>
      ) : (
        children
      )}
    </button>
  );
};
