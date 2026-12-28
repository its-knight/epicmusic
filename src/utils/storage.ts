import type { CachedTrackSnapshot, PlayerPrefs, Playlist, ThemeId, Track } from '../types/music';
import { clampGain, clampVolume, detectMatchingPreset, EQ_BANDS, EQ_PRESETS } from './musicLogic';
import { isValidThemeId } from './themes';

const PREFS_KEY = 'epic_music_prefs_v1';
const PLAYLISTS_KEY = 'epic_music_playlists_v1';
const FAVORITES_KEY = 'epic_music_favorites_v1';
const MANUAL_LYRICS_KEY = 'epic_music_lyrics_v1';
const TRACK_META_KEY = 'epic_music_track_meta_v1';

export const DEFAULT_PREFS: PlayerPrefs = {
  volume: 0.8,
  muted: false,
  shuffle: false,
  repeat: 'off',
  language: 'en',
  theme: 'liquid-glass',
  motionEnabled: true,
  blurEnabled: true,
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
    const theme: ThemeId = isValidThemeId(parsed.theme) ? parsed.theme : 'liquid-glass';

    return {
      volume: clampVolume(typeof parsed.volume === 'number' ? parsed.volume : DEFAULT_PREFS.volume),
      muted: Boolean(parsed.muted),
      shuffle: Boolean(parsed.shuffle),
      repeat: parsed.repeat === 'one' || parsed.repeat === 'all' ? parsed.repeat : 'off',
      language: parsed.language === 'fa' ? 'fa' : 'en',
      theme,
      motionEnabled: typeof parsed.motionEnabled === 'boolean' ? parsed.motionEnabled : true,
      blurEnabled: typeof parsed.blurEnabled === 'boolean' ? parsed.blurEnabled : true,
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

export function loadTrackSnapshots(): Record<string, CachedTrackSnapshot> {
  try {
    const raw = window.localStorage.getItem(TRACK_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, CachedTrackSnapshot> = {};
    for (const [key, val] of Object.entries(parsed)) {
      const snap = val as Partial<CachedTrackSnapshot>;
      if (snap && typeof snap.title === 'string' && typeof snap.fileName === 'string') {
        result[key] = {
          key,
          fileName: snap.fileName,
          relativePath: typeof snap.relativePath === 'string' ? snap.relativePath : snap.fileName,
          folderName: typeof snap.folderName === 'string' ? snap.folderName : 'Local',
          title: snap.title,
          artist: typeof snap.artist === 'string' ? snap.artist : 'Local Track',
          album: typeof snap.album === 'string' ? snap.album : undefined,
          extension: typeof snap.extension === 'string' ? snap.extension : '',
          size: typeof snap.size === 'number' ? snap.size : 0,
          duration: typeof snap.duration === 'number' ? snap.duration : 0,
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveTrackSnapshots(map: Record<string, CachedTrackSnapshot>): void {
  try {
    window.localStorage.setItem(TRACK_META_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota gracefully
  }
}

export function trackToSnapshot(track: Track): CachedTrackSnapshot {
  return {
    key: track.key,
    fileName: track.fileName,
    relativePath: track.relativePath,
    folderName: track.folderName,
    title: track.title,
    artist: track.artist,
    album: track.album,
    extension: track.extension,
    size: track.size,
    duration: track.duration || 0,
  };
}

export function snapshotToUnavailableTrack(snapshot: CachedTrackSnapshot): Track {
  return {
    id: `missing-${snapshot.key}`,
    key: snapshot.key,
    fileName: snapshot.fileName,
    relativePath: snapshot.relativePath,
    folderName: snapshot.folderName,
    title: snapshot.title,
    artist: snapshot.artist,
    album: snapshot.album,
    extension: snapshot.extension,
    size: snapshot.size,
    duration: snapshot.duration,
    url: '',
    available: false,
  };
}
