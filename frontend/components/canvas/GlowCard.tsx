'use client';

import { useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface GlowCardProps {
  children: React.ReactNode;
  className?: string;
}

export function GlowCard({ children, className }: GlowCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 50, y: 50 });
  const [hover, setHover] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setPosition({ x, y });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className={cn(
        'relative overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/70 p-6 transition-all duration-300 hover:border-zinc-600',
        className
      )}
      style={{
        background: hover
          ? `radial-gradient(circle at ${position.x}% ${position.y}%, rgba(99,102,241,0.15), transparent 60%), rgba(24,24,27,0.7)`
          : undefined,
      }}
    >
      {children}
    </div>
  );
}
