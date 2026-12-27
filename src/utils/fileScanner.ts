import type { Track } from '../types/music';
import {
  createTrackKey,
  getExtension,
  isAudioFileName,
  parseTrackTitleAndArtist,
} from './musicLogic';
import {
  getBaseNameWithoutExt,
  isLyricFileName,
  matchLyricToTrack,
  stripFileExtension,
} from './lyrics';
import { parseAudioMetadata } from './metadataParser';

interface ScannedEntry {
  file: File;
  relativePath: string;
}

interface DirectoryHandleLike {
  kind: 'directory';
  name: string;
  values(): AsyncIterable<DirectoryHandleLike | FileHandleLike>;
}

interface FileHandleLike {
  kind: 'file';
  name: string;
  getFile(): Promise<File>;
}

declare global {
  interface Window {
    showDirectoryPicker?: (options?: { mode?: 'read' }) => Promise<DirectoryHandleLike>;
  }
}

export function supportsDirectoryPicker(): boolean {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

async function walkDirectory(
  handle: DirectoryHandleLike,
  prefix: string,
  audioResults: ScannedEntry[],
  lyricResults: ScannedEntry[]
): Promise<void> {
  for await (const entry of handle.values()) {
    const entryPath = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.kind === 'directory') {
      await walkDirectory(entry, entryPath, audioResults, lyricResults);
    } else if (entry.kind === 'file') {
      if (isAudioFileName(entry.name)) {
        try {
          const file = await entry.getFile();
          audioResults.push({ file, relativePath: entryPath });
        } catch {
          // Skip unreadable files
        }
      } else if (isLyricFileName(entry.name)) {
        try {
          const file = await entry.getFile();
          if (file.size < 512 * 1024) {
            lyricResults.push({ file, relativePath: entryPath });
          }
        } catch {
          // Skip unreadable lyric files
        }
      }
    }
  }
}

export async function pickFolderTracks(): Promise<{ tracks: Track[]; cancelled: boolean }> {
  if (!supportsDirectoryPicker() || !window.showDirectoryPicker) {
    throw new Error('UNSUPPORTED_DIRECTORY_PICKER');
  }

  try {
    const dirHandle = await window.showDirectoryPicker({ mode: 'read' });
    const audioEntries: ScannedEntry[] = [];
    const lyricEntries: ScannedEntry[] = [];
    await walkDirectory(dirHandle, dirHandle.name, audioEntries, lyricEntries);
    const tracks = await entriesToTracks(audioEntries, lyricEntries);
    return { tracks, cancelled: false };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { tracks: [], cancelled: true };
    }
    throw err;
  }
}

export async function fileListToTracks(fileList: FileList | File[]): Promise<Track[]> {
  const audioEntries: ScannedEntry[] = [];
  const lyricEntries: ScannedEntry[] = [];
  for (const file of Array.from(fileList)) {
    const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    if (isAudioFileName(file.name)) {
      audioEntries.push({ file, relativePath: rel });
    } else if (isLyricFileName(file.name) && file.size < 512 * 1024) {
      lyricEntries.push({ file, relativePath: rel });
    }
  }
  return entriesToTracks(audioEntries, lyricEntries);
}

export async function dataTransferToTracks(items: DataTransferItemList, files: FileList): Promise<Track[]> {
  const audioEntries: ScannedEntry[] = [];
  const lyricEntries: ScannedEntry[] = [];

  const entryGetters: Array<{ webkitGetAsEntry?: () => FileSystemEntry | null }> = Array.from(items);
  const rootEntries = entryGetters
    .map((item) => (typeof item.webkitGetAsEntry === 'function' ? item.webkitGetAsEntry() : null))
    .filter((entry): entry is FileSystemEntry => entry !== null);

  if (rootEntries.length > 0) {
    for (const root of rootEntries) {
      await walkWebkitEntry(root, '', audioEntries, lyricEntries);
    }
    return entriesToTracks(audioEntries, lyricEntries);
  }

  return fileListToTracks(files);
}

function walkWebkitEntry(
  entry: FileSystemEntry,
  prefix: string,
  audioResults: ScannedEntry[],
  lyricResults: ScannedEntry[]
): Promise<void> {
  return new Promise((resolve) => {
    const currentPath = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isFile) {
      if (!isAudioFileName(entry.name) && !isLyricFileName(entry.name)) {
        resolve();
        return;
      }
      (entry as FileSystemFileEntry).file(
        (file) => {
          if (isAudioFileName(entry.name)) {
            audioResults.push({ file, relativePath: currentPath });
          } else if (isLyricFileName(entry.name) && file.size < 512 * 1024) {
            lyricResults.push({ file, relativePath: currentPath });
          }
          resolve();
        },
        () => resolve()
      );
      return;
    }

    if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      const readBatch = () => {
        reader.readEntries(
          async (batch) => {
            if (batch.length === 0) {
              resolve();
              return;
            }
            for (const child of batch) {
              await walkWebkitEntry(child, currentPath, audioResults, lyricResults);
            }
            readBatch();
          },
          () => resolve()
        );
      };
      readBatch();
      return;
    }

    resolve();
  });
}

async function buildLyricMaps(lyricEntries: ScannedEntry[]) {
  const byPath = new Map<string, string>();
  const byBase = new Map<string, string>();

  // Prioritize .lrc over .txt if both exist for the same song
  const sorted = [...lyricEntries].sort((a, b) => {
    const aLrc = getExtension(a.file.name) === '.lrc' ? 1 : 0;
    const bLrc = getExtension(b.file.name) === '.lrc' ? 1 : 0;
    return aLrc - bLrc;
  });

  for (const { file, relativePath } of sorted) {
    try {
      const text = await file.text();
      if (!text.trim()) continue;
      byPath.set(stripFileExtension(relativePath), text);
      byBase.set(getBaseNameWithoutExt(file.name), text);
    } catch {
      // Skip unreadable lyric files
    }
  }
  return { byPath, byBase };
}

async function entriesToTracks(
  audioEntries: ScannedEntry[],
  lyricEntries: ScannedEntry[]
): Promise<Track[]> {
  audioEntries.sort((a, b) => a.relativePath.localeCompare(b.relativePath, undefined, { numeric: true }));
  const { byPath, byBase } = await buildLyricMaps(lyricEntries);

  const tracks: Track[] = [];
  for (const { file, relativePath } of audioEntries) {
    const parts = relativePath.split('/');
    const folderName = parts.length > 1 ? parts[parts.length - 2] : '/';
    const parsedFromName = parseTrackTitleAndArtist(file.name, folderName);
    const meta = await parseAudioMetadata(file);
    const sidecarLyrics = matchLyricToTrack(relativePath, file.name, byPath, byBase);

    const key = createTrackKey(relativePath, file.size);
    const url = URL.createObjectURL(file);
    const id = `${key}-${Math.random().toString(36).slice(2, 8)}`;

    tracks.push({
      id,
      key,
      fileName: file.name,
      relativePath,
      folderName: folderName === '/' ? 'Root' : folderName,
      title: meta.title || parsedFromName.title,
      artist: meta.artist || parsedFromName.artist,
      album: meta.album,
      extension: getExtension(file.name),
      size: file.size,
      duration: 0,
      url,
      coverUrl: meta.coverUrl,
      lyricsRaw: sidecarLyrics || meta.lyrics,
    });
  }
  return tracks;
}

export function revokeTrackUrls(tracks: Track[]): void {
  for (const track of tracks) {
    if (track.url.startsWith('blob:')) {
      URL.revokeObjectURL(track.url);
    }
    if (track.coverUrl && track.coverUrl.startsWith('blob:')) {
      URL.revokeObjectURL(track.coverUrl);
    }
  }
}
