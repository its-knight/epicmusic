import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { RepeatMode, Track } from '../types/music';
import type { Translations } from '../utils/i18n';
import { formatTime } from '../utils/musicLogic';
import { findActiveLyricIndex, parseLyrics } from '../utils/lyrics';
import { Artwork } from './Artwork';
import { VisualizerCanvas } from './VisualizerCanvas';
import {
  IconChevronDown,
  IconEdit,
  IconHeart,
  IconHeartFilled,
  IconLyrics,
  IconPause,
  IconPlay,
  IconRepeat,
  IconRepeatOne,
  IconShuffle,
  IconSkipNext,
  IconSkipPrev,
  IconUpload,
} from './Icons';

interface NowPlayingModalProps {
  open: boolean;
  track: Track | null;
  isPlaying: boolean;
  isFavorite: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  manualLyricText?: string;
  t: Translations;
  onClose: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onToggleFavorite: (trackKey: string) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onSaveLyrics: (trackKey: string, text: string) => void;
  onClearLyrics: (trackKey: string) => void;
}

export const NowPlayingModal: React.FC<NowPlayingModalProps> = ({
  open,
  track,
  isPlaying,
  isFavorite,
  currentTime,
  duration,
  shuffle,
  repeat,
  manualLyricText,
  t,
  onClose,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleFavorite,
  onToggleShuffle,
  onCycleRepeat,
  onSaveLyrics,
  onClearLyrics,
}) => {
  const [editingLyrics, setEditingLyrics] = useState(false);
  const [draftLyrics, setDraftLyrics] = useState('');
  const activeLineRef = useRef<HTMLButtonElement | null>(null);
  const lyricFileRef = useRef<HTMLInputElement | null>(null);

  const combinedLyrics = manualLyricText ?? track?.lyricsRaw ?? '';
  const parsedLyrics = useMemo(() => parseLyrics(combinedLyrics), [combinedLyrics]);
  const activeIndex = useMemo(
    () => (parsedLyrics.isSynced ? findActiveLyricIndex(parsedLyrics.lines, currentTime) : -1),
    [parsedLyrics, currentTime]
  );

  // Reset edit mode when switching tracks or closing
  useEffect(() => {
    setEditingLyrics(false);
    setDraftLyrics('');
  }, [track?.id, open]);

  // Smooth auto-scroll synced lyric line into view
  useEffect(() => {
    if (!open || !parsedLyrics.isSynced || activeIndex < 0 || editingLyrics) return;
    activeLineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeIndex, open, parsedLyrics.isSynced, editingLyrics]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingLyrics) setEditingLyrics(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, editingLyrics, onClose]);

  if (!open || !track) return null;

  const safeDuration = duration > 0 ? duration : 0;
  const seekPercent =
    safeDuration > 0 ? Math.min(100, Math.max(0, (currentTime / safeDuration) * 100)) : 0;
  const repeatLabel =
    repeat === 'one' ? t.repeatOne : repeat === 'all' ? t.repeatAll : t.repeatOff;

  const handleLoadLyricFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (text.trim()) {
        onSaveLyrics(track.key, text);
        setEditingLyrics(false);
      }
    } catch {
      // Ignore unreadable file
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col glass-elevated animate-modal-rise overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={t.nowPlaying}
      style={{
        background:
          'linear-gradient(155deg, rgba(6, 9, 16, 0.92) 0%, var(--bg-elevated) 55%, rgba(6, 9, 16, 0.95) 100%)',
      }}
    >
      {/* Hidden lyric file loader */}
      <input
        ref={lyricFileRef}
        type="file"
        accept=".lrc,.txt,text/plain"
        onChange={handleLoadLyricFile}
        className="hidden"
      />

      {/* Ambient blurred cover backdrop */}
      {track.coverUrl && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none opacity-25 blur-[80px] scale-125 -z-10"
          style={{
            backgroundImage: `url(${track.coverUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      )}

      {/* Top header */}
      <div className="shrink-0 flex items-center justify-between px-5 sm:px-8 py-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xs font-medium text-[var(--text-secondary)]">{t.nowPlaying}</span>
          {track.album && (
            <>
              <span aria-hidden="true" className="text-[var(--text-muted)]">
                ·
              </span>
              <span className="text-xs text-[var(--text-muted)] truncate">
                <bdi>{track.album}</bdi>
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t.collapsePlayer}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
        >
          <IconChevronDown size={16} />
          <span className="hidden sm:inline">{t.close}</span>
        </button>
      </div>

      {/* Main split body: Left Cover + Controls | Right Lyrics */}
      <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-8 py-6">
        <div className="max-w-6xl mx-auto h-full grid grid-cols-1 lg:grid-cols-[minmax(320px,1fr)_minmax(340px,1.05fr)] gap-8 lg:gap-12 items-center">
          {/* Left column: Cover art with glowing reflection + metadata + visualizer + transport */}
          <div className="flex flex-col items-center text-center gap-5 w-full max-w-md mx-auto">
            <div className="cover-reflection">
              <Artwork
                seed={track.key}
                coverUrl={track.coverUrl}
                alt={track.title}
                size="2xl"
                isPlaying={isPlaying}
                className="shadow-2xl border-[var(--border-strong)]"
              />
            </div>

            <div className="w-full min-w-0">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] truncate">
                <bdi>{track.title}</bdi>
              </h2>
              <p className="text-sm text-[var(--text-secondary)] mt-1 truncate">
                <bdi>{track.artist}</bdi>
                {track.album && (
                  <>
                    <span className="mx-1.5 text-[var(--text-muted)]" aria-hidden="true">
                      ·
                    </span>
                    <bdi className="text-[var(--text-muted)]">{track.album}</bdi>
                  </>
                )}
              </p>
            </div>

            {/* Reactive Visualizer */}
            <div className="w-full glass-card rounded-xl px-4 py-3">
              <VisualizerCanvas isPlaying={isPlaying} height={46} barCount={36} label={t.visualizer} />
            </div>

            {/* Seek bar (always LTR) */}
            <div dir="ltr" className="w-full flex flex-col gap-1.5">
              <input
                type="range"
                min={0}
                max={safeDuration || 100}
                step={0.1}
                value={safeDuration > 0 ? Math.min(currentTime, safeDuration) : 0}
                disabled={safeDuration === 0}
                aria-label={t.seek}
                onChange={(e) => onSeek(parseFloat(e.target.value))}
                className="studio-range w-full"
                style={{ '--range-progress': `${seekPercent}%` } as React.CSSProperties}
              />
              <div className="flex items-center justify-between text-xs font-mono-num text-[var(--text-muted)]">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(safeDuration)}</span>
              </div>
            </div>

            {/* Full Controls including Heart Favorite toggle */}
            <div dir="ltr" className="flex items-center justify-center gap-3 sm:gap-4 w-full">
              <button
                type="button"
                onClick={() => onToggleFavorite(track.key)}
                aria-label={isFavorite ? t.unfavorite : t.favorite}
                aria-pressed={isFavorite}
                title={isFavorite ? t.unfavorite : t.favorite}
                className={`p-2.5 rounded-xl transition-colors cursor-pointer ${
                  isFavorite
                    ? 'text-[var(--heart-active)] bg-[var(--bg-surface)] border border-[var(--border-strong)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {isFavorite ? <IconHeartFilled size={20} /> : <IconHeart size={20} />}
              </button>

              <button
                type="button"
                onClick={onToggleShuffle}
                aria-label={t.shuffle}
                aria-pressed={shuffle}
                title={t.shuffle}
                className={`p-2.5 rounded-xl transition-colors cursor-pointer ${
                  shuffle
                    ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <IconShuffle size={18} />
              </button>

              <button
                type="button"
                onClick={onPrev}
                aria-label={t.previous}
                className="p-2.5 rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                <IconSkipPrev size={22} />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? t.pause : t.play}
                className="w-14 h-14 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center hover:bg-[var(--accent-hover)] transition-transform active:scale-95 cursor-pointer shadow-lg"
                style={{ boxShadow: '0 0 28px var(--accent-glow)' }}
              >
                {isPlaying ? <IconPause size={24} /> : <IconPlay size={24} className="ms-0.5" />}
              </button>

              <button
                type="button"
                onClick={onNext}
                aria-label={t.next}
                className="p-2.5 rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                <IconSkipNext size={22} />
              </button>

              <button
                type="button"
                onClick={onCycleRepeat}
                aria-label={repeatLabel}
                aria-pressed={repeat !== 'off'}
                title={repeatLabel}
                className={`p-2.5 rounded-xl transition-colors cursor-pointer ${
                  repeat !== 'off'
                    ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {repeat === 'one' ? <IconRepeatOne size={18} /> : <IconRepeat size={18} />}
              </button>
            </div>
          </div>

          {/* Right column: Lyrics panel */}
          <section
            aria-label={t.lyrics}
            className="glass-card rounded-2xl p-5 flex flex-col h-[360px] lg:h-[520px] min-h-0 overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 pb-3.5 mb-3 border-b border-[var(--border-subtle)] shrink-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <IconLyrics size={16} className="text-[var(--accent)]" />
                <span>{t.lyrics}</span>
                {parsedLyrics.isSynced && !editingLyrics && (
                  <span className="text-xs font-normal text-[var(--text-muted)]">
                    · {t.syncedLyrics}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => lyricFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer whitespace-nowrap"
                >
                  <IconUpload size={13} />
                  <span className="hidden sm:inline">{t.loadLyricFile}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftLyrics(combinedLyrics);
                    setEditingLyrics((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer whitespace-nowrap"
                >
                  <IconEdit size={13} />
                  <span>{editingLyrics ? t.cancel : t.editLyrics}</span>
                </button>
              </div>
            </div>

            {editingLyrics ? (
              <div className="flex-1 flex flex-col gap-3 min-h-0">
                <textarea
                  value={draftLyrics}
                  onChange={(e) => setDraftLyrics(e.target.value)}
                  placeholder={t.lyricsPlaceholder}
                  dir="auto"
                  aria-label={t.lyrics}
                  className="flex-1 w-full rounded-xl bg-black/30 border border-[var(--border-strong)] p-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-none focus:outline-none focus:border-[var(--accent)] leading-relaxed"
                />
                <div className="flex items-center justify-between gap-2 shrink-0">
                  {manualLyricText !== undefined ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClearLyrics(track.key);
                        setEditingLyrics(false);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                    >
                      {t.clearLyrics}
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onSaveLyrics(track.key, draftLyrics);
                      setEditingLyrics(false);
                    }}
                    className="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold hover:bg-[var(--accent-hover)] cursor-pointer"
                  >
                    {t.saveLyrics}
                  </button>
                </div>
              </div>
            ) : parsedLyrics.lines.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 px-4">
                <IconLyrics size={28} className="text-[var(--text-muted)] opacity-55" />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.noLyricsTitle}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] max-w-xs leading-relaxed">
                  {t.noLyricsSubtitle}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftLyrics('');
                      setEditingLyrics(true);
                    }}
                    className="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold hover:bg-[var(--accent-hover)] cursor-pointer"
                  >
                    {t.pasteLyrics}
                  </button>
                  <button
                    type="button"
                    onClick={() => lyricFileRef.current?.click()}
                    className="px-4 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    {t.loadLyricFile}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto pe-2 flex flex-col gap-2" data-testid="lyrics-lines">
                {parsedLyrics.lines.map((line, idx) => {
                  if (parsedLyrics.isSynced) {
                    const isActive = idx === activeIndex;
                    const isPast = activeIndex >= 0 && idx < activeIndex;
                    return (
                      <button
                        key={`${idx}-${line.time}`}
                        ref={isActive ? activeLineRef : null}
                        type="button"
                        onClick={() => onSeek(line.time)}
                        data-active={isActive ? 'true' : 'false'}
                        className={`w-full text-start px-3 py-2 rounded-xl transition-all cursor-pointer flex items-baseline gap-3 ${
                          isActive
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)] text-lg font-semibold border border-[var(--accent-border)]'
                            : isPast
                              ? 'text-[var(--text-muted)] text-sm hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                              : 'text-[var(--text-secondary)] text-base hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span
                          dir="ltr"
                          className="text-[11px] font-mono-num opacity-65 shrink-0"
                        >
                          {formatTime(line.time)}
                        </span>
                        <span className="flex-1 leading-relaxed">
                          <bdi>{line.text}</bdi>
                        </span>
                      </button>
                    );
                  }

                  return (
                    <p
                      key={idx}
                      className={`text-sm leading-relaxed text-start px-2 ${
                        line.text ? 'text-[var(--text-primary)]' : 'h-3'
                      }`}
                    >
                      <bdi>{line.text}</bdi>
                    </p>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
