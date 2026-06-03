# 视频学习管理器（VideoHub）

一款基于 Tauri v2 + React 19 构建的桌面视频教程学习管理应用。支持添加本地视频文件夹、自动扫描视频文件、追踪观看进度、创建带笔记的书签，并可随时恢复播放。

## 功能特性

- 📁 **文件夹导入** —— 选择本地视频文件夹，自动递归扫描所有视频文件（支持 mp4、webm、ogg、mov、avi、mkv）
- 📊 **进度追踪** —— 自动记录每个视频的播放进度，观看达 95% 标记为已完成
- 🔖 **书签笔记** —— 在任意时间点创建书签并添加笔记，快速跳转回顾
- 🎬 **自定义播放器** —— 支持变速播放（0.5x-2x）、键盘快捷键、全屏、书签标记点
- 🌙 **深色/浅色主题** —— 基于 Catppuccin 配色的主题切换，自动记忆偏好
- ✨ **流畅动画** —— 使用 GSAP 实现页面过渡、卡片悬停、侧边栏切换等动画效果

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端框架 | React 19 + TypeScript |
| 桌面框架 | Tauri v2（Rust 后端） |
| 样式方案 | Tailwind CSS v4 |
| 动画库 | GSAP + @gsap/react |
| 图标库 | Lucide React |
| 路由 | React Router DOM v7 |
| 包管理 | pnpm |
| 构建工具 | Vite 7 |

## 快速开始

### 环境要求

- [Node.js](https://nodejs.org/)（推荐 LTS 版本）
- [pnpm](https://pnpm.io/)
- [Rust](https://www.rust-lang.org/tools/install)
- [Tauri v2 环境依赖](https://v2.tauri.app/start/prerequisites/)

### 安装与运行

```bash
# 克隆仓库
git clone https://github.com/your-username/video-playing-folder-tauri-react.git
cd video-playing-folder-tauri-react

# 安装前端依赖
pnpm install

# 启动开发模式（前端 + Tauri 后端）
pnpm tauri dev
```

### 其他命令

```bash
# 仅启动前端开发服务器
pnpm dev

# 构建生产版本
pnpm build          # 前端编译 + 打包
pnpm tauri build    # 完整构建（前端 + Rust）

# 类型检查
npx tsc --noEmit
```

## 项目结构

```
├── src/                        # React 前端源码
│   ├── components/             # UI 组件
│   │   ├── Layout/             # 导航栏 + 页面壳
│   │   ├── CourseCard/         # 课程卡片
│   │   ├── VideoPlayer/        # 视频播放器
│   │   ├── VideoTree/          # 视频文件树
│   │   └── BookmarkPanel/      # 书签面板
│   ├── pages/                  # 页面组件
│   │   ├── CourseLibrary/      # 首页 - 课程网格
│   │   ├── Player/             # 播放页 - 核心页面
│   │   └── Notes/              # 书签汇总页
│   ├── hooks/                  # 自定义 Hooks
│   ├── services/               # Tauri 命令封装
│   ├── types/                  # TypeScript 类型定义
│   └── styles/                 # 全局样式 + CSS 变量
├── src-tauri/                  # Rust/Tauri 后端
│   └── src/
│       ├── lib.rs              # Tauri 命令注册
│       ├── models.rs           # 数据模型
│       ├── storage.rs          # JSON 文件持久化
│       ├── scanner.rs          # 文件夹扫描器
│       └── commands/           # Tauri 命令实现
├── index.html
├── vite.config.ts
├── package.json
└── CLAUDE.md                   # Claude Code 开发指南
```

## 推荐开发环境

- [VS Code](https://code.visualstudio.com/)
- [Tauri 扩展](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode)
- [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)
- [Tailwind CSS IntelliSense](https://marketplace.visualstudio.com/items?itemName=tailwindcss.tailwindcss)

## License

MIT
