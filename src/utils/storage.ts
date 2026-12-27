import type { PlayerPrefs, Playlist, ThemeId } from '../types/music';
import { clampGain, clampVolume, detectMatchingPreset, EQ_BANDS, EQ_PRESETS } from './musicLogic';

const PREFS_KEY = 'epic_music_prefs_v1';
const PLAYLISTS_KEY = 'epic_music_playlists_v1';
const FAVORITES_KEY = 'epic_music_favorites_v1';
const MANUAL_LYRICS_KEY = 'epic_music_lyrics_v1';

const VALID_THEMES: ThemeId[] = ['liquid-glass', 'matrix', 'cyberpunk'];

export const DEFAULT_PREFS: PlayerPrefs = {
  volume: 0.8,
  muted: false,
  shuffle: false,
  repeat: 'off',
  language: 'en',
  theme: 'liquid-glass',
  eq: {
    enabled: true,
    preset: 'flat',
    gains: [...EQ_PRESETS.flat],
  },
};

export function loadPrefs(): PlayerPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<PlayerPrefs>;
    const gains = Array.isArray(parsed.eq?.gains)
      ? EQ_BANDS.map((_, i) => clampGain(Number(parsed.eq?.gains?.[i] ?? 0)))
      : [...EQ_PRESETS.flat];
    const preset =
      parsed.eq?.preset && (parsed.eq.preset === 'custom' || parsed.eq.preset in EQ_PRESETS)
        ? parsed.eq.preset
        : detectMatchingPreset(gains);
    const theme: ThemeId =
      parsed.theme && VALID_THEMES.includes(parsed.theme) ? parsed.theme : 'liquid-glass';

    return {
      volume: clampVolume(typeof parsed.volume === 'number' ? parsed.volume : DEFAULT_PREFS.volume),
      muted: Boolean(parsed.muted),
      shuffle: Boolean(parsed.shuffle),
      repeat: parsed.repeat === 'one' || parsed.repeat === 'all' ? parsed.repeat : 'off',
      language: parsed.language === 'fa' ? 'fa' : 'en',
      theme,
      eq: {
        enabled: typeof parsed.eq?.enabled === 'boolean' ? parsed.eq.enabled : true,
        preset,
        gains,
      },
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: PlayerPrefs): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}

export function loadPlaylists(): Playlist[] {
  try {
    const raw = window.localStorage.getItem(PLAYLISTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Playlist =>
          item &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          Array.isArray(item.trackKeys)
      )
      .map((item) => ({
        id: item.id,
        name: item.name,
        trackKeys: item.trackKeys.filter((k): k is string => typeof k === 'string'),
        coverPreset: typeof item.coverPreset === 'string' ? item.coverPreset : undefined,
        coverDataUrl: typeof item.coverDataUrl === 'string' ? item.coverDataUrl : undefined,
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
      }));
  } catch {
    return [];
  }
}

export function savePlaylists(playlists: Playlist[]): void {
  try {
    window.localStorage.setItem(PLAYLISTS_KEY, JSON.stringify(playlists));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function loadFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((k): k is string => typeof k === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFavorites(keys: string[]): void {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(keys));
  } catch {
    // Ignore
  }
}

export function loadManualLyrics(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(MANUAL_LYRICS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const cleaned: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string') cleaned[k] = v;
    }
    return cleaned;
  } catch {
    return {};
  }
}

export function saveManualLyrics(map: Record<string, string>): void {
  try {
    window.localStorage.setItem(MANUAL_LYRICS_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}
