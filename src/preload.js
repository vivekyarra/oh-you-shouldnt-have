require('@smartspectra/node-sdk/preload');
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('oysh', { key: () => ipcRenderer.invoke('oysh:key') });
