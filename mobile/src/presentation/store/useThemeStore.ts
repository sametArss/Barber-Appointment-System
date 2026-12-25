import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  getPalette,
  type ColorPalette,
  type ResolvedTheme,
  type ThemeMode,
} from '@/core/theme/tokens';

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: (currentResolved: ResolvedTheme) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: 'light',
      setMode: (mode) => set({ mode }),
      toggleTheme: (currentResolved) =>
        set({ mode: currentResolved === 'dark' ? 'light' : 'dark' }),
    }),
    {
      name: 'makasstudio-mobile-theme',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

export function useAppTheme(): {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  colors: ColorPalette;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
} {
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const toggleThemeStore = useThemeStore((s) => s.toggleTheme);
  const systemScheme = useColorScheme();

  const resolvedTheme: ResolvedTheme =
    mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  return {
    mode,
    resolvedTheme,
    colors: getPalette(resolvedTheme),
    isDark: resolvedTheme === 'dark',
    setMode,
    toggleTheme: () => toggleThemeStore(resolvedTheme),
  };
}
