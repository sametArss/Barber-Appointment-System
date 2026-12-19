import React from 'react';
import { cn } from '@/lib/utils';

interface MakasLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  showSubtitle?: boolean;
  inverted?: boolean;
  className?: string;
}

const iconSizes = {
  sm: 'h-7 w-7 rounded-[7px]',
  md: 'h-8 w-8 rounded-[8px]',
  lg: 'h-10 w-10 rounded-[10px]',
};

const wordmarkSizes = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-xl',
};

export const MakasLogo: React.FC<MakasLogoProps> = ({
  size = 'md',
  showWordmark = true,
  showSubtitle = false,
  inverted = false,
  className,
}) => {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'relative inline-flex shrink-0 items-center justify-center border transition-colors duration-150',
          iconSizes[size],
          inverted
            ? 'border-[#E4E4E7] bg-[#FAF9F6]'
            : 'border-[#27272A] bg-[#18181B] dark:border-[#E4E4E7]/20 dark:bg-[#FAF9F6]',
        )}
      >
        <svg viewBox="0 0 32 32" fill="none" className="h-[68%] w-[68%]" aria-hidden="true">
          <path
            d="M10 24L17 8"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            className={
              inverted
                ? 'text-[#18181B]'
                : 'text-[#FAF9F6] dark:text-[#18181B]'
            }
          />
          <path
            d="M22 24L15 8"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            className={
              inverted
                ? 'text-[#18181B]'
                : 'text-[#FAF9F6] dark:text-[#18181B]'
            }
          />
          <circle cx="16" cy="16" r="2.6" fill="#C87D55" />
        </svg>
      </span>

      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              'font-display font-bold tracking-[-0.02em]',
              wordmarkSizes[size],
              inverted ? 'text-[#FAF9F6]' : 'text-[#18181B] dark:text-[#FAF9F6]',
            )}
          >
            Makas<span className="text-[#C87D55]">Studio</span>
          </span>
          {showSubtitle && (
            <span className="mt-0.5 text-[10px] font-medium tracking-wide text-[#71717A] dark:text-zinc-400">
              Berber &amp; Kuaför Randevu
            </span>
          )}
        </span>
      )}
    </span>
  );
};

interface MakasLoaderProps {
  label?: string;
  fullScreen?: boolean;
  className?: string;
}

export const MakasLoader: React.FC<MakasLoaderProps> = ({
  label = 'Yükleniyor...',
  fullScreen = false,
  className,
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3.5',
        fullScreen ? 'min-h-screen bg-[#FAF9F6] dark:bg-[#0C0C0E]' : 'min-h-[45vh]',
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <div className="relative flex h-14 w-14 items-center justify-center">
        <svg
          viewBox="0 0 56 56"
          fill="none"
          className="animate-makas-orbit absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <circle
            cx="28"
            cy="28"
            r="25"
            stroke="#E4E4E7"
            strokeWidth="1.5"
            className="dark:stroke-zinc-800"
          />
          <circle
            cx="28"
            cy="28"
            r="25"
            stroke="#C87D55"
            strokeWidth="2"
            strokeDasharray="44 114"
            strokeLinecap="round"
          />
        </svg>
        <MakasLogo size="sm" showWordmark={false} />
      </div>
      {label && (
        <span className="text-xs font-medium tracking-wide text-[#71717A] dark:text-zinc-400">
          {label}
        </span>
      )}
    </div>
  );
};
