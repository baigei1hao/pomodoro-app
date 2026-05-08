import { getDb, saveDb } from '../connection'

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
    const db = getDb()
    const result = db.exec('SELECT key, value FROM settings')
    const map: Record<string, string> = {}
    if (result.length > 0) {
      for (const row of result[0].values) {
        map[row[0] as string] = row[1] as string
      }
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
    const db = getDb()
    db.run(
      "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now', 'localtime')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
      [key, value]
    )
    saveDb()
  },
}
