import React, { useEffect, useRef } from 'react';
import { audioEngine } from '../utils/audioEngine';

interface VisualizerCanvasProps {
  isPlaying: boolean;
  height?: number;
  barCount?: number;
  className?: string;
  label?: string;
}

export const VisualizerCanvas: React.FC<VisualizerCanvasProps> = ({
  isPlaying,
  height = 52,
  barCount = 36,
  className = '',
  label = 'Audio Visualizer',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const smoothedRef = useRef<number[]>(Array(barCount).fill(0.06));
  const phaseRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      const cssWidth = parent ? Math.max(120, parent.clientWidth) : 320;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(cssWidth * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(cssWidth * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      return cssWidth;
    };

    const draw = () => {
      const width = resize();
      ctx.clearRect(0, 0, width, height);

      const styles = getComputedStyle(document.documentElement);
      const vizTop = styles.getPropertyValue('--viz-top').trim() || '#7dd3fc';
      const vizMid = styles.getPropertyValue('--viz-mid').trim() || '#a78bfa';
      const vizBottom = styles.getPropertyValue('--viz-bottom').trim() || 'rgba(125,211,252,0.2)';

      const freq = isPlaying ? audioEngine.getFrequencyData() : null;
      const smoothed = smoothedRef.current;
      phaseRef.current += 0.06;

      let hasLiveEnergy = false;
      if (freq) {
        for (let i = 0; i < freq.length; i += 1) {
          if (freq[i] > 2) {
            hasLiveEnergy = true;
            break;
          }
        }
      }

      const gap = 3;
      const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);

      for (let i = 0; i < barCount; i += 1) {
        let target = 0.06;
        if (isPlaying && !prefersReduced) {
          if (freq && hasLiveEnergy) {
            const minBin = 1;
            const maxBin = Math.min(freq.length - 1, 190);
            const t0 = i / barCount;
            const t1 = (i + 1) / barCount;
            const startBin = Math.max(minBin, Math.floor(minBin * Math.pow(maxBin / minBin, t0)));
            const endBin = Math.max(startBin + 1, Math.min(freq.length, Math.ceil(minBin * Math.pow(maxBin / minBin, t1))));
            let sum = 0;
            let peak = 0;
            for (let b = startBin; b < endBin; b += 1) {
              sum += freq[b];
              if (freq[b] > peak) peak = freq[b];
            }
            const avg = (sum / (endBin - startBin)) * 0.55 + peak * 0.45;
            const tilt = 0.92 + t0 * 0.85;
            target = Math.min(1, Math.max(0.08, Math.pow((avg / 255) * tilt, 0.9)));
          } else {
            const wave =
              0.24 +
              0.16 * Math.sin(phaseRef.current + i * 0.42) +
              0.12 * Math.sin(phaseRef.current * 0.63 + i * 0.21);
            target = Math.max(0.08, wave);
          }
        } else if (isPlaying && prefersReduced) {
          target = 0.22 + 0.12 * ((i % 4) / 3);
        }

        const lerp = target > smoothed[i] ? 0.34 : 0.14;
        smoothed[i] = smoothed[i] + (target - smoothed[i]) * lerp;

        const barH = Math.max(3, smoothed[i] * (height - 6));
        const x = i * (barWidth + gap);
        const y = height - barH - 2;

        const gradient = ctx.createLinearGradient(0, y, 0, height - 2);
        if (isPlaying) {
          gradient.addColorStop(0, vizTop);
          gradient.addColorStop(0.55, vizMid);
          gradient.addColorStop(1, vizBottom);
        } else {
          const idleTop = styles.getPropertyValue('--viz-idle-top').trim() || 'rgba(180, 190, 205, 0.38)';
          const idleBot = styles.getPropertyValue('--viz-idle-bottom').trim() || 'rgba(180, 190, 205, 0.12)';
          gradient.addColorStop(0, idleTop);
          gradient.addColorStop(1, idleBot);
        }

        ctx.fillStyle = gradient;
        ctx.beginPath();
        const radius = Math.min(barWidth / 2, 2.5);
        ctx.roundRect(x, y, barWidth, barH, radius);
        ctx.fill();
      }

      if (isPlaying && !prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    const observer = new MutationObserver(() => {
      if (!isPlaying || prefersReduced) draw();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    const onResize = () => {
      if (!isPlaying || prefersReduced) draw();
    };
    window.addEventListener('resize', onResize);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [isPlaying, height, barCount]);

  return (
    <div className={`w-full overflow-hidden ${className}`} data-testid="audio-visualizer">
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: `${height}px`, display: 'block' }}
        role="img"
        aria-label={label}
      />
    </div>
  );
};
