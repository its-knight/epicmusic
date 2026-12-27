import React from 'react';
import type { Playlist, SidebarView } from '../types/music';
import type { Translations } from '../utils/i18n';
import { getCoverPreset } from '../utils/playlistCovers';
import {
  IconBrandMark,
  IconClose,
  IconEdit,
  IconFolder,
  IconHeart,
  IconMusic,
  IconPlaylist,
  IconPlus,
  IconQueue,
  IconTrash,
} from './Icons';

interface SidebarProps {
  activeView: SidebarView;
  libraryCount: number;
  favoritesCount: number;
  queueCount: number;
  playlists: Playlist[];
  t: Translations;
  onSelectView: (view: SidebarView) => void;
  onCreatePlaylist: () => void;
  onEditPlaylist: (playlist: Playlist) => void;
  onDeletePlaylist: (playlist: Playlist) => void;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  libraryCount,
  favoritesCount,
  queueCount,
  playlists,
  t,
  onSelectView,
  onCreatePlaylist,
  onEditPlaylist,
  onDeletePlaylist,
  onCloseMobile,
}) => {
  const navBtnClass = (selected: boolean) =>
    `w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer border ${
      selected
        ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]'
        : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
    }`;

  return (
    <aside
      aria-label="Library navigation"
      className="flex flex-col h-full glass-panel border-e border-[var(--border-subtle)] select-none"
    >
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-[var(--border-subtle)] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <IconBrandMark size={32} />
          <span className="font-display text-base font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            {t.appName}
          </span>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={t.close}
            className="lg:hidden p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <IconClose size={16} />
          </button>
        )}
      </div>

      {/* Primary navigation */}
      <nav className="px-3 pt-4 pb-3 flex flex-col gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onSelectView({ kind: 'library' })}
          className={navBtnClass(activeView.kind === 'library')}
          aria-current={activeView.kind === 'library' ? 'page' : undefined}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <IconFolder size={17} className="shrink-0" />
            <span className="truncate">{t.library}</span>
          </span>
          <span className="text-xs font-mono-num text-[var(--text-muted)] shrink-0">
            {libraryCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView({ kind: 'favorites' })}
          className={navBtnClass(activeView.kind === 'favorites')}
          aria-current={activeView.kind === 'favorites' ? 'page' : undefined}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <IconHeart
              size={17}
              className={`shrink-0 ${
                activeView.kind === 'favorites' ? 'text-[var(--heart-active)]' : ''
              }`}
            />
            <span className="truncate">{t.favorites}</span>
          </span>
          <span className="text-xs font-mono-num text-[var(--text-muted)] shrink-0">
            {favoritesCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView({ kind: 'queue' })}
          className={navBtnClass(activeView.kind === 'queue')}
          aria-current={activeView.kind === 'queue' ? 'page' : undefined}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <IconQueue size={17} className="shrink-0" />
            <span className="truncate">{t.queue}</span>
          </span>
          <span className="text-xs font-mono-num text-[var(--text-muted)] shrink-0">
            {queueCount}
          </span>
        </button>
      </nav>

      {/* Playlists section */}
      <div className="px-4 pt-3 pb-2 flex items-center justify-between border-t border-[var(--border-subtle)] shrink-0">
        <span className="text-xs font-medium text-[var(--text-muted)]">{t.playlists}</span>
        <button
          type="button"
          onClick={onCreatePlaylist}
          aria-label={t.newPlaylist}
          title={t.newPlaylist}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <IconPlus size={14} />
          <span>{t.newPlaylist}</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4 flex flex-col gap-1">
        {playlists.length === 0 ? (
          <div className="px-3 py-6 text-xs text-[var(--text-muted)] flex flex-col items-center text-center gap-2">
            <IconMusic size={20} className="opacity-45" />
            <span>{t.noPlaylistsYet}</span>
          </div>
        ) : (
          playlists.map((playlist) => {
            const isSelected =
              activeView.kind === 'playlist' && activeView.playlistId === playlist.id;
            const preset = getCoverPreset(playlist.coverPreset);

            return (
              <div
                key={playlist.id}
                className={`group flex items-center gap-1 rounded-xl border transition-all ${
                  isSelected
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectView({ kind: 'playlist', playlistId: playlist.id })}
                  aria-current={isSelected ? 'page' : undefined}
                  className="flex-1 flex items-center gap-2.5 min-w-0 px-2.5 py-2 text-start text-sm font-medium cursor-pointer"
                >
                  {/* Playlist cover thumb */}
                  {playlist.coverDataUrl ? (
                    <img
                      src={playlist.coverDataUrl}
                      alt={playlist.name}
                      className="w-7 h-7 rounded-md object-cover border border-[var(--border-subtle)] shrink-0"
                    />
                  ) : preset ? (
                    <span
                      aria-hidden="true"
                      className="w-7 h-7 rounded-md border border-white/15 shrink-0 flex items-center justify-center"
                      style={{ background: preset.gradient }}
                    >
                      <IconPlaylist size={13} className="text-white/85" />
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="w-7 h-7 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] shrink-0 flex items-center justify-center"
                    >
                      <IconPlaylist size={13} />
                    </span>
                  )}

                  <span className="truncate flex-1 text-start">
                    <bdi>{playlist.name}</bdi>
                  </span>
                  <span className="text-xs font-mono-num text-[var(--text-muted)] shrink-0">
                    {playlist.trackKeys.length}
                  </span>
                </button>

                <div className="flex items-center pe-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditPlaylist(playlist)}
                    aria-label={`${t.rename} "${playlist.name}"`}
                    title={t.rename}
                    className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/10 cursor-pointer"
                  >
                    <IconEdit size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePlaylist(playlist)}
                    aria-label={`${t.delete} "${playlist.name}"`}
                    title={t.delete}
                    className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                  >
                    <IconTrash size={13} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Subtle shortcuts hint */}
      <div className="px-4 py-3 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] shrink-0 truncate">
        {t.shortcutsHint}
      </div>
    </aside>
  );
};
