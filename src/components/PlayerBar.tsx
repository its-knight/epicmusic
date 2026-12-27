import React from 'react';
import type { RepeatMode, Track } from '../types/music';
import type { Translations } from '../utils/i18n';
import { formatTime } from '../utils/musicLogic';
import { Artwork } from './Artwork';
import {
  IconExpand,
  IconHeart,
  IconHeartFilled,
  IconPause,
  IconPlay,
  IconQueue,
  IconRepeat,
  IconRepeatOne,
  IconShuffle,
  IconSkipNext,
  IconSkipPrev,
  IconSliders,
  IconVolumeHigh,
  IconVolumeLow,
  IconVolumeMute,
} from './Icons';

interface PlayerBarProps {
  track: Track | null;
  isPlaying: boolean;
  isFavorite: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  eqOpen: boolean;
  eqEnabled: boolean;
  queueOpen: boolean;
  t: Translations;
  onExpandPlayer: () => void;
  onToggleFavorite: (trackKey: string) => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleEq: () => void;
  onToggleQueue: () => void;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  track,
  isPlaying,
  isFavorite,
  currentTime,
  duration,
  volume,
  muted,
  shuffle,
  repeat,
  eqOpen,
  eqEnabled,
  queueOpen,
  t,
  onExpandPlayer,
  onToggleFavorite,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleEq,
  onToggleQueue,
}) => {
  const safeDuration = duration > 0 ? duration : 0;
  const seekPercent =
    safeDuration > 0 ? Math.min(100, Math.max(0, (currentTime / safeDuration) * 100)) : 0;
  const effectiveVolume = muted ? 0 : volume;
  const volPercent = Math.round(effectiveVolume * 100);

  const repeatLabel =
    repeat === 'one' ? t.repeatOne : repeat === 'all' ? t.repeatAll : t.repeatOff;

  return (
    <footer
      aria-label="Audio player controls"
      className="relative z-20 shrink-0 glass-player px-3 sm:px-5 py-2.5 sm:py-3 select-none"
    >
      <div className="grid grid-cols-1 md:grid-cols-[minmax(220px,1fr)_minmax(300px,1.4fr)_minmax(200px,1fr)] items-center gap-2.5 md:gap-4">
        {/* Left: Current track (clicking expands full Now Playing view) */}
        <div className="hidden md:flex items-center gap-2 min-w-0">
          {track ? (
            <>
              <button
                type="button"
                onClick={onExpandPlayer}
                aria-label={t.expandPlayer}
                title={t.expandPlayer}
                className="group flex items-center gap-3 min-w-0 flex-1 text-start rounded-xl p-1 -ms-1 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                <div className="relative shrink-0">
                  <Artwork seed={track.key} coverUrl={track.coverUrl} alt={track.title} size="md" />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                  >
                    <IconExpand size={15} />
                  </span>
                </div>
                <div className="min-w-0 flex-1 text-start">
                  <div
                    className="text-sm font-medium text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors"
                    data-testid="player-track-title"
                  >
                    <bdi>{track.title}</bdi>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                    <bdi>{track.artist}</bdi>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(track.key)}
                aria-label={isFavorite ? t.unfavorite : t.favorite}
                aria-pressed={isFavorite}
                title={isFavorite ? t.unfavorite : t.favorite}
                className={`p-2 rounded-lg transition-colors cursor-pointer shrink-0 ${
                  isFavorite
                    ? 'text-[var(--heart-active)] hover:bg-[var(--bg-hover)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {isFavorite ? <IconHeartFilled size={16} /> : <IconHeart size={16} />}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-medium text-[var(--text-secondary)] truncate">
                  {t.nothingPlaying}
                </div>
                <div className="text-xs text-[var(--text-muted)] truncate">{t.selectTrackHint}</div>
              </div>
            </div>
          )}
        </div>

        {/* Center: Transport & Seek bar (always LTR) */}
        <div dir="ltr" className="flex flex-col items-center gap-1.5 w-full min-w-0">
          <div className="flex items-center justify-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label={t.shuffle}
              aria-pressed={shuffle}
              title={t.shuffle}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                shuffle
                  ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <IconShuffle size={16} />
            </button>

            <button
              type="button"
              onClick={onPrev}
              disabled={!track}
              aria-label={t.previous}
              title={t.previous}
              className="p-2 rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <IconSkipPrev size={18} />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              disabled={!track}
              aria-label={isPlaying ? t.pause : t.play}
              title={isPlaying ? t.pause : t.play}
              className="w-10 h-10 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center hover:bg-[var(--accent-hover)] disabled:opacity-35 disabled:cursor-not-allowed transition-transform active:scale-95 cursor-pointer shrink-0"
              style={track ? { boxShadow: '0 0 18px var(--accent-glow)' } : undefined}
            >
              {isPlaying ? <IconPause size={18} /> : <IconPlay size={18} className="ms-0.5" />}
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={!track}
              aria-label={t.next}
              title={t.next}
              className="p-2 rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <IconSkipNext size={18} />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              aria-label={repeatLabel}
              aria-pressed={repeat !== 'off'}
              title={repeatLabel}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                repeat !== 'off'
                  ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              {repeat === 'one' ? <IconRepeatOne size={16} /> : <IconRepeat size={16} />}
            </button>
          </div>

          <div className="flex items-center gap-2.5 w-full max-w-xl">
            <span
              className="text-[11px] font-mono-num text-[var(--text-secondary)] w-10 text-right shrink-0"
              data-testid="current-time"
            >
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={safeDuration || 100}
              step={0.1}
              value={safeDuration > 0 ? Math.min(currentTime, safeDuration) : 0}
              disabled={!track || safeDuration === 0}
              aria-label={t.seek}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              className="studio-range flex-1"
              style={{ '--range-progress': `${seekPercent}%` } as React.CSSProperties}
            />
            <span
              className="text-[11px] font-mono-num text-[var(--text-muted)] w-10 text-left shrink-0"
              data-testid="total-duration"
            >
              {formatTime(safeDuration)}
            </span>
          </div>
        </div>

        {/* Right: Expand, Queue, EQ, Volume */}
        <div className="hidden md:flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={onExpandPlayer}
            disabled={!track}
            aria-label={t.expandPlayer}
            title={t.expandPlayer}
            className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <IconExpand size={16} />
          </button>

          <button
            type="button"
            onClick={onToggleQueue}
            aria-label={t.queue}
            aria-pressed={queueOpen}
            title={t.queue}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              queueOpen
                ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            <IconQueue size={17} />
          </button>

          <button
            type="button"
            onClick={onToggleEq}
            aria-label={t.equalizer}
            aria-pressed={eqOpen}
            title={`${t.equalizer} (${eqEnabled ? t.equalizerOn : t.equalizerOff})`}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              eqOpen
                ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                : eqEnabled
                  ? 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            <IconSliders size={17} />
          </button>

          <div dir="ltr" className="flex items-center gap-1.5 w-28 ms-1">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted || volume === 0 ? t.unmute : t.mute}
              title={muted || volume === 0 ? t.unmute : t.mute}
              className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer shrink-0"
            >
              {muted || volume === 0 ? (
                <IconVolumeMute size={17} />
              ) : volume < 0.5 ? (
                <IconVolumeLow size={17} />
              ) : (
                <IconVolumeHigh size={17} />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={effectiveVolume}
              aria-label={t.volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              className="studio-range flex-1"
              style={{ '--range-progress': `${volPercent}%` } as React.CSSProperties}
            />
          </div>
        </div>
      </div>
    </footer>
  );
};
