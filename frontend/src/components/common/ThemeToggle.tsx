import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useThemeStore } from '@/store/useThemeStore';

interface ThemeToggleProps {
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className }) => {
  const { theme, toggleTheme } = useThemeStore();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#E4E4E7] bg-white text-zinc-700 shadow-sm transition-colors hover:border-[#C87D55]/50 hover:text-[#C87D55] dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-300 dark:hover:border-[#C87D55]/50 dark:hover:text-[#C87D55] cursor-pointer ${className || ''}`}
      aria-label={isDark ? 'Açık Temaya Geç' : 'Koyu Temaya Geç'}
      title={isDark ? 'Açık Temaya Geç' : 'Koyu Temaya Geç'}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.div
            key="moon"
            initial={{ opacity: 0, rotate: -60, scale: 0.7 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 60, scale: 0.7 }}
            transition={{ duration: 0.2 }}
          >
            <Moon className="h-4 w-4 text-[#C87D55]" />
          </motion.div>
        ) : (
          <motion.div
            key="sun"
            initial={{ opacity: 0, rotate: 60, scale: 0.7 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: -60, scale: 0.7 }}
            transition={{ duration: 0.2 }}
          >
            <Sun className="h-4 w-4 text-[#C87D55]" />
          </motion.div>
        )}
      </AnimatePresence>
    </button>
  );
};

