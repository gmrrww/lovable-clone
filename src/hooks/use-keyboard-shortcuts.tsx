'use client';

import { useEffect, useCallback } from 'react';
import { useWindowManager } from '@/components/window-manager';


export function useKeyboardShortcuts() {
  const {
    windows,
    focusedWindowId,
    createWindow,
    closeWindow,
    focusWindow,
    minimizeWindow,
    maximizeWindow
  } = useWindowManager();

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    // Prevent shortcuts when typing in inputs
    if (event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement) {
      return;
    }

    const { key, ctrlKey, altKey, shiftKey, metaKey } = event;

    // Alt + Tab: Cycle through windows
    if (altKey && key === 'Tab') {
      event.preventDefault();
      const currentIndex = windows.findIndex(w => w.id === focusedWindowId);
      const nextIndex = (currentIndex + 1) % windows.length;
      if (windows[nextIndex]) {
        focusWindow(windows[nextIndex].id);
      }
      return;
    }

    // Alt + Shift + Tab: Cycle backwards through windows
    if (altKey && shiftKey && key === 'Tab') {
      event.preventDefault();
      const currentIndex = windows.findIndex(w => w.id === focusedWindowId);
      const prevIndex = currentIndex === 0 ? windows.length - 1 : currentIndex - 1;
      if (windows[prevIndex]) {
        focusWindow(windows[prevIndex].id);
      }
      return;
    }

    // Ctrl/Cmd shortcuts
    if (ctrlKey || metaKey) {
      switch (key) {
        case 'n':
          // Ctrl+N: New command terminal
          event.preventDefault();
          createWindow({
            title: `TERMINAL_${Date.now().toString().slice(-4)}`,
            type: 'command',
            position: { x: 100 + Math.random() * 200, y: 100 + Math.random() * 200 },
            size: { width: 700, height: 500 },
            isMinimized: false,
            isMaximized: false
          });
          break;

        case 'w':
          // Ctrl+W: Close focused window
          if (focusedWindowId) {
            event.preventDefault();
            closeWindow(focusedWindowId);
          }
          break;

        case 'm':
          // Ctrl+M: Minimize focused window
          if (focusedWindowId) {
            event.preventDefault();
            minimizeWindow(focusedWindowId);
          }
          break;

        case 'Enter':
          // Ctrl+Enter: Maximize/restore focused window
          if (focusedWindowId) {
            event.preventDefault();
            maximizeWindow(focusedWindowId);
          }
          break;

        case '1':
        case '2':
        case '3':
        case '4':
        case '5':
        case '6':
        case '7':
        case '8':
        case '9':
          // Ctrl+1-9: Focus window by index
          event.preventDefault();
          const windowIndex = parseInt(key) - 1;
          if (windows[windowIndex]) {
            focusWindow(windows[windowIndex].id);
          }
          break;

        default:
          break;
      }
    }

    // Alt shortcuts for spawning specific window types
    if (altKey && !ctrlKey && !shiftKey) {
      switch (key) {
        case 'p':
          // Alt+P: Spawn process monitor
          event.preventDefault();
          createWindow({
            title: `PROCESS_${Date.now().toString().slice(-4)}`,
            type: 'process',
            position: { x: 100 + Math.random() * 200, y: 100 + Math.random() * 200 },
            size: { width: 500, height: 400 },
            isMinimized: false,
            isMaximized: false
          });
          break;

        case 'c':
          // Alt+C: Spawn code viewer
          event.preventDefault();
          createWindow({
            title: `CODE_${Date.now().toString().slice(-4)}`,
            type: 'code',
            position: { x: 100 + Math.random() * 200, y: 100 + Math.random() * 200 },
            size: { width: 900, height: 700 },
            isMinimized: false,
            isMaximized: false,
            data: { files: [] }
          });
          break;

        case 'v':
          // Alt+V: Spawn neural visualizer
          event.preventDefault();
          createWindow({
            title: `NEURAL_${Date.now().toString().slice(-4)}`,
            type: 'neural',
            position: { x: 100 + Math.random() * 200, y: 100 + Math.random() * 200 },
            size: { width: 450, height: 350 },
            isMinimized: false,
            isMaximized: false
          });
          break;

        case 'r':
          // Alt+R: Spawn preview window
          event.preventDefault();
          createWindow({
            title: `PREVIEW_${Date.now().toString().slice(-4)}`,
            type: 'preview',
            position: { x: 100 + Math.random() * 200, y: 100 + Math.random() * 200 },
            size: { width: 850, height: 650 },
            isMinimized: false,
            isMaximized: false,
            data: { url: '' }
          });
          break;

        default:
          break;
      }
    }

    // F-key shortcuts
    switch (key) {
      case 'F11':
        // F11: Toggle fullscreen for focused window
        if (focusedWindowId) {
          event.preventDefault();
          maximizeWindow(focusedWindowId);
        }
        break;

      case 'F4':
        // Alt+F4: Close focused window
        if (altKey && focusedWindowId) {
          event.preventDefault();
          closeWindow(focusedWindowId);
        }
        break;

      default:
        break;
    }

    // Escape key
    if (key === 'Escape') {
      // Only minimize the focused window instead of all windows
      if (focusedWindowId) {
        const focusedWindow = windows.find(w => w.id === focusedWindowId);
        if (focusedWindow && !focusedWindow.isMinimized) {
          minimizeWindow(focusedWindowId);
        }
      }
    }

  }, [
    windows,
    focusedWindowId,
    createWindow,
    closeWindow,
    focusWindow,
    minimizeWindow,
    maximizeWindow
  ]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  // Return available shortcuts for help display
  const shortcuts = {
    'Alt + Tab': 'Cycle through windows',
    'Alt + Shift + Tab': 'Cycle backwards through windows',
    'Ctrl + N': 'New terminal window',
    'Ctrl + W': 'Close focused window',
    'Ctrl + M': 'Minimize focused window',
    'Ctrl + Enter': 'Maximize/restore focused window',
    'Ctrl + 1-9': 'Focus window by number',
    'Alt + P': 'Spawn process monitor',
    'Alt + C': 'Spawn code viewer',
    'Alt + V': 'Spawn neural visualizer',
    'Alt + R': 'Spawn preview window',
    'F11': 'Toggle fullscreen',
    'Alt + F4': 'Close focused window',
    'Escape': 'Minimize focused window'
  };

  return { shortcuts };
}