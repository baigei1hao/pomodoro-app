import { getDb, saveDb } from '../connection'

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

function mapRow(row: any[] | undefined, columns: string[]): Task | undefined {
  if (!row) return undefined
  const obj: any = {}
  columns.forEach((col, i) => { obj[col] = row[i] })
  return obj as Task
}

function mapRows(rows: any[][], columns: string[]): Task[] {
  return rows.map(row => {
    const obj: any = {}
    columns.forEach((col, i) => { obj[col] = row[i] })
    return obj as Task
  })
}

export const TaskRepo = {
  list(): Task[] {
    const result = getDb().exec('SELECT * FROM tasks ORDER BY sort_order, created_at DESC')
    if (result.length === 0) return []
    return mapRows(result[0].values, result[0].columns)
  },

  getById(id: number): Task | undefined {
    const stmt = getDb().prepare('SELECT * FROM tasks WHERE id = ?')
    stmt.bind([id])
    let task: Task | undefined
    if (stmt.step()) {
      task = stmt.getAsObject() as unknown as Task
    }
    stmt.free()
    return task
  },

  create(title: string): Task {
    const db = getDb()
    const maxResult = db.exec('SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM tasks')
    const nextOrder = maxResult.length > 0 ? maxResult[0].values[0][0] as number : 0
    db.run('INSERT INTO tasks (title, sort_order) VALUES (?, ?)', [title, nextOrder])
    const idResult = db.exec('SELECT last_insert_rowid()')
    const id = idResult[0].values[0][0] as number
    saveDb()
    return this.getById(id)!
  },

  update(id: number, data: Partial<Pick<Task, 'title' | 'estimated' | 'completed' | 'is_done' | 'sort_order'>>): Task {
    const db = getDb()
    const sets: string[] = []
    const params: any[] = []
    for (const [k, v] of Object.entries(data)) {
      if (v !== undefined) {
        sets.push(`${k} = ?`)
        params.push(v)
      }
    }
    if (sets.length === 0) return this.getById(id)!
    sets.push("updated_at = datetime('now', 'localtime')")
    params.push(id)
    db.run(`UPDATE tasks SET ${sets.join(', ')} WHERE id = ?`, params)
    saveDb()
    return this.getById(id)!
  },

  delete(id: number): void {
    getDb().run('DELETE FROM tasks WHERE id = ?', [id])
    saveDb()
  },

  incrementCompleted(id: number): void {
    getDb().run(
      "UPDATE tasks SET completed = completed + 1, updated_at = datetime('now', 'localtime') WHERE id = ?",
      [id]
    )
    saveDb()
  },
}
