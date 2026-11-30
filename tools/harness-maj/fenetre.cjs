// BANC D'ESSAI : fenêtre Electron de la taille d'un téléphone (390 × 800,
// échelle 2) dans laquelle le pilote ouvre l'application.
const { app, BrowserWindow } = require('electron')
app.commandLine.appendSwitch('force-device-scale-factor', '2')
app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 390, height: 800, useContentSize: true, show: true, x: -5000, y: 0,
    webPreferences: { nodeIntegration: false, contextIsolation: true, backgroundThrottling: false },
  })
  win.loadURL(process.env.FX_URL || 'about:blank')
})
