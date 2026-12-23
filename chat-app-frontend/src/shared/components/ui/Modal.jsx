import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn.js';

export const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  className,
  size = 'md',
}) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Soft Backdrop */}
      <div
        className="fixed inset-0 bg-[#0b141a]/75 backdrop-blur-sm transition-opacity duration-200 animate-fade-in"
        onClick={onClose}
      />

      {/* Matte Modal Container */}
      <div
        className={cn(
          'w-full bg-[#202c33] rounded-2xl shadow-[0_24px_60px_-16px_rgba(0,0,0,0.6)] flex flex-col max-h-[88vh] z-10 animate-slide-up overflow-hidden',
          sizes[size],
          className
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a3942]">
          <h3 className="text-[15px] font-semibold text-[#e9edef] font-display">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-[#2a3942] rounded-full text-[#aebac1] hover:text-[#e9edef] transition-colors"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};
