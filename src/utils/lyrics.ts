import type { LyricLine } from '../types/music';

export const LYRIC_EXTENSIONS = ['.lrc', '.txt'] as const;

export function isLyricFileName(fileName: string): boolean {
  const dot = fileName.lastIndexOf('.');
  if (dot < 0) return false;
  const ext = fileName.slice(dot).toLowerCase();
  return (LYRIC_EXTENSIONS as readonly string[]).includes(ext);
}

export function stripFileExtension(filePath: string): string {
  const slash = Math.max(filePath.lastIndexOf('/'), filePath.lastIndexOf('\\'));
  const dot = filePath.lastIndexOf('.');
  if (dot <= slash) return filePath.toLowerCase();
  return filePath.slice(0, dot).toLowerCase();
}

export function getBaseNameWithoutExt(fileName: string): string {
  const slash = Math.max(fileName.lastIndexOf('/'), fileName.lastIndexOf('\\'));
  const name = slash >= 0 ? fileName.slice(slash + 1) : fileName;
  const dot = name.lastIndexOf('.');
  return (dot > 0 ? name.slice(0, dot) : name).trim().toLowerCase();
}

const TIMESTAMP_REGEX = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const OFFSET_REGEX = /^\[offset:([+-]?\d+)\]$/i;
const META_TAG_REGEX = /^\[(ar|ti|al|by|re|ve|length|id):.*\]$/i;

export function parseLyrics(raw: string): { lines: LyricLine[]; isSynced: boolean } {
  if (!raw || !raw.trim()) {
    return { lines: [], isSynced: false };
  }

  const rawLines = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  let offsetSec = 0;
  const synced: LyricLine[] = [];
  const plain: LyricLine[] = [];

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (plain.length > 0 && plain[plain.length - 1].text !== '') {
        plain.push({ time: -1, text: '' });
      }
      continue;
    }

    const offsetMatch = trimmed.match(OFFSET_REGEX);
    if (offsetMatch) {
      offsetSec = parseInt(offsetMatch[1], 10) / 1000;
      continue;
    }

    if (META_TAG_REGEX.test(trimmed)) {
      continue;
    }

    const matches = Array.from(trimmed.matchAll(TIMESTAMP_REGEX));
    if (matches.length > 0) {
      const text = trimmed.replace(TIMESTAMP_REGEX, '').trim();
      for (const m of matches) {
        const mins = parseInt(m[1], 10);
        const secs = parseInt(m[2], 10);
        const fracRaw = m[3] ?? '0';
        const frac = fracRaw.length === 3 ? parseInt(fracRaw, 10) / 1000 : parseInt(fracRaw, 10) / Math.pow(10, fracRaw.length);
        const time = Math.max(0, mins * 60 + secs + frac - offsetSec);
        synced.push({ time, text });
      }
    } else {
      plain.push({ time: -1, text: trimmed });
    }
  }

  if (synced.length > 0) {
    synced.sort((a, b) => a.time - b.time);
    return { lines: synced.filter((l) => l.text.length > 0), isSynced: true };
  }

  // Trim trailing empty lines for plain lyrics
  while (plain.length > 0 && plain[plain.length - 1].text === '') {
    plain.pop();
  }
  return { lines: plain, isSynced: false };
}

export function findActiveLyricIndex(lines: LyricLine[], currentTime: number): number {
  if (lines.length === 0 || !Number.isFinite(currentTime)) return -1;
  let active = -1;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.time < 0) return -1;
    if (line.time <= currentTime + 0.15) {
      active = i;
    } else {
      break;
    }
  }
  return active;
}

export function matchLyricToTrack(
  relativePath: string,
  fileName: string,
  lyricsByPath: Map<string, string>,
  lyricsByBaseName: Map<string, string>
): string | undefined {
  const pathKey = stripFileExtension(relativePath);
  if (lyricsByPath.has(pathKey)) {
    return lyricsByPath.get(pathKey);
  }
  const baseKey = getBaseNameWithoutExt(fileName);
  return lyricsByBaseName.get(baseKey);
}
