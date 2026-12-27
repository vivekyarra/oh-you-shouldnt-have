const { app, BrowserWindow, ipcMain, session, shell } = require('electron');
const { bindSmartSpectraIpc } = require('@smartspectra/node-sdk/main');
const fs = require('node:fs');
const path = require('node:path');

// The key stays in a local .env file that git ignores.
function apiKey() {
  if (process.env.SMARTSPECTRA_API_KEY) return process.env.SMARTSPECTRA_API_KEY.trim();
  try {
    const m = fs.readFileSync(path.join(__dirname, '.env'), 'utf8').match(/^\s*SMARTSPECTRA_API_KEY\s*=\s*(.+?)\s*$/m);
    return m ? m[1].replace(/^["']|["']$/g, '') : '';
  } catch { return ''; }
}

const page = path.join(__dirname, 'app', 'index.html');
const ours = (url) => { try { return new URL(url).protocol === 'file:'; } catch { return false; } };

app.whenReady().then(() => {
  ipcMain.handle('oysh:key', (e) => (ours(e.senderFrame.url) ? apiKey() : ''));
  // Camera only, for our own bundled page only. Everything else is refused.
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb, details) => {
    const wantsMic = (details.mediaTypes || []).includes('audio');
    cb(permission === 'media' && !wantsMic && ours(details.requestingUrl || wc.getURL()));
  });
  const win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 900, minHeight: 600, backgroundColor: '#17302f',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'app', 'preload.bundle.js'), contextIsolation: true, sandbox: true },
  });
  bindSmartSpectraIpc(win);
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadFile(page);
});
app.on('window-all-closed', () => app.quit());
