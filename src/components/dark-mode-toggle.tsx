'use client'
import { Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useDarkMode } from '@/hooks/use-dark-mode'

export function DarkModeToggle({ className }: { className?: string }) {
  const { isDark, toggle } = useDarkMode()
  return (
    <button
      onClick={toggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'border border-gits-cyan text-gits-cyan font-mono text-xs px-2 py-1',
        'hover:bg-gits-cyan/10 transition-colors',
        className
      )}
    >
      {isDark ? <Sun size={14} /> : <Moon size={14} />}
    </button>
  )
}
