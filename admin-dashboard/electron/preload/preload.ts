import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('desktop', {
  showNotification: (title: string, body: string) => ipcRenderer.send('show-notification', { title, body }),
  exportPDF: (data: any) => ipcRenderer.invoke('export-pdf', data),
  exportExcel: (data: any) => ipcRenderer.invoke('export-excel', data),
  getVersion: () => ipcRenderer.invoke('get-version'),
  openFolder: (path: string) => ipcRenderer.send('open-folder', path),
  saveFile: (content: string, defaultPath: string) => ipcRenderer.invoke('save-file', { content, defaultPath }),
  openFile: () => ipcRenderer.invoke('open-file'),
  minimizeToTray: () => ipcRenderer.send('minimize-to-tray'),
  checkForUpdates: () => ipcRenderer.send('check-for-updates'),
  restartApplication: () => ipcRenderer.send('restart-application'),
});
