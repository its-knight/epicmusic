import React, { useEffect, useRef } from 'react';
import type { ThemeId } from '../types/music';

interface ThemeBackgroundProps {
  theme: ThemeId;
  motionEnabled: boolean;
}

/**
 * Ambient backdrop layer behind the glass UI for all 9 themes.
 * Respects both `motionEnabled` preference and `prefers-reduced-motion`.
 */
export const ThemeBackground: React.FC<ThemeBackgroundProps> = ({ theme, motionEnabled }) => {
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
    const staticMode = !motionEnabled || prefersReduced;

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
      if (time - lastTime >= 56 || staticMode) {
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

      if (!staticMode) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    if (staticMode) {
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
  }, [theme, motionEnabled]);

  const orbA = motionEnabled ? 'ambient-orb-a' : '';
  const orbB = motionEnabled ? 'ambient-orb-b' : '';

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
          className={`${orbA} absolute -top-28 -start-24 w-[520px] h-[520px] rounded-full blur-[110px]`}
          style={{ background: 'radial-gradient(circle, rgba(255,0,127,0.28) 0%, transparent 70%)' }}
        />
        <div
          className={`${orbB} absolute -bottom-32 -end-20 w-[560px] h-[560px] rounded-full blur-[120px]`}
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

  if (theme === 'midnight-aurora') {
    return (
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className={`${orbA} absolute -top-40 start-[5%] w-[680px] h-[520px] rounded-full blur-[130px]`}
          style={{
            background:
              'radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, rgba(129, 140, 248, 0.16) 52%, transparent 76%)',
          }}
        />
        <div
          className={`${orbB} absolute -bottom-40 end-[6%] w-[620px] h-[540px] rounded-full blur-[140px]`}
          style={{
            background:
              'radial-gradient(circle, rgba(139, 92, 246, 0.22) 0%, rgba(14, 165, 233, 0.1) 55%, transparent 78%)',
          }}
        />
      </div>
    );
  }

  if (theme === 'frost-white') {
    return (
      <div
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
        aria-hidden="true"
        style={{
          background:
            'linear-gradient(145deg, #f4f7fb 0%, #e4edf7 48%, #ede9fe 100%)',
        }}
      >
        <div
          className={`${orbA} absolute -top-32 start-[8%] w-[560px] h-[560px] rounded-full blur-[110px]`}
          style={{
            background: 'radial-gradient(circle, rgba(56, 189, 248, 0.28) 0%, transparent 72%)',
          }}
        />
        <div
          className={`${orbB} absolute -bottom-36 end-[10%] w-[620px] h-[620px] rounded-full blur-[120px]`}
          style={{
            background: 'radial-gradient(circle, rgba(129, 140, 248, 0.24) 0%, transparent 72%)',
          }}
        />
      </div>
    );
  }

  if (theme === 'synthwave') {
    return (
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className={`${orbA} absolute top-[8%] start-[26%] w-[460px] h-[460px] rounded-full blur-[110px]`}
          style={{
            background:
              'radial-gradient(circle, rgba(255, 123, 59, 0.32) 0%, rgba(255, 46, 147, 0.2) 55%, transparent 76%)',
          }}
        />
        <div
          className={`${orbB} absolute -bottom-32 -end-20 w-[560px] h-[560px] rounded-full blur-[120px]`}
          style={{
            background: 'radial-gradient(circle, rgba(255, 46, 147, 0.26) 0%, transparent 72%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[42vh] opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255, 46, 147, 0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 123, 59, 0.2) 1px, transparent 1px)',
            backgroundSize: '52px 36px',
            maskImage: 'linear-gradient(to top, black 0%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to top, black 0%, transparent 100%)',
          }}
        />
      </div>
    );
  }

  if (theme === 'crimson-viper') {
    return (
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className={`${orbA} absolute -top-36 -end-24 w-[520px] h-[520px] rounded-full blur-[120px]`}
          style={{
            background: 'radial-gradient(circle, rgba(255, 30, 60, 0.26) 0%, transparent 72%)',
          }}
        />
        <div
          className={`${orbB} absolute -bottom-40 -start-24 w-[540px] h-[540px] rounded-full blur-[130px]`}
          style={{
            background: 'radial-gradient(circle, rgba(168, 12, 34, 0.24) 0%, transparent 72%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              'repeating-linear-gradient(-45deg, rgba(255,30,60,0.18) 0 1px, transparent 1px 42px)',
          }}
        />
      </div>
    );
  }

  if (theme === 'gold-obsidian') {
    return (
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className={`${orbA} absolute -top-32 start-[18%] w-[560px] h-[500px] rounded-full blur-[140px]`}
          style={{
            background: 'radial-gradient(circle, rgba(212, 175, 95, 0.16) 0%, transparent 72%)',
          }}
        />
        <div
          className={`${orbB} absolute -bottom-40 end-[12%] w-[520px] h-[520px] rounded-full blur-[140px]`}
          style={{
            background: 'radial-gradient(circle, rgba(168, 131, 62, 0.14) 0%, transparent 74%)',
          }}
        />
      </div>
    );
  }

  if (theme === 'lofi-matcha') {
    return (
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className={`${orbA} absolute -top-28 start-[12%] w-[580px] h-[540px] rounded-full blur-[140px]`}
          style={{
            background:
              'radial-gradient(circle, rgba(149, 197, 160, 0.18) 0%, rgba(201, 217, 167, 0.08) 55%, transparent 76%)',
          }}
        />
        <div
          className={`${orbB} absolute -bottom-32 end-[10%] w-[540px] h-[540px] rounded-full blur-[140px]`}
          style={{
            background: 'radial-gradient(circle, rgba(111, 156, 123, 0.16) 0%, transparent 74%)',
          }}
        />
      </div>
    );
  }

  // Default: Liquid Glass ambient frosted aurora orbs
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
      <div
        className={`${orbA} absolute -top-32 start-[10%] w-[560px] h-[560px] rounded-full blur-[120px]`}
        style={{
          background:
            'radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, rgba(99, 102, 241, 0.14) 55%, transparent 75%)',
        }}
      />
      <div
        className={`${orbB} absolute bottom-[-140px] end-[8%] w-[600px] h-[600px] rounded-full blur-[130px]`}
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
