'use client';

import posthog from 'posthog-js';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';

// Mock example code files to show what would be generated
const MOCK_CODE_FILES = [
  {
    name: 'app/page.tsx',
    content: `'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function HomePage() {
  const [count, setCount] = useState(0);

  return (
    <div className="min-h-screen p-8 bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-4xl mx-auto space-y-6">
        <h1 className="text-4xl font-bold">Welcome to Your App</h1>

        <Card className="p-6">
          <h2 className="text-2xl font-semibold mb-4">Interactive Counter</h2>
          <p className="mb-4">Current count: {count}</p>
          <Button onClick={() => setCount(count + 1)}>
            Increment
          </Button>
        </Card>
      </div>
    </div>
  );
}`,
    locked: false
  },
  {
    name: 'components/ui/button.tsx',
    content: `import { cn } from '@/lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'outline' | 'ghost';
}

export function Button({
  className,
  variant = 'default',
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'px-4 py-2 rounded-lg font-medium transition-colors',
        variant === 'default' && 'bg-blue-600 hover:bg-blue-700 text-white',
        variant === 'outline' && 'border-2 border-blue-600 text-blue-600 hover:bg-blue-50',
        variant === 'ghost' && 'hover:bg-gray-100',
        className
      )}
      {...props}
    />
  );
}`,
    locked: false
  },
  {
    name: 'components/ui/card.tsx',
    content: `import { cn } from '@/lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {}

export function Card({ className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-lg border bg-white shadow-sm',
        className
      )}
      {...props}
    />
  );
}`,
    locked: false
  },
  {
    name: 'lib/utils.ts',
    content: `import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}`,
    locked: false
  }
];

function DemoFallbackContent() {
  const searchParams = useSearchParams();
  const [description, setDescription] = useState('');

  useEffect(() => {
    // Get the description from search params if available
    const desc = searchParams.get('description') || 'Your App Concept';
    setDescription(desc);
  }, [searchParams]);

  // Listen for requests from parent window to send mock files
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.action === 'requestMockFiles') {
        // Send mock files to parent window
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({
            action: 'spawnCodeViewer',
            files: MOCK_CODE_FILES,
            title: 'DEMO_CODE'
          }, '*');
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-green-400 font-mono p-8">
      <div className="max-w-4xl mx-auto">
        <div className="border border-green-400/30 bg-black/50 rounded-lg p-6 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span className="ml-4 text-green-400">Service Temporarily Unavailable</span>
          </div>

          <div className="space-y-4">
            <div className="text-cyan-400 font-bold text-xl mb-4">
              ⚡ Concept Received: &quot;{description}&quot;
            </div>

            <div className="bg-black/70 p-4 rounded border border-green-400/20">
              <h3 className="text-yellow-400 font-bold mb-2">🚀 Concept Preview</h3>
              <p className="mb-4">
                Your app concept has been processed! In full mode, this would generate a complete, interactive application.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="border border-green-400/30 p-3 rounded">
                  <h4 className="text-cyan-400 font-semibold">📱 Frontend</h4>
                  <p className="text-sm">React + TypeScript + Tailwind CSS</p>
                </div>
                <div className="border border-green-400/30 p-3 rounded">
                  <h4 className="text-cyan-400 font-semibold">⚙️ Features</h4>
                  <p className="text-sm">Responsive design + Modern UI</p>
                </div>
              </div>

              <div className="bg-yellow-900/20 border border-yellow-400/30 p-3 rounded">
                <h4 className="text-yellow-400 font-semibold">💡 What&apos;s Next?</h4>
                <ul className="text-sm space-y-1 mt-2">
                  <li>• Full app generation requires active service credits</li>
                  <li>• Contact admin to restore full functionality</li>
                </ul>
              </div>
            </div>

            <div className="flex gap-4 mt-6">
              <button
                onClick={() => {
                  posthog.capture('demo_fallback_close_preview_clicked', { description });
                  // Try multiple methods to close the window/iframe
                  if (window.parent && window.parent !== window) {
                    // If in iframe, message parent to close
                    window.parent.postMessage({ action: 'close' }, '*');
                  } else if (window.opener) {
                    // If opened in popup, close and focus opener
                    window.opener.focus();
                    window.close();
                  } else {
                    // Fallback - go back in history or close tab
                    if (window.history.length > 1) {
                      window.history.back();
                    } else {
                      window.close();
                    }
                  }
                }}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-black font-semibold rounded transition-colors"
              >
                Close Preview
              </button>
              <button
                onClick={() => {
                  posthog.capture('demo_fallback_request_credits_clicked', { description });
                  window.open('mailto:credit-request@q007.com?subject=Service Credits Request', '_blank')
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded transition-colors"
              >
                Request Credits
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center text-green-400/70 text-sm">
          <p>Service temporarily unavailable - Full functionality will return when restored</p>
        </div>
      </div>
    </div>
  );
}

export default function DemoFallback() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-green-400 font-mono p-8 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-green-400 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p>Loading preview...</p>
        </div>
      </div>
    }>
      <DemoFallbackContent />
    </Suspense>
  );
}
