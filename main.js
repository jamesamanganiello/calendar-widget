const { app, BrowserWindow, ipcMain, globalShortcut, Tray, Menu, nativeImage, screen } = require('electron');
const path = require('path');
const { authenticate, getCalendarEvents, refreshEvents } = require('./calendar');
const Store = require('electron-store');

const store = new Store();
let mainWindow;
let tray;
let refreshInterval;

function createWindow() {
  const saved = store.get('windowBounds', { width: 300, height: 700 });
  const savedPosition = store.get('windowPosition');

  mainWindow = new BrowserWindow({
    width: saved.width,
    height: saved.height,
    x: savedPosition?.x,
    y: savedPosition?.y,
    alwaysOnTop: true,
    frame: false,
    transparent: true,
    resizable: true,
    skipTaskbar: true,
    hasShadow: true,
    vibrancy: 'under-window',
    visualEffectState: 'active',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile('renderer/index.html');
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  // Save position/size on move/resize
  mainWindow.on('moved', () => {
    store.set('windowPosition', mainWindow.getBounds());
  });
  mainWindow.on('resized', () => {
    store.set('windowBounds', mainWindow.getBounds());
  });
}

function createTray() {
  // Simple 16x16 calendar icon
  const icon = nativeImage.createFromDataURL(
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAiklEQVQ4T2NkoBAwUqifgWoGMDIy/mdkZPzPQKYBjIyM/5mYmP4zMzP/Z2Fh+c/Kyko5A1hZWf+zsbH9Z2dn/8/BwfGfk5OTMgawsbH952Bj/c/JwfGfm5v7Pw8PD2UMYOX4z8XJ+Z+Xm5tYAxgZGRn/MzEx/WdmZibeAHBcMDMz/2dhYSHOAIoTMgBLn0ARSqMpmAAAAABJRU5ErkJggg=='
  );
  tray = new Tray(icon);
  tray.setToolTip('Calendar Widget');
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show/Hide',
      click: () => toggleWindow(),
    },
    {
      label: 'Refresh',
      click: () => loadEvents(),
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => app.quit(),
    },
  ]);
  tray.setContextMenu(contextMenu);
  tray.on('click', () => toggleWindow());
}

function toggleWindow() {
  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
  }
}

async function loadEvents() {
  try {
    const events = await getCalendarEvents();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('events-updated', events);
    }
  } catch (err) {
    console.error('Failed to load events:', err.message);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('auth-error', err.message);
    }
  }
}

app.whenReady().then(async () => {
  createWindow();
  createTray();

  // Global shortcut to toggle visibility
  globalShortcut.register('CommandOrControl+Shift+C', () => {
    toggleWindow();
  });

  // IPC handlers
  ipcMain.handle('get-events', async () => {
    try {
      return await getCalendarEvents();
    } catch (err) {
      // Re-throw with message so renderer can catch it
      throw new Error(err.message);
    }
  });

  ipcMain.handle('start-auth', async () => {
    try {
      await authenticate();
      return await getCalendarEvents();
    } catch (err) {
      throw new Error(err.message);
    }
  });

  ipcMain.on('set-opacity', (event, opacity) => {
    mainWindow.setOpacity(opacity);
  });

  ipcMain.on('close-app', () => {
    app.quit();
  });

  ipcMain.on('minimize-app', () => {
    mainWindow.hide();
  });

  // Load events initially
  await loadEvents();

  // Refresh every 5 minutes
  refreshInterval = setInterval(() => loadEvents(), 5 * 60 * 1000);
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  if (refreshInterval) clearInterval(refreshInterval);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
