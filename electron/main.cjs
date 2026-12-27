const { app, BrowserWindow, Menu, session } = require('electron');
const fs = require('fs');
const path = require('path');

const APP_TITLE = 'Epic Music';
const BG_COLOR = '#080b12';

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
