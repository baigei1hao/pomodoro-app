import initSqlJs, { Database, SqlJsStatic } from 'sql.js'
import fs from 'fs'
import path from 'path'
import { app } from 'electron'

let db: Database
let SQL: SqlJsStatic
let dbPath: string

export async function initDb(): Promise<Database> {
  SQL = await initSqlJs()
  dbPath = path.join(app.getPath('userData'), 'pomodoro.db')

  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath)
    db = new SQL.Database(buffer)
  } else {
    db = new SQL.Database()
  }

  // Enable WAL-like behavior by running pragmas
  db.run('PRAGMA journal_mode=WAL')
  db.run('PRAGMA foreign_keys=ON')
  saveDb()

  return db
}

export function getDb(): Database {
  if (!db) {
    throw new Error('Database not initialized. Call initDb() first.')
  }
  return db
}

export function saveDb(): void {
  if (!db) return
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(dbPath, buffer)
}

export function closeDb(): void {
  if (db) {
    saveDb()
    db.close()
  }
}
