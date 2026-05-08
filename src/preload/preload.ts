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
  notify: {
    phaseComplete: (from: string, to: string, count: number) =>
      ipcRenderer.invoke('notify:phaseComplete', from, to, count),
  },
}

contextBridge.exposeInMainWorld('pomodoro', api)
