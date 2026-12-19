import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#18181B] text-[#FFFFFF] font-medium hover:bg-[#27272A] active:bg-[#09090B] dark:bg-[#FAF9F6] dark:text-[#18181B] dark:hover:bg-zinc-200',
  accent:
    'bg-[#C87D55] text-[#FFFFFF] font-medium hover:bg-[#B36A43] active:bg-[#9E5B37]',
  secondary:
    'bg-[#F4F4F5] text-[#18181B] hover:bg-[#E4E4E7] border border-[#E4E4E7] dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700 dark:border-zinc-700',
  outline:
    'border border-[#E4E4E7] bg-[#FFFFFF] text-[#18181B] hover:border-[#18181B]/40 hover:bg-[#FAF9F6] dark:border-zinc-700 dark:bg-transparent dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:bg-zinc-800/60',
  ghost:
    'bg-transparent text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B] dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100',
  danger:
    'bg-[#B91C1C] text-[#FFFFFF] font-medium hover:bg-[#991B1B] active:bg-[#7F1D1D]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-[8px] gap-1.5',
  md: 'h-10 px-4 text-sm rounded-[8px] gap-2',
  lg: 'h-11 px-5 text-sm rounded-[8px] gap-2 font-semibold',
  icon: 'h-9 w-9 rounded-[8px] p-0',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading = false, disabled, children, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center whitespace-nowrap transition-all duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D55] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF9F6] dark:focus-visible:ring-offset-zinc-950 disabled:pointer-events-none disabled:opacity-50 cursor-pointer font-medium select-none',
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';
