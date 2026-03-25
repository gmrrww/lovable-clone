'use client';

import { Sun, Moon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useThemeContext } from '@/components/theme-provider';

interface DarkModeToggleProps {
  className?: string;
}

export function DarkModeToggle({ className }: DarkModeToggleProps) {
  const { isDark, toggleTheme } = useThemeContext();

  return (
    <button
      onClick={toggleTheme}
      className={cn(
        'px-2 py-1 border border-gits-cyan/30 text-gits-cyan/60 hover:border-gits-cyan hover:text-gits-cyan transition-colors',
        className
      )}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? <Moon size={14} /> : <Sun size={14} />}
    </button>
  );
}
