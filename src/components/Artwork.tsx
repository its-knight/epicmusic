import React, { useMemo, useState } from 'react';
import { getArtworkPalette } from '../utils/artwork';

interface ArtworkProps {
  seed: string;
  coverUrl?: string;
  alt: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  isPlaying?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<ArtworkProps['size']>, string> = {
  xs: 'w-7 h-7 rounded-md',
  sm: 'w-10 h-10 rounded-lg',
  md: 'w-12 h-12 rounded-xl',
  lg: 'w-20 h-20 rounded-xl',
  xl: 'w-32 h-32 rounded-2xl',
  '2xl': 'w-56 h-56 sm:w-72 sm:h-72 rounded-2xl',
};

export const Artwork: React.FC<ArtworkProps> = ({
  seed,
  coverUrl,
  alt,
  size = 'md',
  className = '',
  isPlaying = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = useMemo(() => getArtworkPalette(seed), [seed]);
  const showImage = Boolean(coverUrl) && !imgFailed;

  if (showImage && coverUrl) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] ${SIZE_CLASSES[size]} ${className}`}
      >
        <img
          src={coverUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative shrink-0 overflow-hidden border border-[var(--border-subtle)] ${SIZE_CLASSES[size]} ${className}`}
      style={{
        background: `linear-gradient(145deg, ${palette.bgFrom} 0%, var(--bg-app) 45%, ${palette.bgTo} 100%)`,
      }}
      aria-hidden="true"
    >
      {/* Theme-tinted subtle glass highlight */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 25% 20%, var(--accent-soft) 0%, transparent 62%), radial-gradient(circle at 80% 85%, rgba(255,255,255,0.06) 0%, transparent 55%)',
        }}
      />

      <svg
        viewBox="0 0 100 100"
        className={`w-full h-full block relative z-10 transition-transform duration-500 ${
          isPlaying && (size === 'xl' || size === '2xl') ? 'scale-[1.03]' : ''
        }`}
      >
        {palette.variant === 0 && (
          <>
            <circle cx="50" cy="50" r="37" fill="none" stroke="var(--accent)" strokeOpacity="0.22" strokeWidth="1.2" />
            <circle cx="50" cy="50" r="28" fill="none" stroke="var(--accent-secondary)" strokeOpacity="0.3" strokeWidth="1.2" />
            <circle cx="50" cy="50" r="19" fill="none" stroke="var(--accent)" strokeOpacity="0.45" strokeWidth="1.4" />
            <circle cx="50" cy="50" r="7" fill="var(--accent)" fillOpacity="0.9" />
            <circle cx="50" cy="50" r="2.2" fill="var(--bg-app)" />
          </>
        )}
        {palette.variant === 1 && (
          <>
            <rect x="18" y="42" width="8" height="18" rx="4" fill="var(--accent)" fillOpacity="0.45" />
            <rect x="32" y="28" width="8" height="44" rx="4" fill="var(--accent-secondary)" fillOpacity="0.72" />
            <rect x="46" y="18" width="8" height="64" rx="4" fill="var(--accent)" />
            <rect x="60" y="34" width="8" height="32" rx="4" fill="var(--accent-secondary)" fillOpacity="0.72" />
            <rect x="74" y="44" width="8" height="14" rx="4" fill="var(--accent)" fillOpacity="0.45" />
          </>
        )}
        {palette.variant === 2 && (
          <>
            <circle cx="62" cy="36" r="30" fill="var(--accent)" fillOpacity="0.14" />
            <circle cx="38" cy="64" r="25" fill="none" stroke="var(--accent-secondary)" strokeOpacity="0.42" strokeWidth="1.5" />
            <path
              d="M14 58 Q30 32 48 56 T86 42"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </>
        )}
        {palette.variant === 3 && (
          <>
            <circle cx="50" cy="50" r="36" fill="none" stroke="var(--accent-secondary)" strokeOpacity="0.28" strokeWidth="1.5" />
            <polygon points="50,18 80,68 20,68" fill="none" stroke="var(--accent)" strokeOpacity="0.58" strokeWidth="1.6" />
            <polygon points="50,30 70,64 30,64" fill="var(--accent)" fillOpacity="0.18" />
            <circle cx="50" cy="52" r="6" fill="var(--accent)" />
          </>
        )}
      </svg>
    </div>
  );
};
