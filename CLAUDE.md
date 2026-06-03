# CLAUDE.md

本文件为 Claude Code (claude.ai/code) 在此仓库中工作时提供指导。

## 项目概述

**视频学习管理器（VideoHub）**——一个基于 Tauri v2 + React 19 的桌面视频教程学习管理应用。用户可以添加包含视频教程的文件夹，追踪观看进度，创建带笔记的书签，并恢复播放。

## 常用命令

```bash
# 开发（启动 Vite 前端 + Tauri 后端）
pnpm tauri dev

# 仅启动前端开发服务器（端口 1420）
pnpm dev

# 构建生产版本
pnpm build          # 前端 TypeScript 编译 + Vite 打包
pnpm tauri build    # 完整构建（前端 + Rust 后端）

# 类型检查
npx tsc --noEmit
```

包管理器为 **pnpm**。

## 架构

### 双层结构

- **前端**（`src/`）：React 19 SPA，Vite 构建，Tailwind CSS v4，通过 `invoke()` 调用 Rust 后端
- **后端**（`src-tauri/`）：Rust/Tauri v2，暴露 12 个命令，数据持久化到 JSON 文件

前后端通信方式：前端通过 `@tauri-apps/api/core` 的 `invoke()` 调用 Rust 命令，所有调用在 `src/services/tauri.ts` 中有类型化封装。视频文件通过 Tauri 的 `convertFileSrc()` 资产协议加载。

### 路由（3 个页面）

| 路由 | 页面 | 功能 |
|------|------|------|
| `/` | CourseLibrary | 课程卡片网格 + 进度条 |
| `/play/:courseId` | Player | 视频播放器 + 侧边栏（文件树/书签） |
| `/notes` | Notes | 所有课程书签，可按课程筛选 |

### 数据持久化

JSON 文件存储在 Tauri 的应用数据目录：
- `courses-index.json`——所有课程摘要索引（快速加载）
- `{courseId}.json`——单课程数据，包含视频进度和书签
- 播放时每 2 秒自动保存进度，观看进度达 95% 标记为已完成

### 状态管理

纯 React 本地状态（useState/useCallback/useRef），无全局状态库。每个页面在挂载时从后端加载数据并自行管理状态。

### 前端目录结构

```
src/
  types/index.ts          # 所有 TypeScript 接口定义
  services/tauri.ts       # 12 个 invoke() 调用的类型化封装
  hooks/useTheme.ts       # 深色/浅色主题切换（Catppuccin 色板）
  hooks/useKeyboardShortcuts.ts  # 视频播放器键盘快捷键（通过 CustomEvent 解耦）
  styles/variables.css    # Catppuccin Mocha/Latte CSS 自定义属性
  styles/global.css       # Tailwind 导入 + 基础样式 + @theme 字体定义
  components/Layout/      # 头部导航 + Outlet 壳
  components/CourseCard/  # 课程卡片（进度、菜单、GSAP 悬停动画）
  components/VideoPlayer/ # 完整视频播放器（自定义控件覆盖层）
  components/VideoTree/   # 视频文件递归树
  components/BookmarkPanel/ # 当前视频书签列表
  pages/CourseLibrary/    # 首页
  pages/Player/           # 播放页（核心页面）
  pages/Notes/            # 书签汇总页
```

### 后端目录结构

```
src-tauri/src/
  main.rs           # Windows 子系统入口
  lib.rs            # Tauri Builder，注册全部 12 个命令和 2 个插件
  models.rs         # Course, VideoProgress, Bookmark, VideoTreeNode 等数据模型
  storage.rs        # JSON 文件读写（app_data_dir）
  scanner.rs        # 递归文件夹扫描、视频检测、树结构构建
  commands/
    course.rs       # get_courses, add_course, remove_course, rescan_course, get_video_tree
    video.rs        # get_video_progress, save_progress
    bookmark.rs     # add_bookmark, remove_bookmark, get_course_bookmarks, get_all_bookmarks
```

## 关键技术细节

### 样式方案

**Tailwind CSS v4**——全部使用内联工具类，无 CSS Modules。通过 `@tailwindcss/vite` 插件配置（无独立 tailwind.config.js）。组件通过 Tailwind 任意值语法引用 CSS 变量（如 `bg-[var(--color-base)]`）。

### 主题系统

CSS 自定义属性，使用 Catppuccin Mocha（深色）/ Latte（浅色）色板。主题保存在 localStorage（`videohub-theme`），通过 `data-theme` 属性切换。

### GSAP 动画

使用 `@gsap/react` 的 `useGSAP` hook，带 scope 和 dependencies。应用场景：页面切换过渡、卡片交错淡入、悬停缩放、侧边栏标签切换滑动、书签弹窗动画。

### 视频播放器

HTML5 `<video>` 元素 + 自定义控件覆盖层（3 秒无操作自动隐藏）。单击切换播放/暂停，双击切换全屏。键盘快捷键通过 `CustomEvent("video-control")` 将输入与播放器解耦。支持 0.5x-2x 变速播放。进度条上渲染书签标记点。

### 文件扫描器

Rust 端递归目录扫描，支持 mp4/webm/ogg/mov/avi/mkv 格式。树结构按文件夹优先、字母顺序排列，过滤空目录，路径统一使用正斜杠。

## 配置要点

- **Vite**：固定端口 1420，HMR 端口 1421，排除 `src-tauri/` 监听
- **Tauri 窗口**：1280×800，最小 960×600，标题"视频学习管理器"
- **资产协议**：已启用，作用域 `**`（所有文件）
- **TypeScript**：ES2020 目标，strict 模式，react-jsx，bundler 模块解析

## 注意
- git提交代码时，日志和说明优先使用中文
