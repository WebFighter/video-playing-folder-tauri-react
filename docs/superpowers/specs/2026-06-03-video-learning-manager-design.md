# VideoHub - 视频学习管理器 设计文档

> 日期：2026-06-03
> 项目：video-playing-folder-tauri-react
> 技术栈：Tauri v2 + React 19 + TypeScript + GSAP

## 1. 项目目标

开发一个桌面视频教程学习管理器，解决以下痛点：

- 教程视频分散在多个文件夹，每次需要手动查找
- 无法记住上次看到哪个视频、看到第几分几秒
- 缺少统一的书签和笔记功能
- 没有合适的连续播放体验

## 2. 核心需求

| 维度 | 决策 |
|------|------|
| 文件夹结构 | 混合型（扁平 + 多层级嵌套） |
| 进度记忆 | 精确到秒 + 书签笔记标记 |
| 课程管理 | 多课程库，自由添加/切换 |
| 界面主题 | 深浅切换，默认跟随系统 |
| 播放功能 | 倍速、快进/快退、连续播放、全屏/画中画 |
| 整体布局 | 分页面导航（课程库 / 播放器 / 笔记） |
| 动效 | GSAP + @gsap/react |

## 3. 技术方案

**轻量 JSON 方案** — 无需数据库，每个课程一个 JSON 进度文件。

- 视频播放：HTML5 `<video>` 原生能力（支持 mp4/webm/ogg）
- 数据存储：Tauri 文件系统 + JSON 文件
- 文件夹选择：Tauri dialog 插件
- 优点：简单轻量、无需额外依赖、数据可直接备份

## 4. 整体架构

```
┌─────────────────────────────────────────────┐
│                  Tauri v2                    │
├────────────────────┬────────────────────────┤
│    Rust 后端        │     React 前端          │
│                    │                        │
│  • 文件系统操作     │  • 页面路由              │
│  • 文件夹扫描       │  • 课程库页面            │
│  • 进度读写(JSON)   │  • 视频播放页面          │
│  • 文件夹选择对话框  │  • 书签笔记页面          │
│                    │  • 主题切换              │
│                    │  • GSAP 动效             │
├────────────────────┴────────────────────────┤
│              HTML5 <video>                   │
│         (支持 mp4/webm/ogg 格式)             │
└─────────────────────────────────────────────┘
```

### 前端路由

| 路由 | 页面 | 功能 |
|------|------|------|
| `/` | 课程库 | 展示所有课程卡片，添加/删除课程，进度概览 |
| `/play/:courseId` | 播放器 | 文件树 + 视频播放 + 播放控制 |
| `/notes` | 书签笔记 | 所有课程的书签和笔记汇总 |

### 数据流

- Rust 后端负责文件系统交互（扫描文件夹、读写进度 JSON）
- 前端通过 `invoke()` 调用 Rust 命令
- 进度数据存储在 Tauri app data 目录下，每个课程一个 JSON 文件

## 5. 数据模型

### 课程进度文件

文件名：`{courseId}.json`，存储在 Tauri app data 目录。

```json
{
  "id": "uuid",
  "name": "AI Agent全栈开发工程师",
  "folderPath": "E:\\agent学习资源\\慕课网体系课-AI Agent全栈开发工程师",
  "addedAt": "2026-06-03T10:00:00Z",
  "lastPlayedAt": "2026-06-03T15:30:00Z",
  "videos": {
    "01-课程介绍.mp4": {
      "status": "completed",
      "lastPosition": 0,
      "duration": 1830,
      "lastPlayedAt": "2026-06-01T10:00:00Z"
    },
    "第二章\\03-第一个Agent.mp4": {
      "status": "watching",
      "lastPosition": 755,
      "duration": 2120,
      "lastPlayedAt": "2026-06-03T15:30:00Z",
      "bookmarks": [
        {
          "id": "bm-uuid",
          "time": 320,
          "note": "这里讲了 Agent 的核心架构",
          "createdAt": "2026-06-02T14:00:00Z"
        }
      ]
    }
  }
}
```

**设计要点：**
- 视频以相对路径为 key，即使文件夹移动也可修复
- 书签直接挂在视频对象下，查询方便
- `status` 枚举：`unwatched` | `watching` | `completed`

### 课程列表索引文件

文件名：`courses-index.json`：

```json
{
  "courses": [
    {
      "id": "uuid",
      "name": "AI Agent全栈开发工程师",
      "folderPath": "E:\\agent学习资源\\...",
      "videoCount": 36,
      "completedCount": 12,
      "lastPlayedAt": "2026-06-03T15:30:00Z"
    }
  ]
}
```

索引文件提供课程列表的快速访问，无需逐个读取进度文件。

## 6. Rust 后端命令

### 课程管理

| 命令 | 签名 | 说明 |
|------|------|------|
| `add_course` | `(folder_path: Option<String>) -> Course` | 打开文件夹选择对话框，扫描视频文件，创建课程 |
| `remove_course` | `(course_id: String) -> ()` | 删除课程（仅删除进度记录，不删视频文件） |
| `get_courses` | `() -> Vec<CourseSummary>` | 获取所有课程列表（从索引文件读取） |
| `rescan_course` | `(course_id: String) -> Course` | 重新扫描课程文件夹（检测新增/删除的视频） |

### 视频播放

| 命令 | 签名 | 说明 |
|------|------|------|
| `get_video_tree` | `(course_id: String) -> VideoTreeNode` | 获取课程下的视频文件树（层级结构） |
| `get_video_progress` | `(course_id: String, video_path: String) -> VideoProgress` | 获取单个视频的播放进度 |
| `save_progress` | `(course_id: String, video_path: String, position: f64, duration: f64) -> ()` | 保存播放进度（前端 2 秒节流调用） |

### 书签笔记

| 命令 | 签名 | 说明 |
|------|------|------|
| `add_bookmark` | `(course_id: String, video_path: String, time: f64, note: String) -> Bookmark` | 添加书签 |
| `remove_bookmark` | `(course_id: String, video_path: String, bookmark_id: String) -> ()` | 删除书签 |
| `get_course_bookmarks` | `(course_id: String) -> Vec<BookmarkWithVideo>` | 获取某课程所有书签 |
| `get_all_bookmarks` | `() -> Vec<BookmarkWithCourse>` | 获取所有课程的书签（笔记页面用） |

### 文件服务

| 命令 | 签名 | 说明 |
|------|------|------|
| `get_video_url` | `(file_path: String) -> String` | 将本地文件路径转为 Tauri `asset://` 协议 URL |

**关键实现点：**
- `get_video_tree` 返回树形结构，支持任意层级嵌套的文件夹
- `save_progress` 前端采用 2 秒节流策略，避免频繁写磁盘
- `get_video_url` 将本地文件路径转为 Tauri 的 `asset://` 协议 URL

### Rust 数据类型

```rust
#[derive(Serialize, Deserialize)]
struct Course {
    id: String,
    name: String,
    folder_path: String,
    added_at: String,
    last_played_at: Option<String>,
    videos: HashMap<String, VideoProgress>,
}

#[derive(Serialize, Deserialize)]
struct VideoProgress {
    status: String,           // "unwatched" | "watching" | "completed"
    last_position: f64,       // 秒
    duration: f64,            // 总时长（秒）
    last_played_at: Option<String>,
    bookmarks: Vec<Bookmark>,
}

#[derive(Serialize, Deserialize)]
struct Bookmark {
    id: String,
    time: f64,                // 书签时间点（秒）
    note: String,
    created_at: String,
}

#[derive(Serialize, Deserialize)]
struct VideoTreeNode {
    name: String,
    path: String,
    is_dir: bool,
    children: Vec<VideoTreeNode>,
}

#[derive(Serialize, Deserialize)]
struct CourseSummary {
    id: String,
    name: String,
    folder_path: String,
    video_count: usize,
    completed_count: usize,
    last_played_at: Option<String>,
}

#[derive(Serialize, Deserialize)]
struct BookmarkWithVideo {
    bookmark: Bookmark,
    video_path: String,
    course_id: String,
    course_name: String,
}

// BookmarkWithCourse 用于 get_all_bookmarks
type BookmarkWithCourse = BookmarkWithVideo;
```

## 7. 前端页面设计

### 页面 1：课程库（首页 `/`）

**布局：**
- 顶部栏：应用名称 + 主题切换 + 设置
- 导航标签：课程库 / 正在播放 / 书签笔记
- 主内容：课程卡片网格布局

**课程卡片信息：**
- 课程图标/封面（渐变色占位）
- 课程名称
- 视频数量 + 上次播放时间
- 进度条（已完成/总数）
- "继续观看" 入口（显示上次看的视频名）

**交互：**
- 点击卡片 → 进入播放页（自动定位到上次看的视频）
- "继续观看" → 直接跳到上次进度
- 右键菜单：重命名 / 重新扫描 / 删除
- 点击 "+" 添加课程卡片 → 打开文件夹选择对话框

### 页面 2：视频播放器（`/play/:courseId`）

**布局：**
- 面包屑导航：课程库 › 课程名 › 当前视频名
- 左侧：视频播放区 + 播放控制栏
- 右侧面板（240px）：可切换「视频列表」和「书签」两个 tab

**播放控制栏：**
- 进度条（显示书签标记点）
- 上集 / 快退10s / 播放暂停 / 快进10s / 下集
- 倍速选择（0.5x ~ 2x）
- 音量控制
- 时间显示（当前/总时长）
- 全屏按钮

**右侧面板 - 视频列表 tab：**
- 按文件夹分组的树形结构
- 文件夹可折叠/展开
- 当前播放视频高亮（黄色左边框）
- 已完成视频显示绿色勾号
- 每个视频显示时长

**右侧面板 - 书签 tab：**
- 当前视频的书签列表
- 每条显示时间点 + 笔记内容
- 点击跳转到对应时间点

### 页面 3：书签笔记（`/notes`）

**布局：**
- 顶部导航
- 课程筛选标签栏
- 笔记卡片列表

**笔记卡片信息：**
- 课程名 › 视频名 @ 时间点
- 笔记内容
- 创建时间
- "跳转播放" 按钮

**交互：**
- 按课程筛选
- 点击 "跳转播放" → 跳到播放页并定位到书签时间点

## 8. 主题系统

- CSS 变量定义两套颜色方案：Catppuccin Mocha（深色）/ Catppuccin Latte（浅色）
- 默认跟随系统 `prefers-color-scheme`，支持手动切换
- 切换时带 GSAP 过渡动画（背景色、文字色平滑过渡 0.4s）
- 主题偏好持久化到本地存储

## 9. GSAP 动效

| 位置 | 动效 |
|------|------|
| 课程卡片 | 进入时 stagger 淡入上浮，hover 时微微放大 + 阴影加深 |
| 页面切换 | fadeIn + 轻微 translateY 过渡 |
| 播放器右侧面板 | Tab 切换时内容 slideX 滑动 |
| 书签添加 | 新书签从上方弹入，带弹性缓动 |
| 进度条书签标记 | pulse 脉冲动画 |
| "继续观看" 按钮 | pulse 呼吸动画吸引注意力 |
| 主题切换 | 所有颜色属性 0.4s 平滑过渡 |

使用 `@gsap/react` 的 `useGSAP` hook 管理动画生命周期和自动清理。

## 10. 键盘快捷键

| 按键 | 功能 |
|------|------|
| `Space` | 播放/暂停 |
| `←` / `→` | 快退/快进 5 秒 |
| `Shift + ←` / `Shift + →` | 快退/快进 30 秒 |
| `↑` / `↓` | 音量增减 |
| `N` | 下一个视频 |
| `P` | 上一个视频 |
| `F` | 全屏切换 |
| `M` | 静音切换 |
| `[` / `]` | 减速/加速播放（0.25x 步进） |
| `B` | 在当前位置添加书签 |
| `Esc` | 退出全屏 / 返回课程库 |

## 11. 技术栈

| 层 | 技术 |
|----|------|
| 框架 | Tauri v2 + React 19 + TypeScript |
| 路由 | React Router |
| 样式 | CSS Variables + CSS Modules |
| 动效 | GSAP + @gsap/react (useGSAP) |
| 图标 | Lucide React |
| 构建 | Vite 7 + pnpm |
