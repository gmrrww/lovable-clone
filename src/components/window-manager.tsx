'use client';

import { createContext, useContext, useState, useCallback, ReactNode, useRef } from 'react';
import posthog from 'posthog-js';

export interface WindowConfig {
  id: string;
  title: string;
  type: 'command' | 'process' | 'monitor' | 'code' | 'preview';
  position: { x: number; y: number };
  size: { width: number; height: number };
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
  data?: Record<string, unknown>;
  splitLayout?: 'none' | 'horizontal' | 'vertical';
  splitPanes?: Array<{ type: 'command' | 'process' | 'monitor' | 'code' | 'preview'; data?: Record<string, unknown> }>;
  focusedPaneIndex?: number;
}

interface WindowManagerContextType {
  windows: WindowConfig[];
  focusedWindowId: string | null;
  createWindow: (config: Omit<WindowConfig, 'id' | 'zIndex'>) => string;
  closeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  updateWindow: (id: string, updates: Partial<WindowConfig>) => void;
  minimizeWindow: (id: string) => void;
  maximizeWindow: (id: string) => void;
  getNextZIndex: () => number;
  splitWindow: (id: string, direction: 'horizontal' | 'vertical') => void;
  focusPane: (windowId: string, paneIndex: number) => void;
  closePane: (windowId: string, paneIndex: number) => void;
}

const WindowManagerContext = createContext<WindowManagerContextType | null>(null);

export const useWindowManager = () => {
  const context = useContext(WindowManagerContext);
  if (!context) {
    throw new Error('useWindowManager must be used within WindowManagerProvider');
  }
  return context;
};

interface WindowManagerProviderProps {
  children: ReactNode;
}

export function WindowManagerProvider({ children }: WindowManagerProviderProps) {
  const [windows, setWindows] = useState<WindowConfig[]>([]);
  const [focusedWindowId, setFocusedWindowId] = useState<string | null>(null);
  const [nextZIndex, setNextZIndex] = useState(1000);
  const nextWindowIdRef = useRef(1001);

  const getNextZIndex = useCallback(() => {
    setNextZIndex(prev => prev + 1);
    return nextZIndex;
  }, [nextZIndex]);

  const createWindow = useCallback((config: Omit<WindowConfig, 'id' | 'zIndex'>) => {
    const id = nextWindowIdRef.current.toString();
    nextWindowIdRef.current += 1;

    const newWindow: WindowConfig = {
      ...config,
      id,
      zIndex: getNextZIndex(),
    };

    posthog.capture('window_created', {
      window_id: id,
      window_type: config.type,
      window_title: config.title,
    });

    setWindows(prev => [...prev, newWindow]);
    setFocusedWindowId(id);
    return id;
  }, [getNextZIndex]);

  const closeWindow = useCallback((id: string) => {
    setWindows(prev => prev.filter(w => w.id !== id));
    setFocusedWindowId(prev => prev === id ? null : prev);
  }, []);

  const focusWindow = useCallback((id: string) => {
    const newZIndex = getNextZIndex();
    setWindows(prev =>
      prev.map(w =>
        w.id === id
          ? { ...w, zIndex: newZIndex, isMinimized: false }
          : w
      )
    );
    setFocusedWindowId(id);
  }, [getNextZIndex]);

  const updateWindow = useCallback((id: string, updates: Partial<WindowConfig>) => {
    setWindows(prev =>
      prev.map(w =>
        w.id === id ? { ...w, ...updates } : w
      )
    );
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    setWindows(prev =>
      prev.map(w =>
        w.id === id ? { ...w, isMinimized: true, isMaximized: false } : w
      )
    );
    setFocusedWindowId(prev => prev === id ? null : prev);
  }, []);

  const maximizeWindow = useCallback((id: string) => {
    setWindows(prev =>
      prev.map(w =>
        w.id === id
          ? {
              ...w,
              isMaximized: !w.isMaximized,
              isMinimized: false,
              position: w.isMaximized ? w.position : { x: 0, y: 0 },
              size: w.isMaximized ? w.size : { width: window.innerWidth, height: window.innerHeight - 40 }
            }
          : w
      )
    );
  }, []);

  const splitWindow = useCallback((id: string, direction: 'horizontal' | 'vertical') => {
    posthog.capture('window_split', {
      window_id: id,
      split_direction: direction,
    });
    setWindows(prev =>
      prev.map(w =>
        w.id === id
          ? {
              ...w,
              splitLayout: direction,
              splitPanes: w.splitPanes || [
                { type: w.type, data: w.data },
                { type: 'command', data: {} }
              ],
              focusedPaneIndex: 1 // Focus the newly created pane
            }
          : w
      )
    );
  }, []);

  const focusPane = useCallback((windowId: string, paneIndex: number) => {
    setWindows(prev =>
      prev.map(w =>
        w.id === windowId
          ? { ...w, focusedPaneIndex: paneIndex }
          : w
      )
    );
    // Also focus the window if it's not already focused
    if (focusedWindowId !== windowId) {
      focusWindow(windowId);
    }
  }, [focusedWindowId, focusWindow]);

  const closePane = useCallback((windowId: string, paneIndex: number) => {
    setWindows(prev =>
      prev.map(w => {
        if (w.id !== windowId || !w.splitPanes || w.splitPanes.length <= 1) {
          return w;
        }

        // Remove the pane at the specified index
        const newPanes = w.splitPanes.filter((_, idx) => idx !== paneIndex);

        // If only one pane left, unsplit the window
        if (newPanes.length === 1) {
          return {
            ...w,
            type: newPanes[0].type,
            data: newPanes[0].data,
            splitLayout: undefined,
            splitPanes: undefined,
            focusedPaneIndex: undefined
          };
        }

        // Otherwise, keep the split with remaining panes
        return {
          ...w,
          splitPanes: newPanes,
          // Adjust focused pane index if needed
          focusedPaneIndex: w.focusedPaneIndex === paneIndex
            ? Math.max(0, paneIndex - 1)
            : w.focusedPaneIndex !== undefined && w.focusedPaneIndex > paneIndex
              ? w.focusedPaneIndex - 1
              : w.focusedPaneIndex
        };
      })
    );
  }, []);

  const contextValue: WindowManagerContextType = {
    windows,
    focusedWindowId,
    createWindow,
    closeWindow,
    focusWindow,
    updateWindow,
    minimizeWindow,
    maximizeWindow,
    getNextZIndex,
    splitWindow,
    focusPane,
    closePane,
  };

  return (
    <WindowManagerContext.Provider value={contextValue}>
      {children}
    </WindowManagerContext.Provider>
  );
}

export default WindowManagerProvider;
