export type RepeatMode = 'off' | 'one' | 'all';

export type Language = 'en' | 'fa';

export type ThemeId = 'liquid-glass' | 'matrix' | 'cyberpunk';

export type EqPresetId = 'flat' | 'bass-boost' | 'vocal' | 'rock' | 'electronic' | 'custom';

export type SidebarView =
  | { kind: 'library' }
  | { kind: 'favorites' }
  | { kind: 'queue' }
  | { kind: 'playlist'; playlistId: string };

export interface LyricLine {
  time: number; // seconds, or -1 for plain unsynced text
  text: string;
}

export interface Track {
  id: string;
  key: string; // Stable fingerprint for relinking across sessions
  fileName: string;
  relativePath: string;
  folderName: string;
  title: string;
  artist: string;
  album?: string;
  extension: string;
  size: number;
  duration: number;
  url: string;
  coverUrl?: string;
  lyricsRaw?: string;
  isSample?: boolean;
}

export interface Playlist {
  id: string;
  name: string;
  trackKeys: string[];
  coverPreset?: string;
  coverDataUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface EqBand {
  id: string;
  frequency: number;
  label: string;
  type: BiquadFilterType;
}

export interface EqState {
  enabled: boolean;
  preset: EqPresetId;
  gains: number[]; // length 5, -12 to +12 dB
}

export interface PlayerPrefs {
  volume: number; // 0..1
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  language: Language;
  theme: ThemeId;
  eq: EqState;
}
