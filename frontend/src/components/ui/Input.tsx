import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, leftIcon, rightIcon, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-medium text-[#18181B] dark:text-zinc-300"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="pointer-events-none absolute left-3 text-[#71717A] dark:text-zinc-500">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error)}
            className={cn(
              'h-10 w-full rounded-[8px] border px-3 text-sm transition-colors duration-150',
              'border-[#E4E4E7] bg-[#FFFFFF] text-[#18181B] placeholder:text-[#71717A]/80',
              'dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-100 dark:placeholder:text-zinc-500',
              'focus:border-[#C87D55] focus:outline-none focus:ring-2 focus:ring-[#C87D55]/15',
              'disabled:cursor-not-allowed disabled:opacity-50',
              leftIcon && 'pl-9',
              rightIcon && 'pr-9',
              error && 'border-[#B91C1C] focus:border-[#B91C1C] focus:ring-[#B91C1C]/15',
              className,
            )}
            {...props}
          />
          {rightIcon && (
            <span className="absolute right-3 text-[#71717A] dark:text-zinc-500">{rightIcon}</span>
          )}
        </div>
        {error ? (
          <p className="text-xs text-[#B91C1C] dark:text-red-400 font-medium">{error}</p>
        ) : helperText ? (
          <p className="text-xs text-[#71717A] dark:text-zinc-500">{helperText}</p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = 'Input';
