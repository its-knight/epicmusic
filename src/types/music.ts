export type RepeatMode = 'off' | 'one' | 'all';

export type Language = 'en' | 'fa';

export type ThemeId =
  | 'liquid-glass'
  | 'midnight-aurora'
  | 'frost-white'
  | 'matrix'
  | 'cyberpunk'
  | 'synthwave'
  | 'crimson-viper'
  | 'gold-obsidian'
  | 'lofi-matcha';

export type ThemeGroupId = 'glass' | 'neon' | 'chill';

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
  filePath?: string; // Absolute disk path when loaded via Electron desktop IPC
  fileName: string;
  relativePath: string;
  folderName: string;
  rootFolder?: string;
  title: string;
  artist: string;
  album?: string;
  extension: string;
  size: number;
  mtimeMs?: number;
  duration: number;
  url: string;
  coverUrl?: string;
  lyricsRaw?: string;
  available?: boolean; // false when previously saved file was moved/deleted/unplugged
  metadataLoaded?: boolean;
  isSample?: boolean;
}

export interface CachedTrackSnapshot {
  key: string;
  fileName: string;
  relativePath: string;
  folderName: string;
  title: string;
  artist: string;
  album?: string;
  extension: string;
  size: number;
  duration: number;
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
  motionEnabled: boolean;
  blurEnabled: boolean;
  eq: EqState;
}

export interface DesktopTrackRecord {
  key: string;
  filePath: string;
  fileName: string;
  relativePath: string;
  folderName: string;
  rootFolder?: string;
  extension: string;
  size: number;
  mtimeMs?: number;
  duration: number;
  title: string;
  artist: string;
  album?: string;
  coverUrl?: string;
  lyricsRaw?: string;
  url: string;
  available: boolean;
  metadataLoaded?: boolean;
}

export interface DesktopFolderStatus {
  path: string;
  available: boolean;
}

export interface DesktopScanResult {
  folders: string[];
  folderStatuses?: DesktopFolderStatus[];
  tracks: DesktopTrackRecord[];
}

export interface EpicDesktopAPI {
  isDesktop: boolean;
  platform: string;
  loadLibrary: () => Promise<DesktopScanResult>;
  getCachedLibrary: () => Promise<DesktopScanResult>;
  selectFolders: () => Promise<{ cancelled: boolean } & Partial<DesktopScanResult>>;
  addFiles: () => Promise<{ cancelled: boolean } & Partial<DesktopScanResult>>;
  removeFolder: (folderPath: string) => Promise<DesktopScanResult | null>;
  readTrackBytes: (filePath: string, mode?: 'header' | 'full') => Promise<Uint8Array | ArrayBuffer | null>;
  saveTrackMetadata: (
    updates: Array<{
      key: string;
      title?: string;
      artist?: string;
      album?: string;
      coverUrl?: string;
      lyricsRaw?: string;
      duration?: number;
      metadataLoaded?: boolean;
    }>
  ) => Promise<void>;
}

declare global {
  interface Window {
    epicDesktop?: EpicDesktopAPI;
  }
}
