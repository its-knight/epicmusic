const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('epicDesktop', {
  isDesktop: true,
  platform: process.platform,
  loadLibrary: () => ipcRenderer.invoke('epic:load-library'),
  getCachedLibrary: () => ipcRenderer.invoke('epic:get-cached-library'),
  selectFolders: () => ipcRenderer.invoke('epic:select-folders'),
  addFiles: () => ipcRenderer.invoke('epic:add-files'),
  removeFolder: (folderPath) => ipcRenderer.invoke('epic:remove-folder', folderPath),
  readTrackBytes: (filePath, mode = 'header') =>
    ipcRenderer.invoke('epic:read-track-bytes', filePath, mode),
  saveTrackMetadata: (updates) => ipcRenderer.invoke('epic:save-track-metadata', updates),
});
