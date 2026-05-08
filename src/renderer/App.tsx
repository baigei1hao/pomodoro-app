import React, { useState } from 'react'
import Sidebar from './components/Sidebar'
import TaskPanel from './components/TaskPanel'
import TimerPage from './pages/TimerPage'
import TaskPage from './pages/TaskPage'
import StatsPage from './pages/StatsPage'
import SettingsPage from './pages/SettingsPage'

type Page = 'timer' | 'tasks' | 'stats' | 'settings'

const App: React.FC = () => {
  const [page, setPage] = useState<Page>('timer')
  const [taskPanelVisible, setTaskPanelVisible] = useState(true)

  const renderPage = () => {
    switch (page) {
      case 'timer': return <TimerPage />
      case 'tasks': return <TaskPage />
      case 'stats': return <StatsPage />
      case 'settings': return <SettingsPage />
    }
  }

  return (
    <div className="app">
      <Sidebar active={page} onNavigate={setPage} />
      <main className="main-panel">
        {renderPage()}
      </main>
      {taskPanelVisible && <TaskPanel onToggle={() => setTaskPanelVisible(false)} />}
      {!taskPanelVisible && (
        <button className="task-panel-toggle" onClick={() => setTaskPanelVisible(true)}>
          ◀
        </button>
      )}
    </div>
  )
}

export default App
