# 桌面番茄钟 — 实现计划

> **给执行者：** 推荐使用 superpowers:subagent-driven-development 逐任务实现。步骤使用 `- [ ]` 勾选语法跟踪进度。

**目标：** 从零构建基于 Electron + React + TypeScript 的全功能桌面番茄钟应用。

**架构：** Electron 主进程管理窗口/托盘/通知/SQLite，React 渲染进程负责 UI，preload 脚本通过 contextBridge 白名单暴露 IPC 接口。状态管理用 zustand，音频用 Web Audio API 合成。

**技术栈：** Electron 28+, React 18, TypeScript 5, Vite, better-sqlite3, zustand, recharts, CSS Modules

**预估任务数：** 21

---

## 文件划分

| # | 文件 | 职责 |
|---|------|------|
| 1 | `package.json` | 依赖与脚本 |
| 2 | `tsconfig.json` / `tsconfig.main.json` / `tsconfig.renderer.json` | TS 配置 |
| 3 | `vite.config.ts` | Vite 渲染进程构建 |
| 4 | `electron-builder.yml` | 打包配置 |
| 5 | `src/main/main.ts` | 主进程入口，创建窗口 |
| 6 | `src/main/tray.ts` | 系统托盘管理 |
| 7 | `src/main/notifications.ts` | 桌面通知 |
| 8 | `src/main/ipc-handlers.ts` | IPC 处理器注册 |
| 9 | `src/preload/preload.ts` | contextBridge API |
| 10 | `src/db/connection.ts` | SQLite 连接 |
| 11 | `src/db/migrations.ts` | 建表 |
| 12 | `src/db/repositories/task-repo.ts` | 任务数据访问 |
| 13 | `src/db/repositories/pomodoro-repo.ts` | 番茄记录数据访问 |
| 14 | `src/db/repositories/settings-repo.ts` | 设置数据访问 |
| 15 | `src/renderer/index.html` | HTML 入口 |
| 16 | `src/renderer/index.tsx` | React 入口 |
| 17 | `src/renderer/App.tsx` | 应用根组件 |
| 18 | `src/renderer/styles/global.css` | 全局样式 |
| 19 | `src/renderer/stores/timer-store.ts` | 计时器状态机 |
| 20 | `src/renderer/stores/task-store.ts` | 任务状态 |
| 21 | `src/renderer/stores/settings-store.ts` | 设置状态 |
| 22 | `src/renderer/hooks/useTimer.ts` | 计时器 hook |
| 23 | `src/renderer/hooks/useAudio.ts` | 音频 hook |
| 24 | `src/renderer/components/Sidebar.tsx` | 侧边栏导航 |
| 25 | `src/renderer/components/TimerDisplay.tsx` | 倒计时显示 |
| 26 | `src/renderer/components/TaskPanel.tsx` | 右侧任务面板 |
| 27 | `src/renderer/pages/TimerPage.tsx` | 计时页 |
| 28 | `src/renderer/pages/TaskPage.tsx` | 任务管理页 |
| 29 | `src/renderer/pages/StatsPage.tsx` | 统计页 |
| 30 | `src/renderer/pages/SettingsPage.tsx` | 设置页 |

---

### 任务 1：初始化项目

**文件：**
- 创建：`package.json`、`tsconfig.json`、`tsconfig.main.json`、`tsconfig.renderer.json`、`vite.config.ts`、`.gitignore`

- [ ] **步骤 1：创建 package.json**

```json
{
  "name": "pomodoro-timer",
  "version": "1.0.0",
  "description": "桌面番茄钟",
  "main": "dist/main/main.js",
  "scripts": {
    "dev": "concurrently \"npm run dev:main\" \"npm run dev:renderer\"",
    "dev:main": "tsc -p tsconfig.main.json && electron .",
    "dev:renderer": "vite",
    "build:main": "tsc -p tsconfig.main.json",
    "build:renderer": "vite build",
    "build": "npm run build:main && npm run build:renderer",
    "start": "electron .",
    "pack": "npm run build && electron-builder"
  },
  "devDependencies": {
    "@types/better-sqlite3": "^7.6.8",
    "@types/react": "^18.2.48",
    "@types/react-dom": "^18.2.18",
    "@vitejs/plugin-react": "^4.2.1",
    "concurrently": "^8.2.2",
    "electron": "^28.2.0",
    "electron-builder": "^24.9.1",
    "typescript": "^5.3.3",
    "vite": "^5.0.12"
  },
  "dependencies": {
    "better-sqlite3": "^9.4.3",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "recharts": "^2.10.4",
    "zustand": "^4.5.0"
  }
}
```

- [ ] **步骤 2：创建 tsconfig.json（根配置）**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **步骤 3：创建 tsconfig.main.json（主进程 + preload）**

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src",
    "types": ["node"]
  },
  "include": ["src/main/**/*.ts", "src/preload/**/*.ts", "src/db/**/*.ts"]
}
```

- [ ] **步骤 4：创建 tsconfig.renderer.json（渲染进程）**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "allowImportingTsExtensions": true,
    "noEmit": true
  },
  "include": ["src/renderer/**/*.ts", "src/renderer/**/*.tsx"]
}
```

- [ ] **步骤 5：创建 vite.config.ts**

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  root: path.resolve(__dirname, 'src/renderer'),
  base: './',
  build: {
    outDir: path.resolve(__dirname, 'dist/renderer'),
    emptyOutDir: true,
  },
  server: {
    port: 5173,
  },
})
```

- [ ] **步骤 6：创建 .gitignore**

```
node_modules/
dist/
.env
*.log
```

- [ ] **步骤 7：安装依赖**

```bash
cd /c/Users/Administrator/pomodoro-app && npm install
```

- [ ] **步骤 8：初始化 git 并提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git init && git add -A && git commit -m "chore: 初始化项目结构"
```

---

### 任务 2：数据库层 — 连接与迁移

**文件：**
- 创建：`src/db/connection.ts`、`src/db/migrations.ts`

- [ ] **步骤 1：创建数据库连接**

`src/db/connection.ts`:
```typescript
import Database from 'better-sqlite3'
import path from 'path'
import { app } from 'electron'

let db: Database.Database

export function getDb(): Database.Database {
  if (!db) {
    const dbPath = path.join(app.getPath('userData'), 'pomodoro.db')
    db = new Database(dbPath)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
  }
  return db
}

export function closeDb(): void {
  if (db) {
    db.close()
  }
}
```

- [ ] **步骤 2：创建迁移文件**

`src/db/migrations.ts`:
```typescript
import { getDb } from './connection'

export function runMigrations(): void {
  const db = getDb()

  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      estimated INTEGER DEFAULT 0,
      completed INTEGER DEFAULT 0,
      is_done INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS pomodoro_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER REFERENCES tasks(id),
      started_at TEXT NOT NULL,
      ended_at TEXT,
      duration INTEGER DEFAULT 0,
      type TEXT DEFAULT 'focus',
      is_completed INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `)

  // 插入默认设置（如不存在）
  const defaults: Record<string, string> = {
    focus_duration: '25',
    short_break: '5',
    long_break: '15',
    long_break_interval: '4',
    white_noise: '"off"',
    white_noise_volume: '50',
    auto_start_break: 'true',
    startup_minimize: 'false',
  }

  const insert = db.prepare(
    'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)'
  )
  for (const [key, value] of Object.entries(defaults)) {
    insert.run(key, value)
  }
}
```

- [ ] **步骤 3：编译验证**

```bash
cd /c/Users/Administrator/pomodoro-app && npx tsc -p tsconfig.main.json --noEmit
```

- [ ] **步骤 4：提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: 数据库连接与迁移"
```

---

### 任务 3：数据库层 — Repository

**文件：**
- 创建：`src/db/repositories/task-repo.ts`、`src/db/repositories/pomodoro-repo.ts`、`src/db/repositories/settings-repo.ts`

- [ ] **步骤 1：TaskRepo**

`src/db/repositories/task-repo.ts`:
```typescript
import { getDb } from '../connection'

export interface Task {
  id: number
  title: string
  estimated: number
  completed: number
  is_done: number
  sort_order: number
  created_at: string
  updated_at: string
}

export const TaskRepo = {
  list(): Task[] {
    return getDb().prepare(
      'SELECT * FROM tasks ORDER BY sort_order, created_at DESC'
    ).all() as Task[]
  },

  getById(id: number): Task | undefined {
    return getDb().prepare('SELECT * FROM tasks WHERE id = ?').get(id) as Task | undefined
  },

  create(title: string): Task {
    const maxOrder = getDb().prepare(
      'SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM tasks'
    ).get() as { next: number }
    const result = getDb().prepare(
      'INSERT INTO tasks (title, sort_order) VALUES (?, ?)'
    ).run(title, maxOrder.next)
    return this.getById(result.lastInsertRowid as number)!
  },

  update(id: number, data: Partial<Pick<Task, 'title' | 'estimated' | 'completed' | 'is_done' | 'sort_order'>>): Task {
    const sets: string[] = []
    const params: unknown[] = []
    for (const [k, v] of Object.entries(data)) {
      if (v !== undefined) {
        sets.push(`${k} = ?`)
        params.push(v)
      }
    }
    if (sets.length === 0) return this.getById(id)!
    sets.push("updated_at = datetime('now', 'localtime')")
    params.push(id)
    getDb().prepare(`UPDATE tasks SET ${sets.join(', ')} WHERE id = ?`).run(...params)
    return this.getById(id)!
  },

  delete(id: number): void {
    getDb().prepare('DELETE FROM tasks WHERE id = ?').run(id)
  },

  incrementCompleted(id: number): void {
    getDb().prepare(
      "UPDATE tasks SET completed = completed + 1, updated_at = datetime('now', 'localtime') WHERE id = ?"
    ).run(id)
  },
}
```

- [ ] **步骤 2：PomodoroRepo**

`src/db/repositories/pomodoro-repo.ts`:
```typescript
import { getDb } from '../connection'

export interface PomodoroRecord {
  id: number
  task_id: number | null
  started_at: string
  ended_at: string | null
  duration: number
  type: 'focus' | 'short_break' | 'long_break'
  is_completed: number
  created_at: string
}

export interface DailyStats {
  date: string
  count: number
  total_minutes: number
}

export const PomodoroRepo = {
  create(taskId: number | null, type: 'focus' | 'short_break' | 'long_break'): PomodoroRecord {
    const result = getDb().prepare(
      "INSERT INTO pomodoro_records (task_id, started_at, type) VALUES (?, datetime('now', 'localtime'), ?)"
    ).run(taskId, type)
    return getDb().prepare('SELECT * FROM pomodoro_records WHERE id = ?').get(
      result.lastInsertRowid as number
    ) as PomodoroRecord
  },

  complete(id: number, durationSeconds: number): PomodoroRecord {
    getDb().prepare(
      "UPDATE pomodoro_records SET ended_at = datetime('now', 'localtime'), duration = ?, is_completed = 1 WHERE id = ?"
    ).run(durationSeconds, id)
    return getDb().prepare('SELECT * FROM pomodoro_records WHERE id = ?').get(id) as PomodoroRecord
  },

  discard(id: number): void {
    getDb().prepare('DELETE FROM pomodoro_records WHERE id = ?').run(id)
  },

  getTodayCount(): number {
    const row = getDb().prepare(
      "SELECT COUNT(*) AS count FROM pomodoro_records WHERE type = 'focus' AND is_completed = 1 AND date(started_at) = date('now', 'localtime')"
    ).get() as { count: number }
    return row.count
  },

  getDailyStats(days: number): DailyStats[] {
    return getDb().prepare(
      `SELECT date(started_at) AS date, COUNT(*) AS count,
              COALESCE(SUM(CASE WHEN type = 'focus' THEN duration ELSE 0 END), 0) / 60 AS total_minutes
       FROM pomodoro_records
       WHERE is_completed = 1 AND type = 'focus'
         AND started_at >= datetime('now', '-' || ? || ' days', 'localtime')
       GROUP BY date(started_at)
       ORDER BY date ASC`
    ).all(days) as DailyStats[]
  },

  getWeeklyStats(): DailyStats[] {
    return this.getDailyStats(7)
  },

  getTotalCount(): number {
    const row = getDb().prepare(
      "SELECT COUNT(*) AS count FROM pomodoro_records WHERE type = 'focus' AND is_completed = 1"
    ).get() as { count: number }
    return row.count
  },

  getTodayFocusSeconds(): number {
    const row = getDb().prepare(
      "SELECT COALESCE(SUM(duration), 0) AS total FROM pomodoro_records WHERE type = 'focus' AND is_completed = 1 AND date(started_at) = date('now', 'localtime')"
    ).get() as { total: number }
    return row.total
  },

  getTaskPomodoroCounts(): { task_id: number; title: string; count: number }[] {
    return getDb().prepare(
      `SELECT pr.task_id, t.title, COUNT(*) AS count
       FROM pomodoro_records pr
       JOIN tasks t ON t.id = pr.task_id
       WHERE pr.type = 'focus' AND pr.is_completed = 1
       GROUP BY pr.task_id
       ORDER BY count DESC`
    ).all() as { task_id: number; title: string; count: number }[]
  },
}
```

- [ ] **步骤 3：SettingsRepo**

`src/db/repositories/settings-repo.ts`:
```typescript
import { getDb } from '../connection'

export interface Settings {
  focus_duration: number
  short_break: number
  long_break: number
  long_break_interval: number
  white_noise: string
  white_noise_volume: number
  auto_start_break: boolean
  startup_minimize: boolean
}

export const SettingsRepo = {
  getAll(): Settings {
    const rows = getDb().prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[]
    const map: Record<string, string> = {}
    for (const r of rows) {
      map[r.key] = r.value
    }
    return {
      focus_duration: parseInt(map.focus_duration) || 25,
      short_break: parseInt(map.short_break) || 5,
      long_break: parseInt(map.long_break) || 15,
      long_break_interval: parseInt(map.long_break_interval) || 4,
      white_noise: JSON.parse(map.white_noise || '"off"'),
      white_noise_volume: parseInt(map.white_noise_volume) || 50,
      auto_start_break: map.auto_start_break === 'true',
      startup_minimize: map.startup_minimize === 'true',
    }
  },

  set(key: string, value: string): void {
    getDb().prepare(
      "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now', 'localtime')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
    ).run(key, value)
  },
}
```

- [ ] **步骤 4：编译验证并提交**

```bash
cd /c/Users/Administrator/pomodoro-app && npx tsc -p tsconfig.main.json --noEmit && git add -A && git commit -m "feat: 数据库 Repository 层"
```

---

### 任务 4：Preload 脚本

**文件：**
- 创建：`src/preload/preload.ts`

- [ ] **步骤 1：创建 preload.ts**

```typescript
import { contextBridge, ipcRenderer } from 'electron'

const api = {
  task: {
    list: () => ipcRenderer.invoke('task:list'),
    create: (title: string) => ipcRenderer.invoke('task:create', title),
    update: (id: number, data: Record<string, unknown>) =>
      ipcRenderer.invoke('task:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('task:delete', id),
  },
  pomodoro: {
    start: (taskId: number | null) => ipcRenderer.invoke('pomodoro:start', taskId),
    complete: (id: number, duration: number) =>
      ipcRenderer.invoke('pomodoro:complete', id, duration),
    discard: (id: number) => ipcRenderer.invoke('pomodoro:discard', id),
  },
  stats: {
    todayCount: () => ipcRenderer.invoke('stats:todayCount'),
    weekly: () => ipcRenderer.invoke('stats:weekly'),
    totalCount: () => ipcRenderer.invoke('stats:totalCount'),
    todayFocusSeconds: () => ipcRenderer.invoke('stats:todayFocusSeconds'),
    taskCounts: () => ipcRenderer.invoke('stats:taskCounts'),
  },
  settings: {
    getAll: () => ipcRenderer.invoke('settings:getAll'),
    set: (key: string, value: string) => ipcRenderer.invoke('settings:set', key, value),
  },
  onTimerUpdate: (callback: (data: { status: string; remaining: number; taskTitle: string }) => void) => {
    ipcRenderer.on('timer:update', (_event, data) => callback(data))
  },
  onPhaseComplete: (callback: (data: { from: string; to: string }) => void) => {
    ipcRenderer.on('phase:complete', (_event, data) => callback(data))
  },
}

contextBridge.exposeInMainWorld('pomodoro', api)
```

- [ ] **步骤 2：编译验证并提交**

```bash
cd /c/Users/Administrator/pomodoro-app && npx tsc -p tsconfig.main.json --noEmit && git add -A && git commit -m "feat: preload 脚本"
```

---

### 任务 5：主进程入口 — 窗口创建

**文件：**
- 创建：`src/main/main.ts`

- [ ] **步骤 1：创建 main.ts**

```typescript
import { app, BrowserWindow } from 'electron'
import path from 'path'
import { runMigrations } from '../db/migrations'
import { closeDb } from '../db/connection'
import { registerIpcHandlers } from './ipc-handlers'

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 720,
    height: 520,
    minWidth: 600,
    minHeight: 420,
    frame: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('close', (e) => {
    // 由托盘模块接管 close 行为
  })
}

app.whenReady().then(() => {
  runMigrations()
  registerIpcHandlers()
  createWindow()
})

app.on('window-all-closed', () => {
  // Windows 上不退出，托盘接管
})

app.on('before-quit', () => {
  closeDb()
})

export { mainWindow }
```

- [ ] **步骤 2：编译验证并提交**

```bash
cd /c/Users/Administrator/pomodoro-app && npx tsc -p tsconfig.main.json --noEmit && git add -A && git commit -m "feat: 主进程窗口创建"
```

---

### 任务 6：IPC 处理器

**文件：**
- 创建：`src/main/ipc-handlers.ts`

- [ ] **步骤 1：创建 ipc-handlers.ts**

```typescript
import { ipcMain } from 'electron'
import { TaskRepo } from '../db/repositories/task-repo'
import { PomodoroRepo } from '../db/repositories/pomodoro-repo'
import { SettingsRepo } from '../db/repositories/settings-repo'

export function registerIpcHandlers(): void {
  // 任务
  ipcMain.handle('task:list', () => TaskRepo.list())
  ipcMain.handle('task:create', (_e, title: string) => TaskRepo.create(title))
  ipcMain.handle('task:update', (_e, id: number, data: Record<string, unknown>) =>
    TaskRepo.update(id, data)
  )
  ipcMain.handle('task:delete', (_e, id: number) => TaskRepo.delete(id))

  // 番茄记录
  ipcMain.handle('pomodoro:start', (_e, taskId: number | null) =>
    PomodoroRepo.create(taskId, 'focus')
  )
  ipcMain.handle('pomodoro:complete', (_e, id: number, duration: number) => {
    const record = PomodoroRepo.complete(id, duration)
    if (record.task_id) {
      TaskRepo.incrementCompleted(record.task_id)
    }
    return record
  })
  ipcMain.handle('pomodoro:discard', (_e, id: number) => PomodoroRepo.discard(id))

  // 统计
  ipcMain.handle('stats:todayCount', () => PomodoroRepo.getTodayCount())
  ipcMain.handle('stats:weekly', () => PomodoroRepo.getWeeklyStats())
  ipcMain.handle('stats:totalCount', () => PomodoroRepo.getTotalCount())
  ipcMain.handle('stats:todayFocusSeconds', () => PomodoroRepo.getTodayFocusSeconds())
  ipcMain.handle('stats:taskCounts', () => PomodoroRepo.getTaskPomodoroCounts())

  // 设置
  ipcMain.handle('settings:getAll', () => SettingsRepo.getAll())
  ipcMain.handle('settings:set', (_e, key: string, value: string) =>
    SettingsRepo.set(key, value)
  )
}
```

- [ ] **步骤 2：编译验证并提交**

```bash
cd /c/Users/Administrator/pomodoro-app && npx tsc -p tsconfig.main.json --noEmit && git add -A && git commit -m "feat: IPC 处理器"
```

---

### 任务 7：渲染进程入口

**文件：**
- 创建：`src/renderer/index.html`、`src/renderer/index.tsx`、`src/renderer/App.tsx`、`src/renderer/types.d.ts`

- [ ] **步骤 1：类型声明**

`src/renderer/types.d.ts`:
```typescript
interface Task {
  id: number
  title: string
  estimated: number
  completed: number
  is_done: number
  sort_order: number
}

interface DailyStats {
  date: string
  count: number
  total_minutes: number
}

interface Settings {
  focus_duration: number
  short_break: number
  long_break: number
  long_break_interval: number
  white_noise: string
  white_noise_volume: number
  auto_start_break: boolean
  startup_minimize: boolean
}

interface PomodoroAPI {
  task: {
    list: () => Promise<Task[]>
    create: (title: string) => Promise<Task>
    update: (id: number, data: Partial<Task>) => Promise<Task>
    delete: (id: number) => Promise<void>
  }
  pomodoro: {
    start: (taskId: number | null) => Promise<{ id: number }>
    complete: (id: number, duration: number) => Promise<void>
    discard: (id: number) => Promise<void>
  }
  stats: {
    todayCount: () => Promise<number>
    weekly: () => Promise<DailyStats[]>
    totalCount: () => Promise<number>
    todayFocusSeconds: () => Promise<number>
    taskCounts: () => Promise<{ task_id: number; title: string; count: number }[]>
  }
  settings: {
    getAll: () => Promise<Settings>
    set: (key: string, value: string) => Promise<void>
  }
}

declare global {
  interface Window {
    pomodoro: PomodoroAPI
  }
}

export {}
```

- [ ] **步骤 2：index.html**

`src/renderer/index.html`:
```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>番茄钟</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="./index.tsx"></script>
</body>
</html>
```

- [ ] **步骤 3：index.tsx**

`src/renderer/index.tsx`:
```tsx
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/global.css'

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
```

- [ ] **步骤 4：App.tsx 骨架**

`src/renderer/App.tsx`:
```tsx
import React, { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import TaskPanel from './components/TaskPanel'
import TimerPage from './pages/TimerPage'
import TaskPage from './pages/TaskPage'
import StatsPage from './pages/StatsPage'
import SettingsPage from './pages/SettingsPage'

type Page = 'timer' | 'tasks' | 'stats' | 'settings'

const App: React.FC = () => {
  const [page, setPage] = useState<Page>('timer')
  const [taskPanelVisible, setTaskPanelVisible] = useState(true)

  const renderPage = () => {
    switch (page) {
      case 'timer': return <TimerPage />
      case 'tasks': return <TaskPage />
      case 'stats': return <StatsPage />
      case 'settings': return <SettingsPage />
    }
  }

  return (
    <div className="app">
      <Sidebar active={page} onNavigate={setPage} />
      <main className="main-panel">
        {renderPage()}
      </main>
      {taskPanelVisible && <TaskPanel onToggle={() => setTaskPanelVisible(false)} />}
      {!taskPanelVisible && (
        <button className="task-panel-toggle" onClick={() => setTaskPanelVisible(true)}>
          ◀
        </button>
      )}
    </div>
  )
}

export default App
```

- [ ] **步骤 5：编译并验证 Vite 启动**

```bash
cd /c/Users/Administrator/pomodoro-app && npx vite --config vite.config.ts
```

确认 Vite 正常启动。然后提交。

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: 渲染进程入口与 App 骨架"
```

---

### 任务 8：全局样式

**文件：**
- 创建：`src/renderer/styles/global.css`

- [ ] **步骤 1：创建 global.css**

```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

:root {
  --color-bg: #fafafa;
  --color-surface: #ffffff;
  --color-primary: #333333;
  --color-primary-hover: #555555;
  --color-accent: #ff6b6b;
  --color-text: #333333;
  --color-text-secondary: #888888;
  --color-border: #e8e8e8;
  --color-sidebar: #f5f5f5;
  --sidebar-width: 56px;
  --task-panel-width: 200px;
  --font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC',
    'Microsoft YaHei', sans-serif;
}

body {
  font-family: var(--font-family);
  background: var(--color-bg);
  color: var(--color-text);
  overflow: hidden;
  user-select: none;
}

.app {
  display: flex;
  height: 100vh;
  width: 100vw;
}

.main-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  min-width: 0;
}

button {
  font-family: var(--font-family);
  cursor: pointer;
  border: none;
  background: none;
  font-size: 14px;
  color: var(--color-text);
  transition: opacity 0.15s;
}

button:hover {
  opacity: 0.8;
}

button:active {
  opacity: 0.6;
}

input {
  font-family: var(--font-family);
  font-size: 14px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  padding: 8px 12px;
  outline: none;
  transition: border-color 0.15s;
}

input:focus {
  border-color: var(--color-primary);
}

.btn-primary {
  background: var(--color-primary);
  color: #fff;
  padding: 10px 24px;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 500;
}

.btn-primary:hover {
  background: var(--color-primary-hover);
  opacity: 1;
}

.btn-ghost {
  padding: 8px 16px;
  border-radius: 6px;
  background: #f0f0f0;
  color: var(--color-text-secondary);
}

.btn-ghost:hover {
  background: #e5e5e5;
  opacity: 1;
}

.btn-icon {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  font-size: 16px;
}

.task-panel-toggle {
  position: absolute;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 20px;
  height: 48px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-right: none;
  border-radius: 6px 0 0 6px;
  font-size: 10px;
  color: var(--color-text-secondary);
}
```

- [ ] **步骤 2：提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: 全局样式"
```

---

### 任务 9：计时器状态机 (zustand store)

**文件：**
- 创建：`src/renderer/stores/timer-store.ts`

- [ ] **步骤 1：创建 timer-store.ts**

```typescript
import { create } from 'zustand'

export type TimerStatus = 'idle' | 'focus' | 'short_break' | 'long_break' | 'paused'

interface TimerState {
  status: TimerStatus
  remainingSeconds: number
  totalSeconds: number
  focusCount: number
  activeTaskId: number | null
  activeRecordId: number | null
  prePauseStatus: TimerStatus | null   // 暂停前状态，用于恢复

  start: (taskId: number | null, focusDuration: number) => void
  pause: () => void
  resume: () => void
  reset: () => void
  tick: () => boolean   // 返回 true 表示阶段结束
  setPhase: (status: TimerStatus, durationMinutes: number) => void
}

export const useTimerStore = create<TimerState>((set, get) => ({
  status: 'idle',
  remainingSeconds: 0,
  totalSeconds: 0,
  focusCount: 0,
  activeTaskId: null,
  activeRecordId: null,
  prePauseStatus: null,

  start: (taskId, focusDuration) => {
    const seconds = focusDuration * 60
    set({
      status: 'focus',
      remainingSeconds: seconds,
      totalSeconds: seconds,
      activeTaskId: taskId,
      activeRecordId: null,
    })
  },

  pause: () => {
    const { status } = get()
    if (status === 'idle' || status === 'paused') return
    set({ prePauseStatus: status, status: 'paused' })
  },

  resume: () => {
    const { status, prePauseStatus } = get()
    if (status !== 'paused' || !prePauseStatus) return
    set({ status: prePauseStatus, prePauseStatus: null })
  },

  reset: () => {
    set({
      status: 'idle',
      remainingSeconds: 0,
      totalSeconds: 0,
      activeTaskId: null,
      activeRecordId: null,
      prePauseStatus: null,
    })
  },

  tick: () => {
    const { remainingSeconds, status } = get()
    if (status === 'idle' || status === 'paused') return false
    if (remainingSeconds <= 1) {
      return true // 阶段结束
    }
    set({ remainingSeconds: remainingSeconds - 1 })
    return false
  },

  setPhase: (status, durationMinutes) => {
    const seconds = durationMinutes * 60
    set({
      status,
      remainingSeconds: seconds,
      totalSeconds: seconds,
    })
  },
}))
```

- [ ] **步骤 2：编译验证**

由于渲染进程用 Vite 编译，需要确保 Vite 能处理。先验证 zustand 已安装。

```bash
cd /c/Users/Administrator/pomodoro-app && ls node_modules/zustand
```

- [ ] **步骤 3：提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: 计时器状态机"
```

---

### 任务 10：任务 Store 与设置 Store

**文件：**
- 创建：`src/renderer/stores/task-store.ts`、`src/renderer/stores/settings-store.ts`

- [ ] **步骤 1：task-store.ts**

```typescript
import { create } from 'zustand'

interface TaskState {
  tasks: Task[]
  loaded: boolean
  load: () => Promise<void>
  add: (title: string) => Promise<void>
  update: (id: number, data: Partial<Task>) => Promise<void>
  remove: (id: number) => Promise<void>
  moveUp: (id: number) => Promise<void>
  moveDown: (id: number) => Promise<void>
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  loaded: false,

  load: async () => {
    const tasks = await window.pomodoro.task.list()
    set({ tasks, loaded: true })
  },

  add: async (title) => {
    const task = await window.pomodoro.task.create(title)
    set({ tasks: [...get().tasks, task] })
  },

  update: async (id, data) => {
    const updated = await window.pomodoro.task.update(id, data)
    set({ tasks: get().tasks.map((t) => (t.id === id ? updated : t)) })
  },

  remove: async (id) => {
    await window.pomodoro.task.delete(id)
    set({ tasks: get().tasks.filter((t) => t.id !== id) })
  },

  moveUp: async (id) => {
    const tasks = get().tasks
    const idx = tasks.findIndex((t) => t.id === id)
    if (idx <= 0) return
    const a = tasks[idx]
    const b = tasks[idx - 1]
    const [ua, ub] = await Promise.all([
      window.pomodoro.task.update(a.id, { sort_order: b.sort_order }),
      window.pomodoro.task.update(b.id, { sort_order: a.sort_order }),
    ])
    const newTasks = [...tasks]
    newTasks[idx - 1] = ua
    newTasks[idx] = ub
    set({ tasks: newTasks })
  },

  moveDown: async (id) => {
    const tasks = get().tasks
    const idx = tasks.findIndex((t) => t.id === id)
    if (idx < 0 || idx >= tasks.length - 1) return
    const a = tasks[idx]
    const b = tasks[idx + 1]
    const [ua, ub] = await Promise.all([
      window.pomodoro.task.update(a.id, { sort_order: b.sort_order }),
      window.pomodoro.task.update(b.id, { sort_order: a.sort_order }),
    ])
    const newTasks = [...tasks]
    newTasks[idx + 1] = ua
    newTasks[idx] = ub
    set({ tasks: newTasks })
  },
}))
```

- [ ] **步骤 2：settings-store.ts**

```typescript
import { create } from 'zustand'

interface SettingsState {
  settings: Settings | null
  loaded: boolean
  load: () => Promise<void>
  update: (key: string, value: string) => Promise<void>
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: null,
  loaded: false,

  load: async () => {
    const settings = await window.pomodoro.settings.getAll()
    set({ settings, loaded: true })
  },

  update: async (key, value) => {
    await window.pomodoro.settings.set(key, value)
    const current = get().settings
    if (!current) return
    const updated = { ...current }
    switch (key) {
      case 'focus_duration':
      case 'short_break':
      case 'long_break':
      case 'long_break_interval':
      case 'white_noise_volume':
        (updated as Record<string, unknown>)[key] = parseInt(value)
        break
      case 'auto_start_break':
      case 'startup_minimize':
        (updated as Record<string, unknown>)[key] = value === 'true'
        break
      default:
        (updated as Record<string, unknown>)[key] = value
    }
    set({ settings: updated })
  },
}))
```

- [ ] **步骤 3：提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: 任务 Store 与设置 Store"
```

---

### 任务 11：useTimer Hook

**文件：**
- 创建：`src/renderer/hooks/useTimer.ts`

- [ ] **步骤 1：创建 useTimer.ts**

```typescript
import { useEffect, useRef, useCallback } from 'react'
import { useTimerStore } from '../stores/timer-store'
import { useSettingsStore } from '../stores/settings-store'

export function useTimer() {
  const store = useTimerStore()
  const settings = useSettingsStore((s) => s.settings)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const startTimer = useCallback(() => {
    clearTimer()
    intervalRef.current = setInterval(() => {
      const phaseEnded = useTimerStore.getState().tick()
      if (phaseEnded) {
        clearTimer()
        handlePhaseComplete()
      }
    }, 1000)
  }, [clearTimer])

  const handlePhaseComplete = useCallback(() => {
    const state = useTimerStore.getState()
    const s = useSettingsStore.getState().settings
    if (!s) return

    if (state.status === 'focus') {
      const newCount = state.focusCount + 1
      useTimerStore.setState({ focusCount: newCount })
      if (newCount % s.long_break_interval === 0) {
        useTimerStore.getState().setPhase('long_break', s.long_break)
      } else {
        useTimerStore.getState().setPhase('short_break', s.short_break)
      }
    } else if (state.status === 'short_break' || state.status === 'long_break') {
      useTimerStore.getState().setPhase('idle', 0)
      if (s.auto_start_break) {
        useTimerStore.getState().start(state.activeTaskId, s.focus_duration)
      }
    }

    // 重新启动定时器（如果不在 idle 状态）
    const newState = useTimerStore.getState()
    if (newState.status !== 'idle' && newState.status !== 'paused') {
      startTimer()
    }
  }, [startTimer])

  const handleStart = useCallback(async (taskId: number | null) => {
    if (!settings) return
    // 通知主进程创建番茄记录
    const record = await window.pomodoro.pomodoro.start(taskId)
    store.start(taskId, settings.focus_duration)
    useTimerStore.setState({ activeRecordId: record.id })
    startTimer()
  }, [settings, store, startTimer])

  const handlePause = useCallback(() => {
    store.pause()
    clearTimer()
  }, [store, clearTimer])

  const handleResume = useCallback(() => {
    store.resume()
    startTimer()
  }, [store, startTimer])

  const handleReset = useCallback(async () => {
    clearTimer()
    const recordId = useTimerStore.getState().activeRecordId
    store.reset()
    if (recordId) {
      await window.pomodoro.pomodoro.discard(recordId)
    }
  }, [store, clearTimer])

  // 清理
  useEffect(() => {
    return () => clearTimer()
  }, [clearTimer])

  return {
    status: store.status,
    remainingSeconds: store.remainingSeconds,
    totalSeconds: store.totalSeconds,
    focusCount: store.focusCount,
    activeTaskId: store.activeTaskId,
    handleStart,
    handlePause,
    handleResume,
    handleReset,
  }
}
```

- [ ] **步骤 2：提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: useTimer hook"
```

---

### 任务 12：useAudio Hook

**文件：**
- 创建：`src/renderer/hooks/useAudio.ts`

- [ ] **步骤 1：创建 useAudio.ts**

```typescript
import { useRef, useCallback, useEffect } from 'react'

type NoiseType = 'off' | 'rain' | 'ocean' | 'cafe' | 'white'

export function useAudio() {
  const ctxRef = useRef<AudioContext | null>(null)
  const noiseRef = useRef<{
    nodes: AudioNode[]
    gain: GainNode | null
  }>({ nodes: [], gain: null })

  const getCtx = useCallback(() => {
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext()
    }
    return ctxRef.current
  }, [])

  const stopNoise = useCallback(() => {
    noiseRef.current.nodes.forEach((n) => {
      try { n.disconnect() } catch (_) { /* ignore */ }
    })
    noiseRef.current.nodes = []
    noiseRef.current.gain = null
  }, [])

  const playNoise = useCallback((type: NoiseType, volume: number) => {
    stopNoise()
    if (type === 'off') return

    const ctx = getCtx()
    const gain = ctx.createGain()
    gain.gain.value = volume / 100 * 0.3
    gain.connect(ctx.destination)
    noiseRef.current.gain = gain

    const sampleRate = ctx.sampleRate
    const duration = 4 // 4 秒缓冲区无缝循环
    const length = sampleRate * duration
    const buffer = ctx.createBuffer(1, length, sampleRate)
    const data = buffer.getChannelData(0)

    switch (type) {
      case 'white':
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1
        }
        break
      case 'rain':
        // 模拟雨声：较暗的白噪音 + 随机脉冲
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.6
          if (Math.random() < 0.003) {
            data[i] += (Math.random() * 2 - 1) * 0.5
          }
        }
        break
      case 'ocean':
        // 模拟海浪：低频调制的白噪音
        for (let i = 0; i < length; i++) {
          const t = i / sampleRate
          const envelope = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.1 * t)
          data[i] = (Math.random() * 2 - 1) * envelope * 0.7
        }
        break
      case 'cafe':
        // 模拟咖啡厅：低频嗡嗡 + 稀疏随机声
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.15
          if (Math.random() < 0.001) {
            data[i] += (Math.random() * 2 - 1) * 0.4
          }
        }
        break
    }

    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.connect(gain)
    source.start()
    noiseRef.current.nodes.push(source, gain)
  }, [stopNoise, getCtx])

  const playChime = useCallback(() => {
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.4)
  }, [getCtx])

  const setVolume = useCallback((volume: number) => {
    if (noiseRef.current.gain) {
      noiseRef.current.gain.gain.value = volume / 100 * 0.3
    }
  }, [])

  useEffect(() => {
    return () => stopNoise()
  }, [stopNoise])

  return { playNoise, stopNoise, playChime, setVolume }
}
```

- [ ] **步骤 2：提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: useAudio hook（Web Audio API 合成）"
```

---

### 任务 13：Sidebar 组件

**文件：**
- 创建：`src/renderer/components/Sidebar.tsx`、`src/renderer/components/Sidebar.module.css`

- [ ] **步骤 1：Sidebar.module.css**

```css
.sidebar {
  width: var(--sidebar-width);
  min-width: var(--sidebar-width);
  background: var(--color-sidebar);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 16px;
  border-right: 1px solid var(--color-border);
}

.navItem {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  margin-bottom: 4px;
  font-size: 18px;
  transition: background 0.15s;
}

.navItem:hover {
  background: #e8e8e8;
  opacity: 1;
}

.navItem.active {
  background: #e0e0e0;
}

.navLabel {
  font-size: 10px;
  color: var(--color-text-secondary);
  margin-top: 2px;
}
```

- [ ] **步骤 2：Sidebar.tsx**

```tsx
import React from 'react'
import styles from './Sidebar.module.css'

type Page = 'timer' | 'tasks' | 'stats' | 'settings'

const items: { id: Page; icon: string; label: string }[] = [
  { id: 'timer', icon: '⏱', label: '计时' },
  { id: 'tasks', icon: '📋', label: '任务' },
  { id: 'stats', icon: '📊', label: '统计' },
  { id: 'settings', icon: '⚙', label: '设置' },
]

interface Props {
  active: Page
  onNavigate: (page: Page) => void
}

const Sidebar: React.FC<Props> = ({ active, onNavigate }) => {
  return (
    <nav className={styles.sidebar}>
      {items.map((item) => (
        <button
          key={item.id}
          className={`${styles.navItem} ${active === item.id ? styles.active : ''}`}
          onClick={() => onNavigate(item.id)}
          title={item.label}
        >
          <div style={{ textAlign: 'center' }}>
            <div>{item.icon}</div>
            <div className={styles.navLabel}>{item.label}</div>
          </div>
        </button>
      ))}
    </nav>
  )
}

export default Sidebar
```

- [ ] **步骤 3：提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: Sidebar 导航组件"
```

---

### 任务 14：TimerDisplay 组件

**文件：**
- 创建：`src/renderer/components/TimerDisplay.tsx`、`src/renderer/components/TimerDisplay.module.css`

- [ ] **步骤 1：TimerDisplay.module.css**

```css
.container {
  text-align: center;
}

.time {
  font-size: 72px;
  font-weight: 200;
  letter-spacing: 6px;
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}

.phaseLabel {
  font-size: 14px;
  color: var(--color-text-secondary);
  margin-top: 4px;
}

.progress {
  width: 240px;
  height: 3px;
  background: #eee;
  border-radius: 2px;
  margin: 12px auto 0;
  overflow: hidden;
}

.progressBar {
  height: 100%;
  background: var(--color-primary);
  border-radius: 2px;
  transition: width 1s linear;
}

.progressBar.break {
  background: #4ecdc4;
}
```

- [ ] **步骤 2：TimerDisplay.tsx**

```tsx
import React from 'react'
import { TimerStatus } from '../stores/timer-store'
import styles from './TimerDisplay.module.css'

interface Props {
  remainingSeconds: number
  totalSeconds: number
  status: TimerStatus
}

const phaseLabels: Record<TimerStatus, string> = {
  idle: '准备就绪',
  focus: '专注中',
  short_break: '短休',
  long_break: '长休',
  paused: '已暂停',
}

const TimerDisplay: React.FC<Props> = ({ remainingSeconds, totalSeconds, status }) => {
  const minutes = Math.floor(remainingSeconds / 60)
  const seconds = remainingSeconds % 60
  const display = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  const progress = totalSeconds > 0 ? (remainingSeconds / totalSeconds) * 100 : 0
  const isBreak = status === 'short_break' || status === 'long_break'

  return (
    <div className={styles.container}>
      <div className={styles.time}>{display}</div>
      <div className={styles.phaseLabel}>{phaseLabels[status]}</div>
      <div className={styles.progress}>
        <div
          className={`${styles.progressBar} ${isBreak ? styles.break : ''}`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}

export default TimerDisplay
```

- [ ] **步骤 3：提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: TimerDisplay 倒计时组件"
```

---

### 任务 15：TaskPanel 右侧面板

**文件：**
- 创建：`src/renderer/components/TaskPanel.tsx`、`src/renderer/components/TaskPanel.module.css`

- [ ] **步骤 1：TaskPanel.module.css**

```css
.panel {
  width: var(--task-panel-width);
  min-width: var(--task-panel-width);
  border-left: 1px solid var(--color-border);
  background: var(--color-surface);
  display: flex;
  flex-direction: column;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border-bottom: 1px solid var(--color-border);
  font-size: 13px;
  font-weight: 600;
}

.collapseBtn {
  font-size: 12px;
  color: var(--color-text-secondary);
  padding: 2px 6px;
}

.list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  border-radius: 6px;
  margin-bottom: 2px;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.1s;
}

.item:hover {
  background: #f5f5f5;
}

.item.active {
  background: #f0f7ff;
}

.item.done {
  opacity: 0.5;
  text-decoration: line-through;
}

.itemTitle {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pomodoroCount {
  font-size: 11px;
  color: var(--color-text-secondary);
  margin-left: 8px;
  white-space: nowrap;
}

.empty {
  padding: 24px 12px;
  text-align: center;
  font-size: 12px;
  color: var(--color-text-secondary);
}
```

- [ ] **步骤 2：TaskPanel.tsx**

```tsx
import React, { useEffect } from 'react'
import { useTaskStore } from '../stores/task-store'
import { useTimerStore } from '../stores/timer-store'
import styles from './TaskPanel.module.css'

interface Props {
  onToggle: () => void
}

const TaskPanel: React.FC<Props> = ({ onToggle }) => {
  const { tasks, loaded, load } = useTaskStore()
  const activeTaskId = useTimerStore((s) => s.activeTaskId)

  useEffect(() => {
    if (!loaded) load()
  }, [loaded, load])

  return (
    <aside className={styles.panel}>
      <div className={styles.header}>
        <span>今日任务</span>
        <button className={styles.collapseBtn} onClick={onToggle}>▶</button>
      </div>
      <div className={styles.list}>
        {tasks.length === 0 && (
          <div className={styles.empty}>暂无任务</div>
        )}
        {tasks.map((task) => (
          <div
            key={task.id}
            className={`${styles.item} ${activeTaskId === task.id ? styles.active : ''} ${task.is_done ? styles.done : ''}`}
          >
            <span className={styles.itemTitle}>{task.title}</span>
            <span className={styles.pomodoroCount}>
              🍅 {task.completed}{task.estimated > 0 ? `/${task.estimated}` : ''}
            </span>
          </div>
        ))}
      </div>
    </aside>
  )
}

export default TaskPanel
```

- [ ] **步骤 3：提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: TaskPanel 右侧任务面板"
```

---

### 任务 16：TimerPage 计时页

**文件：**
- 创建：`src/renderer/pages/TimerPage.tsx`、`src/renderer/pages/TimerPage.module.css`

- [ ] **步骤 1：TimerPage.module.css**

```css
.page {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.taskInfo {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.controls {
  display: flex;
  gap: 12px;
}

.statsRow {
  display: flex;
  gap: 24px;
  font-size: 12px;
  color: var(--color-text-secondary);
}

.statItem {
  display: flex;
  align-items: center;
  gap: 4px;
}
```

- [ ] **步骤 2：TimerPage.tsx**

```tsx
import React, { useEffect, useState } from 'react'
import TimerDisplay from '../components/TimerDisplay'
import { useTimer } from '../hooks/useTimer'
import { useTaskStore } from '../stores/task-store'
import { useSettingsStore } from '../stores/settings-store'
import { useAudio } from '../hooks/useAudio'
import styles from './TimerPage.module.css'

const TimerPage: React.FC = () => {
  const {
    status, remainingSeconds, totalSeconds,
    focusCount, activeTaskId,
    handleStart, handlePause, handleResume, handleReset,
  } = useTimer()
  const tasks = useTaskStore((s) => s.tasks)
  const settings = useSettingsStore((s) => s.settings)
  const loadSettings = useSettingsStore((s) => s.load)
  const loaded = useSettingsStore((s) => s.loaded)
  const { playNoise, stopNoise, playChime, setVolume } = useAudio()
  const [todayCount, setTodayCount] = useState(0)

  useEffect(() => {
    if (!loaded) loadSettings()
  }, [loaded, loadSettings])

  useEffect(() => {
    window.pomodoro.stats.todayCount().then(setTodayCount)
  }, [status])

  // 白噪音控制
  useEffect(() => {
    if (!settings) return
    if (status === 'focus' && settings.white_noise !== 'off') {
      playNoise(settings.white_noise as 'rain' | 'ocean' | 'cafe' | 'white', settings.white_noise_volume)
    } else {
      stopNoise()
    }
  }, [status, settings?.white_noise, settings?.white_noise_volume])

  // 阶段切换提示音
  const prevStatus = React.useRef(status)
  useEffect(() => {
    if (prevStatus.current !== status) {
      if (status === 'short_break' || status === 'long_break') {
        playChime()
      } else if (prevStatus.current === 'short_break' || prevStatus.current === 'long_break') {
        if (status === 'idle') playChime()
      }
      prevStatus.current = status
    }
  }, [status, playChime])

  const activeTask = activeTaskId ? tasks.find((t) => t.id === activeTaskId) : null

  return (
    <div className={styles.page}>
      <TimerDisplay
        remainingSeconds={remainingSeconds}
        totalSeconds={totalSeconds}
        status={status}
      />

      {activeTask && (
        <div className={styles.taskInfo}>
          当前任务：{activeTask.title} · 第 {focusCount + 1} 个番茄
        </div>
      )}

      <div className={styles.controls}>
        {status === 'idle' && (
          <button className="btn-primary" onClick={() => handleStart(activeTaskId)}>
            ▶ 开始专注
          </button>
        )}
        {(status === 'focus' || status === 'short_break' || status === 'long_break') && (
          <button className="btn-ghost" onClick={handlePause}>
            ⏸ 暂停
          </button>
        )}
        {status === 'paused' && (
          <button className="btn-primary" onClick={handleResume}>
            ▶ 继续
          </button>
        )}
        {status !== 'idle' && (
          <button className="btn-ghost" onClick={handleReset}>
            ↺ 重置
          </button>
        )}
      </div>

      <div className={styles.statsRow}>
        <span className={styles.statItem}>🍅 今日 {todayCount} 个</span>
        <span className={styles.statItem}>
          {settings && `⏱ ${settings.focus_duration} + ${settings.short_break} 分钟`}
        </span>
      </div>
    </div>
  )
}

export default TimerPage
```

- [ ] **步骤 3：提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: TimerPage 计时页"
```

---

### 任务 17：TaskPage 任务管理页

**文件：**
- 创建：`src/renderer/pages/TaskPage.tsx`、`src/renderer/pages/TaskPage.module.css`

- [ ] **步骤 1：TaskPage.module.css**

```css
.page {
  width: 100%;
  max-width: 480px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.title {
  font-size: 16px;
  font-weight: 600;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 360px;
  overflow-y: auto;
}

.item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 8px;
}

.item.done {
  opacity: 0.5;
}

.itemTitle {
  flex: 1;
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.itemTitle.done {
  text-decoration: line-through;
}

.estimated {
  font-size: 12px;
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  gap: 4px;
}

.estInput {
  width: 36px;
  padding: 2px 4px;
  font-size: 12px;
  text-align: center;
}

.moveBtns {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.moveBtn {
  font-size: 8px;
  color: var(--color-text-secondary);
  padding: 1px;
}

.addForm {
  display: flex;
  gap: 8px;
}

.addInput {
  flex: 1;
}
```

- [ ] **步骤 2：TaskPage.tsx**

```tsx
import React, { useEffect, useState, useRef } from 'react'
import { useTaskStore } from '../stores/task-store'
import { useTimerStore } from '../stores/timer-store'
import styles from './TaskPage.module.css'

const TaskPage: React.FC = () => {
  const { tasks, loaded, load, add, update, remove, moveUp, moveDown } = useTaskStore()
  const activeTaskId = useTimerStore((s) => s.activeTaskId)
  const setActiveTask = useTimerStore((s) => s.start)
  const [newTitle, setNewTitle] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { if (!loaded) load() }, [loaded, load])

  const handleAdd = async () => {
    if (!newTitle.trim()) return
    await add(newTitle.trim())
    setNewTitle('')
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleAdd()
  }

  return (
    <div className={styles.page}>
      <div className={styles.title}>📋 任务列表</div>

      <div className={styles.addForm}>
        <input
          ref={inputRef}
          className={styles.addInput}
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入新任务..."
        />
        <button className="btn-primary" style={{ padding: '8px 16px', fontSize: 13 }} onClick={handleAdd}>
          添加
        </button>
      </div>

      <div className={styles.list}>
        {tasks.map((task) => (
          <div key={task.id} className={`${styles.item} ${task.is_done ? styles.done : ''}`}>
            <input
              type="checkbox"
              checked={!!task.is_done}
              onChange={() => update(task.id, { is_done: task.is_done ? 0 : 1 })}
            />
            <span
              className={`${styles.itemTitle} ${task.is_done ? styles.done : ''}`}
              onClick={() => setActiveTask(task.id, 25)}
              style={{ cursor: 'pointer' }}
            >
              {task.title}
            </span>
            <span className={styles.estimated}>
              🍅 {task.completed}/
              <input
                className={styles.estInput}
                type="number"
                min={0}
                value={task.estimated}
                onChange={(e) => update(task.id, { estimated: parseInt(e.target.value) || 0 })}
              />
            </span>
            <div className={styles.moveBtns}>
              <button className={styles.moveBtn} onClick={() => moveUp(task.id)}>▲</button>
              <button className={styles.moveBtn} onClick={() => moveDown(task.id)}>▼</button>
            </div>
            <button
              className="btn-icon"
              onClick={() => remove(task.id)}
              style={{ fontSize: 12, color: '#e33' }}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default TaskPage
```

- [ ] **步骤 3：提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: TaskPage 任务管理页"
```

---

### 任务 18：StatsPage 统计页

**文件：**
- 创建：`src/renderer/pages/StatsPage.tsx`、`src/renderer/pages/StatsPage.module.css`

- [ ] **步骤 1：StatsPage.module.css**

```css
.page {
  width: 100%;
  max-width: 480px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.title {
  font-size: 16px;
  font-weight: 600;
}

.cards {
  display: flex;
  gap: 12px;
}

.card {
  flex: 1;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 16px;
  text-align: center;
}

.cardValue {
  font-size: 28px;
  font-weight: 600;
}

.cardLabel {
  font-size: 11px;
  color: var(--color-text-secondary);
  margin-top: 4px;
}

.chart {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 16px;
}

.taskBreakdown {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 16px;
}

.taskRow {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
  font-size: 13px;
}

.taskBar {
  flex: 1;
  height: 6px;
  background: #eee;
  border-radius: 3px;
  margin: 0 12px;
  overflow: hidden;
}

.taskBarFill {
  height: 100%;
  background: var(--color-primary);
  border-radius: 3px;
}
```

- [ ] **步骤 2：StatsPage.tsx**

```tsx
import React, { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts'
import styles from './StatsPage.module.css'

const StatsPage: React.FC = () => {
  const [todayCount, setTodayCount] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [todayMinutes, setTodayMinutes] = useState(0)
  const [weekly, setWeekly] = useState<DailyStats[]>([])
  const [taskCounts, setTaskCounts] = useState<{ title: string; count: number }[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    Promise.all([
      window.pomodoro.stats.todayCount(),
      window.pomodoro.stats.totalCount(),
      window.pomodoro.stats.todayFocusSeconds(),
      window.pomodoro.stats.weekly(),
      window.pomodoro.stats.taskCounts(),
    ]).then(([today, total, seconds, weeklyData, tasks]) => {
      setTodayCount(today)
      setTotalCount(total)
      setTodayMinutes(Math.round(seconds / 60))
      setWeekly(weeklyData)
      setTaskCounts(tasks)
      setLoaded(true)
    })
  }, [])

  if (!loaded) return <div>加载中...</div>

  const maxCount = Math.max(...taskCounts.map((t) => t.count), 1)

  return (
    <div className={styles.page}>
      <div className={styles.title}>📊 统计</div>

      <div className={styles.cards}>
        <div className={styles.card}>
          <div className={styles.cardValue}>{todayCount}</div>
          <div className={styles.cardLabel}>今日番茄</div>
        </div>
        <div className={styles.card}>
          <div className={styles.cardValue}>{totalCount}</div>
          <div className={styles.cardLabel}>总计番茄</div>
        </div>
        <div className={styles.card}>
          <div className={styles.cardValue}>{todayMinutes}分</div>
          <div className={styles.cardLabel}>今日专注</div>
        </div>
      </div>

      <div className={styles.chart}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>近 7 天</div>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={weekly}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Bar dataKey="count" fill="#333" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {taskCounts.length > 0 && (
        <div className={styles.taskBreakdown}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>各任务番茄分布</div>
          {taskCounts.map((t) => (
            <div key={t.title} className={styles.taskRow}>
              <span style={{ fontSize: 12 }}>{t.title}</span>
              <div className={styles.taskBar}>
                <div
                  className={styles.taskBarFill}
                  style={{ width: `${(t.count / maxCount) * 100}%` }}
                />
              </div>
              <span style={{ fontSize: 12, color: '#888' }}>{t.count}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default StatsPage
```

- [ ] **步骤 3：提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: StatsPage 统计页"
```

---

### 任务 19：SettingsPage 设置页

**文件：**
- 创建：`src/renderer/pages/SettingsPage.tsx`、`src/renderer/pages/SettingsPage.module.css`

- [ ] **步骤 1：SettingsPage.module.css**

```css
.page {
  width: 100%;
  max-width: 420px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.title {
  font-size: 16px;
  font-weight: 600;
}

.section {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 16px;
}

.sectionTitle {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 10px;
}

.optionGroup {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.presetBtn {
  padding: 6px 14px;
  border-radius: 6px;
  font-size: 13px;
  background: #f5f5f5;
  border: 1px solid var(--color-border);
}

.presetBtn.active {
  background: var(--color-primary);
  color: #fff;
  border-color: var(--color-primary);
}

.customInput {
  width: 60px;
  padding: 6px 8px;
  font-size: 13px;
  text-align: center;
}

.toggleRow {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
  font-size: 13px;
}

.toggle {
  width: 40px;
  height: 22px;
  border-radius: 11px;
  background: #ddd;
  position: relative;
  cursor: pointer;
  transition: background 0.2s;
}

.toggle.on {
  background: var(--color-primary);
}

.toggle::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: white;
  transition: left 0.2s;
}

.toggle.on::after {
  left: 20px;
}

.volumeSlider {
  width: 100%;
  margin-top: 4px;
}
```

- [ ] **步骤 2：SettingsPage.tsx**

```tsx
import React, { useEffect } from 'react'
import { useSettingsStore } from '../stores/settings-store'
import styles from './SettingsPage.module.css'

const focusPresets = [15, 25, 45, 60]
const shortBreakPresets = [5, 10]
const longBreakPresets = [15, 30]
const noiseOptions: { value: string; label: string }[] = [
  { value: 'off', label: '关' },
  { value: 'rain', label: '雨声' },
  { value: 'ocean', label: '海浪' },
  { value: 'cafe', label: '咖啡厅' },
  { value: 'white', label: '白噪音' },
]

const SettingsPage: React.FC = () => {
  const { settings, loaded, load, update } = useSettingsStore()

  useEffect(() => { if (!loaded) load() }, [loaded, load])

  if (!settings) return <div>加载中...</div>

  return (
    <div className={styles.page}>
      <div className={styles.title}>⚙ 设置</div>

      {/* 专注时长 */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>专注时长（分钟）</div>
        <div className={styles.optionGroup}>
          {focusPresets.map((v) => (
            <button
              key={v}
              className={`${styles.presetBtn} ${settings.focus_duration === v ? styles.active : ''}`}
              onClick={() => update('focus_duration', String(v))}
            >
              {v}
            </button>
          ))}
          <input
            className={styles.customInput}
            type="number"
            min={1}
            max={180}
            value={settings.focus_duration}
            onChange={(e) => update('focus_duration', e.target.value)}
          />
        </div>
      </div>

      {/* 短休时长 */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>短休时长（分钟）</div>
        <div className={styles.optionGroup}>
          {shortBreakPresets.map((v) => (
            <button
              key={v}
              className={`${styles.presetBtn} ${settings.short_break === v ? styles.active : ''}`}
              onClick={() => update('short_break', String(v))}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* 长休时长 */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>长休时长（分钟）</div>
        <div className={styles.optionGroup}>
          {longBreakPresets.map((v) => (
            <button
              key={v}
              className={`${styles.presetBtn} ${settings.long_break === v ? styles.active : ''}`}
              onClick={() => update('long_break', String(v))}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* 白噪音 */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>白噪音</div>
        <div className={styles.optionGroup}>
          {noiseOptions.map((opt) => (
            <button
              key={opt.value}
              className={`${styles.presetBtn} ${settings.white_noise === opt.value ? styles.active : ''}`}
              onClick={() => update('white_noise', JSON.stringify(opt.value))}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {settings.white_noise !== 'off' && (
          <input
            className={styles.volumeSlider}
            type="range"
            min={0}
            max={100}
            value={settings.white_noise_volume}
            onChange={(e) => update('white_noise_volume', e.target.value)}
          />
        )}
      </div>

      {/* 开关设置 */}
      <div className={styles.section}>
        <div className={styles.toggleRow}>
          <span>休息后自动开始下一轮</span>
          <div
            className={`${styles.toggle} ${settings.auto_start_break ? styles.on : ''}`}
            onClick={() => update('auto_start_break', settings.auto_start_break ? 'false' : 'true')}
          />
        </div>
        <div className={styles.toggleRow}>
          <span>启动时最小化到托盘</span>
          <div
            className={`${styles.toggle} ${settings.startup_minimize ? styles.on : ''}`}
            onClick={() => update('startup_minimize', settings.startup_minimize ? 'false' : 'true')}
          />
        </div>
      </div>
    </div>
  )
}

export default SettingsPage
```

- [ ] **步骤 3：提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: SettingsPage 设置页"
```

---

### 任务 20：系统托盘

**文件：**
- 创建：`src/main/tray.ts`
- 修改：`src/main/main.ts`（集成托盘）

- [ ] **步骤 1：创建 tray.ts**

```typescript
import { Tray, Menu, nativeImage, BrowserWindow } from 'electron'
import path from 'path'
import { mainWindow } from './main'

let tray: Tray | null = null

export function createTray(): void {
  // 创建 16x16 托盘图标（用 nativeImage 绘制简单图标）
  const icon = nativeImage.createEmpty()
  tray = new Tray(icon.resize({ width: 16, height: 16 }))
  tray.setToolTip('番茄钟 — 就绪')

  updateTrayMenu('idle', '00:00')

  tray.on('double-click', () => {
    mainWindow?.show()
    mainWindow?.focus()
  })
}

export function updateTrayTooltip(status: string, remaining: string, taskTitle?: string): void {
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
    { label: '🖥 显示窗口', click: () => { mainWindow?.show(); mainWindow?.focus() } },
    { type: 'separator' },
    { label: '退出', click: () => { (require('electron').app as Electron.App).quit() } },
  ])

  tray.setContextMenu(contextMenu)
}

export function destroyTray(): void {
  if (tray) {
    tray.destroy()
    tray = null
  }
}
```

- [ ] **步骤 2：修改 main.ts 集成托盘**

修改 `src/main/main.ts`，在 `createWindow` 后添加托盘创建，在 `window-all-closed` 中保持托盘运行，在 `before-quit` 中销毁托盘：

```typescript
import { createTray, destroyTray, updateTrayMenu } from './tray'

// 在 app.whenReady() 中 runMigrations 后添加：
// createTray()

// 修改 window-all-closed 为空（不退出）
// 在 before-quit 中添加 destroyTray()

// 导出 mainWindow 供 tray.ts 使用
```

更完整的修改版本：

```typescript
// main.ts 中 window-all-closed 处理改为：
app.on('window-all-closed', () => {
  // 不退出，托盘接管
})

// before-quit 中：
app.on('before-quit', () => {
  destroyTray()
  closeDb()
})

// 创建窗口后初始化托盘：
// 在 createWindow() 之后调用 createTray()
```

- [ ] **步骤 3：提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: 系统托盘"
```

---

### 任务 21：桌面通知

**文件：**
- 创建：`src/main/notifications.ts`

- [ ] **步骤 1：创建 notifications.ts**

```typescript
import { Notification } from 'electron'
import { mainWindow } from './main'

export function sendNotification(title: string, body: string): void {
  if (!Notification.isSupported()) return

  const notification = new Notification({
    title,
    body,
    silent: false,
  })

  notification.on('click', () => {
    mainWindow?.show()
    mainWindow?.focus()
  })

  notification.show()
}

export function notifyPhaseComplete(
  from: string,
  to: string,
  focusCount: number
): void {
  if (from === 'focus' && to === 'short_break') {
    sendNotification('专注完成！', '休息 5 分钟吧 ☕')
  } else if (from === 'focus' && to === 'long_break') {
    sendNotification('专注完成！', `已完成 ${focusCount} 轮番茄！来个长休 🛏`)
  } else if ((from === 'short_break' || from === 'long_break') && to === 'idle') {
    sendNotification('休息结束', '准备下一轮专注 🔥')
  }
}
```

- [ ] **步骤 2：在 ipc-handlers 或 timer 状态变化时调用通知**

需在渲染进程阶段切换时通过 IPC 触发通知，或在主进程中添加一个 IPC 通道：

在 `ipc-handlers.ts` 中添加：
```typescript
import { notifyPhaseComplete } from './notifications'

// 在 registerIpcHandlers 中添加：
ipcMain.handle('notify:phaseComplete', (_e, from: string, to: string, count: number) => {
  notifyPhaseComplete(from, to, count)
})
```

- [ ] **步骤 3：编译验证并提交**

```bash
cd /c/Users/Administrator/pomodoro-app && npx tsc -p tsconfig.main.json --noEmit && git add -A && git commit -m "feat: 桌面通知"
```

---

### 任务 22：打包配置与最终集成

**文件：**
- 创建：`electron-builder.yml`
- 修改：`src/main/main.ts`（完整集成）

- [ ] **步骤 1：electron-builder.yml**

```yaml
appId: com.pomodoro.timer
productName: 番茄钟
directories:
  output: release
  buildResources: assets
files:
  - dist/**/*
  - package.json
win:
  target: nsis
  icon: assets/icon.ico
nsis:
  oneClick: false
  allowToChangeInstallationDirectory: true
```

- [ ] **步骤 2：最终集成 main.ts**

确保 main.ts 完整集成了所有模块：

```typescript
import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'path'
import { runMigrations } from '../db/migrations'
import { closeDb } from '../db/connection'
import { registerIpcHandlers } from './ipc-handlers'
import { createTray, destroyTray, updateTrayMenu } from './tray'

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

app.whenReady().then(() => {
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
```

- [ ] **步骤 3：完整编译和运行测试**

```bash
cd /c/Users/Administrator/pomodoro-app
npm run build
npm start
```

- [ ] **步骤 4：提交**

```bash
cd /c/Users/Administrator/pomodoro-app && git add -A && git commit -m "feat: 打包配置与最终集成"
```
