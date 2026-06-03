# Glassmorphism UI Redesign — 视频学习管理器

## Overview

将现有视频学习管理器的全部 UI 从 Catppuccin 平面风格改造为磨砂玻璃（Frosted Glass）拟态风格，包含动态渐变光斑背景、半透明玻璃面板、微光边框等视觉特效。

## Design Decisions

| 决策 | 选择 | 理由 |
|------|------|------|
| 玻璃风格 | 磨砂玻璃 (Frosted Glass) | 半透明 + 背景模糊 + 微光边框，Apple/macOS 风格，桌面端体验好 |
| 背景氛围 | 渐变光斑 (Floating Orbs) | 5 个彩色光球用 GSAP 缓慢漂移，氛围感强，与玻璃效果相辅相成 |
| 改造范围 | 全局一次性改造 | 玻璃拟态是整体视觉语言，局部用会导致新旧不协调 |
| 双主题 | 暗色/亮色分别调校参数 | 两套不同的玻璃底色、边框透明度、阴影策略 |

## Architecture

### 1. Background Layer — 渐变光斑

在 Layout 根组件中添加一个全屏绝对定位的背景层，包含 5 个渐变光球：

- **蓝色光斑**：`rgba(137,180,250, 0.2)` — 左上区域
- **紫色光斑**：`rgba(203,166,247, 0.18)` — 右下区域
- **绿色光斑**：`rgba(166,227,161, 0.12)` — 右中区域
- **黄色光斑**：`rgba(249,226,175, 0.1)` — 左下区域
- **粉色光斑**：`rgba(243,139,168, 0.08)` — 中心区域

每个光球用 `radial-gradient` + `filter: blur(30-40px)` 渲染，通过 GSAP timeline 做缓慢的 x/y 漂移动画（周期 15-25 秒，ease: `sine.inOut`，yoyo + repeat -1）。

亮色主题：光斑使用 Latte 对应色值，opacity 略低以避免过亮。

### 2. Glass Variables — CSS 变量体系

在 `variables.css` 中新增以下变量，按暗色/亮色分别定义：

```css
/* Dark theme */
--glass-bg: rgba(30, 30, 46, 0.4);          /* 玻璃卡片底色 */
--glass-bg-deep: rgba(17, 17, 27, 0.55);     /* 导航栏/侧边栏底色 */
--glass-border: rgba(137, 180, 250, 0.15);    /* 玻璃卡片边框 */
--glass-border-nav: rgba(137, 180, 250, 0.1); /* 导航栏边框 */
--glass-shadow: none;                          /* 暗色不需要额外阴影 */
--glass-blur: blur(20px);                      /* 标准 blur */
--glass-blur-deep: blur(24px);                 /* 导航栏 blur */
--glass-progress-bg: rgba(255, 255, 255, 0.06); /* 进度条背景 */
--orb-opacity-multiplier: 1;                   /* 光斑不透明度乘数 */

/* Light theme */
--glass-bg: rgba(220, 224, 232, 0.5);
--glass-bg-deep: rgba(239, 241, 245, 0.7);
--glass-border: rgba(114, 135, 253, 0.1);
--glass-border-nav: rgba(114, 135, 253, 0.12);
--glass-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
--glass-blur: blur(20px);
--glass-blur-deep: blur(24px);
--glass-progress-bg: rgba(76, 79, 105, 0.08);
--orb-opacity-multiplier: 0.85;
```

### 3. Component Changes

#### Layout.tsx — 导航栏 + 背景层

- 新增 `<BackgroundOrbs>` 组件（5 个绝对定位 div + GSAP 漂移动画）
- 导航栏：`bg-[var(--glass-bg-deep)] backdrop-blur-[24px] border-b border-[var(--glass-border-nav)]`
- 去掉现有 `bg-[var(--color-crust)]` 实色背景
- 激活态导航按钮：`bg-[var(--glass-bg)] border border-[var(--glass-border)] rounded-[10px]`

#### CourseLibrary.tsx — 课程库页面

- 外层容器改为透明，让背景光斑透出
- 卡片动画保持现有 GSAP stagger

#### CourseCard.tsx — 课程卡片

- 卡片外壳：`bg-[var(--glass-bg)] backdrop-blur-[20px] border border-[var(--glass-border)] rounded-[16px]`
- 每张卡片的边框色取渐变首色做半透明（蓝卡用 `rgba(137,180,250,0.15)`，绿卡用 `rgba(166,227,161,0.15)` 等）
- 进度条背景：`bg-[var(--glass-progress-bg)]`，填充条加 `box-shadow: 0 0 8px rgba(accent, 0.3)` 发光效果
- GSAP hover 动画增加边框发光效果
- 右上角菜单面板改为玻璃卡片

#### Player.tsx — 播放页面

- 面包屑栏：`bg-[var(--glass-bg-deep)] backdrop-blur-[20px] border-b border-[var(--glass-border-nav)]`
- 侧边栏：`bg-[var(--glass-bg-deep)] backdrop-blur-[20px)] border-l border-[var(--glass-border-nav)]`
- 侧边栏 tab 切换下划线改为玻璃卡片样式的高亮
- 当前播放视频高亮：`bg-[rgba(137,180,250,0.12)] border border-[var(--glass-border)]`
- 添加书签弹窗：毛玻璃遮罩 + `bg-[var(--glass-bg)] backdrop-blur-[24px]` 弹窗 + 确认按钮用 accent 渐变填充

#### VideoTree.tsx — 视频列表

- 当前播放项：玻璃高亮卡片（同 Player 侧边栏规格）
- hover 态：轻微玻璃底色 `bg-[var(--glass-bg)]`

#### BookmarkPanel.tsx — 书签面板

- 书签卡片：`bg-[var(--glass-bg)] backdrop-blur-[16px] border border-[var(--glass-border)]` + 左侧彩色边线
- 空状态文字样式不变

#### Notes.tsx — 书签笔记页面

- 筛选标签：激活态用 accent 玻璃卡片，非激活态用 `bg-[var(--glass-bg)]`
- 笔记卡片：`bg-[var(--glass-bg)] backdrop-blur-[16px] border border-[var(--glass-border)]` + 左侧彩色边线

#### VideoPlayer.tsx — 视频播放器

- **不改动**。视频播放器控制栏保持现有渐变遮罩样式，不套玻璃效果，避免干扰观看体验。

### 4. Light Theme Adjustments

亮色主题与暗色主题的关键差异：

| 属性 | 暗色 | 亮色 |
|------|------|------|
| 玻璃底色 | 深色半透明 `rgba(30,30,46, 0.4)` | 浅色半透明 `rgba(220,224,232, 0.5)` |
| 边框透明度 | 0.12-0.15（微光可见） | 0.08-0.12（更淡） |
| 额外阴影 | 无（暗色天然融合） | `0 2px 12px rgba(0,0,0,0.04)`（增加层次） |
| 光斑亮度 | 更亮更明显 | 稍柔和，opacity × 0.85 |
| 进度条发光 | 明显 glow | 稍弱 glow |

所有差异通过 CSS 变量自动切换，组件代码无需判断主题。

## Files to Modify

| File | Changes |
|------|---------|
| `src/styles/variables.css` | 新增 `--glass-*` 系列变量（暗色/亮色各一套） |
| `src/styles/global.css` | 新增 `.glass-card`、`.glass-nav`、`.glass-sidebar` 等工具类 |
| `src/components/Layout/Layout.tsx` | 添加背景光斑层 + 导航栏改玻璃样式 |
| `src/components/CourseCard/CourseCard.tsx` | 卡片改玻璃样式 + 边框发光 + 进度条 glow |
| `src/components/VideoTree/VideoTree.tsx` | 当前项/ hover 态改玻璃高亮 |
| `src/components/BookmarkPanel/BookmarkPanel.tsx` | 书签卡片改玻璃样式 |
| `src/components/VideoPlayer/VideoPlayer.tsx` | 不改动 |
| `src/pages/CourseLibrary/CourseLibrary.tsx` | 容器改透明 |
| `src/pages/Player/Player.tsx` | 面包屑/侧边栏/弹窗改玻璃样式 |
| `src/pages/Notes/Notes.tsx` | 筛选标签/笔记卡片改玻璃样式 |

## Constraints

- 组件逻辑（状态管理、事件处理、路由）完全不变，只改视觉层
- VideoPlayer 控制栏不改（播放体验优先）
- 保留现有 GSAP 动画，不删除不替换
- 所有新增样式通过 CSS 变量 + Tailwind 任意值实现，不引入新依赖
- `backdrop-filter` 性能：桌面端 WebView2 完全支持，无兼容性问题
