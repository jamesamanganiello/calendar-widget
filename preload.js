const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('calendarAPI', {
  getEvents: () => ipcRenderer.invoke('get-events'),
  startAuth: () => ipcRenderer.invoke('start-auth'),
  setOpacity: (opacity) => ipcRenderer.send('set-opacity', opacity),
  closeApp: () => ipcRenderer.send('close-app'),
  minimizeApp: () => ipcRenderer.send('minimize-app'),
  onEventsUpdated: (callback) => {
    ipcRenderer.on('events-updated', (event, data) => callback(data));
  },
  onAuthError: (callback) => {
    ipcRenderer.on('auth-error', (event, msg) => callback(msg));
  },
});
