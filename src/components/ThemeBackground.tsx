import React, { useEffect, useRef } from 'react';
import type { ThemeId } from '../types/music';

interface ThemeBackgroundProps {
  theme: ThemeId;
}

/**
 * Ambient backdrop layer behind the glass UI:
 * - Liquid Glass: drifting translucent radial aurora orbs
 * - Matrix Green: lightweight canvas digital rain (#00ff41)
 * - Cyberpunk: midnight neon glow + subtle horizon grid
 */
export const ThemeBackground: React.FC<ThemeBackgroundProps> = ({ theme }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (theme !== 'matrix') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const glyphs = '01アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEF';
    const fontSize = 15;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let columns = Math.ceil(width / fontSize);
    let drops: number[] = Array(columns)
      .fill(0)
      .map(() => Math.random() * -40);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      columns = Math.ceil(width / fontSize);
      drops = Array(columns)
        .fill(0)
        .map((_, i) => (drops[i] !== undefined ? drops[i] : Math.random() * -40));
    };
    resize();

    let rafId = 0;
    let lastTime = 0;

    const renderFrame = (time: number) => {
      // Throttle gently (~18fps) so rain feels authentic and uses minimal CPU
      if (time - lastTime >= 56 || prefersReduced) {
        lastTime = time;
        ctx.fillStyle = 'rgba(2, 5, 3, 0.08)';
        ctx.fillRect(0, 0, width, height);

        ctx.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;

        for (let i = 0; i < columns; i += 1) {
          const char = glyphs[Math.floor(Math.random() * glyphs.length)];
          const x = i * fontSize;
          const y = drops[i] * fontSize;

          ctx.fillStyle = i % 5 === 0 ? 'rgba(180, 255, 198, 0.42)' : 'rgba(0, 255, 65, 0.24)';
          ctx.fillText(char, x, y);

          if (y > height && Math.random() > 0.975) {
            drops[i] = 0;
          }
          drops[i] += 1;
        }
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    if (prefersReduced) {
      // Paint one calm static matrix veil frame
      ctx.fillStyle = '#020503';
      ctx.fillRect(0, 0, width, height);
      for (let step = 0; step < 18; step += 1) {
        renderFrame(step * 60);
      }
    } else {
      rafId = window.requestAnimationFrame(renderFrame);
    }

    window.addEventListener('resize', resize);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [theme]);

  if (theme === 'matrix') {
    return (
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <canvas ref={canvasRef} className="w-full h-full block" data-testid="matrix-rain-canvas" />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 25%, rgba(0,255,65,0.06) 0%, rgba(2,5,3,0.45) 70%)',
          }}
        />
      </div>
    );
  }

  if (theme === 'cyberpunk') {
    return (
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className="ambient-orb-a absolute -top-28 -start-24 w-[520px] h-[520px] rounded-full blur-[110px]"
          style={{ background: 'radial-gradient(circle, rgba(255,0,127,0.28) 0%, transparent 70%)' }}
        />
        <div
          className="ambient-orb-b absolute -bottom-32 -end-20 w-[560px] h-[560px] rounded-full blur-[120px]"
          style={{ background: 'radial-gradient(circle, rgba(0,240,255,0.24) 0%, transparent 70%)' }}
        />
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(rgba(0,240,255,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(255,0,127,0.14) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(ellipse at 50% 80%, black 15%, transparent 72%)',
            WebkitMaskImage: 'radial-gradient(ellipse at 50% 80%, black 15%, transparent 72%)',
          }}
        />
      </div>
    );
  }

  // Default: Liquid Glass ambient frosted aurora orbs
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
      <div
        className="ambient-orb-a absolute -top-32 start-[10%] w-[560px] h-[560px] rounded-full blur-[120px]"
        style={{
          background:
            'radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, rgba(99, 102, 241, 0.14) 55%, transparent 75%)',
        }}
      />
      <div
        className="ambient-orb-b absolute bottom-[-140px] end-[8%] w-[600px] h-[600px] rounded-full blur-[130px]"
        style={{
          background:
            'radial-gradient(circle, rgba(167, 139, 250, 0.22) 0%, rgba(45, 212, 191, 0.12) 55%, transparent 75%)',
        }}
      />
      <div
        className="absolute top-[38%] start-[45%] w-[420px] h-[420px] rounded-full blur-[130px] opacity-60"
        style={{
          background: 'radial-gradient(circle, rgba(251, 113, 133, 0.12) 0%, transparent 72%)',
        }}
      />
    </div>
  );
};
