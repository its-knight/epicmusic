import type { DesktopTrackRecord, Track } from '../types/music';
import { parseAudioMetadata } from './metadataParser';

export function isElectronDesktop(): boolean {
  return typeof window !== 'undefined' && Boolean(window.epicDesktop?.isDesktop);
}

export function desktopRecordToTrack(record: DesktopTrackRecord): Track {
  return {
    id: `desk-${record.key}`,
    key: record.key,
    filePath: record.filePath,
    fileName: record.fileName,
    relativePath: record.relativePath,
    folderName: record.folderName,
    rootFolder: record.rootFolder,
    title: record.title,
    artist: record.artist,
    album: record.album,
    extension: record.extension,
    size: record.size,
    mtimeMs: record.mtimeMs,
    duration: record.duration || 0,
    url: record.available !== false ? record.url : '',
    coverUrl: record.coverUrl,
    lyricsRaw: record.lyricsRaw,
    available: record.available !== false,
    metadataLoaded: Boolean(record.metadataLoaded),
  };
}

async function blobUrlToDataUrl(blobUrl: string): Promise<string | undefined> {
  try {
    const res = await fetch(blobUrl);
    const blob = await res.blob();
    if (blob.size > 650 * 1024) {
      // Compress large embedded cover art slightly so userData JSON stays lean & fast
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('READ_FAIL'));
        reader.readAsDataURL(blob);
      });
      URL.revokeObjectURL(blobUrl);
      return await downscaleDataUrl(dataUrl, 360);
    }
    const result = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('READ_FAIL'));
      reader.readAsDataURL(blob);
    });
    URL.revokeObjectURL(blobUrl);
    return result;
  } catch {
    URL.revokeObjectURL(blobUrl);
    return undefined;
  }
}

function downscaleDataUrl(src: string, maxDim: number): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(src);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.84));
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

/**
 * Lazily hydrates embedded artwork, title, artist, album, and lyrics for newly discovered
 * desktop tracks via the scoped Electron IPC byte reader, then persists them into userData JSON.
 */
export async function hydrateDesktopTracksMetadata(
  tracks: Track[],
  onPatch: (patches: Map<string, Partial<Track>>) => void,
  signal?: { cancelled: boolean }
): Promise<void> {
  const api = window.epicDesktop;
  if (!api) return;

  const pending = tracks.filter(
    (tr) =>
      tr.available !== false &&
      tr.filePath &&
      !tr.metadataLoaded &&
      (tr.extension === '.mp3' || tr.extension === '.flac' || tr.extension === '.m4a')
  );
  if (pending.length === 0) return;

  const BATCH_SIZE = 4;
  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    if (signal?.cancelled) return;
    const batch = pending.slice(i, i + BATCH_SIZE);
    const patches = new Map<string, Partial<Track>>();
    const persistUpdates: Array<{
      key: string;
      title?: string;
      artist?: string;
      album?: string;
      coverUrl?: string;
      lyricsRaw?: string;
      metadataLoaded: boolean;
    }> = [];

    for (const track of batch) {
      if (signal?.cancelled || !track.filePath) return;
      try {
        const mode = track.extension === '.m4a' ? 'full' : 'header';
        const raw = await api.readTrackBytes(track.filePath, mode);
        if (!raw) {
          persistUpdates.push({ key: track.key, metadataLoaded: true });
          continue;
        }
        const bytes = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
        const copy = bytes.slice();
        const file = new File([copy.buffer], track.fileName);
        const parsed = await parseAudioMetadata(file);

        let coverDataUrl: string | undefined;
        if (parsed.coverUrl) {
          coverDataUrl = parsed.coverUrl.startsWith('blob:')
            ? await blobUrlToDataUrl(parsed.coverUrl)
            : parsed.coverUrl;
        }

        const patch: Partial<Track> = { metadataLoaded: true };
        if (parsed.title) patch.title = parsed.title;
        if (parsed.artist) patch.artist = parsed.artist;
        if (parsed.album) patch.album = parsed.album;
        if (coverDataUrl) patch.coverUrl = coverDataUrl;
        if (parsed.lyrics && !track.lyricsRaw) patch.lyricsRaw = parsed.lyrics;

        patches.set(track.key, patch);
        persistUpdates.push({
          key: track.key,
          title: patch.title,
          artist: patch.artist,
          album: patch.album,
          coverUrl: patch.coverUrl,
          lyricsRaw: patch.lyricsRaw,
          metadataLoaded: true,
        });
      } catch {
        persistUpdates.push({ key: track.key, metadataLoaded: true });
      }
    }

    if (patches.size > 0 && !signal?.cancelled) {
      onPatch(patches);
    }
    if (persistUpdates.length > 0) {
      api.saveTrackMetadata(persistUpdates).catch(() => {});
    }
    // Yield briefly so audio playback & UI animations stay silky smooth
    await new Promise((r) => window.setTimeout(r, 12));
  }
}
