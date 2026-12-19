import * as React from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant = 'default' | 'amber' | 'success' | 'warning' | 'danger' | 'outline';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const badgeVariants: Record<BadgeVariant, string> = {
  default:
    'bg-[#F4F4F5] text-[#18181B] border-[#E4E4E7] dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700',
  amber:
    'bg-[#C87D55]/10 text-[#9A5B3A] border-[#C87D55]/25 dark:bg-[#C87D55]/15 dark:text-[#E2A17E] dark:border-[#C87D55]/30',
  success:
    'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0] dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  warning:
    'bg-[#C87D55]/10 text-[#B36A43] border-[#C87D55]/30 dark:bg-[#C87D55]/15 dark:text-[#D9956F] dark:border-[#C87D55]/30',
  danger:
    'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
  outline:
    'bg-[#FFFFFF] text-[#18181B] border-[#E4E4E7] dark:bg-transparent dark:text-zinc-300 dark:border-zinc-700',
};

export const Badge: React.FC<BadgeProps> = ({ className, variant = 'default', ...props }) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-normal transition-colors',
        badgeVariants[variant],
        className,
      )}
      {...props}
    />
  );
};
