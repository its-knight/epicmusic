const { app, BrowserWindow, Menu, dialog, ipcMain, session } = require('electron');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const { pathToFileURL } = require('url');

const APP_TITLE = 'Epic Music';
const BG_COLOR = '#080b12';
const AUDIO_EXTS = new Set(['.mp3', '.wav', '.ogg', '.flac', '.m4a']);
const LYRIC_EXTS = new Set(['.lrc', '.txt']);
const MAX_LYRIC_BYTES = 512 * 1024;
const MAX_HEADER_BYTES = 4 * 1024 * 1024;
const MAX_FULL_BYTES = 40 * 1024 * 1024;
const MAX_WALK_DEPTH = 14;

function getLibraryFilePath() {
  return path.join(app.getPath('userData'), 'epic-music-library.json');
}

function normalizeForCompare(targetPath) {
  const resolved = path.resolve(targetPath);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

function isPathInsideDir(filePath, dirPath) {
  const normFile = normalizeForCompare(filePath);
  const normDir = normalizeForCompare(dirPath);
  const sep = path.sep;
  const dirWithSep = normDir.endsWith(sep) ? normDir : normDir + sep;
  return normFile === normDir || normFile.startsWith(dirWithSep);
}

function getExtLower(fileName) {
  return path.extname(fileName).toLowerCase();
}

function stripExt(filePathStr) {
  const ext = path.extname(filePathStr);
  return (ext ? filePathStr.slice(0, -ext.length) : filePathStr).replace(/\\/g, '/').toLowerCase();
}

function getBaseNoExt(fileName) {
  const ext = path.extname(fileName);
  return (ext ? fileName.slice(0, -ext.length) : fileName).toLowerCase();
}

function parseTrackTitleArtist(fileName, folderName) {
  const ext = path.extname(fileName);
  const base = ext ? fileName.slice(0, -ext.length) : fileName;
  const normalized = base.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const parts = normalized.split(' - ');
  if (parts.length >= 2) {
    const first = parts[0].trim();
    const rest = parts.slice(1).join(' - ').trim();
    if (/^\d{1,3}$/.test(first) && rest.length > 0) {
      return { title: rest, artist: folderName || 'Local Track' };
    }
    if (first.length > 0 && rest.length > 0) {
      return { title: rest, artist: first };
    }
  }
  const stripped = normalized.replace(/^\d{1,3}\s*[.)]\s*/, '').trim();
  return {
    title: stripped || normalized || fileName,
    artist: folderName || 'Local Track',
  };
}

function createPersistentTrackKey(filePath, size) {
  const norm = normalizeForCompare(filePath).replace(/\\/g, '/');
  return `${norm}::${size}`;
}

async function readLibraryState() {
  const filePath = getLibraryFilePath();
  try {
    const raw = await fsp.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      version: 1,
      folders: Array.isArray(parsed.folders)
        ? [...new Set(parsed.folders.filter((f) => typeof f === 'string' && f.trim()))]
        : [],
      manualFiles: Array.isArray(parsed.manualFiles)
        ? [...new Set(parsed.manualFiles.filter((f) => typeof f === 'string' && f.trim()))]
        : [],
      tracks: Array.isArray(parsed.tracks) ? parsed.tracks : [],
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return {
      version: 1,
      folders: [],
      manualFiles: [],
      tracks: [],
      updatedAt: Date.now(),
    };
  }
}

async function writeLibraryState(state) {
  const filePath = getLibraryFilePath();
  const tmpPath = `${filePath}.tmp`;
  const payload = {
    version: 1,
    folders: [...new Set(state.folders)],
    manualFiles: [...new Set(state.manualFiles || [])],
    tracks: state.tracks,
    updatedAt: Date.now(),
  };
  try {
    await fsp.mkdir(path.dirname(filePath), { recursive: true });
    await fsp.writeFile(tmpPath, JSON.stringify(payload), 'utf8');
    await fsp.rename(tmpPath, filePath);
  } catch {
    try {
      await fsp.writeFile(filePath, JSON.stringify(payload), 'utf8');
    } catch {
      // Ignore write failures (e.g. disk full) without crashing playback
    }
  }
}

async function walkFolderRecursive(rootDir, currentDir, depth, audioOut, lyricOut) {
  if (depth > MAX_WALK_DEPTH) return;
  let entries;
  try {
    entries = await fsp.readdir(currentDir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      await walkFolderRecursive(rootDir, fullPath, depth + 1, audioOut, lyricOut);
      continue;
    }
    if (!entry.isFile()) continue;
    const ext = getExtLower(entry.name);
    if (AUDIO_EXTS.has(ext)) {
      try {
        const stat = await fsp.stat(fullPath);
        const relInside = path.relative(rootDir, fullPath).replace(/\\/g, '/');
        const rootBase = path.basename(rootDir) || 'Music';
        audioOut.push({
          filePath: fullPath,
          fileName: entry.name,
          relativePath: `${rootBase}/${relInside}`,
          folderName: path.basename(path.dirname(fullPath)) || rootBase,
          rootFolder: rootDir,
          extension: ext,
          size: stat.size,
          mtimeMs: stat.mtimeMs,
        });
      } catch {
        // Skip unreadable files
      }
    } else if (LYRIC_EXTS.has(ext)) {
      try {
        const stat = await fsp.stat(fullPath);
        if (stat.size > 0 && stat.size <= MAX_LYRIC_BYTES) {
          const relInside = path.relative(rootDir, fullPath).replace(/\\/g, '/');
          const rootBase = path.basename(rootDir) || 'Music';
          lyricOut.push({
            filePath: fullPath,
            fileName: entry.name,
            relativePath: `${rootBase}/${relInside}`,
            ext,
          });
        }
      } catch {
        // Skip unreadable lyric files
      }
    }
  }
}

async function buildLyricMapsFromDisk(lyricEntries) {
  const byPath = new Map();
  const byBase = new Map();
  // Sort so .lrc overwrites .txt when both exist
  const sorted = [...lyricEntries].sort((a, b) => (a.ext === '.lrc' ? 1 : 0) - (b.ext === '.lrc' ? 1 : 0));
  for (const item of sorted) {
    try {
      const text = await fsp.readFile(item.filePath, 'utf8');
      if (!text.trim()) continue;
      byPath.set(stripExt(item.relativePath), text);
      byBase.set(getBaseNoExt(item.fileName), text);
    } catch {
      // Skip
    }
  }
  return { byPath, byBase };
}

function hydrateTrackRecord(item, existingByPath, lyricMaps) {
  const normPath = normalizeForCompare(item.filePath);
  const cached = existingByPath.get(normPath);
  const cacheMatches = cached && cached.size === item.size && Math.abs((cached.mtimeMs || 0) - item.mtimeMs) < 1000;
  const fallbackMeta = parseTrackTitleArtist(item.fileName, item.folderName);

  const sidecarLyrics = lyricMaps
    ? lyricMaps.byPath.get(stripExt(item.relativePath)) || lyricMaps.byBase.get(getBaseNoExt(item.fileName))
    : undefined;

  const key = cached && cached.key ? cached.key : createPersistentTrackKey(item.filePath, item.size);

  return {
    key,
    filePath: item.filePath,
    fileName: item.fileName,
    relativePath: item.relativePath,
    folderName: item.folderName,
    rootFolder: item.rootFolder,
    extension: item.extension,
    size: item.size,
    mtimeMs: item.mtimeMs,
    duration: cacheMatches && typeof cached.duration === 'number' ? cached.duration : 0,
    title: cacheMatches && cached.title ? cached.title : fallbackMeta.title,
    artist: cacheMatches && cached.artist ? cached.artist : fallbackMeta.artist,
    album: cacheMatches ? cached.album : undefined,
    coverUrl: cacheMatches ? cached.coverUrl : undefined,
    lyricsRaw: sidecarLyrics || (cacheMatches ? cached.lyricsRaw : undefined),
    url: pathToFileURL(item.filePath).href,
    available: true,
    metadataLoaded: Boolean(cacheMatches && cached.metadataLoaded),
  };
}

async function rescanAndPersist(state) {
  const existingByPath = new Map();
  for (const track of state.tracks || []) {
    if (track && typeof track.filePath === 'string') {
      existingByPath.set(normalizeForCompare(track.filePath), track);
    }
  }

  const audioFound = [];
  const lyricsFound = [];
  const seenPaths = new Set();
  const folderStatuses = [];

  for (const folder of state.folders) {
    let exists = false;
    try {
      const stat = await fsp.stat(folder);
      exists = stat.isDirectory();
    } catch {
      exists = false;
    }
    folderStatuses.push({ path: folder, available: exists });
    if (exists) {
      await walkFolderRecursive(folder, folder, 0, audioFound, lyricsFound);
    }
  }

  // Also check individually added persistent files
  for (const filePath of state.manualFiles || []) {
    const ext = getExtLower(filePath);
    if (!AUDIO_EXTS.has(ext)) continue;
    try {
      const stat = await fsp.stat(filePath);
      if (!stat.isFile()) continue;
      const folderName = path.basename(path.dirname(filePath)) || 'Files';
      audioFound.push({
        filePath,
        fileName: path.basename(filePath),
        relativePath: `${folderName}/${path.basename(filePath)}`,
        folderName,
        rootFolder: path.dirname(filePath),
        extension: ext,
        size: stat.size,
        mtimeMs: stat.mtimeMs,
      });
    } catch {
      // Missing manual file will be marked unavailable below
    }
  }

  const lyricMaps = await buildLyricMapsFromDisk(lyricsFound);
  const nextTracks = [];

  for (const item of audioFound) {
    const norm = normalizeForCompare(item.filePath);
    if (seenPaths.has(norm)) continue;
    seenPaths.add(norm);
    nextTracks.push(hydrateTrackRecord(item, existingByPath, lyricMaps));
  }

  nextTracks.sort((a, b) => a.relativePath.localeCompare(b.relativePath, undefined, { numeric: true }));

  // Preserve previously known tracks that are now missing/moved/unplugged as unavailable
  // instead of wiping the library or losing playlist links.
  for (const [normPath, oldTrack] of existingByPath.entries()) {
    if (seenPaths.has(normPath)) continue;
    nextTracks.push({
      ...oldTrack,
      url: '',
      available: false,
    });
  }

  const nextState = {
    version: 1,
    folders: state.folders,
    manualFiles: state.manualFiles || [],
    tracks: nextTracks,
    updatedAt: Date.now(),
  };

  await writeLibraryState(nextState);
  return {
    folders: nextState.folders,
    folderStatuses,
    tracks: nextState.tracks,
  };
}

function isAllowedTrackPath(state, targetPath) {
  if (typeof targetPath !== 'string' || !targetPath.trim()) return false;
  const ext = getExtLower(targetPath);
  if (!AUDIO_EXTS.has(ext)) return false;
  const normTarget = normalizeForCompare(targetPath);
  if ((state.manualFiles || []).some((f) => normalizeForCompare(f) === normTarget)) {
    return true;
  }
  return state.folders.some((dir) => isPathInsideDir(targetPath, dir));
}

function registerIpcHandlers(getMainWindow) {
  ipcMain.handle('epic:load-library', async () => {
    const state = await readLibraryState();
    return rescanAndPersist(state);
  });

  ipcMain.handle('epic:get-cached-library', async () => {
    const state = await readLibraryState();
    return {
      folders: state.folders,
      tracks: state.tracks.map((tr) => ({
        ...tr,
        url: tr.available !== false && tr.filePath ? pathToFileURL(tr.filePath).href : '',
      })),
    };
  });

  ipcMain.handle('epic:select-folders', async () => {
    const win = getMainWindow();
    const result = await dialog.showOpenDialog(win || undefined, {
      title: 'Select Music Folder — Epic Music',
      properties: ['openDirectory', 'multiSelections'],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { cancelled: true };
    }
    const state = await readLibraryState();
    const existingSet = new Set(state.folders.map((f) => normalizeForCompare(f)));
    for (const selected of result.filePaths) {
      const resolved = path.resolve(selected);
      if (!existingSet.has(normalizeForCompare(resolved))) {
        state.folders.push(resolved);
        existingSet.add(normalizeForCompare(resolved));
      }
    }
    const scan = await rescanAndPersist(state);
    return { cancelled: false, ...scan };
  });

  ipcMain.handle('epic:add-files', async () => {
    const win = getMainWindow();
    const result = await dialog.showOpenDialog(win || undefined, {
      title: 'Add Audio Files — Epic Music',
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: 'Audio Files', extensions: ['mp3', 'wav', 'ogg', 'flac', 'm4a'] },
      ],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { cancelled: true };
    }
    const state = await readLibraryState();
    const existingSet = new Set((state.manualFiles || []).map((f) => normalizeForCompare(f)));
    for (const selected of result.filePaths) {
      const resolved = path.resolve(selected);
      if (AUDIO_EXTS.has(getExtLower(resolved)) && !existingSet.has(normalizeForCompare(resolved))) {
        state.manualFiles.push(resolved);
        existingSet.add(normalizeForCompare(resolved));
      }
    }
    const scan = await rescanAndPersist(state);
    return { cancelled: false, ...scan };
  });

  ipcMain.handle('epic:remove-folder', async (_event, folderPath) => {
    if (typeof folderPath !== 'string') return null;
    const normRemove = normalizeForCompare(folderPath);
    const state = await readLibraryState();
    state.folders = state.folders.filter((f) => normalizeForCompare(f) !== normRemove);
    // Keep any tracks explicitly present in manualFiles; remove only tracks belonging exclusively to the removed folder
    state.tracks = state.tracks.filter((tr) => {
      if (!tr.filePath) return true;
      const inRemoved = isPathInsideDir(tr.filePath, folderPath);
      const inRemaining = state.folders.some((dir) => isPathInsideDir(tr.filePath, dir));
      const inManual = (state.manualFiles || []).some(
        (mf) => normalizeForCompare(mf) === normalizeForCompare(tr.filePath)
      );
      return !inRemoved || inRemaining || inManual;
    });
    return rescanAndPersist(state);
  });

  ipcMain.handle('epic:read-track-bytes', async (_event, filePath, mode) => {
    const state = await readLibraryState();
    if (!isAllowedTrackPath(state, filePath)) return null;
    try {
      const stat = await fsp.stat(filePath);
      if (!stat.isFile()) return null;
      const wantFull = mode === 'full';
      const maxLen = wantFull ? MAX_FULL_BYTES : MAX_HEADER_BYTES;
      if (wantFull && stat.size > MAX_FULL_BYTES) return null;
      const bytesToRead = Math.min(stat.size, maxLen);
      const handle = await fsp.open(filePath, 'r');
      try {
        const buffer = Buffer.allocUnsafe(bytesToRead);
        const { bytesRead } = await handle.read(buffer, 0, bytesToRead, 0);
        return buffer.subarray(0, bytesRead);
      } finally {
        await handle.close();
      }
    } catch {
      return null;
    }
  });

  ipcMain.handle('epic:save-track-metadata', async (_event, updates) => {
    if (!Array.isArray(updates) || updates.length === 0) return;
    const state = await readLibraryState();
    const byKey = new Map();
    for (const u of updates) {
      if (u && typeof u.key === 'string') byKey.set(u.key, u);
    }
    let changed = false;
    state.tracks = state.tracks.map((tr) => {
      const u = byKey.get(tr.key);
      if (!u) return tr;
      changed = true;
      return {
        ...tr,
        title: typeof u.title === 'string' && u.title.trim() ? u.title : tr.title,
        artist: typeof u.artist === 'string' && u.artist.trim() ? u.artist : tr.artist,
        album: typeof u.album === 'string' ? u.album : tr.album,
        coverUrl: typeof u.coverUrl === 'string' ? u.coverUrl : tr.coverUrl,
        lyricsRaw: typeof u.lyricsRaw === 'string' ? u.lyricsRaw : tr.lyricsRaw,
        duration: typeof u.duration === 'number' && u.duration > 0 ? u.duration : tr.duration,
        metadataLoaded: u.metadataLoaded === true ? true : tr.metadataLoaded,
      };
    });
    if (changed) {
      await writeLibraryState(state);
    }
  });
}

function resolveIconPath() {
  const icoPath = path.join(__dirname, 'assets', 'icon.ico');
  const pngPath = path.join(__dirname, 'assets', 'icon.png');
  if (process.platform === 'win32' && fs.existsSync(icoPath)) {
    return icoPath;
  }
  return fs.existsSync(pngPath) ? pngPath : undefined;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 920,
    minHeight: 620,
    title: APP_TITLE,
    icon: resolveIconPath(),
    backgroundColor: BG_COLOR,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
    },
  });

  // Hide default menu bar for a clean desktop music player experience
  Menu.setApplicationMenu(null);

  // Keep navigation strictly inside the local app
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => {
    const devUrl = process.env.EPIC_DEV_URL;
    if (url.startsWith('file://')) return;
    if (devUrl && url.startsWith(devUrl)) return;
    event.preventDefault();
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  const devUrl = process.env.EPIC_DEV_URL;
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  return win;
}

// Allow only offline/local protocols (blocks accidental external network requests)
function enforceOfflineSession() {
  const devUrl = process.env.EPIC_DEV_URL;
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    const url = details.url;
    if (
      url.startsWith('file://') ||
      url.startsWith('blob:') ||
      url.startsWith('data:') ||
      url.startsWith('devtools://') ||
      url.startsWith('chrome-extension://') ||
      (devUrl && url.startsWith(devUrl))
    ) {
      callback({ cancel: false });
      return;
    }
    callback({ cancel: true });
  });
}

// Single instance lock so launching Epic Music again focuses the existing window
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  let mainWindow = null;

  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    app.setAppUserModelId('com.epicmusic.player');
    enforceOfflineSession();
    registerIpcHandlers(() => mainWindow);
    mainWindow = createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        mainWindow = createWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
