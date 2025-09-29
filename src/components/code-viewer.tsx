'use client';

import { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface CodeFile {
  name: string;
  content: string;
  language: string;
  size: number;
}

interface CodeViewerProps {
  files?: CodeFile[];
  currentFile?: string;
  mode?: 'syntax' | 'raw' | 'tree';
  className?: string;
}

export function CodeViewer({
  files = [],
  currentFile,
  mode = 'syntax',
  className
}: CodeViewerProps) {
  const [selectedFile, setSelectedFile] = useState<string>(currentFile || files[0]?.name || '');
  const [viewMode, setViewMode] = useState<'syntax' | 'raw' | 'tree'>(mode);
  const [searchTerm, setSearchTerm] = useState('');
  const [lineNumbers, setLineNumbers] = useState(true);
  const contentRef = useRef<HTMLDivElement>(null);

  const currentFileData = files.find(f => f.name === selectedFile);

  useEffect(() => {
    if (currentFile && files.find(f => f.name === currentFile)) {
      setSelectedFile(currentFile);
    }
  }, [currentFile, files]);

  const highlightSyntax = (code: string, language: string) => {
    const keywords = {
      tsx: ['import', 'export', 'function', 'const', 'let', 'var', 'return', 'if', 'else', 'for', 'while', 'interface', 'type', 'class'],
      ts: ['import', 'export', 'function', 'const', 'let', 'var', 'return', 'if', 'else', 'for', 'while', 'interface', 'type', 'class'],
      js: ['import', 'export', 'function', 'const', 'let', 'var', 'return', 'if', 'else', 'for', 'while', 'class'],
      css: ['@import', '@media', 'color', 'background', 'display', 'position', 'margin', 'padding']
    };

    const langKeywords = keywords[language as keyof typeof keywords] || [];

    let highlighted = code;

    // Highlight keywords
    langKeywords.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'g');
      highlighted = highlighted.replace(regex, `<span class="text-gits-purple">${keyword}</span>`);
    });

    // Highlight strings
    highlighted = highlighted.replace(/(["'`])((?:\\.|(?!\1)[^\\])*?)\1/g,
      '<span class="text-gits-green">$1$2$1</span>');

    // Highlight comments
    highlighted = highlighted.replace(/(\/\/.*$|\/\*[\s\S]*?\*\/)/gm,
      '<span class="text-gits-cyan/60">$1</span>');

    // Highlight numbers
    highlighted = highlighted.replace(/\b\d+\.?\d*\b/g,
      '<span class="text-gits-amber">$&</span>');

    // Highlight JSX tags
    if (language === 'tsx' || language === 'jsx') {
      highlighted = highlighted.replace(/(<\/?[a-zA-Z][a-zA-Z0-9]*)/g,
        '<span class="text-gits-orange">$1</span>');
      highlighted = highlighted.replace(/(\/?>)/g,
        '<span class="text-gits-orange">$1</span>');
    }

    return highlighted;
  };

  const renderFileTree = () => {
    const tree: { [key: string]: string[] } = {};

    files.forEach(file => {
      const parts = file.name.split('/');
      const dir = parts.slice(0, -1).join('/') || 'root';
      if (!tree[dir]) tree[dir] = [];
      tree[dir].push(file.name);
    });

    return (
      <div className="font-mono text-sm space-y-1">
        {Object.entries(tree).map(([dir, fileList]) => (
          <div key={dir} className="space-y-1">
            <div className="text-gits-cyan font-bold">
              📁 {dir === 'root' ? '/' : dir}
            </div>
            {fileList.map(fileName => (
              <div
                key={fileName}
                className={cn(
                  'ml-4 cursor-pointer hover:text-gits-cyan transition-colors',
                  selectedFile === fileName ? 'text-gits-green' : 'text-gits-cyan/70'
                )}
                onClick={() => setSelectedFile(fileName)}
              >
                📄 {fileName.split('/').pop()}
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  };

  const renderContent = () => {
    if (!currentFileData) {
      return (
        <div className="flex items-center justify-center h-full text-gits-cyan/60">
          <div className="text-center space-y-4">
            <div className="text-4xl">📄</div>
            <div>NO FILE SELECTED</div>
            <div className="text-xs">Select a file from the list or load content</div>
          </div>
        </div>
      );
    }

    if (viewMode === 'tree') {
      return renderFileTree();
    }

    const lines = currentFileData.content.split('\n');
    const filteredLines = searchTerm
      ? lines.map((line, idx) => ({ line, idx })).filter(({ line }) =>
          line.toLowerCase().includes(searchTerm.toLowerCase()))
      : lines.map((line, idx) => ({ line, idx }));

    return (
      <div className="font-mono text-sm">
        {filteredLines.map(({ line, idx }) => (
          <div key={idx} className="flex hover:bg-gits-cyan/5 transition-colors">
            {lineNumbers && (
              <div className="text-gits-cyan/40 text-right pr-4 select-none shrink-0 w-12">
                {(idx + 1).toString().padStart(3, ' ')}
              </div>
            )}
            <div className="flex-1 pr-4">
              {viewMode === 'syntax' ? (
                <div
                  dangerouslySetInnerHTML={{
                    __html: highlightSyntax(line, currentFileData.language)
                  }}
                />
              ) : (
                <div className="text-gits-cyan">{line}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'tsx': case 'jsx': return '⚛️';
      case 'ts': case 'js': return '📜';
      case 'css': case 'scss': return '🎨';
      case 'json': return '📋';
      case 'md': return '📝';
      default: return '📄';
    }
  };

  return (
    <div className={cn('h-full flex flex-col bg-gits-dark font-mono', className)}>
      {/* Header */}
      <div className="border-b border-gits-cyan/30 p-3 bg-gits-dark-secondary">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="px-2 py-1 bg-gits-dark border border-gits-cyan text-gits-cyan text-xs">
              CODE VIEWER
            </div>
            <div className="flex gap-1">
              {(['syntax', 'raw', 'tree'] as const).map(modeOption => (
                <button
                  key={modeOption}
                  className={cn(
                    'px-2 py-1 text-xs border transition-colors',
                    viewMode === modeOption
                      ? 'border-gits-cyan text-gits-cyan bg-gits-cyan/10'
                      : 'border-gits-cyan/40 text-gits-cyan/60 hover:border-gits-cyan/70'
                  )}
                  onClick={() => setViewMode(modeOption)}
                >
                  {modeOption.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-gits-cyan/70">
              <input
                type="checkbox"
                checked={lineNumbers}
                onChange={(e) => setLineNumbers(e.target.checked)}
                className="accent-gits-cyan"
              />
              LINE #
            </label>
            <div className="text-xs text-gits-cyan/60">
              FILES: {files.length} | SIZE: {currentFileData?.size || 0}B
            </div>
          </div>
        </div>

        {/* Search bar */}
        {currentFileData && viewMode !== 'tree' && (
          <div className="mt-2 flex items-center gap-2">
            <input
              type="text"
              placeholder="Search in file..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 bg-gits-dark border border-gits-cyan/30 text-gits-cyan text-xs px-2 py-1 focus:border-gits-cyan focus:outline-none"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="text-gits-cyan/60 hover:text-gits-cyan text-xs px-2 py-1 border border-gits-cyan/30"
              >
                CLEAR
              </button>
            )}
          </div>
        )}
      </div>

      {/* File tabs */}
      {files.length > 1 && (
        <div className="border-b border-gits-cyan/30 p-2 bg-gits-dark-secondary/50 overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {files.map(file => (
              <button
                key={file.name}
                className={cn(
                  'px-3 py-1 text-xs border transition-colors whitespace-nowrap flex items-center gap-1',
                  selectedFile === file.name
                    ? 'border-gits-cyan text-gits-cyan bg-gits-cyan/10'
                    : 'border-gits-cyan/30 text-gits-cyan/70 hover:border-gits-cyan/50'
                )}
                onClick={() => setSelectedFile(file.name)}
              >
                <span>{getFileIcon(file.name)}</span>
                <span>{file.name.split('/').pop()}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* File content */}
      <div className="flex-1 overflow-hidden">
        <div
          ref={contentRef}
          className="h-full overflow-auto p-4 scan-lines"
        >
          {renderContent()}
        </div>
      </div>

      {/* Status bar */}
      <div className="border-t border-gits-cyan/30 p-2 bg-gits-dark-secondary text-xs text-gits-cyan/60 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {currentFileData && (
            <>
              <span>📄 {currentFileData.name}</span>
              <span>📏 {currentFileData.content.split('\n').length} lines</span>
              <span>🔤 {currentFileData.language.toUpperCase()}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span>MODE: {viewMode.toUpperCase()}</span>
          {searchTerm && <span>SEARCH: &quot;{searchTerm}&quot;</span>}
        </div>
      </div>
    </div>
  );
}

// Example usage helper
export const createCodeFiles = (chatResult: { demo?: string; id?: string }): CodeFile[] => {
  // This would parse the v0 result and extract code files
  // For now, return mock data
  if (!chatResult?.demo) return [];

  return [
    {
      name: 'components/App.tsx',
      content: `import React from 'react';
import { Button } from './ui/button';

export default function App() {
  return (
    <div className="p-4">
      <h1>Generated Component</h1>
      <Button>Click me</Button>
    </div>
  );
}`,
      language: 'tsx',
      size: 256
    },
    {
      name: 'components/ui/button.tsx',
      content: `import React from 'react';
import { cn } from '@/lib/utils';

interface ButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

export function Button({ children, onClick, className }: ButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600",
        className
      )}
    >
      {children}
    </button>
  );
}`,
      language: 'tsx',
      size: 512
    }
  ];
};