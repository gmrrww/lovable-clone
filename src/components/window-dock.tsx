'use client';

import { useState } from 'react';
import { WindowConfig, useWindowManager } from './window-manager';
import { cn } from '@/lib/utils';

interface WindowDockProps {
  windows: WindowConfig[];
  className?: string;
}

export function WindowDock({ windows, className }: WindowDockProps) {
  const { focusWindow, minimizeWindow } = useWindowManager();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const getIconScale = (index: number) => {
    if (hoveredIndex === null) return 1;

    const distance = Math.abs(index - hoveredIndex);

    if (distance === 0) return 1.4; // Hovered item
    if (distance === 1) return 1.2; // Adjacent items
    if (distance === 2) return 1.1; // Next adjacent items

    return 1; // Other items
  };

  const getIconColor = (type: WindowConfig['type']) => {
    switch (type) {
      case 'command':
        return 'bg-gits-green';
      case 'process':
        return 'bg-gits-amber';
      case 'monitor':
        return 'bg-gits-purple';
      case 'code':
        return 'bg-gits-cyan';
      case 'preview':
        return 'bg-gits-orange';
      default:
        return 'bg-gits-cyan';
    }
  };

  const getIconSymbol = (type: WindowConfig['type']) => {
    switch (type) {
      case 'command':
        return '❯';
      case 'process':
        return '⚡';
      case 'monitor':
        return '◉';
      case 'code':
        return '</>';
      case 'preview':
        return '◻';
      default:
        return '•';
    }
  };

  return (
    <div
      className={cn(
        'fixed right-0 top-1/2 -translate-y-1/2 z-40',
        'flex flex-col items-center gap-3 py-6 px-2',
        'bg-gits-dark-secondary/80 backdrop-blur-md',
        'rounded-l-lg',
        'dock-container',
        className
      )}
    >
      {windows.map((window, index) => {
        const scale = getIconScale(index);
        const isMinimized = window.isMinimized;

        return (
          <div
            key={window.id}
            className="dock-icon-wrapper relative"
            style={{
              transform: `scale(${scale})`,
              transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
              marginTop: index === 0 ? 0 : scale > 1 ? `${(scale - 1) * 8}px` : 0,
              marginBottom: scale > 1 ? `${(scale - 1) * 8}px` : 0,
            }}
            onMouseEnter={() => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex(null)}
          >
            <button
              onClick={() => focusWindow(window.id)}
              onDoubleClick={() => minimizeWindow(window.id)}
              className={cn(
                'dock-icon relative',
                'w-12 h-12 rounded-lg',
                'flex items-center justify-center',
                'transition-all duration-300',
                'font-mono text-sm font-bold',
                'cursor-pointer',
                getIconColor(window.type),
                isMinimized
                  ? 'opacity-40 hover:opacity-70'
                  : 'opacity-90 hover:opacity-100',
                'hover:shadow-lg',
              )}
              style={{
                boxShadow: scale > 1
                  ? `0 0 ${scale * 15}px ${scale * 5}px rgba(0, 255, 209, 0.4)`
                  : '0 0 5px rgba(0, 255, 209, 0.2)',
              }}
              title={window.title}
            >
              <span className="text-gits-dark">
                {getIconSymbol(window.type)}
              </span>

              {/* Activity indicator for focused window */}
              {!isMinimized && (
                <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-6 bg-gits-green rounded-full animate-pulse" />
              )}
            </button>

            {/* Tooltip on hover */}
            {hoveredIndex === index && (
              <div className="absolute right-full mr-3 top-1/2 -translate-y-1/2 whitespace-nowrap">
                <div className="bg-gits-dark-secondary border border-gits-cyan px-3 py-1 rounded text-xs text-gits-cyan font-mono">
                  {window.title}
                </div>
                {/* Arrow pointing to icon */}
                <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-0 h-0 border-l-4 border-l-gits-cyan border-t-4 border-t-transparent border-b-4 border-b-transparent" />
              </div>
            )}
          </div>
        );
      })}

      {windows.length === 0 && (
        <div className="text-gits-cyan/40 text-xs font-mono text-center px-2">
          No windows
        </div>
      )}
    </div>
  );
}