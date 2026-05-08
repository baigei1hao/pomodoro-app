import { app, BrowserWindow } from 'electron'
import path from 'path'
import { initDb, closeDb } from '../db/connection'
import { runMigrations } from '../db/migrations'
import { registerIpcHandlers } from './ipc-handlers'
import { createTray, destroyTray } from './tray'

export let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 720,
    height: 520,
    minWidth: 600,
    minHeight: 420,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173')
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('close', (e) => {
    e.preventDefault()
    mainWindow?.hide()
  })
}

app.whenReady().then(async () => {
  await initDb()
  runMigrations()
  registerIpcHandlers()
  createWindow()
  createTray()
})

app.on('window-all-closed', () => {
  // 托盘接管，不退出
})

app.on('before-quit', () => {
  destroyTray()
  closeDb()
})

app.on('activate', () => {
  if (!mainWindow) {
    createWindow()
  } else {
    mainWindow.show()
  }
})
