const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('epicDesktop', {
  isDesktop: true,
  platform: process.platform,
});
