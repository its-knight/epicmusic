import { getExtension } from './musicLogic';

export interface ParsedAudioMetadata {
  title?: string;
  artist?: string;
  album?: string;
  lyrics?: string;
  coverUrl?: string;
}

/**
 * Lightweight offline client-side metadata parser for MP3 (ID3v2.3/2.4),
 * FLAC (METADATA_BLOCK_PICTURE & VORBIS_COMMENT), and M4A/MP4 (ilst atoms).
 * Zero external dependencies.
 */
export async function parseAudioMetadata(file: File): Promise<ParsedAudioMetadata> {
  if (file.size > 80 * 1024 * 1024) return {};
  const ext = getExtension(file.name);
  try {
    if (ext === '.mp3') return await parseMp3Id3v2(file);
    if (ext === '.flac') return await parseFlacMetadata(file);
    if (ext === '.m4a' || ext === '.mp4') return await parseMp4Metadata(file);
  } catch {
    // Gracefully skip malformed headers
  }
  return {};
}

function readSyncsafeInt(view: DataView, offset: number): number {
  return (
    ((view.getUint8(offset) & 0x7f) << 21) |
    ((view.getUint8(offset + 1) & 0x7f) << 14) |
    ((view.getUint8(offset + 2) & 0x7f) << 7) |
    (view.getUint8(offset + 3) & 0x7f)
  );
}

function decodeId3String(bytes: Uint8Array, encoding: number): string {
  try {
    if (encoding === 1) {
      return new TextDecoder('utf-16').decode(bytes).replace(/\0+$/, '').trim();
    }
    if (encoding === 2) {
      return new TextDecoder('utf-16be').decode(bytes).replace(/\0+$/, '').trim();
    }
    if (encoding === 3) {
      return new TextDecoder('utf-8').decode(bytes).replace(/\0+$/, '').trim();
    }
    return new TextDecoder('latin1').decode(bytes).replace(/\0+$/, '').trim();
  } catch {
    return '';
  }
}

async function parseMp3Id3v2(file: File): Promise<ParsedAudioMetadata> {
  const headerSlice = await file.slice(0, 10).arrayBuffer();
  const header = new DataView(headerSlice);
  if (
    header.byteLength < 10 ||
    header.getUint8(0) !== 0x49 || // I
    header.getUint8(1) !== 0x44 || // D
    header.getUint8(2) !== 0x33    // 3
  ) {
    return {};
  }

  const version = header.getUint8(3);
  if (version !== 3 && version !== 4) return {};

  const tagSize = readSyncsafeInt(header, 6);
  const readSize = Math.min(file.size, 10 + tagSize, 4 * 1024 * 1024);
  const buffer = await file.slice(10, readSize).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  const meta: ParsedAudioMetadata = {};
  let offset = 0;

  while (offset + 10 < bytes.length) {
    const frameId = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    );
    if (frameId === '\0\0\0\0') break;

    const frameSize =
      version === 4 ? readSyncsafeInt(view, offset + 4) : view.getUint32(offset + 4, false);
    if (frameSize <= 0 || offset + 10 + frameSize > bytes.length) break;

    const start = offset + 10;
    const end = start + frameSize;
    const encoding = bytes[start];

    if (frameId === 'TIT2') {
      const val = decodeId3String(bytes.subarray(start + 1, end), encoding);
      if (val) meta.title = val;
    } else if (frameId === 'TPE1') {
      const val = decodeId3String(bytes.subarray(start + 1, end), encoding);
      if (val) meta.artist = val;
    } else if (frameId === 'TALB') {
      const val = decodeId3String(bytes.subarray(start + 1, end), encoding);
      if (val) meta.album = val;
    } else if (frameId === 'USLT' && frameSize > 5) {
      let cursor = start + 4; // encoding (1) + language (3)
      if (encoding === 1 || encoding === 2) {
        while (cursor + 1 < end && !(bytes[cursor] === 0 && bytes[cursor + 1] === 0)) cursor += 2;
        cursor += 2;
      } else {
        while (cursor < end && bytes[cursor] !== 0) cursor += 1;
        cursor += 1;
      }
      if (cursor < end) {
        const val = decodeId3String(bytes.subarray(cursor, end), encoding);
        if (val) meta.lyrics = val;
      }
    } else if (frameId === 'APIC' && !meta.coverUrl) {
      let cursor = start + 1;
      let mimeEnd = cursor;
      while (mimeEnd < end && bytes[mimeEnd] !== 0) mimeEnd += 1;
      let mime = 'image/jpeg';
      if (mimeEnd > cursor) {
        mime = new TextDecoder('latin1').decode(bytes.subarray(cursor, mimeEnd));
      }
      cursor = mimeEnd + 2; // null + picture type
      if (encoding === 1 || encoding === 2) {
        while (cursor + 1 < end && !(bytes[cursor] === 0 && bytes[cursor + 1] === 0)) cursor += 2;
        cursor += 2;
      } else {
        while (cursor < end && bytes[cursor] !== 0) cursor += 1;
        cursor += 1;
      }
      if (cursor < end && mime.startsWith('image/')) {
        const imgBlob = new Blob([bytes.subarray(cursor, end)], { type: mime });
        meta.coverUrl = URL.createObjectURL(imgBlob);
      }
    }

    offset += 10 + frameSize;
  }

  return meta;
}

async function parseFlacMetadata(file: File): Promise<ParsedAudioMetadata> {
  const readSize = Math.min(file.size, 4 * 1024 * 1024);
  const buffer = await file.slice(0, readSize).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  if (
    bytes.length < 8 ||
    String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== 'fLaC'
  ) {
    return {};
  }

  const meta: ParsedAudioMetadata = {};
  const utf8 = new TextDecoder('utf-8');
  let offset = 4;

  while (offset + 4 <= bytes.length) {
    const blockHeader = bytes[offset];
    const isLast = (blockHeader & 0x80) !== 0;
    const blockType = blockHeader & 0x7f;
    const blockLength =
      (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3];
    const dataStart = offset + 4;
    const dataEnd = dataStart + blockLength;

    if (dataEnd > bytes.length) break;

    if (blockType === 4 && blockLength >= 8) {
      // VORBIS_COMMENT (little-endian lengths)
      let cursor = dataStart;
      const vendorLen = view.getUint32(cursor, true);
      cursor += 4 + vendorLen;
      if (cursor + 4 <= dataEnd) {
        const commentCount = view.getUint32(cursor, true);
        cursor += 4;
        for (let i = 0; i < commentCount && cursor + 4 <= dataEnd; i += 1) {
          const len = view.getUint32(cursor, true);
          cursor += 4;
          if (cursor + len > dataEnd) break;
          const str = utf8.decode(bytes.subarray(cursor, cursor + len));
          cursor += len;
          const eq = str.indexOf('=');
          if (eq <= 0) continue;
          const key = str.slice(0, eq).toUpperCase();
          const val = str.slice(eq + 1).trim();
          if (!val) continue;
          if (key === 'TITLE' && !meta.title) meta.title = val;
          else if (key === 'ARTIST' && !meta.artist) meta.artist = val;
          else if (key === 'ALBUM' && !meta.album) meta.album = val;
          else if ((key === 'LYRICS' || key === 'UNSYNCEDLYRICS') && !meta.lyrics) meta.lyrics = val;
        }
      }
    } else if (blockType === 6 && !meta.coverUrl && blockLength >= 32) {
      // METADATA_BLOCK_PICTURE (big-endian)
      let cursor = dataStart + 4; // skip picture type
      const mimeLen = view.getUint32(cursor, false);
      cursor += 4;
      if (cursor + mimeLen <= dataEnd) {
        const mime = utf8.decode(bytes.subarray(cursor, cursor + mimeLen));
        cursor += mimeLen;
        if (cursor + 4 <= dataEnd) {
          const descLen = view.getUint32(cursor, false);
          cursor += 4 + descLen + 16; // skip width, height, depth, indexed colors
          if (cursor + 4 <= dataEnd) {
            const picLen = view.getUint32(cursor, false);
            cursor += 4;
            if (picLen > 0 && cursor + picLen <= dataEnd && mime.startsWith('image/')) {
              const imgBlob = new Blob([bytes.subarray(cursor, cursor + picLen)], { type: mime });
              meta.coverUrl = URL.createObjectURL(imgBlob);
            }
          }
        }
      }
    }

    offset = dataEnd;
    if (isLast) break;
  }

  return meta;
}

async function parseMp4Metadata(file: File): Promise<ParsedAudioMetadata> {
  // Scan first 4MB (most M4A files have moov atom at start with faststart)
  const readSize = Math.min(file.size, 4 * 1024 * 1024);
  const buffer = await file.slice(0, readSize).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const meta: ParsedAudioMetadata = {};
  const utf8 = new TextDecoder('utf-8');

  const atomName = (pos: number) =>
    String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);

  const walk = (start: number, end: number) => {
    let pos = start;
    while (pos + 8 <= end) {
      let size = view.getUint32(pos, false);
      const name = atomName(pos + 4);
      let headerSize = 8;
      if (size === 1 && pos + 16 <= end) {
        size = Number(view.getBigUint64(pos + 8, false));
        headerSize = 16;
      } else if (size === 0) {
        size = end - pos;
      }
      if (size < headerSize || pos + size > end) break;

      const contentStart = pos + headerSize;
      const contentEnd = pos + size;

      if (name === 'moov' || name === 'udta' || name === 'ilst') {
        walk(contentStart, contentEnd);
      } else if (name === 'meta') {
        walk(contentStart + 4, contentEnd); // meta has 4-byte version/flags
      } else if (
        name === 'covr' ||
        name === '\u00a9nam' ||
        name === '\u00a9ART' ||
        name === '\u00a9alb' ||
        name === '\u00a9lyr'
      ) {
        // Look inside for 'data' atom
        let dPos = contentStart;
        while (dPos + 16 <= contentEnd) {
          const dSize = view.getUint32(dPos, false);
          const dName = atomName(dPos + 4);
          if (dSize < 16 || dPos + dSize > contentEnd) break;
          if (dName === 'data') {
            const typeFlag = view.getUint32(dPos + 8, false);
            const payload = bytes.subarray(dPos + 16, dPos + dSize);
            if (name === 'covr' && !meta.coverUrl) {
              const mime = typeFlag === 14 ? 'image/png' : 'image/jpeg';
              meta.coverUrl = URL.createObjectURL(new Blob([payload], { type: mime }));
            } else if (name === '\u00a9nam' && !meta.title) {
              meta.title = utf8.decode(payload).trim();
            } else if (name === '\u00a9ART' && !meta.artist) {
              meta.artist = utf8.decode(payload).trim();
            } else if (name === '\u00a9alb' && !meta.album) {
              meta.album = utf8.decode(payload).trim();
            } else if (name === '\u00a9lyr' && !meta.lyrics) {
              meta.lyrics = utf8.decode(payload).trim();
            }
          }
          dPos += dSize;
        }
      }

      pos += size;
    }
  };

  walk(0, bytes.length);
  return meta;
}
