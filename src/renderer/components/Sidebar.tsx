import React from 'react'
import styles from './Sidebar.module.css'

type Page = 'timer' | 'tasks' | 'stats' | 'settings'

const items: { id: Page; icon: string; label: string }[] = [
  { id: 'timer', icon: '⏱', label: '计时' },
  { id: 'tasks', icon: '📋', label: '任务' },
  { id: 'stats', icon: '📊', label: '统计' },
  { id: 'settings', icon: '⚙', label: '设置' },
]

interface Props {
  active: Page
  onNavigate: (page: Page) => void
}

const Sidebar: React.FC<Props> = ({ active, onNavigate }) => {
  return (
    <nav className={styles.sidebar}>
      {items.map((item) => (
        <button
          key={item.id}
          className={`${styles.navItem} ${active === item.id ? styles.active : ''}`}
          onClick={() => onNavigate(item.id)}
          title={item.label}
        >
          <div style={{ textAlign: 'center' }}>
            <div>{item.icon}</div>
            <div className={styles.navLabel}>{item.label}</div>
          </div>
        </button>
      ))}
    </nav>
  )
}

export default Sidebar
