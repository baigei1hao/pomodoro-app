import { Notification } from 'electron'
import { mainWindow } from './main'

export function sendNotification(title: string, body: string): void {
  if (!Notification.isSupported()) return

  const notification = new Notification({
    title,
    body,
    silent: false,
  })

  notification.on('click', () => {
    mainWindow?.show()
    mainWindow?.focus()
  })

  notification.show()
}

export function notifyPhaseComplete(
  from: string,
  to: string,
  focusCount: number
): void {
  if (from === 'focus' && to === 'short_break') {
    sendNotification('专注完成！', '休息 5 分钟吧 ☕')
  } else if (from === 'focus' && to === 'long_break') {
    sendNotification('专注完成！', `已完成 ${focusCount} 轮番茄！来个长休 🛏`)
  } else if ((from === 'short_break' || from === 'long_break') && to === 'idle') {
    sendNotification('休息结束', '准备下一轮专注 🔥')
  }
}
