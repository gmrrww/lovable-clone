'use client';

import { createContext, useContext, useState, ReactNode } from 'react';

interface LogEntry {
  timestamp: Date;
  level: 'info' | 'warning' | 'error' | 'success';
  category: 'system' | 'build' | 'window' | 'api' | 'user';
  message: string;
}

interface SystemLoggerContextType {
  logs: LogEntry[];
  addLog: (level: LogEntry['level'], category: LogEntry['category'], message: string) => void;
  clearLogs: () => void;
}

const SystemLoggerContext = createContext<SystemLoggerContextType | null>(null);

export const useSystemLogger = () => {
  const context = useContext(SystemLoggerContext);
  if (!context) {
    throw new Error('useSystemLogger must be used within SystemLoggerProvider');
  }
  return context;
};

interface SystemLoggerProviderProps {
  children: ReactNode;
}

export function SystemLoggerProvider({ children }: SystemLoggerProviderProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const addLog = (level: LogEntry['level'], category: LogEntry['category'], message: string) => {
    const newLog: LogEntry = {
      timestamp: new Date(),
      level,
      category,
      message
    };
    setLogs(prev => [...prev.slice(-99), newLog]); // Keep last 100 logs
  };

  const clearLogs = () => {
    setLogs([]);
  };

  return (
    <SystemLoggerContext.Provider value={{ logs, addLog, clearLogs }}>
      {children}
    </SystemLoggerContext.Provider>
  );
}

export type { LogEntry };