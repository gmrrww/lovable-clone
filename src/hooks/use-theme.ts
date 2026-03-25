'use client';

import { useState, useEffect } from 'react';

type Theme = 'dark' | 'light';

interface ThemeHookResult {
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
}

export function useTheme(): ThemeHookResult {
  const [theme, setTheme] = useState<Theme>('dark');

  useEffect(() => {
    const stored = localStorage.getItem('theme');
    if (stored === 'light' || stored === 'dark') {
      setTheme(stored);
    }
  }, []);

  const toggleTheme = () => {
    setTheme(prev => {
      const next: Theme = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem('theme', next);
      return next;
    });
  };

  return { theme, isDark: theme === 'dark', toggleTheme };
}
