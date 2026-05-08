import { Tray, Menu, nativeImage } from 'electron'
import { mainWindow } from './main'

let tray: Tray | null = null

export function createTray(): void {
  const icon = nativeImage.createEmpty()
  tray = new Tray(icon.resize({ width: 16, height: 16 }))
  tray.setToolTip('番茄钟 — 就绪')
  updateTrayMenu('idle', '00:00')

  tray.on('double-click', () => {
    mainWindow?.show()
    mainWindow?.focus()
  })
}

export function updateTrayTooltip(
  status: string,
  remaining: string,
  taskTitle?: string
): void {
  if (!tray) return
  const labels: Record<string, string> = {
    idle: '就绪',
    focus: '专注中',
    short_break: '短休',
    long_break: '长休',
    paused: '已暂停',
  }
  const label = labels[status] || status
  const task = taskTitle ? ` — ${taskTitle}` : ''
  tray.setToolTip(`番茄钟 — ${label} ${remaining}${task}`)
}

export function updateTrayMenu(
  status: string,
  remaining: string,
  todayCount?: number
): void {
  if (!tray) return

  const labels: Record<string, string> = {
    idle: '就绪',
    focus: '专注中',
    short_break: '短休',
    long_break: '长休',
    paused: '已暂停',
  }

  const contextMenu = Menu.buildFromTemplate([
    {
      label: `🍅 ${labels[status] || status} — ${remaining}`,
      enabled: false,
    },
    { type: 'separator' },
    ...(status === 'focus' || status === 'short_break' || status === 'long_break'
      ? [{ label: '⏸ 暂停', click: () => mainWindow?.webContents.send('tray:pause') }]
      : status === 'paused'
        ? [{ label: '▶ 恢复', click: () => mainWindow?.webContents.send('tray:resume') }]
        : []
    ),
    { label: '↺ 重置', click: () => mainWindow?.webContents.send('tray:reset') },
    { type: 'separator' },
    ...(todayCount !== undefined
      ? [{ label: `📋 今日番茄：${todayCount} 个`, enabled: false }]
      : []
    ),
    {
      label: '🖥 显示窗口',
      click: () => {
        mainWindow?.show()
        mainWindow?.focus()
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        const { app } = require('electron')
        app.quit()
      },
    },
  ])

  tray.setContextMenu(contextMenu)
}

export function destroyTray(): void {
  if (tray) {
    tray.destroy()
    tray = null
  }
}
