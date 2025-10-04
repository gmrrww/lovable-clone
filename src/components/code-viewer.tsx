'use client';

import { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import {
  ChevronRight,
  File,
  Folder,
  FolderOpen,
  FileCode,
  FileJson,
  FileText,
  X
} from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/8bit/resizable';
import posthog from 'posthog-js';

interface CodeFile {
  name: string;
  content: string;
  language: string;
  size: number;
}

interface FileTreeNode {
  name: string;
  type: 'file' | 'folder';
  path?: string;
  children?: FileTreeNode[];
}

interface CodeViewerProps {
  files?: CodeFile[];
  currentFile?: string;
  mode?: 'syntax' | 'raw';
  className?: string;
}

export function CodeViewer({
  files = [],
  currentFile,
  mode = 'syntax',
  className
}: CodeViewerProps) {
  const [selectedFile, setSelectedFile] = useState<string>(currentFile || files[0]?.name || '');
  const [openFiles, setOpenFiles] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'syntax' | 'raw'>(mode);
  const [searchTerm, setSearchTerm] = useState('');
  const [lineNumbers, setLineNumbers] = useState(true);
  const contentRef = useRef<HTMLDivElement>(null);

  const currentFileData = files.find(f => f.name === selectedFile);

  // Initialize with first file
  useEffect(() => {
    if (files.length > 0 && openFiles.length === 0) {
      const firstFile = currentFile || files[0]?.name;
      if (firstFile) {
        setOpenFiles([firstFile]);
        setSelectedFile(firstFile);
      }
    }
  }, [files, currentFile, openFiles.length]);

  useEffect(() => {
    if (currentFile && files.find(f => f.name === currentFile)) {
      setSelectedFile(currentFile);
      // Add to open files if not already there
      if (!openFiles.includes(currentFile)) {
        setOpenFiles(prev => [...prev, currentFile]);
      }
    }
  }, [currentFile, files, openFiles]);

  // Custom retro theme for syntax highlighter
  const retroTheme = {
    ...vscDarkPlus,
    'pre[class*="language-"]': {
      ...vscDarkPlus['pre[class*="language-"]'],
      background: 'transparent',
      margin: 0,
      padding: 0,
      fontSize: '0.875rem',
      lineHeight: '1.5',
    },
    'code[class*="language-"]': {
      ...vscDarkPlus['code[class*="language-"]'],
      background: 'transparent',
      color: '#00ffff', // gits-cyan
      fontSize: '0.875rem',
    },
  };

  // Build tree structure from flat file list
  const buildFileTree = () => {
    const root: FileTreeNode = { name: 'root', type: 'folder', children: [] };

    files.forEach(file => {
      const parts = file.name.split('/');
      let current = root;

      parts.forEach((part, idx) => {
        const isLast = idx === parts.length - 1;

        if (!current.children) current.children = [];

        let existing = current.children.find(c => c.name === part);

        if (!existing) {
          existing = {
            name: part,
            type: isLast ? 'file' : 'folder',
            path: parts.slice(0, idx + 1).join('/'),
            children: isLast ? undefined : [],
          };
          current.children.push(existing);
        }

        if (!isLast) current = existing;
      });
    });

    return root.children || [];
  };

  const handleFileSelect = (path: string) => {
    setSelectedFile(path);
    // Add to open files if not already there
    if (!openFiles.includes(path)) {
      setOpenFiles(prev => [...prev, path]);
    }
  };

  const handleFileOpen = (path: string) => {
    setSelectedFile(path);
    setViewMode('syntax');
    // Add to open files if not already there
    if (!openFiles.includes(path)) {
      setOpenFiles(prev => [...prev, path]);
    }
  };

  const handleCloseFile = (path: string, e: React.MouseEvent) => {
    e.stopPropagation();
    posthog.capture('code_viewer_file_closed', {
      file_name: path,
      open_file_count: openFiles.length - 1
    });
    const newOpenFiles = openFiles.filter(f => f !== path);
    setOpenFiles(newOpenFiles);

    // If closing the selected file, select another one
    if (selectedFile === path && newOpenFiles.length > 0) {
      setSelectedFile(newOpenFiles[newOpenFiles.length - 1]);
    }
  };

  const renderFileTree = () => {
    const tree = buildFileTree();

    return (
      <div className="font-mono text-sm space-y-1">
        {tree.map((node, idx) => (
          <FileTreeItem
            key={idx}
            node={node}
            selectedFile={selectedFile}
            onSelect={handleFileSelect}
            onOpen={handleFileOpen}
          />
        ))}
      </div>
    );
  };

  const renderContent = () => {
    if (!currentFileData) {
      return (
        <div className="flex items-center justify-center h-full text-gits-cyan/60">
          <div className="text-center space-y-4">
            <File className="w-16 h-16 mx-auto opacity-40" />
            <div>NO FILE SELECTED</div>
            <div className="text-xs">Select a file from the tree to view code</div>
          </div>
        </div>
      );
    }

    const content = searchTerm
      ? currentFileData.content
          .split('\n')
          .filter(line => line.toLowerCase().includes(searchTerm.toLowerCase()))
          .join('\n')
      : currentFileData.content;

    return (
      <div className="font-mono text-sm">
        {viewMode === 'syntax' ? (
          <SyntaxHighlighter
            language={currentFileData.language}
            style={retroTheme}
            showLineNumbers={lineNumbers}
            customStyle={{
              background: 'transparent',
              padding: 0,
              margin: 0,
            }}
            lineNumberStyle={{
              color: '#00ffff40',
              paddingRight: '1rem',
              minWidth: '3rem',
              textAlign: 'right',
              userSelect: 'none',
            }}
            wrapLines={true}
            lineProps={() => ({
              style: { display: 'block' },
              className: 'hover:bg-gits-cyan/5 transition-colors',
            })}
          >
            {content}
          </SyntaxHighlighter>
        ) : (
          <pre className="text-gits-cyan whitespace-pre-wrap">{content}</pre>
        )}
      </div>
    );
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    const iconClass = "w-4 h-4";

    switch (ext) {
      case 'tsx': case 'jsx': case 'ts': case 'js':
        return <FileCode className={iconClass} />;
      case 'json':
        return <FileJson className={iconClass} />;
      case 'md': case 'txt':
        return <FileText className={iconClass} />;
      default:
        return <File className={iconClass} />;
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
              {(['syntax', 'raw'] as const).map(modeOption => (
                <button
                  key={modeOption}
                  className={cn(
                    'px-2 py-1 text-xs border transition-colors',
                    viewMode === modeOption
                      ? 'border-gits-cyan text-gits-cyan bg-gits-cyan/10'
                      : 'border-gits-cyan/40 text-gits-cyan/60 hover:border-gits-cyan/70'
                  )}
                  onClick={() => {
                    setViewMode(modeOption);
                    posthog.capture('code_viewer_mode_changed', { mode: modeOption });
                  }}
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
        {currentFileData && (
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

      {/* Main content area - resizable sidebar layout */}
      <ResizablePanelGroup
        direction="horizontal"
        className="flex-1"
        autoSaveId="code-viewer-layout"
      >
        {/* Left sidebar - File tree */}
        <ResizablePanel defaultSize={25} minSize={15} maxSize={40}>
          <div className="h-full border-r border-gits-cyan/30 bg-gits-dark-secondary/30 flex flex-col">
            <div className="border-b border-gits-cyan/30 p-2 bg-gits-dark-secondary">
              <div className="text-xs text-gits-cyan font-bold">FILE EXPLORER</div>
            </div>
            <div className="flex-1 overflow-auto p-3 scan-lines">
              {files.length > 0 ? (
                renderFileTree()
              ) : (
                <div className="text-center text-gits-cyan/60 py-8 text-xs">
                  NO FILES LOADED
                </div>
              )}
            </div>
          </div>
        </ResizablePanel>

        <ResizableHandle />

        {/* Right content area - Code viewer */}
        <ResizablePanel defaultSize={75} minSize={30}>
          <div className="h-full flex flex-col overflow-hidden">
          {/* File tabs - Only show open files */}
          {openFiles.length > 0 && (
            <div className="border-b border-gits-cyan/30 p-2 bg-gits-dark-secondary/50 overflow-x-auto">
              <div className="flex gap-1 min-w-max">
                {openFiles.map(filePath => {
                  const file = files.find(f => f.name === filePath);
                  if (!file) return null;

                  return (
                    <button
                      key={file.name}
                      className={cn(
                        'px-3 py-1 text-xs border transition-all whitespace-nowrap flex items-center gap-2 group relative',
                        selectedFile === file.name
                          ? 'border-gits-cyan text-gits-cyan bg-gits-cyan/20 font-bold shadow-[0_0_10px_rgba(0,255,255,0.3)]'
                          : 'border-gits-cyan/30 text-gits-cyan/70 hover:border-gits-cyan/50 hover:bg-gits-cyan/5'
                      )}
                      onClick={() => setSelectedFile(file.name)}
                    >
                      {/* Bottom active indicator */}
                      {selectedFile === file.name && (
                        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gits-green" />
                      )}
                      {getFileIcon(file.name)}
                      <span>{file.name.split('/').pop()}</span>
                      <X
                        className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity hover:text-gits-red"
                        onClick={(e) => handleCloseFile(file.name, e)}
                      />
                    </button>
                  );
                })}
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
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>

      {/* Status bar */}
      <div className="border-t border-gits-cyan/30 p-2 bg-gits-dark-secondary text-xs text-gits-cyan/60 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {currentFileData && (
            <>
              <span className="flex items-center gap-1">
                {getFileIcon(currentFileData.name)}
                {currentFileData.name}
              </span>
              <span>{currentFileData.content.split('\n').length} lines</span>
              <span>{currentFileData.language.toUpperCase()}</span>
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

// FileTreeItem component for collapsible folder structure
interface FileTreeItemProps {
  node: FileTreeNode;
  selectedFile: string;
  onSelect: (path: string) => void;
  onOpen?: (path: string) => void;
  depth?: number;
}

function FileTreeItem({ node, selectedFile, onSelect, onOpen, depth = 0 }: FileTreeItemProps) {
  const [isOpen, setIsOpen] = useState(depth === 0);

  if (node.type === 'file') {
    return (
      <button
        className={cn(
          'flex items-center gap-2 py-1 px-2 w-full text-left hover:bg-gits-cyan/10 transition-colors rounded',
          selectedFile === node.path ? 'bg-gits-cyan/20 text-gits-green' : 'text-gits-cyan/70'
        )}
        style={{ paddingLeft: `${depth * 0.75 + 0.5}rem` }}
        onClick={() => node.path && onSelect(node.path)}
        onDoubleClick={() => node.path && onOpen?.(node.path)}
      >
        <File className="w-4 h-4 shrink-0" />
        <span className="truncate">{node.name}</span>
      </button>
    );
  }

  return (
    <div>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger
          className={cn(
            'flex items-center gap-2 py-1 px-2 w-full text-left hover:bg-gits-cyan/10 transition-colors rounded text-gits-cyan'
          )}
          style={{ paddingLeft: `${depth * 0.75 + 0.5}rem` }}
        >
          <ChevronRight
            className={cn(
              'w-4 h-4 shrink-0 transition-transform',
              isOpen && 'rotate-90'
            )}
          />
          {isOpen ? (
            <FolderOpen className="w-4 h-4 shrink-0" />
          ) : (
            <Folder className="w-4 h-4 shrink-0" />
          )}
          <span className="font-bold">{node.name}</span>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="space-y-0.5">
            {node.children?.map((child, idx) => (
              <FileTreeItem
                key={idx}
                node={child}
                selectedFile={selectedFile}
                onSelect={onSelect}
                onOpen={onOpen}
                depth={depth + 1}
              />
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

// Helper to detect language from file extension
const getLanguageFromFilename = (filename: string): string => {
  const ext = filename.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'tsx': return 'tsx';
    case 'ts': return 'ts';
    case 'jsx': return 'jsx';
    case 'js': return 'js';
    case 'css': return 'css';
    case 'scss': return 'scss';
    case 'json': return 'json';
    case 'md': return 'md';
    case 'html': return 'html';
    default: return 'text';
  }
};

// Convert v0 API files to CodeFile format
export const createCodeFiles = (
  files?: Array<{ name: string; content: string; locked: boolean }>
): CodeFile[] => {
  if (!files || files.length === 0) return [];

  return files.map(file => ({
    name: file.name,
    content: file.content,
    language: getLanguageFromFilename(file.name),
    size: new Blob([file.content]).size, // Calculate actual byte size
  }));
};
