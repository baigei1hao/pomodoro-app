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
  notify: {
    phaseComplete: (from: string, to: string, count: number) => Promise<void>
  }
}

interface Window {
  pomodoro: PomodoroAPI
}
