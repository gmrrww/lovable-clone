'use client';

import posthog from 'posthog-js';
import { useRef, useState, useEffect, ReactNode, useCallback } from 'react';
import { useWindowManager, WindowConfig } from './window-manager';
import { cn } from '@/lib/utils';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/8bit/resizable';

interface TerminalWindowProps {
  window: WindowConfig;
  children: ReactNode;
  renderPane?: (paneIndex: number, paneType: string, paneData?: Record<string, unknown>) => ReactNode;
}

export function TerminalWindow({ window, children, renderPane }: TerminalWindowProps) {
  const { focusWindow, updateWindow, closeWindow, minimizeWindow, maximizeWindow, focusedWindowId, focusPane } = useWindowManager();
  const windowRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0 });

  const isFocused = focusedWindowId === window.id;

  // Memoized mouse move handler to prevent recreation
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging && !window.isMaximized) {
      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;

      updateWindow(window.id, {
        position: { x: Math.max(0, newX), y: Math.max(0, newY) }
      });
    }

    if (isResizing && !window.isMaximized) {
      e.preventDefault();
      const deltaX = e.clientX - resizeStart.x;
      const deltaY = e.clientY - resizeStart.y;

      // Calculate new dimensions with min/max bounds
      const maxWidth = globalThis.innerWidth - 100;
      const maxHeight = globalThis.innerHeight - 100;
      const newWidth = Math.min(maxWidth, Math.max(300, resizeStart.width + deltaX));
      const newHeight = Math.min(maxHeight, Math.max(200, resizeStart.height + deltaY));

      updateWindow(window.id, {
        size: { width: newWidth, height: newHeight }
      });
    }
  }, [isDragging, isResizing, dragStart, resizeStart, window.id, window.isMaximized, updateWindow]);

  // Memoized mouse up handler
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    setIsResizing(false);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  // Memoized escape handler to cancel resize/drag
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape' && (isDragging || isResizing)) {
      setIsDragging(false);
      setIsResizing(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
  }, [isDragging, isResizing]);

  useEffect(() => {
    if (isDragging || isResizing) {
      // Set global cursor and prevent text selection
      document.body.style.cursor = isResizing ? 'se-resize' : 'move';
      document.body.style.userSelect = 'none';

      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDragging, isResizing, handleMouseMove, handleMouseUp, handleKeyDown]);

  const handleHeaderMouseDown = (e: React.MouseEvent) => {
    // Don't start dragging if clicking on window control buttons
    const target = e.target as HTMLElement;
    if (target.closest('button')) {
      return;
    }

    if (e.target === headerRef.current || headerRef.current?.contains(e.target as Node)) {
      focusWindow(window.id);
      if (!window.isMaximized) {
        setIsDragging(true);
        setDragStart({
          x: e.clientX - window.position.x,
          y: e.clientY - window.position.y
        });
      }
    }
  };

  const handleResizeMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.isMaximized) {
      focusWindow(window.id);
      setIsResizing(true);
      setResizeStart({
        x: e.clientX,
        y: e.clientY,
        width: window.size.width,
        height: window.size.height
      });
    }
  };

  const handleDoubleClick = () => {
    posthog.capture('window_maximized_by_double_click', {
      window_id: window.id,
      window_title: window.title,
      is_maximized: !window.isMaximized
    });
    maximizeWindow(window.id);
  };

  if (window.isMinimized) {
    return null;
  }

  const style = window.isMaximized
    ? { top: 0, left: 0, width: '100vw', height: 'calc(100vh - 40px)' }
    : {
        top: window.position.y,
        left: window.position.x,
        width: window.size.width,
        height: window.size.height
      };

  const handleWindowClick = () => {
    // Focus window on any click to bring it to the front
    if (!isDragging && !isResizing) {
      focusWindow(window.id);
    }
  };

  return (
    <div
      ref={windowRef}
      className={cn(
        'absolute bg-gits-dark border-2 border-gits-cyan shadow-[0_0_20px_rgba(0,255,209,0.3)] rounded-lg overflow-hidden',
        'backdrop-blur-sm bg-gits-dark/95',
        isFocused ? 'border-gits-cyan shadow-[0_0_30px_rgba(0,255,209,0.5)]' : 'border-gits-cyan/40 shadow-[0_0_10px_rgba(0,255,209,0.2)]',
        (isDragging || isResizing) && 'select-none',
        isDragging && 'cursor-move',
        'transition-shadow duration-200'
      )}
      style={{
        ...style,
        zIndex: window.zIndex,
        userSelect: (isDragging || isResizing) ? 'none' : undefined,
      }}
      onMouseDown={handleWindowClick}
      onClick={handleWindowClick}
    >
      {/* Window Header */}
      <div
        ref={headerRef}
        className={cn(
          'h-8 bg-gits-dark-secondary border-b border-gits-cyan/30 flex items-center justify-between px-3 cursor-move select-none',
          'hover:bg-gits-dark-secondary/80 transition-colors',
          isFocused ? 'bg-gits-dark-secondary' : 'bg-gits-dark-secondary/60'
        )}
        onMouseDown={handleHeaderMouseDown}
        onDoubleClick={handleDoubleClick}
      >
        {/* Window Title */}
        <div className="flex items-center gap-2">
          <div className={cn(
            'w-2 h-2 rounded-full',
            window.type === 'command' && 'bg-gits-green',
            window.type === 'process' && 'bg-gits-amber',
            window.type === 'monitor' && 'bg-gits-purple',
            window.type === 'code' && 'bg-gits-cyan',
            window.type === 'preview' && 'bg-gits-orange'
          )} />
          <span className={cn(
            'text-xs font-mono tracking-wider',
            isFocused ? 'text-gits-cyan' : 'text-gits-cyan/60'
          )}>
            {window.title}
          </span>
        </div>

        {/* Window Controls */}
        <div className="flex items-center gap-1">
          <button
            className="w-4 h-4 rounded-full bg-gits-amber hover:bg-gits-amber/80 transition-colors flex items-center justify-center"
            onClick={(e) => {
              e.stopPropagation();
              posthog.capture('window_control_clicked', {
                window_id: window.id,
                window_title: window.title,
                action: 'minimize'
              });
              minimizeWindow(window.id);
            }}
          >
            <div className="w-1.5 h-0.5 bg-gits-dark rounded-full" />
          </button>
          <button
            className="w-4 h-4 rounded-full bg-gits-green hover:bg-gits-green/80 transition-colors flex items-center justify-center"
            onClick={(e) => {
              e.stopPropagation();
              posthog.capture('window_control_clicked', {
                window_id: window.id,
                window_title: window.title,
                action: 'maximize'
              });
              maximizeWindow(window.id);
            }}
          >
            <div className={cn(
              'w-1.5 h-1.5 border border-gits-dark rounded-sm',
              window.isMaximized ? 'bg-gits-dark' : 'bg-transparent'
            )} />
          </button>
          <button
            className="w-4 h-4 rounded-full bg-gits-red hover:bg-gits-red/80 transition-colors flex items-center justify-center"
            onClick={(e) => {
              e.stopPropagation();
              posthog.capture('window_control_clicked', {
                window_id: window.id,
                window_title: window.title,
                action: 'close'
              });
              closeWindow(window.id);
            }}
          >
            <div className="w-1.5 h-0.5 bg-gits-dark rotate-45 absolute" />
            <div className="w-1.5 h-0.5 bg-gits-dark -rotate-45 absolute" />
          </button>
        </div>
      </div>

      {/* Window Content */}
      <div className="flex-1 overflow-hidden h-[calc(100%-32px)]">
        {window.splitLayout && window.splitLayout !== 'none' && window.splitPanes && renderPane ? (
          <ResizablePanelGroup
            direction={window.splitLayout}
            autoSaveId={`terminal-split-${window.id}`}
          >
            {window.splitPanes.flatMap((pane, index, panes) => {
              const panel = (
                <ResizablePanel
                  key={`panel-${index}`}
                  defaultSize={50}
                  minSize={20}
                >
                  <div
                    className="h-full overflow-hidden cursor-pointer"
                    onClick={() => focusPane(window.id, index)}
                  >
                    {renderPane(index, pane.type, pane.data)}
                  </div>
                </ResizablePanel>
              );

              // Add handle between panels, but not after the last one
              if (index < panes.length - 1) {
                return [panel, <ResizableHandle key={`handle-${index}`} />];
              }
              return [panel];
            })}
          </ResizablePanelGroup>
        ) : (
          children
        )}
      </div>

      {/* Resize Handle */}
      {!window.isMaximized && (
        <div
          className={cn(
            'absolute bottom-0 right-0 w-6 h-6 cursor-se-resize transition-colors z-10',
            'bg-gits-cyan/20 hover:bg-gits-cyan/40',
            isResizing && 'bg-gits-cyan/60'
          )}
          onMouseDown={handleResizeMouseDown}
        >
          <div className="absolute bottom-1 right-1 w-3 h-3 border-b-2 border-r-2 border-gits-cyan/80" />
        </div>
      )}

      {/* Scan lines effect */}
      <div className="absolute inset-0 scan-lines opacity-10 pointer-events-none" />

      {/* Holographic effect */}
      <div className="absolute inset-0 holographic opacity-5 pointer-events-none" />
    </div>
  );
}
