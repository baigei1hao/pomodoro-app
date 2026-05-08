import React from 'react'
import { TimerStatus } from '../stores/timer-store'
import styles from './TimerDisplay.module.css'

interface Props {
  remainingSeconds: number
  totalSeconds: number
  status: TimerStatus
}

const phaseLabels: Record<TimerStatus, string> = {
  idle: '准备就绪',
  focus: '专注中',
  short_break: '短休',
  long_break: '长休',
  paused: '已暂停',
}

const TimerDisplay: React.FC<Props> = ({ remainingSeconds, totalSeconds, status }) => {
  const minutes = Math.floor(remainingSeconds / 60)
  const seconds = remainingSeconds % 60
  const display = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  const progress = totalSeconds > 0 ? (remainingSeconds / totalSeconds) * 100 : 0
  const isBreak = status === 'short_break' || status === 'long_break'

  return (
    <div className={styles.container}>
      <div className={styles.time}>{display}</div>
      <div className={styles.phaseLabel}>{phaseLabels[status]}</div>
      <div className={styles.progress}>
        <div
          className={`${styles.progressBar} ${isBreak ? styles.break : ''}`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}

export default TimerDisplay
