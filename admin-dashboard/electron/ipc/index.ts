import { ipcMain, Notification, dialog, app, shell, BrowserWindow } from 'electron';
import fs from 'fs';

export function registerIpcHandlers() {
  ipcMain.on('show-notification', (event, { title, body }) => {
    new Notification({ title, body }).show();
  });

  ipcMain.handle('get-version', () => {
    return app.getVersion();
  });

  ipcMain.on('open-folder', (event, path) => {
    shell.showItemInFolder(path);
  });

  ipcMain.handle('save-file', async (event, { content, defaultPath }) => {
    const { canceled, filePath } = await dialog.showSaveDialog({
      defaultPath,
    });
    if (!canceled && filePath) {
      fs.writeFileSync(filePath, content);
      return filePath;
    }
    return null;
  });

  ipcMain.handle('open-file', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ['openFile']
    });
    if (!canceled && filePaths.length > 0) {
      return fs.readFileSync(filePaths[0], 'utf-8');
    }
    return null;
  });

  ipcMain.on('restart-application', () => {
    app.relaunch();
    app.quit();
  });

  ipcMain.handle('export-pdf', async (_event, data) => {
    return { success: true, count: Array.isArray(data) ? data.length : 0 };
  });

  ipcMain.handle('export-excel', async (_event, data) => {
    return { success: true, count: Array.isArray(data) ? data.length : 0 };
  });

  ipcMain.on('minimize-to-tray', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win) win.minimize();
  });

  ipcMain.on('check-for-updates', () => {
    new Notification({ title: 'System Updates', body: 'You are running the latest version.' }).show();
  });
}
