# 桌面番茄钟 — 设计规范

**日期：** 2026-05-08
**状态：** 已确认

## 概述

基于 Electron 的全功能桌面番茄钟。支持任务管理、每日/每周统计、自定义时长、白噪音、系统托盘常驻和 Windows 原生通知。

## 技术栈

| 层 | 选型 |
|---|---|
| 桌面壳 | Electron |
| UI | React 18 + TypeScript |
| 样式 | CSS Modules |
| 状态管理 | zustand |
| 本地数据库 | better-sqlite3 |
| 图表 | recharts |
| 打包 | electron-builder |
| 音频 | Web Audio API 合成（无外部音频文件） |

## 目录架构

```
pomodoro-app/
├── package.json
├── electron-builder.yml
├── tsconfig.json
├── src/
│   ├── main/                    # Electron 主进程
│   │   ├── main.ts              # 入口：窗口创建、托盘、通知
│   │   ├── tray.ts              # 系统托盘管理
│   │   ├── notifications.ts     # Windows 原生通知
│   │   └── ipc-handlers.ts      # IPC 处理（任务、番茄、统计、设置）
│   ├── preload/
│   │   └── preload.ts           # contextBridge 白名单 API
│   ├── db/                      # 数据库层（主进程）
│   │   ├── connection.ts        # SQLite 连接 + WAL 模式
│   │   ├── migrations.ts        # 建表/迁移
│   │   └── repositories/
│   │       ├── task-repo.ts
│   │       ├── pomodoro-repo.ts
│   │       └── settings-repo.ts
│   └── renderer/                # React 渲染进程
│       ├── index.html
│       ├── index.tsx
│       ├── App.tsx
│       ├── components/          # 通用组件
│       │   ├── Sidebar.tsx
│       │   ├── TaskPanel.tsx
│       │   ├── TimerDisplay.tsx
│       │   └── NotificationBanner.tsx
│       ├── pages/
│       │   ├── TimerPage.tsx
│       │   ├── TaskPage.tsx
│       │   ├── StatsPage.tsx
│       │   └── SettingsPage.tsx
│       ├── hooks/
│       │   ├── useTimer.ts
│       │   └── useAudio.ts
│       ├── stores/
│       │   ├── timer-store.ts
│       │   ├── task-store.ts
│       │   └── settings-store.ts
│       └── styles/
│           └── global.css
```

- **主进程：** 窗口管理、系统托盘、原生通知、IPC 处理。数据库在此层运行。
- **Preload：** 渲染进程与主进程的唯一桥梁。通过 contextBridge 白名单暴露 API。
- **渲染进程：** 纯 React 应用，不直接访问 Node API。通过 preload 经 IPC 与主进程通信。
- **数据库：** SQLite + WAL 模式。所有查询通过主进程的 repository 类完成。

## UI 布局（方案 B — 分屏布局）

```
┌──────────┬──────────────────────┬─────────────┐
│ 侧边栏    │   主面板              │ 任务面板     │
│ (60px)   │   (自适应)           │ (180px,     │
│          │                      │  可折叠)     │
│  ⏱       │   ┌──────────────┐   │ 今日任务：   │
│  📋      │   │   25:00      │   │              │
│  📊      │   │   专注中      │   │ 写论文 🍅×2  │
│  ⚙       │   │  [▶][⏸][↺]  │   │ 整理笔记 🍅×1 │
│          │   │              │   │ + 添加任务   │
│          │   └──────────────┘   │              │
└──────────┴──────────────────────┴─────────────┘
```

- 侧边栏：4 个图标导航（计时、任务、统计、设置）
- 主面板：根据当前导航项切换页面内容
- 任务面板：右侧常驻，可折叠，显示今日任务及番茄数

## 页面功能

### 计时页（默认首页）
- 大号倒计时显示
- 开始 / 暂停 / 恢复 / 重置按钮
- 当前任务名称及番茄数
- 当前阶段标识（专注 / 短休 / 长休）
- 今日完成/总计番茄数

### 任务页
- 任务列表含增删改查
- 每条任务：标题、预估番茄数、已完成数、完成勾选、删除
- 点击任务可选中为计时器当前任务
- 上下按钮拖拽排序（不引入额外库）
- 底部内联添加任务输入框

### 统计页
- 概览卡片：今日 / 本周 / 总计番茄数，今日专注时长
- 柱状图：近 7 天每日番茄数（recharts）
- 任务分布：各任务番茄数

### 设置页
- 专注时长：预设按钮（15/25/45/60 分钟）+ 自定义输入
- 短休时长：预设（5/10 分钟）
- 长休时长：预设（15/30 分钟）
- 长休间隔：几个专注轮后触发长休（默认 4）
- 白噪音：关 / 雨声 / 海浪 / 咖啡厅 / 白噪音
- 白噪音音量滑块
- 休息后自动开始下一轮专注：开关
- 启动时最小化到托盘：开关

## 数据库设计（SQLite）

### tasks 任务表
| 列 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK AUTOINCREMENT | |
| title | TEXT NOT NULL | 任务标题 |
| estimated | INTEGER DEFAULT 0 | 预估番茄数 |
| completed | INTEGER DEFAULT 0 | 已完成番茄数 |
| is_done | INTEGER DEFAULT 0 | 任务完成标记 |
| sort_order | INTEGER | 排序 |
| created_at | TEXT DEFAULT CURRENT_TIMESTAMP | |
| updated_at | TEXT DEFAULT CURRENT_TIMESTAMP | |

### pomodoro_records 番茄记录表
| 列 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK AUTOINCREMENT | |
| task_id | INTEGER FK REFERENCES tasks(id) | 无任务时为 NULL |
| started_at | TEXT NOT NULL | 开始时间 |
| ended_at | TEXT | 未完成时为 NULL |
| duration | INTEGER | 实际时长（秒） |
| type | TEXT DEFAULT 'focus' | focus / short_break / long_break |
| is_completed | INTEGER DEFAULT 0 | 1 = 正常完成 |
| created_at | TEXT DEFAULT CURRENT_TIMESTAMP | |

### settings 设置表（KV）
| 列 | 类型 | 说明 |
|---|---|---|
| key | TEXT PK | 设置键 |
| value | TEXT | JSON 序列化值 |
| updated_at | TEXT | |

**默认设置：**
- `focus_duration`: 25（分钟）
- `short_break`: 5
- `long_break`: 15
- `long_break_interval`: 4
- `white_noise`: "off"
- `white_noise_volume`: 50
- `auto_start_break`: true
- `startup_minimize`: false

## 计时器状态机

**状态：** idle（空闲）、focus（专注）、short_break（短休）、long_break（长休）、paused（已暂停）

**状态转换：**
- idle → focus：用户点击开始（需先选择任务）
- focus → short_break：计时结束，非第 N 轮
- focus → long_break：计时结束，第 N 轮（默认每 4 轮）
- focus/short_break/long_break → paused：用户点击暂停
- paused → 之前的状态：用户点击恢复
- 任意状态 → idle：用户点击重置（当前番茄作废）
- short_break/long_break → idle：计时结束（如开启自动开始则自动进入下一轮专注）

**关键规则：**
- 开始专注前必须选择任务（或「无任务」）
- 暂停停止倒计时，恢复后从暂停处继续
- 重置作废当前番茄，不写入记录
- 仅正常完成的专注阶段写入 pomodoro_records 并递增 task.completed
- 阶段切换触发桌面通知 + 提示音

### zustand store 接口

```typescript
interface TimerState {
  status: 'idle' | 'focus' | 'short_break' | 'long_break' | 'paused'
  remainingSeconds: number       // 当前阶段剩余秒数
  totalSeconds: number           // 当前阶段总秒数
  focusCount: number             // 本周期已完成专注数
  activeTaskId: number | null    // 当前关联任务
  activeRecordId: number | null  // 当前番茄记录 ID

  start: (taskId: number | null) => void
  pause: () => void
  resume: () => void
  reset: () => void
  tick: () => void               // 每秒调用
  completePhase: () => void      // 阶段完成，决定下一阶段
}
```

## IPC 通信

渲染进程通过 preload contextBridge 白名单调用：

```
task:list()            → Task[]
task:create(data)      → Task
task:update(id, data)  → Task
task:delete(id)        → void

pomodoro:start(taskId)     → PomodoroRecord
pomodoro:complete(id, dur) → PomodoroRecord
pomodoro:discard(id)       → void

stats:daily(days)     → DailyStats[]
stats:weekly(weeks)   → WeeklyStats[]

settings:getAll()     → Settings
settings:set(key, value) → void
```

## 系统托盘

- 托盘图标反映当前阶段（⏱ 专注 / ☕ 短休 / 🛏 长休 /  空闲）
- 悬停提示："🍅 专注中 23:45 — 写论文"（每秒更新）
- 右键菜单：
  - 顶部状态：当前阶段 + 剩余时间
  - 暂停 / 恢复（根据状态切换）
  - 重置
  - 今日番茄数
  - 显示窗口
  - 退出
- 关闭窗口 = 最小化到托盘（不退出程序）
- 双击托盘图标：显示/聚焦窗口

## 桌面通知

| 触发时机 | 通知内容 |
|---|---|
| 专注 → 短休 | "专注完成！休息 5 分钟吧 ☕" |
| 专注 → 长休 | "已完成 N 轮番茄！来个长休 🛏" |
| 休息 → 空闲 | "休息结束，准备下一轮专注 🔥" |

- 使用 Electron Notification API（Windows 原生通知中心）
- 点击通知将窗口提到前台

## 音频

### 白噪音（Web Audio API 合成）
- 无需外部音频文件，全部合成
- 选项：关、雨声、海浪、咖啡厅、白噪音
- 仅专注阶段播放，休息时停止
- 独立音量控制（设置页滑块）
- 通过 AudioBufferSourceNode 无缝循环

### 提示音（Web Audio API 合成）
- 阶段切换时短促提示音（200-500ms）
- 正弦波 + 包络

## 不做的事情（YAGNI）

- 云端同步 / 多设备
- 超出基础的番茄工作法预设
- 任务的项目/分组管理
- 数据导出
- 键盘快捷键（可后续加）
- 深色/浅色主题切换（先用浅色极简风）
- 番茄分享 / 社交功能
- 多语言（目前仅中文）
- 自动更新
