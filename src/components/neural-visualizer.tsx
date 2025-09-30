'use client';

import { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import type { LogEntry } from '@/hooks/use-system-logger';

interface NeuralNode {
  id: string;
  x: number;
  y: number;
  activation: number;
  type: 'input' | 'hidden' | 'output';
  label?: string;
}

interface NeuralConnection {
  from: string;
  to: string;
  weight: number;
  active: boolean;
}

interface NeuralVisualizerProps {
  isActive?: boolean;
  mode?: 'thinking' | 'processing' | 'complete' | 'idle' | 'demo' | 'error';
  currentThought?: string;
  className?: string;
  logs?: LogEntry[];
}

export function NeuralVisualizer({
  isActive = false,
  mode = 'idle',
  currentThought = '',
  className,
  logs = []
}: NeuralVisualizerProps) {
  const [nodes, setNodes] = useState<NeuralNode[]>([]);
  const [connections, setConnections] = useState<NeuralConnection[]>([]);
  const [animationFrame, setAnimationFrame] = useState(0);
  const [systemLogs, setSystemLogs] = useState<LogEntry[]>([]);
  const [systemStats, setSystemStats] = useState({
    uptime: 0,
    memoryUsage: 0,
    cpuUsage: 0,
    activeConnections: 0
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const startTime = useRef(Date.now());

  // Generate system logs
  const addSystemLog = (level: LogEntry['level'], category: LogEntry['category'], message: string) => {
    const newLog: LogEntry = {
      timestamp: new Date(),
      level,
      category,
      message
    };
    setSystemLogs(prev => [...prev.slice(-49), newLog]); // Keep last 50 logs
  };

  // Mock system monitoring
  useEffect(() => {
    const interval = setInterval(() => {
      setSystemStats(() => ({
        uptime: Math.floor((Date.now() - startTime.current) / 1000),
        memoryUsage: 8 + Math.random() * 12, // Mock memory usage 8-20%
        cpuUsage: 2 + Math.random() * 8, // Mock CPU usage 2-10%
        activeConnections: connections.filter(c => c.active).length
      }));

      // Generate periodic system logs
      if (Math.random() > 0.7) {
        const logMessages = [
          'System health check completed',
          'Memory garbage collection triggered',
          'Network latency: ' + (Math.random() * 100).toFixed(0) + 'ms',
          'Cache optimization in progress',
          'Security scan completed - no threats detected',
          'Database connection pool refreshed',
          'API rate limiting status: normal',
          'WebSocket connections stable'
        ];
        addSystemLog('info', 'system', logMessages[Math.floor(Math.random() * logMessages.length)]);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [connections]);

  useEffect(() => {
    // Initialize neural network structure
    const inputNodes: NeuralNode[] = [
      { id: 'i1', x: 5, y: 3, activation: 0, type: 'input', label: 'PROMPT' },
      { id: 'i2', x: 5, y: 7, activation: 0, type: 'input', label: 'CONTEXT' },
      { id: 'i3', x: 5, y: 11, activation: 0, type: 'input', label: 'PATTERNS' },
    ];

    const hiddenNodes: NeuralNode[] = [
      { id: 'h1', x: 15, y: 2, activation: 0, type: 'hidden' },
      { id: 'h2', x: 15, y: 5, activation: 0, type: 'hidden' },
      { id: 'h3', x: 15, y: 8, activation: 0, type: 'hidden' },
      { id: 'h4', x: 15, y: 11, activation: 0, type: 'hidden' },
      { id: 'h5', x: 25, y: 3, activation: 0, type: 'hidden' },
      { id: 'h6', x: 25, y: 6, activation: 0, type: 'hidden' },
      { id: 'h7', x: 25, y: 9, activation: 0, type: 'hidden' },
    ];

    const outputNodes: NeuralNode[] = [
      { id: 'o1', x: 35, y: 4, activation: 0, type: 'output', label: 'REACT' },
      { id: 'o2', x: 35, y: 7, activation: 0, type: 'output', label: 'STYLE' },
      { id: 'o3', x: 35, y: 10, activation: 0, type: 'output', label: 'LOGIC' },
    ];

    const allNodes = [...inputNodes, ...hiddenNodes, ...outputNodes];
    setNodes(allNodes);

    // Create connections
    const newConnections: NeuralConnection[] = [];

    // Input to hidden layer 1
    inputNodes.forEach(input => {
      hiddenNodes.slice(0, 4).forEach(hidden => {
        newConnections.push({
          from: input.id,
          to: hidden.id,
          weight: Math.random() * 2 - 1,
          active: false
        });
      });
    });

    // Hidden layer 1 to hidden layer 2
    hiddenNodes.slice(0, 4).forEach(h1 => {
      hiddenNodes.slice(4).forEach(h2 => {
        newConnections.push({
          from: h1.id,
          to: h2.id,
          weight: Math.random() * 2 - 1,
          active: false
        });
      });
    });

    // Hidden layer 2 to output
    hiddenNodes.slice(4).forEach(hidden => {
      outputNodes.forEach(output => {
        newConnections.push({
          from: hidden.id,
          to: output.id,
          weight: Math.random() * 2 - 1,
          active: false
        });
      });
    });

    setConnections(newConnections);
  }, []);

  useEffect(() => {
    if (!isActive || mode === 'idle') return;

    const interval = setInterval(() => {
      setAnimationFrame(prev => prev + 1);

      // Update node activations based on mode
      setNodes(prev => prev.map(node => {
        let activation = 0;

        switch (mode) {
          case 'thinking':
            activation = Math.sin(animationFrame * 0.1 + node.x * 0.1) * 0.5 + 0.5;
            break;
          case 'processing':
            activation = Math.sin(animationFrame * 0.2 + node.y * 0.1) * 0.8 + 0.2;
            break;
          case 'complete':
            activation = node.type === 'output' ? 1 : Math.random() * 0.3;
            break;
        }

        return { ...node, activation };
      }));

      // Update connection activity
      setConnections(prev => prev.map(conn => ({
        ...conn,
        active: Math.random() > (mode === 'processing' ? 0.3 : 0.7)
      })));

      // Add system logs based on mode
      if (mode === 'thinking' && Math.random() > 0.8) {
        addSystemLog('info', 'build', 'Processing user input...');
      } else if (mode === 'processing' && Math.random() > 0.7) {
        addSystemLog('info', 'build', 'Generating application components...');
      } else if (mode === 'complete' && Math.random() > 0.9) {
        addSystemLog('success', 'build', 'Application build completed successfully');
      }
    }, 150);

    return () => clearInterval(interval);
  }, [isActive, mode, animationFrame, currentThought]);

  const renderNetwork = () => {
    const centerX = 50;
    const centerY = 50;
    const numLines = 8;
    const lineLength = 35;
    const elements: React.ReactNode[] = [];

    const isActive = mode !== 'idle';
    const frame = animationFrame % 100;

    // Radiating energy lines
    for (let i = 0; i < numLines; i++) {
      const angle = (i / numLines) * Math.PI * 2;
      const endX = centerX + Math.cos(angle) * lineLength;
      const endY = centerY + Math.sin(angle) * lineLength;

      const lineActive = isActive && connections[i % connections.length]?.active;
      const lineIntensity = lineActive ? 0.8 : 0.3;

      // Main line
      elements.push(
        <line
          key={`line-${i}`}
          x1={`${centerX}%`}
          y1={`${centerY}%`}
          x2={`${endX}%`}
          y2={`${endY}%`}
          stroke={lineActive ? '#00ffd1' : '#00ffd144'}
          strokeWidth={lineActive ? 2 : 1}
          opacity={lineIntensity}
        />
      );

      // Traveling signal dots
      if (isActive && (frame + i * 12) % 40 < 30) {
        const progress = ((frame + i * 12) % 40) / 30;
        const signalX = centerX + Math.cos(angle) * lineLength * progress;
        const signalY = centerY + Math.sin(angle) * lineLength * progress;

        elements.push(
          <circle
            key={`signal-${i}`}
            cx={`${signalX}%`}
            cy={`${signalY}%`}
            r={2}
            fill="#00ff88"
            opacity={Math.sin(progress * Math.PI) * 0.8}
          >
            <animate
              attributeName="r"
              values="2;3;2"
              dur="0.5s"
              repeatCount="indefinite"
            />
          </circle>
        );
      }

      // Outer nodes with sequential pulsing
      const nodePulse = (frame + i * 12) % 80 < 10;
      elements.push(
        <circle
          key={`node-${i}`}
          cx={`${endX}%`}
          cy={`${endY}%`}
          r={nodePulse && isActive ? 4 : 3}
          fill={nodePulse && isActive ? '#00ffd1' : '#00ffd166'}
          opacity={nodePulse && isActive ? 1 : 0.6}
        />
      );

      // Web connections between adjacent nodes
      if (i < numLines - 1) {
        const nextAngle = ((i + 1) / numLines) * Math.PI * 2;
        const nextEndX = centerX + Math.cos(nextAngle) * lineLength;
        const nextEndY = centerY + Math.sin(nextAngle) * lineLength;

        elements.push(
          <line
            key={`web-${i}`}
            x1={`${endX}%`}
            y1={`${endY}%`}
            x2={`${nextEndX}%`}
            y2={`${nextEndY}%`}
            stroke="#00ffd122"
            strokeWidth={1}
            opacity={0.3}
          />
        );
      }
    }

    // Close the web (connect last to first)
    const firstAngle = 0;
    const lastAngle = ((numLines - 1) / numLines) * Math.PI * 2;
    const firstEndX = centerX + Math.cos(firstAngle) * lineLength;
    const firstEndY = centerY + Math.sin(firstAngle) * lineLength;
    const lastEndX = centerX + Math.cos(lastAngle) * lineLength;
    const lastEndY = centerY + Math.sin(lastAngle) * lineLength;

    elements.push(
      <line
        key="web-close"
        x1={`${lastEndX}%`}
        y1={`${lastEndY}%`}
        x2={`${firstEndX}%`}
        y2={`${firstEndY}%`}
        stroke="#00ffd122"
        strokeWidth={1}
        opacity={0.3}
      />
    );

    // Center core with layered glow
    const coreSize = mode === 'idle' ? 6 : mode === 'thinking' ? 8 : 10;
    elements.push(
      <g key="core">
        <circle
          cx={`${centerX}%`}
          cy={`${centerY}%`}
          r={coreSize * 1.5}
          fill="#00ffd1"
          opacity={isActive ? 0.2 : 0.1}
        />
        <circle
          cx={`${centerX}%`}
          cy={`${centerY}%`}
          r={coreSize}
          fill="#00ffd1"
          opacity={isActive ? 0.6 : 0.3}
        >
          {isActive && (
            <animate
              attributeName="opacity"
              values="0.6;0.9;0.6"
              dur="2s"
              repeatCount="indefinite"
            />
          )}
        </circle>
        <circle
          cx={`${centerX}%`}
          cy={`${centerY}%`}
          r={coreSize / 2}
          fill="#00ff88"
          opacity={0.9}
        />
      </g>
    );

    return elements;
  };

  const network = renderNetwork();

  return (
    <div className={cn('h-full bg-gits-dark font-mono overflow-hidden relative', className)}>
      {/* Header */}
      <div className="border-b border-gits-cyan/30 p-3 bg-gits-dark-secondary">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="px-2 py-1 bg-gits-dark border border-gits-purple text-gits-purple text-xs">
              NEURAL VISUALIZER
            </div>
            <div className={cn(
              'px-2 py-1 border text-xs',
              mode === 'thinking' && 'border-gits-amber text-gits-amber',
              mode === 'processing' && 'border-gits-cyan text-gits-cyan',
              mode === 'complete' && 'border-gits-green text-gits-green',
              mode === 'idle' && 'border-gits-cyan/60 text-gits-cyan/60'
            )}>
              {mode.toUpperCase()}
            </div>
          </div>
          <div className="text-xs text-gits-cyan/60">
            LOGS: {systemLogs.length + logs.length} | MEM: {systemStats.memoryUsage.toFixed(0)}%
          </div>
        </div>
      </div>

      {/* Neural Network Visualization */}
      <div ref={containerRef} className="relative p-4 h-40 overflow-hidden">
        {/* Radar sweep */}
        {isActive && (
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
            style={{
              animation: 'radar-sweep 4s linear infinite'
            }}
          >
            <div
              className="h-full w-0.5 bg-gradient-to-b from-transparent via-gits-cyan/40 to-transparent"
              style={{ transformOrigin: 'center' }}
            />
          </div>
        )}

        {/* Pulse rings */}
        {isActive && (
          <>
            <div
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
              style={{
                animation: 'pulse-ring 3s ease-out infinite'
              }}
            >
              <div className="w-4 h-4 rounded-full border-2 border-gits-cyan" />
            </div>
            <div
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
              style={{
                animation: 'pulse-ring 3s ease-out infinite 1s'
              }}
            >
              <div className="w-4 h-4 rounded-full border-2 border-gits-cyan" />
            </div>
          </>
        )}

        {/* Energy web visualization */}
        <div className="relative w-full h-full">
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            {network}
          </svg>
        </div>
      </div>

      {/* System Log */}
      <div className="border-t border-gits-cyan/30 p-3 bg-gits-dark-secondary/50">
        <div className="text-xs text-gits-cyan/80 mb-2">SYSTEM LOG:</div>
        <div className="space-y-1 max-h-24 overflow-y-auto scan-lines">
          {[...systemLogs, ...logs]
            .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
            .slice(-6)
            .map((log, index, array) => {
            const levelColors = {
              info: 'text-gits-cyan',
              success: 'text-gits-green',
              warning: 'text-gits-amber',
              error: 'text-gits-red'
            };
            const categoryIcons = {
              system: '⚙',
              build: '🔨',
              window: '🪟',
              api: '🌐',
              user: '👤'
            };

            // Fade older entries: newest = 1.0 opacity, oldest = 0.4 opacity
            const fadeOpacity = 0.4 + (index / (array.length - 1 || 1)) * 0.6;

            return (
              <div
                key={`${log.timestamp.getTime()}-${index}`}
                className={cn('text-xs animate-fade-in', levelColors[log.level])}
                style={{ opacity: fadeOpacity }}
              >
                <span className="text-gits-green">[{log.timestamp.toLocaleTimeString()}]</span>{' '}
                <span className="text-gits-amber">{categoryIcons[log.category]}</span>{' '}
                {log.message}
              </div>
            );
          })}
          {systemLogs.length === 0 && logs.length === 0 && (
            <div className="text-xs text-gits-cyan/60">
              System monitoring active... Waiting for events.
            </div>
          )}
        </div>
      </div>

      {/* Scan lines effect */}
      <div className="absolute inset-0 scan-lines opacity-20 pointer-events-none" />
    </div>
  );
}