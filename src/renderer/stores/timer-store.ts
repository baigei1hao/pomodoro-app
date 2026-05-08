import { create } from 'zustand'

export type TimerStatus = 'idle' | 'focus' | 'short_break' | 'long_break' | 'paused'

interface TimerState {
  status: TimerStatus
  remainingSeconds: number
  totalSeconds: number
  focusCount: number
  activeTaskId: number | null
  activeRecordId: number | null
  prePauseStatus: TimerStatus | null

  start: (taskId: number | null, focusDuration: number) => void
  pause: () => void
  resume: () => void
  reset: () => void
  tick: () => boolean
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
      return true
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
