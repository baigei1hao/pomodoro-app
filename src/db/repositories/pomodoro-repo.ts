import { getDb, saveDb } from '../connection'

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

function execAll(db: ReturnType<typeof getDb>, sql: string, params?: any[]): any[] {
  if (params) {
    const stmt = db.prepare(sql)
    stmt.bind(params)
    const rows: any[] = []
    while (stmt.step()) {
      rows.push(stmt.getAsObject())
    }
    stmt.free()
    return rows
  }
  const result = db.exec(sql)
  if (result.length === 0) return []
  return result[0].values.map(row => {
    const obj: any = {}
    result[0].columns.forEach((col, i) => { obj[col] = row[i] })
    return obj
  })
}

export const PomodoroRepo = {
  create(taskId: number | null, type: 'focus' | 'short_break' | 'long_break'): PomodoroRecord {
    const db = getDb()
    db.run(
      "INSERT INTO pomodoro_records (task_id, started_at, type) VALUES (?, datetime('now', 'localtime'), ?)",
      [taskId, type]
    )
    const idResult = db.exec('SELECT last_insert_rowid()')
    const id = idResult[0].values[0][0] as number
    saveDb()
    const records = execAll(db, 'SELECT * FROM pomodoro_records WHERE id = ?', [id])
    return records[0] as PomodoroRecord
  },

  complete(id: number, durationSeconds: number): PomodoroRecord {
    const db = getDb()
    db.run(
      "UPDATE pomodoro_records SET ended_at = datetime('now', 'localtime'), duration = ?, is_completed = 1 WHERE id = ?",
      [durationSeconds, id]
    )
    saveDb()
    const records = execAll(db, 'SELECT * FROM pomodoro_records WHERE id = ?', [id])
    return records[0] as PomodoroRecord
  },

  discard(id: number): void {
    getDb().run('DELETE FROM pomodoro_records WHERE id = ?', [id])
    saveDb()
  },

  getTodayCount(): number {
    const db = getDb()
    const result = db.exec(
      "SELECT COUNT(*) AS count FROM pomodoro_records WHERE type = 'focus' AND is_completed = 1 AND date(started_at) = date('now', 'localtime')"
    )
    return result[0].values[0][0] as number
  },

  getDailyStats(days: number): DailyStats[] {
    const db = getDb()
    return execAll(db,
      `SELECT date(started_at) AS date, COUNT(*) AS count,
              COALESCE(SUM(CASE WHEN type = 'focus' THEN duration ELSE 0 END), 0) / 60 AS total_minutes
       FROM pomodoro_records
       WHERE is_completed = 1 AND type = 'focus'
         AND started_at >= datetime('now', '-' || ? || ' days', 'localtime')
       GROUP BY date(started_at)
       ORDER BY date ASC`,
      [days]
    ) as DailyStats[]
  },

  getWeeklyStats(): DailyStats[] {
    return this.getDailyStats(7)
  },

  getTotalCount(): number {
    const db = getDb()
    const result = db.exec(
      "SELECT COUNT(*) AS count FROM pomodoro_records WHERE type = 'focus' AND is_completed = 1"
    )
    return result[0].values[0][0] as number
  },

  getTodayFocusSeconds(): number {
    const db = getDb()
    const result = db.exec(
      "SELECT COALESCE(SUM(duration), 0) AS total FROM pomodoro_records WHERE type = 'focus' AND is_completed = 1 AND date(started_at) = date('now', 'localtime')"
    )
    return result[0].values[0][0] as number
  },

  getTaskPomodoroCounts(): { task_id: number; title: string; count: number }[] {
    const db = getDb()
    return execAll(db,
      `SELECT pr.task_id, t.title, COUNT(*) AS count
       FROM pomodoro_records pr
       JOIN tasks t ON t.id = pr.task_id
       WHERE pr.type = 'focus' AND pr.is_completed = 1
       GROUP BY pr.task_id
       ORDER BY count DESC`
    ) as { task_id: number; title: string; count: number }[]
  },
}
