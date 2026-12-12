import { app, BrowserWindow } from 'electron';
import { createServer } from 'http';
import net from 'net';
import { createWindow } from './window';
import { registerIpcHandlers } from '../ipc';

function isPortOpen(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(500);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      resolve(false);
    });
    socket.connect(port, '127.0.0.1');
  });
}

async function startBundledNextServer() {
  if (!app.isPackaged) return;
  const alreadyRunning = await isPortOpen(3000);
  if (alreadyRunning) return;

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const next = require('next');
  const nextApp = next({ dev: false, dir: app.getAppPath() });
  const handle = nextApp.getRequestHandler();
  await nextApp.prepare();

  await new Promise<void>((resolve) => {
    const server = createServer((req, res) => {
      handle(req, res);
    });
    server.listen(3000, '127.0.0.1', () => resolve());
  });
}

app.whenReady().then(async () => {
  registerIpcHandlers();
  await startBundledNextServer();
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
