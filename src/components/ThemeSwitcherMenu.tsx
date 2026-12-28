import React, { useEffect, useRef, useState } from 'react';
import type { ThemeId } from '../types/music';
import type { Translations } from '../utils/i18n';
import { getThemeMeta, THEME_GROUPS } from '../utils/themes';
import { IconCheck, IconPalette } from './Icons';

interface ThemeSwitcherMenuProps {
  theme: ThemeId;
  motionEnabled: boolean;
  blurEnabled: boolean;
  t: Translations;
  onSelectTheme: (theme: ThemeId) => void;
  onToggleMotion: () => void;
  onToggleBlur: () => void;
}

export const ThemeSwitcherMenu: React.FC<ThemeSwitcherMenuProps> = ({
  theme,
  motionEnabled,
  blurEnabled,
  t,
  onSelectTheme,
  onToggleMotion,
  onToggleBlur,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const currentMeta = getThemeMeta(theme);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t.theme}
        aria-expanded={open}
        title={t.theme}
        className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] transition-colors cursor-pointer whitespace-nowrap"
      >
        <IconPalette size={15} className="text-[var(--accent)] shrink-0" />
        <span
          aria-hidden="true"
          className="w-2.5 h-2.5 rounded-full border border-[var(--border-strong)] shrink-0"
          style={{ background: currentMeta.swatch }}
        />
        <span className="hidden sm:inline">{t.themes[theme]}</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t.theme}
          data-testid="theme-menu"
          className="absolute end-0 top-11 z-50 w-64 glass-popover rounded-2xl p-2 overflow-y-auto max-h-[calc(100vh-140px)]"
        >
          {THEME_GROUPS.map((group, groupIdx) => (
            <div
              key={group.id}
              className={groupIdx > 0 ? 'mt-2 pt-2 border-t border-[var(--border-subtle)]' : ''}
            >
              <div className="px-2.5 pb-1.5 pt-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {t.themeGroups[group.id]}
              </div>
              <div className="flex flex-col gap-0.5">
                {group.themes.map((item) => {
                  const active = theme === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      onClick={() => {
                        onSelectTheme(item.id);
                        setOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-start cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)]'
                          : 'border border-transparent text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          aria-hidden="true"
                          className="w-5 h-5 rounded-md border border-[var(--border-strong)] shrink-0 shadow-sm"
                          style={{ background: item.swatch }}
                        />
                        <span className="truncate">{t.themes[item.id]}</span>
                      </span>
                      {active && <IconCheck size={14} className="text-[var(--accent)] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Performance toggles */}
          <div className="mt-2.5 pt-2.5 border-t border-[var(--border-subtle)] flex flex-col gap-1 px-1">
            <button
              type="button"
              role="menuitemcheckbox"
              aria-checked={motionEnabled}
              onClick={onToggleMotion}
              data-testid="toggle-motion"
              className="w-full flex items-center justify-between gap-2 px-2 py-2 rounded-xl text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
            >
              <span>{t.backgroundMotion}</span>
              <span
                aria-hidden="true"
                className={`relative w-8 h-4.5 rounded-full transition-colors shrink-0 ${
                  motionEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--track-bg)]'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white border border-black/15 shadow transition-all ${
                    motionEnabled ? 'start-4' : 'start-0.5'
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              role="menuitemcheckbox"
              aria-checked={blurEnabled}
              onClick={onToggleBlur}
              data-testid="toggle-blur"
              className="w-full flex items-center justify-between gap-2 px-2 py-2 rounded-xl text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
            >
              <span>{t.glassBlur}</span>
              <span
                aria-hidden="true"
                className={`relative w-8 h-4.5 rounded-full transition-colors shrink-0 ${
                  blurEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--track-bg)]'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white border border-black/15 shadow transition-all ${
                    blurEnabled ? 'start-4' : 'start-0.5'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
