const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('slateDesktop', {
  isElectron: true,
  platform: process.platform,
});
