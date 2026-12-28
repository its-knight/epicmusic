import React, { useEffect, useRef, useState } from 'react';
import type { Language, Playlist } from '../types/music';
import type { Translations } from '../utils/i18n';
import { validatePlaylistName } from '../utils/musicLogic';
import {
  getCoverPreset,
  imageFileToDataUrl,
  PLAYLIST_COVER_PRESETS,
} from '../utils/playlistCovers';
import { IconCheck, IconClose, IconPlaylist, IconUpload } from './Icons';

export type PlaylistModalState =
  | { mode: 'create' }
  | { mode: 'rename'; playlist: Playlist }
  | { mode: 'delete'; playlist: Playlist };

interface PlaylistModalProps {
  state: PlaylistModalState | null;
  playlists: Playlist[];
  language: Language;
  t: Translations;
  onClose: () => void;
  onCreate: (name: string, cover: { coverPreset?: string; coverDataUrl?: string }) => void;
  onUpdate: (
    playlistId: string,
    name: string,
    cover: { coverPreset?: string; coverDataUrl?: string }
  ) => void;
  onDelete: (playlistId: string) => void;
}

export const PlaylistModal: React.FC<PlaylistModalProps> = ({
  state,
  playlists,
  language,
  t,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [coverPreset, setCoverPreset] = useState<string>(PLAYLIST_COVER_PRESETS[0].id);
  const [coverDataUrl, setCoverDataUrl] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!state) return;
    setError(null);
    if (state.mode === 'rename') {
      setName(state.playlist.name);
      setCoverPreset(state.playlist.coverPreset || PLAYLIST_COVER_PRESETS[0].id);
      setCoverDataUrl(state.playlist.coverDataUrl);
    } else {
      setName('');
      setCoverPreset(PLAYLIST_COVER_PRESETS[0].id);
      setCoverDataUrl(undefined);
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
      if (state.mode === 'rename') inputRef.current?.select();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    if (!state) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state, onClose]);

  if (!state) return null;

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await imageFileToDataUrl(file, 320);
      setCoverDataUrl(dataUrl);
      setError(null);
    } catch {
      setError(t.coverTooLargeError);
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (state.mode === 'delete') {
      onDelete(state.playlist.id);
      return;
    }

    const excludeId = state.mode === 'rename' ? state.playlist.id : undefined;
    const result = validatePlaylistName(name, playlists, excludeId);
    if (!result.valid && result.error) {
      setError(t.errors[result.error]);
      return;
    }
    const cover = { coverPreset, coverDataUrl };
    if (state.mode === 'create') {
      onCreate(result.name, cover);
    } else {
      onUpdate(state.playlist.id, result.name, cover);
    }
  };

  const title =
    state.mode === 'create'
      ? t.createPlaylistTitle
      : state.mode === 'rename'
        ? t.renamePlaylistTitle
        : t.deletePlaylistTitle;

  const activePreset = getCoverPreset(coverPreset) ?? PLAYLIST_COVER_PRESETS[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="playlist-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md glass-elevated rounded-2xl overflow-hidden animate-modal-rise">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
          <h3 id="playlist-modal-title" className="text-sm font-semibold text-[var(--text-primary)]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <IconClose size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-5">
          {state.mode === 'delete' ? (
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {t.deletePlaylistConfirm(state.playlist.name)}
            </p>
          ) : (
            <>
              {/* Name input */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="playlist-name-input"
                  className="text-xs font-medium text-[var(--text-secondary)]"
                >
                  {t.playlistNameLabel}
                </label>
                <input
                  ref={inputRef}
                  id="playlist-name-input"
                  type="text"
                  dir="auto"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={t.playlistNamePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              {/* Cover Picker */}
              <div className="flex flex-col gap-3">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {t.playlistCoverLabel}
                </span>

                <div className="flex items-center gap-4">
                  {/* Live preview */}
                  <div className="w-20 h-20 rounded-xl overflow-hidden border border-[var(--border-strong)] shrink-0 shadow-lg">
                    {coverDataUrl ? (
                      <img src={coverDataUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center"
                        style={{ background: activePreset.gradient }}
                      >
                        <IconPlaylist size={26} className="text-white/85" />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 min-w-0 flex-1">
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      <IconUpload size={14} />
                      <span>{t.uploadCover}</span>
                    </button>

                    {coverDataUrl && (
                      <button
                        type="button"
                        onClick={() => setCoverDataUrl(undefined)}
                        className="text-xs text-[var(--text-secondary)] hover:text-[var(--danger)] text-start px-1 cursor-pointer"
                      >
                        {t.removeCover}
                      </button>
                    )}
                  </div>
                </div>

                {/* Built-in aesthetic gradient presets */}
                <div className="grid grid-cols-6 gap-2 pt-1">
                  {PLAYLIST_COVER_PRESETS.map((preset) => {
                    const selected = !coverDataUrl && coverPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setCoverDataUrl(undefined);
                          setCoverPreset(preset.id);
                        }}
                        aria-label={language === 'fa' ? preset.labelFa : preset.labelEn}
                        aria-pressed={selected}
                        title={language === 'fa' ? preset.labelFa : preset.labelEn}
                        className={`relative aspect-square rounded-lg border transition-transform hover:scale-105 cursor-pointer flex items-center justify-center ${
                          selected
                            ? 'border-[var(--accent)] ring-2 ring-[var(--accent-glow)]'
                            : 'border-white/15'
                        }`}
                        style={{ background: preset.gradient }}
                      >
                        {selected && <IconCheck size={14} className="text-white drop-shadow" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs text-[var(--danger)]">
                  {error}
                </p>
              )}
            </>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-transform active:scale-[0.98] cursor-pointer ${
                state.mode === 'delete'
                  ? 'bg-[var(--danger)] text-white hover:opacity-90'
                  : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
              }`}
            >
              {state.mode === 'create'
                ? t.create
                : state.mode === 'rename'
                  ? t.save
                  : t.delete}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
