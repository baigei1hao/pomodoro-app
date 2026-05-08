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
