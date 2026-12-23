import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '../../utils/cn.js';

export const Input = React.forwardRef(({
  className,
  type = 'text',
  label,
  error,
  ...props
}, ref) => {
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === 'password';
  const inputType = isPassword && showPassword ? 'text' : type;

  return (
    <div className="w-full flex flex-col gap-1.5">
      {label && (
        <label className="text-[11px] font-medium text-[#8696a0] select-none tracking-wide text-left">
          {label}
        </label>
      )}
      <div className="relative w-full">
        <input
          type={inputType}
          className={cn(
            'w-full px-3.5 py-2.5 bg-[#2a3942] border border-transparent rounded-xl text-[#e9edef] text-sm placeholder:text-[#8696a0] focus:outline-none focus:ring-2 focus:ring-[#00a884]/35 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed',
            isPassword && 'pr-10',
            error && 'ring-2 ring-rose-500/45',
            className
          )}
          ref={ref}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8696a0] hover:text-[#e9edef] focus:outline-none transition-colors p-0.5"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        )}
      </div>
      {error && (
        <span className="text-xs text-rose-400 font-medium text-left">
          {error}
        </span>
      )}
    </div>
  );
});

Input.displayName = 'Input';
