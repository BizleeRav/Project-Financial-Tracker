const { app, BrowserWindow, ipcMain, Menu, shell } = require('electron');
const path = require('node:path');
const { autoUpdater } = require('electron-updater');

const LIVE_APP_URL = 'https://moneta-financial-tracker.vercel.app';

let mainWindow = null;

function sendUpdateEvent(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('desktop:update-event', payload);
  }
}

function createWindow() {
  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 900,
    minHeight: 640,
    backgroundColor: '#F6F7F4',
    autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    title: 'Moneta — Financial Tracker',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    let fellBackToLocal = false;
    mainWindow.webContents.on('did-fail-load', (_event, errorCode) => {
      if (fellBackToLocal || errorCode === -3) return;
      fellBackToLocal = true;
      mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
    });
    mainWindow.loadURL(LIVE_APP_URL);
  }
}

function setupAutoUpdater() {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => {
    sendUpdateEvent({ type: 'checking' });
  });

  autoUpdater.on('update-available', (info) => {
    sendUpdateEvent({ type: 'available', version: info.version });
  });

  autoUpdater.on('update-not-available', (info) => {
    sendUpdateEvent({ type: 'not-available', version: info.version });
  });

  autoUpdater.on('download-progress', (progress) => {
    sendUpdateEvent({
      type: 'progress',
      percent: Math.round(progress.percent || 0),
      transferred: progress.transferred || 0,
      total: progress.total || 0,
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    sendUpdateEvent({ type: 'downloaded', version: info.version });
  });

  autoUpdater.on('error', (err) => {
    sendUpdateEvent({
      type: 'error',
      message: err ? err.message : 'Gagal memeriksa update desktop',
    });
  });
}

ipcMain.handle('desktop:get-version', () => app.getVersion());

ipcMain.handle('desktop:check-update', async () => {
  if (!app.isPackaged) {
    return { supported: false, reason: 'Dev mode' };
  }
  try {
    const res = await autoUpdater.checkForUpdates();
    return {
      supported: true,
      version: res?.updateInfo?.version || app.getVersion(),
    };
  } catch (err) {
    return {
      supported: true,
      error: err instanceof Error ? err.message : String(err),
    };
  }
});

ipcMain.handle('desktop:download-update', async () => {
  if (!app.isPackaged) {
    return { started: false, error: 'Dev mode' };
  }
  try {
    await autoUpdater.downloadUpdate();
    return { started: true };
  } catch (err) {
    return {
      started: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
});

ipcMain.handle('desktop:install-update', () => {
  setImmediate(() => {
    app.removeAllListeners('window-all-closed');
    for (const win of BrowserWindow.getAllWindows()) {
      win.removeAllListeners('close');
      win.destroy();
    }
    autoUpdater.quitAndInstall(true, true);
  });
  return { installing: true };
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    setupAutoUpdater();
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}

