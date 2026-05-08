import React, { useEffect, useState, useRef } from 'react'
import { useTaskStore } from '../stores/task-store'
import { useTimerStore } from '../stores/timer-store'
import styles from './TaskPage.module.css'

const TaskPage: React.FC = () => {
  const { tasks, loaded, load, add, update, remove, moveUp, moveDown } = useTaskStore()
  const activeTaskId = useTimerStore((s) => s.activeTaskId)
  const setActiveTask = useTimerStore((s) => s.start)
  const [newTitle, setNewTitle] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { if (!loaded) load() }, [loaded, load])

  const handleAdd = async () => {
    if (!newTitle.trim()) return
    await add(newTitle.trim())
    setNewTitle('')
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleAdd()
  }

  return (
    <div className={styles.page}>
      <div className={styles.title}>📋 任务列表</div>

      <div className={styles.addForm}>
        <input
          ref={inputRef}
          className={styles.addInput}
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入新任务..."
        />
        <button className="btn-primary" style={{ padding: '8px 16px', fontSize: 13 }} onClick={handleAdd}>
          添加
        </button>
      </div>

      <div className={styles.list}>
        {tasks.map((task) => (
          <div key={task.id} className={`${styles.item} ${task.is_done ? styles.itemDone : ''}`}>
            <input
              type="checkbox"
              checked={!!task.is_done}
              onChange={() => update(task.id, { is_done: task.is_done ? 0 : 1 })}
            />
            <span
              className={`${styles.itemTitle} ${task.is_done ? styles.itemTitleDone : ''}`}
              onClick={() => setActiveTask(task.id, 25)}
            >
              {task.title}
            </span>
            <span className={styles.estimated}>
              🍅 {task.completed}/
              <input
                className={styles.estInput}
                type="number"
                min={0}
                value={task.estimated}
                onChange={(e) => update(task.id, { estimated: parseInt(e.target.value) || 0 })}
              />
            </span>
            <div className={styles.moveBtns}>
              <button className={styles.moveBtn} onClick={() => moveUp(task.id)}>▲</button>
              <button className={styles.moveBtn} onClick={() => moveDown(task.id)}>▼</button>
            </div>
            <button
              className="btn-icon"
              onClick={() => remove(task.id)}
              style={{ fontSize: 12, color: '#e33' }}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default TaskPage
