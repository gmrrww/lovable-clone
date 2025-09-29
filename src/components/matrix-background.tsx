'use client';

import { useEffect, useRef } from 'react';

interface MatrixBackgroundProps {
  density?: number;
  speed?: number;
  className?: string;
}

export function MatrixBackground({
  density = 0.8,
  speed = 1,
  className = ""
}: MatrixBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const drops: HTMLElement[] = [];

    // Characters to use in the matrix effect
    const chars = "01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン";

    const createDrop = () => {
      const drop = document.createElement('div');
      drop.className = 'matrix-drop';
      drop.textContent = chars[Math.floor(Math.random() * chars.length)];

      // Random horizontal position
      drop.style.left = Math.random() * 100 + '%';

      // Random animation duration (speed)
      const duration = (3 + Math.random() * 2) / speed;
      drop.style.animationDuration = duration + 's';

      // Random animation delay
      drop.style.animationDelay = Math.random() * 2 + 's';

      // Random opacity
      drop.style.opacity = (0.3 + Math.random() * 0.7).toString();

      container.appendChild(drop);
      drops.push(drop);

      // Remove drop after animation
      setTimeout(() => {
        if (container.contains(drop)) {
          container.removeChild(drop);
          const index = drops.indexOf(drop);
          if (index > -1) drops.splice(index, 1);
        }
      }, duration * 1000 + 2000);
    };

    // Create initial drops
    const numDrops = Math.floor(window.innerWidth / 20 * density);
    for (let i = 0; i < numDrops; i++) {
      setTimeout(createDrop, Math.random() * 2000);
    }

    // Continuously create new drops
    const interval = setInterval(createDrop, 200 / density);

    return () => {
      clearInterval(interval);
      drops.forEach(drop => {
        if (container.contains(drop)) {
          container.removeChild(drop);
        }
      });
    };
  }, [density, speed]);

  return (
    <div
      ref={containerRef}
      className={`matrix-rain ${className}`}
      aria-hidden="true"
    />
  );
}

interface CyberpunkBackgroundProps {
  children: React.ReactNode;
  showMatrix?: boolean;
  showScanLines?: boolean;
  className?: string;
}

export function CyberpunkBackground({
  children,
  showMatrix = true,
  showScanLines = true,
  className = ""
}: CyberpunkBackgroundProps) {
  return (
    <div className={`relative ${className}`}>
      {/* Matrix rain effect */}
      {showMatrix && <MatrixBackground />}

      {/* Scan lines overlay */}
      {showScanLines && (
        <div className="scan-lines absolute inset-0 pointer-events-none" />
      )}

      {/* Content */}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
}