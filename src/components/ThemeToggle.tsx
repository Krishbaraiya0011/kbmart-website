import { Moon, Sun } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

interface ThemeToggleProps {
  variant?: 'header-dark' | 'surface';
  showLabel?: boolean;
}

export function ThemeToggle({ variant = 'surface', showLabel = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useStore();
  const isDark = theme === 'dark';

  const classes =
    variant === 'header-dark'
      ? 'text-white/90 hover:text-white bg-white/10 hover:bg-white/20 border-white/15'
      : 'text-[#0A0A0B] dark:text-[#F1F5F9] bg-white dark:bg-[#1E293B] border-[#CBD5E1] dark:border-[#334155] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA]';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${classes}`}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
      )}
      {showLabel && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}
