import React from 'react';
import { cn } from '../../utils/cn.js';

export const BrandLogo = ({ size = 'md', showText = true, className, subtitle = null }) => {
  const iconSizes = {
    xs: 'w-6 h-6 rounded-lg',
    sm: 'w-7 h-7 rounded-lg',
    md: 'w-9 h-9 rounded-xl',
    lg: 'w-12 h-12 rounded-2xl',
    xl: 'w-14 h-14 rounded-2xl',
  };

  const textSizes = {
    xs: 'text-sm',
    sm: 'text-[15px]',
    md: 'text-lg',
    lg: 'text-2xl',
    xl: 'text-3xl',
  };

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'relative flex-shrink-0 overflow-hidden bg-[#111b21]',
          iconSizes[size] || iconSizes.md
        )}
      >
        <img
          src="/logo.png"
          alt="heyChat logo"
          className="w-full h-full object-cover scale-[1.03]"
          draggable={false}
        />
      </div>

      {showText && (
        <div className="flex flex-col leading-none text-left">
          <span
            className={cn(
              'font-bold tracking-tight text-[#e9edef] font-display',
              textSizes[size] || textSizes.md
            )}
          >
            hey<span className="text-[#00a884]">Chat</span>
          </span>
          {subtitle && (
            <span className="text-[11px] font-medium text-[#8696a0] mt-1">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
