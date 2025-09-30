'use client';

import { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useWindowManager } from './window-manager';
import { createCodeFiles } from './code-viewer';

interface ASCIIPreviewProps {
  url?: string;
  className?: string;
  windowId?: string;
  chatData?: {
    id: string;
    demo: string;
    description?: string;
    timestamp?: Date;
    files?: Array<{
      name: string;
      content: string;
      locked: boolean;
    }>;
  };
}

export function ASCIIPreview({ url, className, windowId, chatData }: ASCIIPreviewProps) {
  const [iframeError, setIframeError] = useState(false);
  const [resolution, setResolution] = useState({ cols: 80, rows: 24 });
  const contentRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { createWindow, focusWindow } = useWindowManager();

  const handleSpawnCodeViewer = () => {
    // Check if this is demo mode (no files available)
    const isDemoMode = !chatData?.files || chatData.files.length === 0;

    if (isDemoMode) {
      // For demo mode, send postMessage to request mock files from iframe
      const iframe = contentRef.current?.querySelector('iframe');
      if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage({ action: 'requestMockFiles' }, '*');
      }
      return;
    }

    // For regular mode with actual files
    const codeFiles = createCodeFiles(chatData.files);
    createWindow({
      title: `CODE_${chatData.id.slice(0, 6).toUpperCase()}`,
      type: 'code',
      position: { x: 250, y: 80 },
      size: { width: 650, height: 500 },
      isMinimized: false,
      isMaximized: false,
      data: { files: codeFiles }
    });
  };


  // Calculate window resolution based on container size
  useEffect(() => {
    const updateResolution = () => {
      if (contentRef.current) {
        const container = contentRef.current;
        const width = container.clientWidth;
        const height = container.clientHeight;

        // Display actual pixel dimensions instead of character-based cols/rows
        setResolution({ cols: width, rows: height });
      }
    };

    // Update on mount and resize
    updateResolution();

    const resizeObserver = new ResizeObserver(updateResolution);
    if (contentRef.current) {
      resizeObserver.observe(contentRef.current);
    }

    return () => resizeObserver.disconnect();
  }, []);

  // Detect when iframe is clicked and bring window to foreground
  useEffect(() => {
    if (!windowId) return;

    const handleWindowBlur = () => {
      // Check if the iframe has focus after a small delay
      setTimeout(() => {
        const iframe = iframeRef.current;
        if (iframe && document.activeElement === iframe) {
          focusWindow(windowId);
        }
      }, 0);
    };

    window.addEventListener('blur', handleWindowBlur);
    return () => window.removeEventListener('blur', handleWindowBlur);
  }, [windowId, focusWindow]);


  const renderContent = () => {
    const previewUrl = url || chatData?.demo;

    if (!previewUrl) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center space-y-4">
            <div className="text-gits-red text-4xl">⚠</div>
            <div className="text-gits-red">NO URL AVAILABLE</div>
            <div className="text-gits-cyan/60 text-sm">Generate an app first to see preview</div>
          </div>
        </div>
      );
    }

    if (iframeError) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center space-y-4">
            <div className="text-gits-amber text-4xl">🔒</div>
            <div className="text-gits-amber">IFRAME BLOCKED</div>
            <div className="text-gits-cyan/60 text-sm mb-4">Content cannot be displayed in frame</div>
            <button
              onClick={() => window.open(previewUrl, '_blank')}
              className="px-4 py-2 bg-gits-dark border border-gits-green text-gits-green hover:bg-gits-green hover:text-gits-dark transition-colors"
            >
              OPEN IN NEW TAB
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="h-full flex flex-col">
        {/* Iframe Status Bar */}
        <div className="border-b border-gits-cyan/30 p-2 bg-gits-dark-secondary text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-gits-green rounded-full animate-pulse"></div>
              <span className="text-gits-cyan">LIVE</span>
            </div>
            <div className="text-gits-cyan/60">
              {previewUrl.slice(0, 40)}...
            </div>
          </div>
        </div>

        {/* Iframe Container */}
        <div className="flex-1 relative">
          <iframe
            ref={iframeRef}
            src={previewUrl}
            className="w-full h-full border-2 border-gits-cyan/20 bg-white"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation allow-downloads"
            onError={() => setIframeError(true)}
            onLoad={() => setIframeError(false)}
            title="Live Preview"
            style={{
              filter: 'contrast(1.1) brightness(0.95)',
              boxShadow: 'inset 0 0 20px rgba(0, 255, 209, 0.1)'
            }}
          />

          {/* Cyberpunk overlay effects */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-gits-cyan/30 to-transparent"></div>
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-gits-cyan/30 to-transparent"></div>
            <div className="absolute top-0 bottom-0 left-0 w-1 bg-gradient-to-b from-transparent via-gits-cyan/30 to-transparent"></div>
            <div className="absolute top-0 bottom-0 right-0 w-1 bg-gradient-to-b from-transparent via-gits-cyan/30 to-transparent"></div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={cn('h-full flex flex-col bg-gits-dark', className)}>
      {/* Header */}
      <div className="border-b border-gits-cyan/30 p-3 bg-gits-dark-secondary">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="px-2 py-1 bg-gits-dark border border-gits-green text-gits-green text-xs">
              LIVE PREVIEW
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-gits-cyan/60">
            {(url || chatData?.demo) && (
              <button
                onClick={handleSpawnCodeViewer}
                className="px-2 py-1 bg-gits-dark border border-gits-cyan text-gits-cyan hover:bg-gits-cyan hover:text-gits-dark transition-colors"
              >
                VIEW CODE
              </button>
            )}
            {(url || chatData?.demo) && (
              <button
                onClick={() => window.open(url || chatData?.demo, '_blank')}
                className="px-2 py-1 bg-gits-dark border border-gits-green text-gits-green hover:bg-gits-green hover:text-gits-dark transition-colors"
              >
                OPEN BROWSER
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div ref={contentRef} className="flex-1 overflow-auto p-4 scan-lines">
        {renderContent()}
      </div>

      {/* Footer */}
      <div className="border-t border-gits-cyan/30 p-2 bg-gits-dark-secondary text-xs text-gits-cyan/60 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span>📊 RESOLUTION: {resolution.cols}x{resolution.rows}</span>
        </div>
        <div className="flex items-center gap-2">
          <span>STATUS: {iframeError ? 'ERROR' : 'READY'}</span>
        </div>
      </div>
    </div>
  );
}