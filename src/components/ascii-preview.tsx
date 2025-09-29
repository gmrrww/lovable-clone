'use client';

import { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface ASCIIPreviewProps {
  url?: string;
  className?: string;
  chatData?: {
    id: string;
    demo: string;
    description?: string;
    timestamp?: Date;
  };
}

export function ASCIIPreview({ url, className, chatData }: ASCIIPreviewProps) {
  const [iframeError, setIframeError] = useState(false);
  const [resolution, setResolution] = useState({ cols: 80, rows: 24 });
  const contentRef = useRef<HTMLDivElement>(null);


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