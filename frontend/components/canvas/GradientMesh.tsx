'use client';

import { useEffect, useRef } from 'react';

interface GradientMeshProps {
  className?: string;
}

export function GradientMesh({ className }: GradientMeshProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = 0;
    let width = 0;
    let height = 0;

    const blobs = [
      { x: 0.2, y: 0.3, r: 0.4, color: 'rgba(99, 102, 241, 0.35)', phase: 0, speed: 0.0004 },
      { x: 0.8, y: 0.6, r: 0.35, color: 'rgba(139, 92, 246, 0.3)', phase: 2, speed: 0.0005 },
      { x: 0.5, y: 0.8, r: 0.3, color: 'rgba(59, 130, 246, 0.25)', phase: 4, speed: 0.0003 },
      { x: 0.3, y: 0.7, r: 0.25, color: 'rgba(236, 72, 153, 0.15)', phase: 1, speed: 0.00045 },
    ];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };

    const draw = (time: number) => {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, width, height);

      for (const blob of blobs) {
        const cx = width * (blob.x + Math.sin(time * blob.speed + blob.phase) * 0.15);
        const cy = height * (blob.y + Math.cos(time * blob.speed * 0.8 + blob.phase) * 0.12);
        const radius = Math.min(width, height) * blob.r;

        const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        gradient.addColorStop(0, blob.color);
        gradient.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        animationId = requestAnimationFrame(draw);
      }
    };

    resize();
    window.addEventListener('resize', resize);
    draw(0);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none fixed inset-0 z-0 ${className ?? ''}`}
      aria-hidden="true"
    />
  );
}
