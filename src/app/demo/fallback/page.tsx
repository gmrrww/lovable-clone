'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';

function DemoFallbackContent() {
  const searchParams = useSearchParams();
  const [description, setDescription] = useState('');

  useEffect(() => {
    // Get the description from search params if available
    const desc = searchParams.get('description') || 'Your App Concept';
    setDescription(desc);
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-green-400 font-mono p-8">
      <div className="max-w-4xl mx-auto">
        <div className="border border-green-400/30 bg-black/50 rounded-lg p-6 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span className="ml-4 text-green-400">DEMO MODE - Service Temporarily Unavailable</span>
          </div>

          <div className="space-y-4">
            <div className="text-cyan-400 font-bold text-xl mb-4">
              ⚡ Concept Received: &quot;{description}&quot;
            </div>

            <div className="bg-black/70 p-4 rounded border border-green-400/20">
              <h3 className="text-yellow-400 font-bold mb-2">🚀 Demo Preview</h3>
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
                onClick={() => window.open('mailto:credit-request@q007.com?subject=Service Credits Request', '_blank')}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded transition-colors"
              >
                Request Credits
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center text-green-400/70 text-sm">
          <p>Demo Mode Active - Full functionality will return when service is restored</p>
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
          <p>Loading demo...</p>
        </div>
      </div>
    }>
      <DemoFallbackContent />
    </Suspense>
  );
}