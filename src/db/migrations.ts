import { getDb, saveDb } from './connection'

export function runMigrations(): void {
  const db = getDb()

  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      estimated INTEGER DEFAULT 0,
      completed INTEGER DEFAULT 0,
      is_done INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS pomodoro_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER REFERENCES tasks(id),
      started_at TEXT NOT NULL,
      ended_at TEXT,
      duration INTEGER DEFAULT 0,
      type TEXT DEFAULT 'focus',
      is_completed INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `)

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

  for (const [key, value] of Object.entries(defaults)) {
    db.run(
      'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
      [key, value]
    )
  }

  saveDb()
}
