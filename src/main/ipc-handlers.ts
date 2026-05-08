import { ipcMain } from 'electron'
import { TaskRepo } from '../db/repositories/task-repo'
import { PomodoroRepo } from '../db/repositories/pomodoro-repo'
import { SettingsRepo } from '../db/repositories/settings-repo'
import { notifyPhaseComplete } from './notifications'

export function registerIpcHandlers(): void {
  ipcMain.handle('task:list', () => TaskRepo.list())
  ipcMain.handle('task:create', (_e, title: string) => TaskRepo.create(title))
  ipcMain.handle('task:update', (_e, id: number, data: Record<string, unknown>) =>
    TaskRepo.update(id, data)
  )
  ipcMain.handle('task:delete', (_e, id: number) => TaskRepo.delete(id))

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

  ipcMain.handle('stats:todayCount', () => PomodoroRepo.getTodayCount())
  ipcMain.handle('stats:weekly', () => PomodoroRepo.getWeeklyStats())
  ipcMain.handle('stats:totalCount', () => PomodoroRepo.getTotalCount())
  ipcMain.handle('stats:todayFocusSeconds', () => PomodoroRepo.getTodayFocusSeconds())
  ipcMain.handle('stats:taskCounts', () => PomodoroRepo.getTaskPomodoroCounts())

  ipcMain.handle('settings:getAll', () => SettingsRepo.getAll())
  ipcMain.handle('settings:set', (_e, key: string, value: string) =>
    SettingsRepo.set(key, value)
  )

  ipcMain.handle('notify:phaseComplete', (_e, from: string, to: string, count: number) => {
    notifyPhaseComplete(from, to, count)
  })
}
