import { create } from 'zustand'

interface SettingsState {
  settings: Settings | null
  loaded: boolean
  load: () => Promise<void>
  update: (key: string, value: string) => Promise<void>
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: null,
  loaded: false,

  load: async () => {
    const settings = await window.pomodoro.settings.getAll()
    set({ settings, loaded: true })
  },

  update: async (key, value) => {
    await window.pomodoro.settings.set(key, value)
    const current = get().settings
    if (!current) return
    const updated = { ...current }
    switch (key) {
      case 'focus_duration':
      case 'short_break':
      case 'long_break':
      case 'long_break_interval':
      case 'white_noise_volume':
        ;(updated as Record<string, unknown>)[key] = parseInt(value)
        break
      case 'auto_start_break':
      case 'startup_minimize':
        ;(updated as Record<string, unknown>)[key] = value === 'true'
        break
      default:
        ;(updated as Record<string, unknown>)[key] = value
    }
    set({ settings: updated })
  },
}))
