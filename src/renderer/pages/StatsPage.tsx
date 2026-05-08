import React, { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts'
import styles from './StatsPage.module.css'

const StatsPage: React.FC = () => {
  const [todayCount, setTodayCount] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [todayMinutes, setTodayMinutes] = useState(0)
  const [weekly, setWeekly] = useState<DailyStats[]>([])
  const [taskCounts, setTaskCounts] = useState<{ title: string; count: number }[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    Promise.all([
      window.pomodoro.stats.todayCount(),
      window.pomodoro.stats.totalCount(),
      window.pomodoro.stats.todayFocusSeconds(),
      window.pomodoro.stats.weekly(),
      window.pomodoro.stats.taskCounts(),
    ]).then(([today, total, seconds, weeklyData, tasks]) => {
      setTodayCount(today)
      setTotalCount(total)
      setTodayMinutes(Math.round(seconds / 60))
      setWeekly(weeklyData)
      setTaskCounts(tasks)
      setLoaded(true)
    })
  }, [])

  if (!loaded) return <div>加载中...</div>

  const maxCount = Math.max(...taskCounts.map((t) => t.count), 1)

  return (
    <div className={styles.page}>
      <div className={styles.title}>📊 统计</div>

      <div className={styles.cards}>
        <div className={styles.card}>
          <div className={styles.cardValue}>{todayCount}</div>
          <div className={styles.cardLabel}>今日番茄</div>
        </div>
        <div className={styles.card}>
          <div className={styles.cardValue}>{totalCount}</div>
          <div className={styles.cardLabel}>总计番茄</div>
        </div>
        <div className={styles.card}>
          <div className={styles.cardValue}>{todayMinutes}分</div>
          <div className={styles.cardLabel}>今日专注</div>
        </div>
      </div>

      <div className={styles.chart}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>近 7 天</div>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={weekly}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Bar dataKey="count" fill="#333" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {taskCounts.length > 0 && (
        <div className={styles.taskBreakdown}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>各任务番茄分布</div>
          {taskCounts.map((t) => (
            <div key={t.title} className={styles.taskRow}>
              <span style={{ fontSize: 12, minWidth: 80 }}>{t.title}</span>
              <div className={styles.taskBar}>
                <div
                  className={styles.taskBarFill}
                  style={{ width: `${(t.count / maxCount) * 100}%` }}
                />
              </div>
              <span style={{ fontSize: 12, color: '#888', minWidth: 24, textAlign: 'right' }}>{t.count}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default StatsPage
