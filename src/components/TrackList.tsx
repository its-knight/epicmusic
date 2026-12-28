import React, { useEffect, useRef, useState } from 'react';
import type { Playlist, SidebarView, Track } from '../types/music';
import type { Translations } from '../utils/i18n';
import { formatBytes, formatTime } from '../utils/musicLogic';
import { Artwork } from './Artwork';
import {
  IconCheck,
  IconFilePlus,
  IconFolder,
  IconHeart,
  IconHeartFilled,
  IconMusic,
  IconPause,
  IconPlay,
  IconPlus,
  IconTrash,
} from './Icons';

interface TrackListProps {
  tracks: Track[];
  totalTracksInView: number;
  missingCount: number;
  activeView: SidebarView;
  currentTrackId: string | null;
  favoriteKeys: Set<string>;
  isPlaying: boolean;
  searchQuery: string;
  playlists: Playlist[];
  isScanning: boolean;
  t: Translations;
  onPlayTrack: (track: Track, index: number) => void;
  onToggleFavorite: (trackKey: string) => void;
  onAddTrackToPlaylist: (playlistId: string, track: Track) => void;
  onRemoveTrackFromPlaylist: (playlistId: string, trackKey: string) => void;
  onRemoveTrackFromQueue: (trackId: string) => void;
  onCreatePlaylistWithTrack: (track: Track) => void;
  onSelectFolder: () => void;
  onAddFiles: () => void;
  onLoadSamples: () => void;
  onClearSearch: () => void;
}

export const TrackList: React.FC<TrackListProps> = ({
  tracks,
  totalTracksInView,
  missingCount,
  activeView,
  currentTrackId,
  favoriteKeys,
  isPlaying,
  searchQuery,
  playlists,
  isScanning,
  t,
  onPlayTrack,
  onToggleFavorite,
  onAddTrackToPlaylist,
  onRemoveTrackFromPlaylist,
  onRemoveTrackFromQueue,
  onCreatePlaylistWithTrack,
  onSelectFolder,
  onAddFiles,
  onLoadSamples,
  onClearSearch,
}) => {
  const [openMenuTrackId, setOpenMenuTrackId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenuTrackId) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenuTrackId(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuTrackId(null);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenuTrackId]);

  if (isScanning) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
        <div
          className="w-8 h-8 rounded-full border-2 border-[var(--border-strong)] border-t-[var(--accent)] animate-spin"
          aria-hidden="true"
        />
        <p className="text-sm text-[var(--text-secondary)]">{t.scanningFolder}</p>
      </div>
    );
  }

  // Empty library state
  if (totalTracksInView === 0 && activeView.kind === 'library' && !searchQuery.trim()) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-12 px-4 text-center max-w-xl mx-auto">
        <div className="glass-card w-16 h-16 rounded-2xl flex items-center justify-center text-[var(--accent)] mb-5">
          <IconMusic size={30} />
        </div>
        <h2
          className="font-display text-2xl font-semibold text-[var(--text-primary)] mb-2.5"
          style={{ textWrap: 'balance' }}
        >
          {t.noTracksTitle}
        </h2>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-7">
          {t.noTracksSubtitle}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 mb-4 w-full">
          <button
            type="button"
            onClick={onSelectFolder}
            className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold hover:bg-[var(--accent-hover)] transition-transform active:scale-[0.98] cursor-pointer shadow-lg"
            style={{ boxShadow: '0 0 22px var(--accent-glow)' }}
          >
            <IconFolder size={18} className="shrink-0" />
            <span className="inline-flex items-center gap-1.5">
              <bdi dir="rtl">انتخاب پوشه</bdi>
              <bdi dir="ltr" className="text-xs font-medium opacity-85">
                (Select Folder)
              </bdi>
            </span>
          </button>

          <button
            type="button"
            onClick={onAddFiles}
            className="glass-card inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 rounded-xl text-[var(--text-primary)] text-sm font-medium hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          >
            <IconFilePlus size={18} className="shrink-0" />
            <span className="inline-flex items-center gap-1.5">
              <bdi dir="rtl">انتخاب فایل</bdi>
              <bdi dir="ltr" className="text-xs font-normal text-[var(--text-secondary)]">
                (Add Files)
              </bdi>
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={onLoadSamples}
          className="text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] underline underline-offset-4 cursor-pointer py-2 px-3"
        >
          {t.loadSamples}
        </button>
      </div>
    );
  }

  // Empty playlist / favorites / queue / search state
  if (tracks.length === 0) {
    const isSearch = searchQuery.trim().length > 0;
    const isPlaylist = activeView.kind === 'playlist';
    const isFavorites = activeView.kind === 'favorites';
    const title = isSearch
      ? t.noResultsTitle
      : isFavorites
        ? t.emptyFavoritesTitle
        : isPlaylist
          ? t.emptyPlaylistTitle
          : t.emptyQueueTitle;
    const subtitle = isSearch
      ? t.noResultsSubtitle
      : isFavorites
        ? t.emptyFavoritesSubtitle
        : isPlaylist
          ? t.emptyPlaylistSubtitle
          : t.emptyQueueSubtitle;

    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center max-w-md mx-auto gap-3">
        <div className="glass-card w-12 h-12 rounded-xl flex items-center justify-center text-[var(--text-muted)]">
          {isFavorites ? <IconHeart size={22} /> : <IconMusic size={22} />}
        </div>
        <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
        <p className="text-sm text-[var(--text-secondary)]">{subtitle}</p>
        {missingCount > 0 && (isPlaylist || isFavorites) && !isSearch && (
          <p className="text-xs text-[var(--text-muted)] pt-1">{t.missingFilesNotice(missingCount)}</p>
        )}
        {isSearch && (
          <button
            type="button"
            onClick={onClearSearch}
            className="mt-2 px-4 py-2 rounded-xl glass-card text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            {t.clearSearch}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {(activeView.kind === 'playlist' || activeView.kind === 'favorites') && missingCount > 0 && (
        <div className="mb-3 px-3.5 py-2.5 rounded-xl glass-card text-xs text-[var(--text-secondary)]">
          {t.missingFilesNotice(missingCount)}
        </div>
      )}

      {/* Column headers */}
      <div
        aria-hidden="true"
        className="grid grid-cols-[minmax(0,1fr)_auto_auto] sm:grid-cols-[36px_minmax(0,1fr)_130px_64px_96px] items-center gap-3 px-3 py-2 border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-muted)]"
      >
        <span className="hidden sm:block text-center">#</span>
        <span>{t.track}</span>
        <span className="hidden sm:block truncate">{t.folder}</span>
        <span className="text-end">{t.duration}</span>
        <span className="text-end">{t.actions}</span>
      </div>

      {/* Track rows */}
      <ul className="divide-y divide-[var(--border-subtle)]" data-testid="track-list">
        {tracks.map((track, idx) => {
          const isCurrent = track.id === currentTrackId;
          const isRowPlaying = isCurrent && isPlaying;
          const isUnavailable = track.available === false;
          const isFavorite = favoriteKeys.has(track.key);
          const menuOpen = openMenuTrackId === track.id;

          return (
            <li
              key={`${track.id}-${idx}`}
              className={`group relative grid grid-cols-[minmax(0,1fr)_auto_auto] sm:grid-cols-[36px_minmax(0,1fr)_130px_64px_96px] items-center gap-3 px-3 py-2.5 transition-all rounded-xl ${
                isCurrent
                  ? 'bg-[var(--accent-soft)] border border-[var(--accent-border)] my-0.5'
                  : 'border border-transparent hover:bg-[var(--bg-hover)]'
              } ${isUnavailable ? 'opacity-55' : ''}`}
              data-current={isCurrent ? 'true' : 'false'}
              data-unavailable={isUnavailable ? 'true' : 'false'}
            >
              {/* Index / play indicator (desktop) */}
              <div className="hidden sm:flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => onPlayTrack(track, idx)}
                  aria-label={`${isRowPlaying ? t.pause : t.play} "${track.title}"`}
                  className={`w-7 h-7 flex items-center justify-center rounded-md cursor-pointer transition-colors ${
                    isCurrent
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isRowPlaying ? (
                    <IconPause size={15} />
                  ) : isCurrent ? (
                    <IconPlay size={15} />
                  ) : (
                    <>
                      <span className="font-mono-num text-xs group-hover:hidden">{idx + 1}</span>
                      <IconPlay size={14} className="hidden group-hover:block" />
                    </>
                  )}
                </button>
              </div>

              {/* Artwork + title + artist + album */}
              <button
                type="button"
                onClick={() => onPlayTrack(track, idx)}
                className="flex items-center gap-3 min-w-0 text-start cursor-pointer focus-visible:outline-offset-0"
              >
                <Artwork seed={track.key} coverUrl={track.coverUrl} alt={track.title} size="sm" />
                <div className="min-w-0 flex-1 text-start">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`text-sm font-medium truncate ${
                        isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      <bdi>{track.title}</bdi>
                    </span>
                    {isUnavailable && (
                      <span className="shrink-0 text-[10px] font-medium px-1.5 py-0.5 rounded bg-[var(--danger-soft)] text-[var(--danger)]">
                        {t.unavailableBadge}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] truncate mt-0.5">
                    <bdi className="truncate">{track.artist}</bdi>
                    {track.album && (
                      <>
                        <span aria-hidden="true" className="hidden md:inline">
                          ·
                        </span>
                        <bdi className="hidden md:inline truncate opacity-80">{track.album}</bdi>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num uppercase shrink-0">
                      {track.extension.replace('.', '')}
                    </span>
                    <span aria-hidden="true" className="hidden lg:inline">
                      ·
                    </span>
                    <span className="hidden lg:inline font-mono-num shrink-0">
                      {formatBytes(track.size)}
                    </span>
                  </div>
                </div>
              </button>

              {/* Folder column */}
              <span className="hidden sm:block text-xs text-[var(--text-secondary)] truncate text-start">
                <bdi>{track.folderName}</bdi>
              </span>

              {/* Duration */}
              <span className="text-xs font-mono-num text-[var(--text-secondary)] text-end tabular-nums">
                {track.duration > 0 ? formatTime(track.duration) : '--:--'}
              </span>

              {/* Row actions */}
              <div
                className="flex items-center justify-end gap-0.5 relative"
                ref={menuOpen ? menuContainerRef : null}
              >
                <button
                  type="button"
                  onClick={() => onToggleFavorite(track.key)}
                  aria-label={`${isFavorite ? t.unfavorite : t.favorite} "${track.title}"`}
                  aria-pressed={isFavorite}
                  title={isFavorite ? t.unfavorite : t.favorite}
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    isFavorite
                      ? 'text-[var(--heart-active)] hover:bg-white/10'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/10'
                  }`}
                >
                  {isFavorite ? <IconHeartFilled size={15} /> : <IconHeart size={15} />}
                </button>

                <button
                  type="button"
                  onClick={() => setOpenMenuTrackId(menuOpen ? null : track.id)}
                  aria-label={`${t.addToPlaylist} "${track.title}"`}
                  aria-expanded={menuOpen}
                  title={t.addToPlaylist}
                  className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <IconPlus size={15} />
                </button>

                {activeView.kind === 'playlist' && (
                  <button
                    type="button"
                    onClick={() => onRemoveTrackFromPlaylist(activeView.playlistId, track.key)}
                    aria-label={`${t.removeFromPlaylist} "${track.title}"`}
                    title={t.removeFromPlaylist}
                    className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                  >
                    <IconTrash size={14} />
                  </button>
                )}

                {activeView.kind === 'queue' && (
                  <button
                    type="button"
                    onClick={() => onRemoveTrackFromQueue(track.id)}
                    aria-label={`${t.removeFromQueue} "${track.title}"`}
                    title={t.removeFromQueue}
                    className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                  >
                    <IconTrash size={14} />
                  </button>
                )}

                {menuOpen && (
                  <div
                    role="menu"
                    aria-label={t.addToPlaylist}
                    className="absolute end-0 top-9 z-30 w-52 glass-elevated rounded-xl py-1.5 overflow-hidden"
                  >
                    <div className="px-3 py-1 text-[11px] font-medium text-[var(--text-muted)] border-b border-[var(--border-subtle)] mb-1">
                      {t.addToPlaylist}
                    </div>

                    {playlists.map((pl) => {
                      const alreadyIn = pl.trackKeys.includes(track.key);
                      return (
                        <button
                          key={pl.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            onAddTrackToPlaylist(pl.id, track);
                            setOpenMenuTrackId(null);
                          }}
                          className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs text-start text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                        >
                          <span className="truncate flex-1 text-start">
                            <bdi>{pl.name}</bdi>
                          </span>
                          {alreadyIn && (
                            <IconCheck size={13} className="text-[var(--accent)] shrink-0" />
                          )}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpenMenuTrackId(null);
                        onCreatePlaylistWithTrack(track);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-start text-[var(--accent)] hover:bg-[var(--bg-hover)] border-t border-[var(--border-subtle)] mt-1 cursor-pointer"
                    >
                      <IconPlus size={13} />
                      <span>{t.newPlaylist}</span>
                    </button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
