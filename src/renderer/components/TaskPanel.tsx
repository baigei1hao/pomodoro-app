import React, { useEffect } from 'react'
import { useTaskStore } from '../stores/task-store'
import { useTimerStore } from '../stores/timer-store'
import styles from './TaskPanel.module.css'

interface Props {
  onToggle: () => void
}

const TaskPanel: React.FC<Props> = ({ onToggle }) => {
  const { tasks, loaded, load } = useTaskStore()
  const activeTaskId = useTimerStore((s) => s.activeTaskId)

  useEffect(() => {
    if (!loaded) load()
  }, [loaded, load])

  return (
    <aside className={styles.panel}>
      <div className={styles.header}>
        <span>今日任务</span>
        <button className={styles.collapseBtn} onClick={onToggle}>▶</button>
      </div>
      <div className={styles.list}>
        {tasks.length === 0 && (
          <div className={styles.empty}>暂无任务</div>
        )}
        {tasks.map((task) => (
          <div
            key={task.id}
            className={`${styles.item} ${activeTaskId === task.id ? styles.active : ''} ${task.is_done ? styles.done : ''}`}
          >
            <span className={styles.itemTitle}>{task.title}</span>
            <span className={styles.pomodoroCount}>
              🍅 {task.completed}{task.estimated > 0 ? `/${task.estimated}` : ''}
            </span>
          </div>
        ))}
      </div>
    </aside>
  )
}

export default TaskPanel
