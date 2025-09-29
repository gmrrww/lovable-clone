'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { cn } from '@/lib/utils';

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
}

export function NeuralVisualizer({
  isActive = false,
  mode = 'idle',
  currentThought = '',
  className
}: NeuralVisualizerProps) {
  const [nodes, setNodes] = useState<NeuralNode[]>([]);
  const [connections, setConnections] = useState<NeuralConnection[]>([]);
  const [animationFrame, setAnimationFrame] = useState(0);
  const [thoughts, setThoughts] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const thoughtPatterns = useMemo(() => [
    "Analyzing prompt structure...",
    "Identifying UI components...",
    "Mapping design patterns...",
    "Generating React elements...",
    "Optimizing component tree...",
    "Applying styling rules...",
    "Validating TypeScript types...",
    "Synthesizing final output..."
  ], []);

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

      // Add thoughts occasionally
      if (mode === 'thinking' && Math.random() > 0.8) {
        const thought = currentThought || thoughtPatterns[Math.floor(Math.random() * thoughtPatterns.length)];
        setThoughts(prev => [...prev.slice(-4), thought]);
      }
    }, 150);

    return () => clearInterval(interval);
  }, [isActive, mode, animationFrame, currentThought, thoughtPatterns]);

  const renderNetwork = () => {
    const lines: React.ReactNode[] = [];
    const nodeElements: React.ReactNode[] = [];

    // Render connections
    connections.forEach((conn, index) => {
      const fromNode = nodes.find(n => n.id === conn.from);
      const toNode = nodes.find(n => n.id === conn.to);

      if (fromNode && toNode) {
        const intensity = conn.active ? (Math.abs(conn.weight) * (fromNode.activation + toNode.activation) / 2) : 0;
        const color = intensity > 0.5 ? 'text-gits-cyan' : intensity > 0.2 ? 'text-gits-cyan/60' : 'text-gits-cyan/20';

        // Draw ASCII connection
        const char = conn.active && intensity > 0.5 ? '═' : conn.active ? '─' : '·';

        lines.push(
          <span
            key={`conn-${index}`}
            className={cn(color, 'absolute font-mono')}
            style={{
              left: `${Math.min(fromNode.x, toNode.x) * 8 + 16}px`,
              top: `${Math.min(fromNode.y, toNode.y) * 16 + 8}px`,
            }}
          >
            {char}
          </span>
        );
      }
    });

    // Render nodes
    nodes.forEach(node => {
      const intensity = node.activation;
      const nodeChar = node.type === 'input' ? '◐' : node.type === 'output' ? '◑' : '●';
      const color = intensity > 0.7 ? 'text-gits-green' :
                   intensity > 0.4 ? 'text-gits-cyan' :
                   intensity > 0.1 ? 'text-gits-cyan/60' : 'text-gits-cyan/30';

      nodeElements.push(
        <div
          key={node.id}
          className={cn('absolute font-mono text-lg', color)}
          style={{
            left: `${node.x * 8}px`,
            top: `${node.y * 16}px`,
            textShadow: intensity > 0.5 ? '0 0 10px currentColor' : 'none'
          }}
        >
          {nodeChar}
          {node.label && (
            <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 text-xs text-gits-cyan/60 whitespace-nowrap">
              {node.label}
            </div>
          )}
        </div>
      );
    });

    return { lines, nodeElements };
  };

  const { lines, nodeElements } = renderNetwork();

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
            SYNAPSES: {connections.filter(c => c.active).length}/{connections.length}
          </div>
        </div>
      </div>

      {/* Neural Network Visualization */}
      <div ref={containerRef} className="flex-1 relative p-4 overflow-hidden">
        <div className="relative w-full h-full">
          {/* Background grid */}
          <div className="absolute inset-0 opacity-10">
            {Array.from({ length: 20 }).map((_, i) => (
              <div
                key={`grid-h-${i}`}
                className="absolute w-full border-t border-gits-cyan/20"
                style={{ top: `${i * 5}%` }}
              />
            ))}
            {Array.from({ length: 20 }).map((_, i) => (
              <div
                key={`grid-v-${i}`}
                className="absolute h-full border-l border-gits-cyan/20"
                style={{ left: `${i * 5}%` }}
              />
            ))}
          </div>

          {/* Neural network */}
          <div className="relative w-full h-full">
            {lines}
            {nodeElements}
          </div>

          {/* Signal waves */}
          {isActive && mode !== 'idle' && (
            <div className="absolute inset-0 pointer-events-none">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={`wave-${i}`}
                  className={cn(
                    'absolute w-full h-0.5 bg-gradient-to-r from-transparent via-gits-cyan to-transparent opacity-60',
                    'animate-pulse'
                  )}
                  style={{
                    top: `${20 + i * 30}%`,
                    animationDelay: `${i * 0.5}s`,
                    animationDuration: '2s'
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Thought Stream */}
      <div className="border-t border-gits-cyan/30 p-3 bg-gits-dark-secondary/50 max-h-32 overflow-hidden">
        <div className="text-xs text-gits-cyan/80 mb-2">NEURAL ACTIVITY LOG:</div>
        <div className="space-y-1 max-h-20 overflow-y-auto scan-lines">
          {thoughts.slice(-5).map((thought, index) => (
            <div
              key={index}
              className={cn(
                'text-xs animate-fade-in',
                index === thoughts.length - 1 ? 'text-gits-cyan' : 'text-gits-cyan/60'
              )}
            >
              <span className="text-gits-green">▶</span> {thought}
            </div>
          ))}
          {thoughts.length === 0 && (
            <div className="text-xs text-gits-cyan/60">
              Neural pathways idle... Awaiting input signals.
            </div>
          )}
        </div>
      </div>

      {/* Scan lines effect */}
      <div className="absolute inset-0 scan-lines opacity-20 pointer-events-none" />
    </div>
  );
}