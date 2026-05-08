import React, { useEffect } from 'react'
import { useSettingsStore } from '../stores/settings-store'
import styles from './SettingsPage.module.css'

const focusPresets = [15, 25, 45, 60]
const shortBreakPresets = [5, 10]
const longBreakPresets = [15, 30]
const noiseOptions: { value: string; label: string }[] = [
  { value: 'off', label: '关' },
  { value: 'rain', label: '雨声' },
  { value: 'ocean', label: '海浪' },
  { value: 'cafe', label: '咖啡厅' },
  { value: 'white', label: '白噪音' },
]

const SettingsPage: React.FC = () => {
  const { settings, loaded, load, update } = useSettingsStore()

  useEffect(() => { if (!loaded) load() }, [loaded, load])

  if (!settings) return <div>加载中...</div>

  return (
    <div className={styles.page}>
      <div className={styles.title}>⚙ 设置</div>

      <div className={styles.section}>
        <div className={styles.sectionTitle}>专注时长（分钟）</div>
        <div className={styles.optionGroup}>
          {focusPresets.map((v) => (
            <button
              key={v}
              className={`${styles.presetBtn} ${settings.focus_duration === v ? styles.presetActive : ''}`}
              onClick={() => update('focus_duration', String(v))}
            >
              {v}
            </button>
          ))}
          <input
            className={styles.customInput}
            type="number"
            min={1}
            max={180}
            value={settings.focus_duration}
            onChange={(e) => update('focus_duration', e.target.value)}
          />
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionTitle}>短休时长（分钟）</div>
        <div className={styles.optionGroup}>
          {shortBreakPresets.map((v) => (
            <button
              key={v}
              className={`${styles.presetBtn} ${settings.short_break === v ? styles.presetActive : ''}`}
              onClick={() => update('short_break', String(v))}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionTitle}>长休时长（分钟）</div>
        <div className={styles.optionGroup}>
          {longBreakPresets.map((v) => (
            <button
              key={v}
              className={`${styles.presetBtn} ${settings.long_break === v ? styles.presetActive : ''}`}
              onClick={() => update('long_break', String(v))}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionTitle}>白噪音</div>
        <div className={styles.optionGroup}>
          {noiseOptions.map((opt) => (
            <button
              key={opt.value}
              className={`${styles.presetBtn} ${settings.white_noise === opt.value ? styles.presetActive : ''}`}
              onClick={() => update('white_noise', opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {settings.white_noise !== 'off' && (
          <input
            className={styles.volumeSlider}
            type="range"
            min={0}
            max={100}
            value={settings.white_noise_volume}
            onChange={(e) => update('white_noise_volume', e.target.value)}
          />
        )}
      </div>

      <div className={styles.section}>
        <div className={styles.toggleRow}>
          <span>休息后自动开始下一轮</span>
          <div
            className={`${styles.toggle} ${settings.auto_start_break ? styles.toggleOn : ''}`}
            onClick={() => update('auto_start_break', String(!settings.auto_start_break))}
          />
        </div>
        <div className={styles.toggleRow}>
          <span>启动时最小化到托盘</span>
          <div
            className={`${styles.toggle} ${settings.startup_minimize ? styles.toggleOn : ''}`}
            onClick={() => update('startup_minimize', String(!settings.startup_minimize))}
          />
        </div>
      </div>
    </div>
  )
}

export default SettingsPage
