import React, { useEffect, useState } from 'react'
import TimerDisplay from '../components/TimerDisplay'
import { useTimer } from '../hooks/useTimer'
import { useTaskStore } from '../stores/task-store'
import { useSettingsStore } from '../stores/settings-store'
import { useAudio } from '../hooks/useAudio'
import styles from './TimerPage.module.css'

const TimerPage: React.FC = () => {
  const {
    status, remainingSeconds, totalSeconds,
    focusCount, activeTaskId,
    handleStart, handlePause, handleResume, handleReset,
  } = useTimer()
  const tasks = useTaskStore((s) => s.tasks)
  const settings = useSettingsStore((s) => s.settings)
  const loadSettings = useSettingsStore((s) => s.load)
  const loaded = useSettingsStore((s) => s.loaded)
  const { playNoise, stopNoise, playChime, setVolume } = useAudio()
  const [todayCount, setTodayCount] = useState(0)

  useEffect(() => {
    if (!loaded) loadSettings()
  }, [loaded, loadSettings])

  useEffect(() => {
    window.pomodoro.stats.todayCount().then(setTodayCount)
  }, [status])

  useEffect(() => {
    if (!settings) return
    if (status === 'focus' && settings.white_noise !== 'off') {
      playNoise(settings.white_noise as 'rain' | 'ocean' | 'cafe' | 'white', settings.white_noise_volume)
    } else {
      stopNoise()
    }
  }, [status, settings?.white_noise, settings?.white_noise_volume])

  const prevStatus = React.useRef(status)
  useEffect(() => {
    if (prevStatus.current !== status && prevStatus.current !== 'paused') {
      if (status === 'short_break' || status === 'long_break') {
        playChime()
      } else if (prevStatus.current === 'short_break' || prevStatus.current === 'long_break') {
        if (status === 'idle') playChime()
      }
      window.pomodoro.notify.phaseComplete(prevStatus.current, status, focusCount)
      prevStatus.current = status
    }
  }, [status, playChime, focusCount])

  useEffect(() => {
    if (settings) setVolume(settings.white_noise_volume)
  }, [settings, setVolume])

  const activeTask = activeTaskId ? tasks.find((t) => t.id === activeTaskId) : null

  return (
    <div className={styles.page}>
      <TimerDisplay
        remainingSeconds={remainingSeconds}
        totalSeconds={totalSeconds}
        status={status}
      />

      {activeTask && (
        <div className={styles.taskInfo}>
          当前任务：{activeTask.title} · 第 {focusCount + 1} 个番茄
        </div>
      )}

      <div className={styles.controls}>
        {status === 'idle' && (
          <button className="btn-primary" onClick={() => handleStart(activeTaskId)}>
            ▶ 开始专注
          </button>
        )}
        {(status === 'focus' || status === 'short_break' || status === 'long_break') && (
          <button className="btn-ghost" onClick={handlePause}>
            ⏸ 暂停
          </button>
        )}
        {status === 'paused' && (
          <button className="btn-primary" onClick={handleResume}>
            ▶ 继续
          </button>
        )}
        {status !== 'idle' && (
          <button className="btn-ghost" onClick={handleReset}>
            ↺ 重置
          </button>
        )}
      </div>

      <div className={styles.statsRow}>
        <span className={styles.statItem}>🍅 今日 {todayCount} 个</span>
        <span className={styles.statItem}>
          {settings && `⏱ ${settings.focus_duration} + ${settings.short_break} 分钟`}
        </span>
      </div>
    </div>
  )
}

export default TimerPage
