import React from 'react';

interface SplashScreenProps {
  visible: boolean;
  exiting: boolean;
  statusText: string;
  subtitle: string;
  appName: string;
  progress: number; // 0..100
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  visible,
  exiting,
  statusText,
  subtitle,
  appName,
  progress,
}) => {
  if (!visible) return null;

  const clamped = Math.max(0, Math.min(100, progress));

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={statusText}
      data-testid="splash-screen"
      data-exiting={exiting ? 'true' : 'false'}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--bg-app)] transition-all duration-[380ms] ease-out ${
        exiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Ambient theme glow */}
      <div
        aria-hidden="true"
        className="absolute w-[420px] h-[420px] rounded-full blur-[110px] pointer-events-none opacity-65"
        style={{
          background:
            'radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center px-6">
        {/* Pulsing logo emblem */}
        <div className="relative mb-6 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="splash-ring-pulse absolute w-28 h-28 rounded-[30px] border border-[var(--accent-border)]"
          />
          <img
            src="./logo.png"
            alt={appName}
            width={92}
            height={92}
            draggable={false}
            className="splash-logo-pulse w-[92px] h-[92px] rounded-[22px] object-contain relative z-10 select-none"
          />
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)]">
          {appName}
        </h1>
        <p className="text-xs text-[var(--text-muted)] mt-1.5 tracking-wide">
          {subtitle}
        </p>

        {/* Sleek slim progress bar */}
        <div className="relative mt-7 w-56 h-1 rounded-full overflow-hidden bg-[var(--track-bg)]">
          {clamped >= 100 ? (
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: '100%',
                background: 'linear-gradient(90deg, var(--accent), var(--accent-secondary))',
              }}
            />
          ) : (
            <div
              className="splash-bar-shimmer absolute top-0 start-0 h-full w-2/5 rounded-full"
              style={{
                background: 'linear-gradient(90deg, transparent, var(--accent), var(--accent-secondary), transparent)',
              }}
            />
          )}
        </div>

        <p
          className="mt-3.5 text-xs font-medium text-[var(--text-secondary)] min-h-[18px]"
          data-testid="splash-status"
        >
          {statusText}
        </p>
      </div>
    </div>
  );
};
