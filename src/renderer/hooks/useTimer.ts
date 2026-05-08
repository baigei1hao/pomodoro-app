import { useEffect, useRef, useCallback } from 'react'
import { useTimerStore } from '../stores/timer-store'
import { useSettingsStore } from '../stores/settings-store'

export function useTimer() {
  const store = useTimerStore()
  const settings = useSettingsStore((s) => s.settings)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const startTimer = useCallback(() => {
    clearTimer()
    intervalRef.current = setInterval(() => {
      const phaseEnded = useTimerStore.getState().tick()
      if (phaseEnded) {
        clearTimer()
        handlePhaseComplete()
      }
    }, 1000)
  }, [clearTimer])

  const handlePhaseComplete = useCallback(() => {
    const state = useTimerStore.getState()
    const s = useSettingsStore.getState().settings
    if (!s) return

    if (state.status === 'focus') {
      const newCount = state.focusCount + 1
      useTimerStore.setState({ focusCount: newCount })
      if (newCount % s.long_break_interval === 0) {
        useTimerStore.getState().setPhase('long_break', s.long_break)
      } else {
        useTimerStore.getState().setPhase('short_break', s.short_break)
      }
    } else if (state.status === 'short_break' || state.status === 'long_break') {
      useTimerStore.getState().setPhase('idle', 0)
      if (s.auto_start_break) {
        useTimerStore.getState().start(state.activeTaskId, s.focus_duration)
      }
    }

    const newState = useTimerStore.getState()
    if (newState.status !== 'idle' && newState.status !== 'paused') {
      startTimer()
    }
  }, [startTimer])

  const handleStart = useCallback(async (taskId: number | null) => {
    if (!settings) return
    const record = await window.pomodoro.pomodoro.start(taskId)
    store.start(taskId, settings.focus_duration)
    useTimerStore.setState({ activeRecordId: record.id })
    startTimer()
  }, [settings, store, startTimer])

  const handlePause = useCallback(() => {
    store.pause()
    clearTimer()
  }, [store, clearTimer])

  const handleResume = useCallback(() => {
    store.resume()
    startTimer()
  }, [store, startTimer])

  const handleReset = useCallback(async () => {
    clearTimer()
    const recordId = useTimerStore.getState().activeRecordId
    store.reset()
    if (recordId) {
      await window.pomodoro.pomodoro.discard(recordId)
    }
  }, [store, clearTimer])

  useEffect(() => {
    return () => clearTimer()
  }, [clearTimer])

  return {
    status: store.status,
    remainingSeconds: store.remainingSeconds,
    totalSeconds: store.totalSeconds,
    focusCount: store.focusCount,
    activeTaskId: store.activeTaskId,
    handleStart,
    handlePause,
    handleResume,
    handleReset,
  }
}
