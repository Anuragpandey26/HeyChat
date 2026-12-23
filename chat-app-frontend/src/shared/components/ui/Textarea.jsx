import React from 'react';
import { cn } from '../../utils/cn.js';

export const Textarea = React.forwardRef(({
  className,
  label,
  error,
  rows = 3,
  ...props
}, ref) => {
  return (
    <div className="w-full flex flex-col gap-1.5">
      {label && (
        <label className="text-[11px] font-medium text-[#8696a0] select-none tracking-wide text-left">
          {label}
        </label>
      )}
      <textarea
        rows={rows}
        className={cn(
          'w-full px-3.5 py-2.5 bg-[#2a3942] border border-transparent rounded-xl text-[#e9edef] text-sm placeholder:text-[#8696a0] focus:outline-none focus:ring-2 focus:ring-[#00a884]/35 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed resize-none',
          error && 'ring-2 ring-rose-500/45',
          className
        )}
        ref={ref}
        {...props}
      />
      {error && (
        <span className="text-xs text-rose-400 font-medium text-left">
          {error}
        </span>
      )}
    </div>
  );
});

Textarea.displayName = 'Textarea';
