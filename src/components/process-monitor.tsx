'use client';

import { useState, useEffect, useRef } from 'react';
import { SystemStatus, ProgressBar } from '@/components/ui/terminal';
import { cn } from '@/lib/utils';

interface ProcessLog {
  timestamp: Date;
  level: 'info' | 'success' | 'warning' | 'error';
  message: string;
  details?: string;
}

interface ProcessData {
  id: string;
  description: string;
  status: 'initializing' | 'analyzing' | 'generating' | 'compiling' | 'completed' | 'failed';
  progress: number;
  startTime: Date;
  endTime?: Date;
  logs: ProcessLog[];
  result?: {
    chatId: string;
    demo: string;
  };
}

interface ProcessMonitorProps {
  processId?: string;
  className?: string;
  onProcessComplete?: (result: { chatId: string; demo: string }) => void;
}

export function ProcessMonitor({ processId, className, onProcessComplete }: ProcessMonitorProps) {
  const [processes, setProcesses] = useState<ProcessData[]>([]);
  const [currentProcess, setCurrentProcess] = useState<ProcessData | null>(null);
  const logsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logsRef.current) {
      logsRef.current.scrollTop = logsRef.current.scrollHeight;
    }
  }, [currentProcess?.logs]);

  const addLog = (processId: string, log: Omit<ProcessLog, 'timestamp'>) => {
    setProcesses(prev =>
      prev.map(p =>
        p.id === processId
          ? {
              ...p,
              logs: [...p.logs, { ...log, timestamp: new Date() }]
            }
          : p
      )
    );
  };

  const updateProcess = (processId: string, updates: Partial<ProcessData>) => {
    setProcesses(prev =>
      prev.map(p =>
        p.id === processId ? { ...p, ...updates } : p
      )
    );
  };

  const _createProcess = (description: string) => {
    const id = `proc_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const newProcess: ProcessData = {
      id,
      description,
      status: 'initializing',
      progress: 0,
      startTime: new Date(),
      logs: []
    };

    setProcesses(prev => [...prev, newProcess]);
    setCurrentProcess(newProcess);

    // Initial log
    addLog(id, {
      level: 'info',
      message: 'Process initialized',
      details: `Target: ${description}`
    });

    return id;
  };

  const _simulateGeneration = async (processId: string, description: string) => {
    const stages = [
      { status: 'analyzing' as const, message: 'Parsing requirements...', progress: 10 },
      { status: 'analyzing' as const, message: 'Analyzing component structure...', progress: 25 },
      { status: 'generating' as const, message: 'Initiating neural synthesis...', progress: 40 },
      { status: 'generating' as const, message: 'Generating React components...', progress: 60 },
      { status: 'generating' as const, message: 'Applying Tailwind styling...', progress: 75 },
      { status: 'compiling' as const, message: 'Compiling TypeScript...', progress: 85 },
      { status: 'compiling' as const, message: 'Optimizing bundle...', progress: 95 },
    ];

    for (const stage of stages) {
      await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 400));

      updateProcess(processId, {
        status: stage.status,
        progress: stage.progress
      });

      addLog(processId, {
        level: 'info',
        message: stage.message
      });
    }

    // Simulate API call completion
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: description })
      });

      if (!response.ok) throw new Error(`API Error: ${response.status}`);

      const result = await response.json();

      updateProcess(processId, {
        status: 'completed',
        progress: 100,
        endTime: new Date(),
        result
      });

      addLog(processId, {
        level: 'success',
        message: 'Generation completed successfully',
        details: `Output: ${result.demo}`
      });

      onProcessComplete?.(result);

    } catch (error) {
      updateProcess(processId, {
        status: 'failed',
        endTime: new Date()
      });

      addLog(processId, {
        level: 'error',
        message: 'Generation failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // const startGeneration = (description: string) => {
  //   const processId = createProcess(description);
  //   simulateGeneration(processId, description);
  //   return processId;
  // };

  useEffect(() => {
    if (processId) {
      const process = processes.find(p => p.id === processId);
      setCurrentProcess(process || null);
    } else if (processes.length > 0) {
      setCurrentProcess(processes[processes.length - 1]);
    }
  }, [processId, processes]);

  const getStatusColor = (status: ProcessData['status']) => {
    switch (status) {
      case 'initializing': return 'text-gits-cyan';
      case 'analyzing': return 'text-gits-amber';
      case 'generating': return 'text-gits-purple';
      case 'compiling': return 'text-gits-orange';
      case 'completed': return 'text-gits-green';
      case 'failed': return 'text-gits-red';
      default: return 'text-gits-cyan';
    }
  };

  const getLogColor = (level: ProcessLog['level']) => {
    switch (level) {
      case 'info': return 'text-gits-cyan';
      case 'success': return 'text-gits-green';
      case 'warning': return 'text-gits-amber';
      case 'error': return 'text-gits-red';
      default: return 'text-gits-cyan';
    }
  };

  const formatDuration = (start: Date, end?: Date) => {
    const endTime = end || new Date();
    const duration = Math.floor((endTime.getTime() - start.getTime()) / 1000);
    return `${duration}s`;
  };

  return (
    <div className={cn('h-full flex flex-col bg-gits-dark font-mono text-sm', className)}>
      {/* Header */}
      <div className="border-b border-gits-cyan/30 p-3 bg-gits-dark-secondary">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="px-2 py-1 bg-gits-dark border border-gits-amber text-gits-amber text-xs">
              PROCESS MONITOR
            </div>
            <SystemStatus
              status={
                currentProcess?.status === 'initializing' || currentProcess?.status === 'analyzing' || currentProcess?.status === 'generating' || currentProcess?.status === 'compiling' ? "LOADING" :
                currentProcess?.status === 'completed' ? "ONLINE" :
                currentProcess?.status === 'failed' ? "ERROR" :
                "STANDBY"
              }
              className={currentProcess ? getStatusColor(currentProcess.status) : "text-gits-cyan/60"}
            />
          </div>
          <div className="text-xs text-gits-cyan/60">
            ACTIVE: {processes.filter(p => !['completed', 'failed'].includes(p.status)).length} |
            TOTAL: {processes.length}
          </div>
        </div>
      </div>

      {/* Process List */}
      <div className="border-b border-gits-cyan/30 p-3 max-h-32 overflow-y-auto">
        {processes.length === 0 ? (
          <div className="text-gits-cyan/60 text-center py-2">
            NO ACTIVE PROCESSES
          </div>
        ) : (
          <div className="space-y-1">
            {processes.slice(-3).map((process) => (
              <div
                key={process.id}
                className={cn(
                  'flex items-center justify-between p-2 rounded border cursor-pointer transition-colors',
                  currentProcess?.id === process.id
                    ? 'border-gits-cyan bg-gits-cyan/10'
                    : 'border-gits-cyan/30 hover:border-gits-cyan/50'
                )}
                onClick={() => setCurrentProcess(process)}
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className={cn('w-2 h-2 rounded-full', getStatusColor(process.status).replace('text-', 'bg-'))} />
                  <span className="text-xs truncate">{process.id}</span>
                  <span className="text-xs text-gits-cyan/60 truncate">
                    {process.description.slice(0, 30)}...
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className={getStatusColor(process.status)}>
                    {process.status.toUpperCase()}
                  </span>
                  <span className="text-gits-cyan/60">
                    {formatDuration(process.startTime, process.endTime)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Current Process Details */}
      {currentProcess && (
        <div className="border-b border-gits-cyan/30 p-3">
          <div className="space-y-2">
            <div className="flex items-center gap-4">
              <span className="text-gits-cyan font-bold">{currentProcess.id}</span>
              <span className={cn('px-2 py-1 text-xs border rounded', getStatusColor(currentProcess.status))}>
                {currentProcess.status.toUpperCase()}
              </span>
            </div>
            <div className="text-gits-cyan/80">{currentProcess.description}</div>
            {currentProcess.status !== 'completed' && currentProcess.status !== 'failed' && (
              <ProgressBar
                value={currentProcess.progress}
                label="NEURAL SYNTHESIS"
                className="w-full"
              />
            )}
            <div className="flex items-center gap-4 text-xs text-gits-cyan/60">
              <span>Started: {currentProcess.startTime.toLocaleTimeString()}</span>
              <span>Duration: {formatDuration(currentProcess.startTime, currentProcess.endTime)}</span>
              {currentProcess.result && (
                <span className="text-gits-green">Output: {currentProcess.result.demo}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Process Logs */}
      <div className="flex-1 overflow-hidden">
        <div
          ref={logsRef}
          className="h-full overflow-y-auto p-3 space-y-1 scan-lines"
        >
          {currentProcess ? (
            currentProcess.logs.map((log, index) => (
              <div key={index} className="space-y-1">
                <div className="flex items-start gap-2">
                  <span className="text-gits-cyan/60 text-xs shrink-0">
                    [{log.timestamp.toLocaleTimeString()}]
                  </span>
                  <span className={cn('text-xs font-bold', getLogColor(log.level))}>
                    {log.level.toUpperCase()}
                  </span>
                  <span className={cn('text-xs', getLogColor(log.level))}>
                    {log.message}
                  </span>
                </div>
                {log.details && (
                  <div className="ml-6 text-xs text-gits-cyan/70">
                    {log.details}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="text-center text-gits-cyan/60 py-8">
              <div className="mb-2">PROCESS MONITOR READY</div>
              <div className="text-xs">Waiting for neural interface commands...</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Export the hook for starting processes
export const useProcessMonitor = () => ({ startGeneration: () => {} });