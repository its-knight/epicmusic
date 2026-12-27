import type { EqBand, EqPresetId, Playlist, RepeatMode, Track } from '../types/music';

export const AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.flac', '.m4a'] as const;

export const EQ_MIN_GAIN = -12;
export const EQ_MAX_GAIN = 12;

export const EQ_BANDS: EqBand[] = [
  { id: 'b60', frequency: 60, label: '60Hz', type: 'lowshelf' },
  { id: 'b230', frequency: 230, label: '230Hz', type: 'peaking' },
  { id: 'b910', frequency: 910, label: '910Hz', type: 'peaking' },
  { id: 'b3600', frequency: 3600, label: '3.6kHz', type: 'peaking' },
  { id: 'b14000', frequency: 14000, label: '14kHz', type: 'highshelf' },
];

export const EQ_PRESETS: Record<Exclude<EqPresetId, 'custom'>, number[]> = {
  flat: [0, 0, 0, 0, 0],
  'bass-boost': [6, 4.5, 0.5, 0, 1],
  vocal: [-2, 1.5, 4.5, 3.5, 0.5],
  rock: [4.5, 2.5, -1, 3, 4],
  electronic: [5, 3, 0, 2.5, 5],
};

export function getExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  if (dot < 0) return '';
  return fileName.slice(dot).toLowerCase();
}

export function isAudioFileName(fileName: string): boolean {
  const ext = getExtension(fileName);
  return (AUDIO_EXTENSIONS as readonly string[]).includes(ext);
}

export function parseTrackTitleAndArtist(fileName: string, folderName?: string): {
  title: string;
  artist: string;
} {
  const ext = getExtension(fileName);
  const base = ext ? fileName.slice(0, -ext.length) : fileName;
  const normalized = base.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();

  // Common pattern: "Artist - Title" (ignore leading track numbers like "01 - Title")
  const parts = normalized.split(' - ');
  if (parts.length >= 2) {
    const first = parts[0].trim();
    const rest = parts.slice(1).join(' - ').trim();
    if (/^\d{1,3}$/.test(first) && rest.length > 0) {
      return {
        title: rest,
        artist: folderName && folderName !== '/' ? folderName : 'Local Track',
      };
    }
    if (first.length > 0 && rest.length > 0) {
      return { title: rest, artist: first };
    }
  }

  // Strip leading numeric track index like "01. Song Name"
  const stripped = normalized.replace(/^\d{1,3}\s*[.)]\s*/, '').trim();
  return {
    title: stripped || normalized || fileName,
    artist: folderName && folderName !== '/' ? folderName : 'Local Track',
  };
}

export function createTrackKey(relativePath: string, size: number): string {
  return `${relativePath.toLowerCase()}::${size}`;
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const secStr = secs.toString().padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secStr}`;
  }
  return `${mins}:${secStr}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function clampSeekTime(time: number, duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  if (!Number.isFinite(time)) return 0;
  return Math.max(0, Math.min(duration, time));
}

export function clampVolume(volume: number): number {
  if (!Number.isFinite(volume)) return 0.8;
  return Math.max(0, Math.min(1, Number(volume.toFixed(3))));
}

export function clampGain(gain: number): number {
  if (!Number.isFinite(gain)) return 0;
  const clamped = Math.max(EQ_MIN_GAIN, Math.min(EQ_MAX_GAIN, gain));
  return Math.round(clamped * 2) / 2;
}

export function detectMatchingPreset(gains: number[]): EqPresetId {
  const normalized = EQ_BANDS.map((_, i) => clampGain(gains[i] ?? 0));
  for (const [presetId, values] of Object.entries(EQ_PRESETS) as Array<
    [Exclude<EqPresetId, 'custom'>, number[]]
  >) {
    if (values.every((val, idx) => Math.abs(val - normalized[idx]) < 0.01)) {
      return presetId;
    }
  }
  return 'custom';
}

export function cycleRepeatMode(mode: RepeatMode): RepeatMode {
  if (mode === 'off') return 'all';
  if (mode === 'all') return 'one';
  return 'off';
}

export function filterTracks(tracks: Track[], query: string): Track[] {
  const trimmed = query.trim().toLocaleLowerCase();
  if (!trimmed) return tracks;
  return tracks.filter(
    (track) =>
      track.title.toLocaleLowerCase().includes(trimmed) ||
      track.artist.toLocaleLowerCase().includes(trimmed) ||
      (track.album?.toLocaleLowerCase().includes(trimmed) ?? false) ||
      track.fileName.toLocaleLowerCase().includes(trimmed) ||
      track.folderName.toLocaleLowerCase().includes(trimmed)
  );
}

export function getNextTrackIndex(
  currentIndex: number,
  queueLength: number,
  options: { shuffle: boolean; repeat: RepeatMode; fromTrackEnd?: boolean; randomValue?: number }
): number | null {
  if (queueLength <= 0) return null;
  if (options.fromTrackEnd && options.repeat === 'one' && currentIndex >= 0 && currentIndex < queueLength) {
    return currentIndex;
  }
  if (queueLength === 1) {
    if (options.repeat === 'all' || options.repeat === 'one' || !options.fromTrackEnd) {
      return 0;
    }
    return null;
  }
  if (options.shuffle) {
    const r = options.randomValue ?? Math.random();
    let next = Math.floor(r * queueLength);
    if (next >= queueLength) next = queueLength - 1;
    if (next === currentIndex) {
      next = (next + 1) % queueLength;
    }
    return next;
  }
  const next = currentIndex + 1;
  if (next < queueLength) return next;
  if (options.repeat === 'all' || !options.fromTrackEnd) return 0;
  return null;
}

export function getPrevTrackIndex(
  currentIndex: number,
  queueLength: number,
  options: { shuffle: boolean; repeat: RepeatMode }
): number | null {
  if (queueLength <= 0) return null;
  if (currentIndex <= 0) {
    return options.repeat === 'off' && !options.shuffle ? 0 : queueLength - 1;
  }
  return currentIndex - 1;
}

export function validatePlaylistName(
  rawName: string,
  existing: Playlist[],
  excludeId?: string
): { valid: boolean; name: string; error?: 'empty' | 'tooLong' | 'duplicate' } {
  const name = rawName.trim().replace(/\s+/g, ' ');
  if (!name) return { valid: false, name: '', error: 'empty' };
  if (name.length > 48) return { valid: false, name, error: 'tooLong' };
  const duplicate = existing.some(
    (p) => p.id !== excludeId && p.name.toLocaleLowerCase() === name.toLocaleLowerCase()
  );
  if (duplicate) return { valid: false, name, error: 'duplicate' };
  return { valid: true, name };
}

export function addTrackToPlaylist(playlists: Playlist[], playlistId: string, trackKey: string): Playlist[] {
  return playlists.map((p) => {
    if (p.id !== playlistId) return p;
    if (p.trackKeys.includes(trackKey)) return p;
    return {
      ...p,
      trackKeys: [...p.trackKeys, trackKey],
      updatedAt: Date.now(),
    };
  });
}

export function removeTrackFromPlaylist(playlists: Playlist[], playlistId: string, trackKey: string): Playlist[] {
  return playlists.map((p) => {
    if (p.id !== playlistId) return p;
    return {
      ...p,
      trackKeys: p.trackKeys.filter((k) => k !== trackKey),
      updatedAt: Date.now(),
    };
  });
}

export function formatDb(gain: number): string {
  const rounded = clampGain(gain);
  if (rounded > 0) return `+${rounded.toFixed(rounded % 1 === 0 ? 0 : 1)} dB`;
  if (rounded < 0) return `${rounded.toFixed(rounded % 1 === 0 ? 0 : 1)} dB`;
  return '0 dB';
}

export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
