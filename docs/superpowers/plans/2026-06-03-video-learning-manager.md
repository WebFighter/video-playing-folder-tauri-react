# VideoHub 视频学习管理器 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个桌面视频教程学习管理器，支持多课程管理、断点续播、书签笔记。

**Architecture:** Tauri v2 桌面应用，Rust 后端负责文件系统操作和 JSON 进度存储，React 前端提供三页面导航（课程库/播放器/笔记），通过 invoke 调用 Rust 命令。

**Tech Stack:** Tauri v2, React 19, TypeScript, React Router, GSAP, CSS Modules, Lucide React, Rust (serde, uuid, walkdir)

---

## File Structure

### Rust 后端

```
src-tauri/
  Cargo.toml                    # 添加依赖
  tauri.conf.json               # 更新窗口配置
  capabilities/default.json     # 添加权限
  src/
    main.rs                     # 保持不变
    lib.rs                      # 注册所有命令 + 插件
    models.rs                   # 所有数据类型
    storage.rs                  # JSON 文件读写
    scanner.rs                  # 文件夹递归扫描
    commands/
      mod.rs                    # 模块导出
      course.rs                 # 课程管理命令
      video.rs                  # 视频播放命令
      bookmark.rs               # 书签命令
```

### React 前端

```
src/
  main.tsx                      # 保持不变
  App.tsx                       # 路由配置
  types/
    index.ts                    # TypeScript 类型定义
  services/
    tauri.ts                    # invoke 封装
  hooks/
    useTheme.ts                 # 主题 hook
    useKeyboardShortcuts.ts     # 快捷键 hook
  styles/
    variables.css               # CSS 变量（深色/浅色）
    global.css                  # 全局样式
  components/
    Layout/
      Layout.tsx
      Layout.module.css
    CourseCard/
      CourseCard.tsx
      CourseCard.module.css
    VideoPlayer/
      VideoPlayer.tsx
      VideoPlayer.module.css
    VideoTree/
      VideoTree.tsx
      VideoTree.module.css
    BookmarkPanel/
      BookmarkPanel.tsx
      BookmarkPanel.module.css
    ContextMenu/
      ContextMenu.tsx
      ContextMenu.module.css
  pages/
    CourseLibrary/
      CourseLibrary.tsx
      CourseLibrary.module.css
    Player/
      Player.tsx
      Player.module.css
    Notes/
      Notes.tsx
      Notes.module.css
```

---

## Task 1: 项目依赖安装与配置

**Files:**
- Modify: `package.json`
- Modify: `src-tauri/Cargo.toml`
- Modify: `src-tauri/tauri.conf.json`
- Modify: `src-tauri/capabilities/default.json`
- Modify: `.gitignore`

- [ ] **Step 1: 安装前端依赖**

Run:
```bash
pnpm add react-router-dom gsap @gsap/react lucide-react
```

- [ ] **Step 2: 添加 Rust 依赖**

编辑 `src-tauri/Cargo.toml`，在 `[dependencies]` 中添加：

```toml
uuid = { version = "1", features = ["v4"] }
walkdir = "2"
```

`serde` 和 `serde_json` 已存在，无需重复添加。

- [ ] **Step 3: 更新 Tauri 窗口配置**

编辑 `src-tauri/tauri.conf.json`，将 `app.windows[0]` 替换为：

```json
{
  "title": "VideoHub - 视频学习管理器",
  "width": 1280,
  "height": 800,
  "minWidth": 960,
  "minHeight": 600
}
```

- [ ] **Step 4: 更新 Tauri 权限**

将 `src-tauri/capabilities/default.json` 替换为：

```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "description": "Capability for the main window",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "opener:default",
    "dialog:default",
    "core:asset:default",
    {
      "identifier": "core:asset:allow-asset-protocol-src",
      "allow": ["**"]
    }
  ]
}
```

- [ ] **Step 5: 更新 .gitignore**

追加以下内容到 `.gitignore`：

```
.superpowers/
```

- [ ] **Step 6: 验证编译**

Run:
```bash
cd src-tauri && cargo check
```
Expected: 编译通过，无错误

- [ ] **Step 7: 提交**

```bash
git add -A
git commit -m "chore: install dependencies and configure Tauri for VideoHub"
```

---

## Task 2: Rust 数据类型与存储层

**Files:**
- Create: `src-tauri/src/models.rs`
- Create: `src-tauri/src/storage.rs`

- [ ] **Step 1: 创建数据类型**

创建 `src-tauri/src/models.rs`：

```rust
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Course {
    pub id: String,
    pub name: String,
    pub folder_path: String,
    pub added_at: String,
    pub last_played_at: Option<String>,
    pub videos: HashMap<String, VideoProgress>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct VideoProgress {
    pub status: String,
    pub last_position: f64,
    pub duration: f64,
    pub last_played_at: Option<String>,
    #[serde(default)]
    pub bookmarks: Vec<Bookmark>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Bookmark {
    pub id: String,
    pub time: f64,
    pub note: String,
    pub created_at: String,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct VideoTreeNode {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    #[serde(default)]
    pub children: Vec<VideoTreeNode>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct CourseSummary {
    pub id: String,
    pub name: String,
    pub folder_path: String,
    pub video_count: usize,
    pub completed_count: usize,
    pub last_played_at: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct CoursesIndex {
    pub courses: Vec<CourseSummary>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct BookmarkWithVideo {
    pub bookmark: Bookmark,
    pub video_path: String,
    pub course_id: String,
    pub course_name: String,
}

impl Course {
    pub fn to_summary(&self) -> CourseSummary {
        let completed_count = self
            .videos
            .values()
            .filter(|v| v.status == "completed")
            .count();
        CourseSummary {
            id: self.id.clone(),
            name: self.name.clone(),
            folder_path: self.folder_path.clone(),
            video_count: self.videos.len(),
            completed_count,
            last_played_at: self.last_played_at.clone(),
        }
    }
}

impl VideoTreeNode {
    pub fn count_videos(&self) -> usize {
        if self.is_dir {
            self.children.iter().map(|c| c.count_videos()).sum()
        } else {
            1
        }
    }
}
```

- [ ] **Step 2: 创建存储层**

创建 `src-tauri/src/storage.rs`：

```rust
use crate::models::{Course, CoursesIndex, CourseSummary};
use std::fs;
use std::path::PathBuf;
use tauri::AppHandle;
use tauri::Manager;

fn get_data_dir(app: &AppHandle) -> PathBuf {
    let data_dir = app.path().app_data_dir().expect("无法获取应用数据目录");
    fs::create_dir_all(&data_dir).ok();
    data_dir
}

fn get_index_path(app: &AppHandle) -> PathBuf {
    get_data_dir(app).join("courses-index.json")
}

fn get_course_path(app: &AppHandle, course_id: &str) -> PathBuf {
    get_data_dir(app).join(format!("{}.json", course_id))
}

pub fn read_courses_index(app: &AppHandle) -> CoursesIndex {
    let path = get_index_path(app);
    if path.exists() {
        let content = fs::read_to_string(&path).unwrap_or_default();
        serde_json::from_str(&content).unwrap_or(CoursesIndex { courses: vec![] })
    } else {
        CoursesIndex { courses: vec![] }
    }
}

pub fn write_courses_index(app: &AppHandle, index: &CoursesIndex) -> Result<(), String> {
    let path = get_index_path(app);
    let content = serde_json::to_string_pretty(index).map_err(|e| e.to_string())?;
    fs::write(path, content).map_err(|e| e.to_string())
}

pub fn read_course(app: &AppHandle, course_id: &str) -> Result<Course, String> {
    let path = get_course_path(app, course_id);
    let content = fs::read_to_string(&path).map_err(|e| format!("读取课程失败: {}", e))?;
    serde_json::from_str(&content).map_err(|e| format!("解析课程数据失败: {}", e))
}

pub fn write_course(app: &AppHandle, course: &Course) -> Result<(), String> {
    let path = get_course_path(app, &course.id);
    let content = serde_json::to_string_pretty(course).map_err(|e| e.to_string())?;
    fs::write(path, content).map_err(|e| e.to_string())
}

pub fn delete_course_file(app: &AppHandle, course_id: &str) -> Result<(), String> {
    let path = get_course_path(app, course_id);
    if path.exists() {
        fs::remove_file(path).map_err(|e| e.to_string())
    } else {
        Ok(())
    }
}

pub fn update_index_with_course(app: &AppHandle, course: &Course) -> Result<(), String> {
    let mut index = read_courses_index(app);
    let summary = course.to_summary();

    if let Some(existing) = index.courses.iter_mut().find(|c| c.id == course.id) {
        *existing = summary;
    } else {
        index.courses.push(summary);
    }

    write_courses_index(app, &index)
}

pub fn remove_from_index(app: &AppHandle, course_id: &str) -> Result<(), String> {
    let mut index = read_courses_index(app);
    index.courses.retain(|c| c.id != course_id);
    write_courses_index(app, &index)
}
```

- [ ] **Step 3: 验证编译**

Run:
```bash
cd src-tauri && cargo check
```
Expected: 编译通过

- [ ] **Step 4: 提交**

```bash
git add src-tauri/src/models.rs src-tauri/src/storage.rs
git commit -m "feat: add Rust data models and JSON storage layer"
```

---

## Task 3: 文件夹扫描器

**Files:**
- Create: `src-tauri/src/scanner.rs`

- [ ] **Step 1: 创建扫描器**

创建 `src-tauri/src/scanner.rs`：

```rust
use crate::models::VideoTreeNode;
use std::collections::HashMap;
use std::path::Path;
use walkdir::WalkDir;

const VIDEO_EXTENSIONS: &[&str] = &["mp4", "webm", "ogg", "mov", "avi", "mkv"];

pub fn is_video_file(path: &Path) -> bool {
    path.extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| VIDEO_EXTENSIONS.contains(&ext.to_lowercase().as_str()))
        .unwrap_or(false)
}

pub fn scan_video_tree(folder_path: &str) -> Vec<VideoTreeNode> {
    let root = Path::new(folder_path);
    if !root.exists() || !root.is_dir() {
        return vec![];
    }
    build_tree(root, root)
}

fn build_tree(current: &Path, root: &Path) -> Vec<VideoTreeNode> {
    let mut entries: Vec<std::fs::DirEntry> = std::fs::read_dir(current)
        .map(|rd| rd.filter_map(|e| e.ok()).collect())
        .unwrap_or_default();

    entries.sort_by(|a, b| {
        let a_is_dir = a.path().is_dir();
        let b_is_dir = b.path().is_dir();
        b_is_dir.cmp(&a_is_dir).then(a.file_name().cmp(&b.file_name()))
    });

    let mut nodes = Vec::new();

    for entry in entries {
        let path = entry.path();
        let name = path
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("")
            .to_string();

        if path.is_dir() {
            let children = build_tree(&path, root);
            if !children.is_empty() {
                let relative = path
                    .strip_prefix(root)
                    .unwrap_or(&path)
                    .to_str()
                    .unwrap_or("")
                    .to_string();
                nodes.push(VideoTreeNode {
                    name,
                    path: relative,
                    is_dir: true,
                    children,
                });
            }
        } else if is_video_file(&path) {
            let relative = path
                .strip_prefix(root)
                .unwrap_or(&path)
                .to_str()
                .unwrap_or("")
                .to_string();
            nodes.push(VideoTreeNode {
                name,
                path: relative,
                is_dir: false,
                children: vec![],
            });
        }
    }

    nodes
}

pub fn collect_video_files(tree: &[VideoTreeNode]) -> Vec<String> {
    let mut result = Vec::new();
    for node in tree {
        if node.is_dir {
            result.extend(collect_video_files(&node.children));
        } else {
            result.push(node.path.clone());
        }
    }
    result
}

pub fn collect_video_paths_with_duration(
    folder_path: &str,
    tree: &[VideoTreeNode],
) -> HashMap<String, f64> {
    // Duration will be detected on the frontend side via HTML5 video
    let _ = folder_path;
    let mut map = HashMap::new();
    for path in collect_video_files(tree) {
        map.insert(path, 0.0);
    }
    map
}
```

- [ ] **Step 2: 验证编译**

Run:
```bash
cd src-tauri && cargo check
```
Expected: 编译通过

- [ ] **Step 3: 提交**

```bash
git add src-tauri/src/scanner.rs
git commit -m "feat: add folder scanner with video file detection"
```

---

## Task 4: Rust 命令 - 课程管理

**Files:**
- Create: `src-tauri/src/commands/mod.rs`
- Create: `src-tauri/src/commands/course.rs`

- [ ] **Step 1: 创建课程命令**

创建 `src-tauri/src/commands/course.rs`：

```rust
use crate::models::{Course, CourseSummary, VideoProgress, VideoTreeNode};
use crate::scanner::{collect_video_files, scan_video_tree};
use crate::storage;
use tauri::AppHandle;

#[tauri::command]
pub fn get_courses(app: AppHandle) -> Result<Vec<CourseSummary>, String> {
    let index = storage::read_courses_index(&app);
    Ok(index.courses)
}

#[tauri::command]
pub fn add_course(app: AppHandle, folder_path: Option<String>) -> Result<Course, String> {
    let path = folder_path.unwrap_or_default();

    if path.is_empty() {
        return Err("未提供文件夹路径".to_string());
    }

    let folder = std::path::Path::new(&path);
    if !folder.exists() || !folder.is_dir() {
        return Err("文件夹不存在".to_string());
    }

    let name = folder
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("未命名课程")
        .to_string();

    let id = uuid::Uuid::new_v4().to_string();

    let tree = scan_video_tree(&path);
    let video_files = collect_video_files(&tree);

    let mut videos = std::collections::HashMap::new();
    for vp in &video_files {
        videos.insert(
            vp.clone(),
            VideoProgress {
                status: "unwatched".to_string(),
                last_position: 0.0,
                duration: 0.0,
                last_played_at: None,
                bookmarks: vec![],
            },
        );
    }

    let now = chrono::Utc::now().to_rfc3339();
    let course = Course {
        id,
        name,
        folder_path: path,
        added_at: now,
        last_played_at: None,
        videos,
    };

    storage::write_course(&app, &course)?;
    storage::update_index_with_course(&app, &course)?;

    Ok(course)
}

#[tauri::command]
pub fn remove_course(app: AppHandle, course_id: String) -> Result<(), String> {
    storage::delete_course_file(&app, &course_id)?;
    storage::remove_from_index(&app, &course_id)?;
    Ok(())
}

#[tauri::command]
pub fn rescan_course(app: AppHandle, course_id: String) -> Result<Course, String> {
    let mut course = storage::read_course(&app, &course_id)?;

    let tree = scan_video_tree(&course.folder_path);
    let video_files = collect_video_files(&tree);

    // Add new videos
    for vp in &video_files {
        if !course.videos.contains_key(vp) {
            course.videos.insert(
                vp.clone(),
                VideoProgress {
                    status: "unwatched".to_string(),
                    last_position: 0.0,
                    duration: 0.0,
                    last_played_at: None,
                    bookmarks: vec![],
                },
            );
        }
    }

    // Remove deleted videos
    course.videos.retain(|k, _| video_files.contains(k));

    storage::write_course(&app, &course)?;
    storage::update_index_with_course(&app, &course)?;

    Ok(course)
}

#[tauri::command]
pub fn get_video_tree(app: AppHandle, course_id: String) -> Result<Vec<VideoTreeNode>, String> {
    let course = storage::read_course(&app, &course_id)?;
    let tree = scan_video_tree(&course.folder_path);
    Ok(tree)
}
```

- [ ] **Step 2: 创建命令模块导出**

创建 `src-tauri/src/commands/mod.rs`：

```rust
pub mod course;
pub mod video;
pub mod bookmark;
```

- [ ] **Step 3: 验证编译（预期失败，因为 video.rs 和 bookmark.rs 尚不存在）**

Run:
```bash
cd src-tauri && cargo check
```
Expected: 编译失败，提示找不到 video 和 bookmark 模块

- [ ] **Step 4: 创建占位模块文件使编译通过**

创建空的 `src-tauri/src/commands/video.rs`：
```rust
// 占位，Task 5 中实现
```

创建空的 `src-tauri/src/commands/bookmark.rs`：
```rust
// 占位，Task 6 中实现
```

- [ ] **Step 5: 验证编译**

Run:
```bash
cd src-tauri && cargo check
```
Expected: 编译通过

- [ ] **Step 6: 提交**

```bash
git add src-tauri/src/commands/
git commit -m "feat: add course management commands"
```

---

## Task 5: Rust 命令 - 视频播放

**Files:**
- Modify: `src-tauri/src/commands/video.rs`

- [ ] **Step 1: 实现视频命令**

将 `src-tauri/src/commands/video.rs` 替换为：

```rust
use crate::models::VideoProgress;
use crate::storage;
use tauri::AppHandle;

#[tauri::command]
pub fn get_video_progress(
    app: AppHandle,
    course_id: String,
    video_path: String,
) -> Result<VideoProgress, String> {
    let course = storage::read_course(&app, &course_id)?;
    course
        .videos
        .get(&video_path)
        .cloned()
        .ok_or_else(|| format!("视频不存在: {}", video_path))
}

#[tauri::command]
pub fn save_progress(
    app: AppHandle,
    course_id: String,
    video_path: String,
    position: f64,
    duration: f64,
) -> Result<(), String> {
    let mut course = storage::read_course(&app, &course_id)?;

    let now = chrono::Utc::now().to_rfc3339();

    let progress = course.videos.entry(video_path.clone()).or_insert_with(|| {
        VideoProgress {
            status: "watching".to_string(),
            last_position: 0.0,
            duration: 0.0,
            last_played_at: None,
            bookmarks: vec![],
        }
    });

    progress.last_position = position;
    progress.duration = duration;
    progress.last_played_at = Some(now.clone());

    // Update status based on position
    let ratio = if duration > 0.0 {
        position / duration
    } else {
        0.0
    };
    if ratio >= 0.95 {
        progress.status = "completed".to_string();
    } else if position > 0.0 {
        progress.status = "watching".to_string();
    }

    course.last_played_at = Some(now);
    storage::write_course(&app, &course)?;
    storage::update_index_with_course(&app, &course)?;

    Ok(())
}

#[tauri::command]
pub fn get_video_url(file_path: String) -> Result<String, String> {
    // In Tauri v2, use convertFileSrc on the frontend side
    // This command validates the file exists
    let path = std::path::Path::new(&file_path);
    if !path.exists() {
        return Err(format!("文件不存在: {}", file_path));
    }
    Ok(file_path)
}
```

- [ ] **Step 2: 验证编译**

Run:
```bash
cd src-tauri && cargo check
```
Expected: 编译通过

- [ ] **Step 3: 提交**

```bash
git add src-tauri/src/commands/video.rs
git commit -m "feat: add video progress commands"
```

---

## Task 6: Rust 命令 - 书签笔记

**Files:**
- Modify: `src-tauri/src/commands/bookmark.rs`

- [ ] **Step 1: 实现书签命令**

将 `src-tauri/src/commands/bookmark.rs` 替换为：

```rust
use crate::models::{Bookmark, BookmarkWithVideo};
use crate::storage;
use tauri::AppHandle;

#[tauri::command]
pub fn add_bookmark(
    app: AppHandle,
    course_id: String,
    video_path: String,
    time: f64,
    note: String,
) -> Result<Bookmark, String> {
    let mut course = storage::read_course(&app, &course_id)?;

    let progress = course
        .videos
        .get_mut(&video_path)
        .ok_or_else(|| format!("视频不存在: {}", video_path))?;

    let bookmark = Bookmark {
        id: uuid::Uuid::new_v4().to_string(),
        time,
        note,
        created_at: chrono::Utc::now().to_rfc3339(),
    };

    progress.bookmarks.push(bookmark.clone());
    storage::write_course(&app, &course)?;

    Ok(bookmark)
}

#[tauri::command]
pub fn remove_bookmark(
    app: AppHandle,
    course_id: String,
    video_path: String,
    bookmark_id: String,
) -> Result<(), String> {
    let mut course = storage::read_course(&app, &course_id)?;

    let progress = course
        .videos
        .get_mut(&video_path)
        .ok_or_else(|| format!("视频不存在: {}", video_path))?;

    progress.bookmarks.retain(|b| b.id != bookmark_id);
    storage::write_course(&app, &course)?;

    Ok(())
}

#[tauri::command]
pub fn get_course_bookmarks(
    app: AppHandle,
    course_id: String,
) -> Result<Vec<BookmarkWithVideo>, String> {
    let course = storage::read_course(&app, &course_id)?;
    let mut result = Vec::new();

    for (video_path, progress) in &course.videos {
        for bookmark in &progress.bookmarks {
            result.push(BookmarkWithVideo {
                bookmark: bookmark.clone(),
                video_path: video_path.clone(),
                course_id: course.id.clone(),
                course_name: course.name.clone(),
            });
        }
    }

    result.sort_by(|a, b| b.bookmark.created_at.cmp(&a.bookmark.created_at));
    Ok(result)
}

#[tauri::command]
pub fn get_all_bookmarks(app: AppHandle) -> Result<Vec<BookmarkWithVideo>, String> {
    let index = storage::read_courses_index(&app);
    let mut result = Vec::new();

    for summary in &index.courses {
        if let Ok(course) = storage::read_course(&app, &summary.id) {
            for (video_path, progress) in &course.videos {
                for bookmark in &progress.bookmarks {
                    result.push(BookmarkWithVideo {
                        bookmark: bookmark.clone(),
                        video_path: video_path.clone(),
                        course_id: course.id.clone(),
                        course_name: course.name.clone(),
                    });
                }
            }
        }
    }

    result.sort_by(|a, b| b.bookmark.created_at.cmp(&a.bookmark.created_at));
    Ok(result)
}
```

- [ ] **Step 2: 注册所有命令到 lib.rs**

将 `src-tauri/src/lib.rs` 替换为：

```rust
mod commands;
mod models;
mod scanner;
mod storage;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            // Course
            commands::course::get_courses,
            commands::course::add_course,
            commands::course::remove_course,
            commands::course::rescan_course,
            commands::course::get_video_tree,
            // Video
            commands::video::get_video_progress,
            commands::video::save_progress,
            commands::video::get_video_url,
            // Bookmark
            commands::bookmark::add_bookmark,
            commands::bookmark::remove_bookmark,
            commands::bookmark::get_course_bookmarks,
            commands::bookmark::get_all_bookmarks,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

- [ ] **Step 3: 验证编译**

Run:
```bash
cd src-tauri && cargo check
```
Expected: 编译通过

- [ ] **Step 4: 提交**

```bash
git add src-tauri/src/commands/bookmark.rs src-tauri/src/lib.rs
git commit -m "feat: add bookmark commands and register all Tauri commands"
```

---

## Task 7: 前端基础 - 类型、服务、主题

**Files:**
- Create: `src/types/index.ts`
- Create: `src/services/tauri.ts`
- Create: `src/hooks/useTheme.ts`
- Create: `src/styles/variables.css`
- Create: `src/styles/global.css`

- [ ] **Step 1: 创建 TypeScript 类型定义**

创建 `src/types/index.ts`：

```typescript
export interface Course {
  id: string;
  name: string;
  folder_path: string;
  added_at: string;
  last_played_at: string | null;
  videos: Record<string, VideoProgress>;
}

export interface VideoProgress {
  status: "unwatched" | "watching" | "completed";
  last_position: number;
  duration: number;
  last_played_at: string | null;
  bookmarks: Bookmark[];
}

export interface Bookmark {
  id: string;
  time: number;
  note: string;
  created_at: string;
}

export interface VideoTreeNode {
  name: string;
  path: string;
  is_dir: boolean;
  children: VideoTreeNode[];
}

export interface CourseSummary {
  id: string;
  name: string;
  folder_path: string;
  video_count: number;
  completed_count: number;
  last_played_at: string | null;
}

export interface BookmarkWithVideo {
  bookmark: Bookmark;
  video_path: string;
  course_id: string;
  course_name: string;
}
```

- [ ] **Step 2: 创建 Tauri invoke 封装**

创建 `src/services/tauri.ts`：

```typescript
import { invoke } from "@tauri-apps/api/core";
import type {
  Course,
  CourseSummary,
  VideoTreeNode,
  VideoProgress,
  Bookmark,
  BookmarkWithVideo,
} from "../types";

// Course
export const getCourses = (): Promise<CourseSummary[]> =>
  invoke("get_courses");

export const addCourse = (folderPath?: string): Promise<Course> =>
  invoke("add_course", { folderPath: folderPath ?? null });

export const removeCourse = (courseId: string): Promise<void> =>
  invoke("remove_course", { courseId });

export const rescanCourse = (courseId: string): Promise<Course> =>
  invoke("rescan_course", { courseId });

// Video
export const getVideoTree = (courseId: string): Promise<VideoTreeNode[]> =>
  invoke("get_video_tree", { courseId });

export const getVideoProgress = (
  courseId: string,
  videoPath: string
): Promise<VideoProgress> => invoke("get_video_progress", { courseId, videoPath });

export const saveProgress = (
  courseId: string,
  videoPath: string,
  position: number,
  duration: number
): Promise<void> => invoke("save_progress", { courseId, videoPath, position, duration });

// Bookmark
export const addBookmark = (
  courseId: string,
  videoPath: string,
  time: number,
  note: string
): Promise<Bookmark> => invoke("add_bookmark", { courseId, videoPath, time, note });

export const removeBookmark = (
  courseId: string,
  videoPath: string,
  bookmarkId: string
): Promise<void> => invoke("remove_bookmark", { courseId, videoPath, bookmarkId });

export const getCourseBookmarks = (
  courseId: string
): Promise<BookmarkWithVideo[]> => invoke("get_course_bookmarks", { courseId });

export const getAllBookmarks = (): Promise<BookmarkWithVideo[]> =>
  invoke("get_all_bookmarks");
```

- [ ] **Step 3: 创建主题 Hook**

创建 `src/hooks/useTheme.ts`：

```typescript
import { useState, useEffect } from "react";

export type Theme = "dark" | "light";

function getSystemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem("videohub-theme") as Theme | null;
    return saved ?? getSystemTheme();
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("videohub-theme", theme);
  }, [theme]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem("videohub-theme")) {
        setThemeState(e.matches ? "dark" : "light");
      }
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const setTheme = (t: Theme) => {
    setThemeState(t);
  };

  const toggleTheme = () => {
    setThemeState((prev) => (prev === "dark" ? "light" : "dark"));
  };

  return { theme, setTheme, toggleTheme };
}
```

- [ ] **Step 4: 创建 CSS 变量**

创建 `src/styles/variables.css`：

```css
:root,
[data-theme="dark"] {
  --color-base: #11111b;
  --color-mantle: #181825;
  --color-crust: #1e1e2e;

  --color-surface0: #313244;
  --color-surface1: #45475a;
  --color-surface2: #585b70;

  --color-overlay0: #6c7086;
  --color-overlay1: #7f849c;
  --color-overlay2: #9399b2;

  --color-text: #cdd6f4;
  --color-subtext0: #a6adc8;
  --color-subtext1: #bac2de;

  --color-lavender: #89b4fa;
  --color-blue: #89dceb;
  --color-green: #a6e3a1;
  --color-yellow: #f9e2af;
  --color-red: #f38ba8;
  --color-peach: #fab387;
  --color-mauve: #cba6f7;
  --color-pink: #f5c2e7;
  --color-teal: #94e2d5;

  --color-accent: #89b4fa;
  --color-accent-hover: #74a8f7;

  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.3);
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.4);
  --shadow-lg: 0 8px 24px rgba(0, 0, 0, 0.5);

  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;

  --font-sans: "Segoe UI", system-ui, -apple-system, sans-serif;
  --font-mono: "Cascadia Code", "Fira Code", monospace;

  --transition-fast: 0.15s ease;
  --transition-normal: 0.25s ease;
  --transition-slow: 0.4s ease;
}

[data-theme="light"] {
  --color-base: #eff1f5;
  --color-mantle: #e6e9ef;
  --color-crust: #dce0e8;

  --color-surface0: #ccd0da;
  --color-surface1: #bcc0cc;
  --color-surface2: #acb0be;

  --color-overlay0: #9ca0b0;
  --color-overlay1: #8c8fa1;
  --color-overlay2: #7c7f93;

  --color-text: #4c4f69;
  --color-subtext0: #5c5f77;
  --color-subtext1: #6c6f85;

  --color-lavender: #7287fd;
  --color-blue: #04a5e5;
  --color-green: #40a02b;
  --color-yellow: #df8e1d;
  --color-red: #d20f39;
  --color-peach: #fe640b;
  --color-mauve: #8839ef;
  --color-pink: #ea76cb;
  --color-teal: #179299;

  --color-accent: #7287fd;
  --color-accent-hover: #5f73f0;

  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.08);
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.1);
  --shadow-lg: 0 8px 24px rgba(0, 0, 0, 0.15);
}
```

- [ ] **Step 5: 创建全局样式**

创建 `src/styles/global.css`：

```css
@import "./variables.css";

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #root {
  height: 100%;
  width: 100%;
  overflow: hidden;
}

body {
  font-family: var(--font-sans);
  background-color: var(--color-base);
  color: var(--color-text);
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: var(--color-surface1);
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: var(--color-surface2);
}

a {
  color: var(--color-accent);
  text-decoration: none;
}

button {
  font-family: inherit;
  cursor: pointer;
  border: none;
  background: none;
  color: var(--color-text);
  font-size: inherit;
}

input, textarea {
  font-family: inherit;
  font-size: inherit;
}

::selection {
  background: var(--color-accent);
  color: var(--color-base);
}
```

- [ ] **Step 6: 提交**

```bash
git add src/types/ src/services/ src/hooks/ src/styles/
git commit -m "feat: add frontend types, services, theme system, and global styles"
```

---

## Task 8: 布局组件与路由

**Files:**
- Create: `src/components/Layout/Layout.tsx`
- Create: `src/components/Layout/Layout.module.css`
- Modify: `src/App.tsx`
- Modify: `src/main.tsx`
- Delete: `src/App.css`

- [ ] **Step 1: 创建布局组件**

创建 `src/components/Layout/Layout.tsx`：

```tsx
import { useState, useRef, useCallback } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { BookOpen, Play, Library, Sun, Moon } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";
import styles from "./Layout.module.css";

const NAV_ITEMS = [
  { path: "/", label: "课程库", icon: Library },
  { path: "/notes", label: "书签笔记", icon: BookOpen },
];

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const navRef = useRef<HTMLElement>(null);

  const isPlaying = location.pathname.startsWith("/play");

  const navItems = isPlaying
    ? [...NAV_ITEMS, { path: location.pathname, label: "正在播放", icon: Play }]
    : NAV_ITEMS;

  const handleNavClick = useCallback(
    (path: string) => {
      navigate(path);
    },
    [navigate]
  );

  return (
    <div className={styles.layout} data-theme={theme}>
      <header className={styles.header}>
        <div className={styles.logo} onClick={() => navigate("/")}>
          <span className={styles.logoIcon}>🎬</span>
          <span className={styles.logoText}>VideoHub</span>
        </div>
        <nav className={styles.nav} ref={navRef}>
          {navItems.map((item) => (
            <button
              key={item.label}
              className={`${styles.navItem} ${
                location.pathname === item.path ||
                (item.path === "/" && location.pathname === "/")
                  ? styles.navItemActive
                  : ""
              }`}
              onClick={() => handleNavClick(item.path)}
            >
              <item.icon size={16} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <button
          className={styles.themeToggle}
          onClick={toggleTheme}
          title={`切换到${theme === "dark" ? "浅色" : "深色"}模式`}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
```

- [ ] **Step 2: 创建布局样式**

创建 `src/components/Layout/Layout.module.css`：

```css
.layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  background: var(--color-base);
}

.header {
  display: flex;
  align-items: center;
  padding: 0 16px;
  height: 48px;
  background: var(--color-crust);
  border-bottom: 1px solid var(--color-surface0);
  flex-shrink: 0;
  gap: 16px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  flex-shrink: 0;
}

.logoIcon {
  font-size: 20px;
}

.logoText {
  font-size: 16px;
  font-weight: 700;
  color: var(--color-accent);
}

.nav {
  display: flex;
  gap: 4px;
  flex: 1;
}

.navItem {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: var(--radius-md);
  color: var(--color-overlay1);
  font-size: 13px;
  transition: color var(--transition-fast), background var(--transition-fast);
}

.navItem:hover {
  color: var(--color-text);
  background: var(--color-surface0);
}

.navItemActive {
  color: var(--color-accent);
  background: var(--color-surface0);
}

.navItemActive:hover {
  color: var(--color-accent);
}

.themeToggle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  color: var(--color-overlay1);
  transition: color var(--transition-fast), background var(--transition-fast);
}

.themeToggle:hover {
  color: var(--color-text);
  background: var(--color-surface0);
}

.main {
  flex: 1;
  overflow: hidden;
}
```

- [ ] **Step 3: 更新 App.tsx 路由配置**

将 `src/App.tsx` 替换为：

```tsx
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout/Layout";
import CourseLibrary from "./pages/CourseLibrary/CourseLibrary";
import Player from "./pages/Player/Player";
import Notes from "./pages/Notes/Notes";
import "./styles/global.css";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<CourseLibrary />} />
          <Route path="/play/:courseId" element={<Player />} />
          <Route path="/notes" element={<Notes />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
```

- [ ] **Step 4: 删除旧的 App.css**

删除 `src/App.css` 和 `src/assets/react.svg`（不再需要）

- [ ] **Step 5: 提交**

```bash
git add src/components/Layout/ src/App.tsx
git rm src/App.css src/assets/react.svg
git commit -m "feat: add Layout component, routing, and global styles"
```

---

## Task 9: 课程库页面

**Files:**
- Create: `src/components/CourseCard/CourseCard.tsx`
- Create: `src/components/CourseCard/CourseCard.module.css`
- Create: `src/pages/CourseLibrary/CourseLibrary.tsx`
- Create: `src/pages/CourseLibrary/CourseLibrary.module.css`

- [ ] **Step 1: 创建课程卡片组件**

创建 `src/components/CourseCard/CourseCard.tsx`：

```tsx
import { useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Play, MoreVertical, RefreshCw, Trash2, Edit3 } from "lucide-react";
import type { CourseSummary } from "../../types";
import styles from "./CourseCard.module.css";

const GRADIENTS = [
  "linear-gradient(135deg, #89b4fa, #cba6f7)",
  "linear-gradient(135deg, #a6e3a1, #94e2d5)",
  "linear-gradient(135deg, #f9e2af, #fab387)",
  "linear-gradient(135deg, #f38ba8, #f5c2e7)",
  "linear-gradient(135deg, #89dceb, #74c7ec)",
  "linear-gradient(135deg, #cba6f7, #f5c2e7)",
];

interface Props {
  course: CourseSummary;
  onRemove: (id: string) => void;
  onRescan: (id: string) => void;
}

export default function CourseCard({ course, onRemove, onRescan }: Props) {
  const navigate = useNavigate();
  const cardRef = useRef<HTMLDivElement>(null);
  const gradientIndex =
    course.name.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) %
    GRADIENTS.length;

  const progress =
    course.video_count > 0
      ? Math.round((course.completed_count / course.video_count) * 100)
      : 0;

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={cardRef} className={styles.card}>
      <div
        className={styles.cover}
        style={{ background: GRADIENTS[gradientIndex] }}
        onClick={() => navigate(`/play/${course.id}`)}
      >
        <span className={styles.coverIcon}>📁</span>
      </div>
      <div className={styles.body}>
        <div className={styles.header}>
          <h3
            className={styles.name}
            onClick={() => navigate(`/play/${course.id}`)}
          >
            {course.name}
          </h3>
          <div className={styles.menuWrapper} ref={menuRef}>
            <button
              className={styles.menuBtn}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <MoreVertical size={16} />
            </button>
            {menuOpen && (
              <div className={styles.menu}>
                <button
                  onClick={() => {
                    onRescan(course.id);
                    setMenuOpen(false);
                  }}
                >
                  <RefreshCw size={14} /> 重新扫描
                </button>
                <button
                  onClick={() => {
                    onRemove(course.id);
                    setMenuOpen(false);
                  }}
                  className={styles.menuDanger}
                >
                  <Trash2 size={14} /> 删除课程
                </button>
              </div>
            )}
          </div>
        </div>
        <p className={styles.meta}>
          {course.video_count} 个视频
          {course.last_played_at &&
            ` · 上次: ${formatTimeAgo(course.last_played_at)}`}
        </p>
        <div className={styles.progressBar}>
          <div
            className={styles.progressFill}
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className={styles.progressText}>
          <span>
            {course.completed_count}/{course.video_count} 已完成
          </span>
          {progress > 0 && progress < 100 && (
            <button
              className={styles.continueBtn}
              onClick={() => navigate(`/play/${course.id}`)}
            >
              <Play size={12} /> 继续观看
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes}分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}天前`;
  return `${Math.floor(days / 30)}个月前`;
}
```

注意：需要在文件顶部添加 `import { useState } from "react";`，修正如下：

在 `src/components/CourseCard/CourseCard.tsx` 的第一行 import 中加入 `useState`：

```tsx
import { useState, useRef, useEffect } from "react";
```

- [ ] **Step 2: 创建课程卡片样式**

创建 `src/components/CourseCard/CourseCard.module.css`：

```css
.card {
  width: 240px;
  background: var(--color-crust);
  border-radius: var(--radius-lg);
  overflow: hidden;
  border: 1px solid var(--color-surface0);
  transition: transform var(--transition-fast), box-shadow var(--transition-fast);
}

.card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.cover {
  height: 130px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.coverIcon {
  font-size: 40px;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
}

.body {
  padding: 12px;
}

.header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.name {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text);
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.name:hover {
  color: var(--color-accent);
}

.menuWrapper {
  position: relative;
}

.menuBtn {
  color: var(--color-overlay0);
  padding: 2px;
  border-radius: var(--radius-sm);
}

.menuBtn:hover {
  color: var(--color-text);
  background: var(--color-surface0);
}

.menu {
  position: absolute;
  top: 100%;
  right: 0;
  background: var(--color-crust);
  border: 1px solid var(--color-surface0);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg);
  min-width: 140px;
  z-index: 100;
  overflow: hidden;
}

.menu button {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 12px;
  font-size: 12px;
  color: var(--color-text);
}

.menu button:hover {
  background: var(--color-surface0);
}

.menuDanger {
  color: var(--color-red);
}

.menuDanger:hover {
  background: rgba(243, 139, 168, 0.1);
}

.meta {
  font-size: 11px;
  color: var(--color-subtext0);
  margin-top: 4px;
}

.progressBar {
  margin-top: 8px;
  height: 3px;
  background: var(--color-surface0);
  border-radius: 2px;
  overflow: hidden;
}

.progressFill {
  height: 100%;
  background: linear-gradient(90deg, var(--color-accent), var(--color-green));
  border-radius: 2px;
  transition: width var(--transition-normal);
}

.progressText {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 6px;
  font-size: 11px;
  color: var(--color-subtext0);
}

.continueBtn {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--color-yellow);
  font-size: 11px;
  padding: 2px 6px;
  border-radius: var(--radius-sm);
}

.continueBtn:hover {
  background: rgba(249, 226, 175, 0.1);
}
```

- [ ] **Step 3: 创建课程库页面**

创建 `src/pages/CourseLibrary/CourseLibrary.tsx`：

```tsx
import { useState, useEffect, useCallback } from "react";
import { Plus, FolderOpen } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { getCourses, addCourse, removeCourse, rescanCourse } from "../../services/tauri";
import type { CourseSummary } from "../../types";
import CourseCard from "../../components/CourseCard/CourseCard";
import styles from "./CourseLibrary.module.css";

export default function CourseLibrary() {
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCourses = useCallback(async () => {
    try {
      const list = await getCourses();
      setCourses(list);
    } catch (e) {
      console.error("加载课程列表失败:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const handleAdd = async () => {
    try {
      const selected = await open({ directory: true, multiple: false });
      if (selected) {
        await addCourse(selected as string);
        await loadCourses();
      }
    } catch (e) {
      console.error("添加课程失败:", e);
    }
  };

  const handleRemove = async (id: string) => {
    try {
      await removeCourse(id);
      setCourses((prev) => prev.filter((c) => c.id !== id));
    } catch (e) {
      console.error("删除课程失败:", e);
    }
  };

  const handleRescan = async (id: string) => {
    try {
      await rescanCourse(id);
      await loadCourses();
    } catch (e) {
      console.error("重新扫描失败:", e);
    }
  };

  if (loading) {
    return <div className={styles.empty}>加载中...</div>;
  }

  return (
    <div className={styles.container}>
      <div className={styles.grid}>
        {courses.map((course) => (
          <CourseCard
            key={course.id}
            course={course}
            onRemove={handleRemove}
            onRescan={handleRescan}
          />
        ))}
        <button className={styles.addCard} onClick={handleAdd}>
          <Plus size={32} strokeWidth={1.5} />
          <span>添加新课程</span>
          <span className={styles.addHint}>
            <FolderOpen size={14} /> 选择视频文件夹
          </span>
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: 创建课程库样式**

创建 `src/pages/CourseLibrary/CourseLibrary.module.css`：

```css
.container {
  height: 100%;
  overflow-y: auto;
  padding: 24px;
}

.grid {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
}

.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--color-overlay0);
  font-size: 14px;
}

.addCard {
  width: 240px;
  min-height: 220px;
  background: var(--color-crust);
  border: 2px dashed var(--color-surface0);
  border-radius: var(--radius-lg);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--color-overlay0);
  transition: border-color var(--transition-fast), color var(--transition-fast);
}

.addCard:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.addHint {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  margin-top: 4px;
}
```

- [ ] **Step 5: 安装 dialog 插件**

Run:
```bash
cd src-tauri && cargo add tauri-plugin-dialog
pnpm add @tauri-apps/plugin-dialog
```

在 `src-tauri/src/lib.rs` 的 `tauri::Builder::default()` 后添加 `.plugin(tauri_plugin_dialog::init())`。

在 `src-tauri/capabilities/default.json` 的 `permissions` 数组中确认已包含 `"dialog:default"`（Task 1 已添加）。

- [ ] **Step 6: 验证编译**

Run:
```bash
pnpm build && cd src-tauri && cargo check
```
Expected: 前端和后端都编译通过

- [ ] **Step 7: 提交**

```bash
git add src/components/CourseCard/ src/pages/CourseLibrary/
git commit -m "feat: add CourseLibrary page with card grid and folder picker"
```

---

## Task 10: 视频播放器页面

**Files:**
- Create: `src/components/VideoTree/VideoTree.tsx`
- Create: `src/components/VideoTree/VideoTree.module.css`
- Create: `src/components/VideoPlayer/VideoPlayer.tsx`
- Create: `src/components/VideoPlayer/VideoPlayer.module.css`
- Create: `src/components/BookmarkPanel/BookmarkPanel.tsx`
- Create: `src/components/BookmarkPanel/BookmarkPanel.module.css`
- Create: `src/pages/Player/Player.tsx`
- Create: `src/pages/Player/Player.module.css`

这是最核心的页面，包含视频播放器、文件树、书签面板三个子组件。

- [ ] **Step 1: 创建 VideoTree 组件**

创建 `src/components/VideoTree/VideoTree.tsx`：

```tsx
import { useState } from "react";
import { ChevronRight, ChevronDown, Check, Circle } from "lucide-react";
import type { VideoTreeNode, VideoProgress } from "../../types";
import styles from "./VideoTree.module.css";

interface Props {
  tree: VideoTreeNode[];
  progressMap: Record<string, VideoProgress>;
  currentVideo: string | null;
  onSelect: (path: string) => void;
}

export default function VideoTree({
  tree,
  progressMap,
  currentVideo,
  onSelect,
}: Props) {
  return (
    <div className={styles.tree}>
      {tree.map((node) => (
        <TreeNode
          key={node.path}
          node={node}
          progressMap={progressMap}
          currentVideo={currentVideo}
          onSelect={onSelect}
          depth={0}
        />
      ))}
    </div>
  );
}

interface TreeNodeProps {
  node: VideoTreeNode;
  progressMap: Record<string, VideoProgress>;
  currentVideo: string | null;
  onSelect: (path: string) => void;
  depth: number;
}

function TreeNode({
  node,
  progressMap,
  currentVideo,
  onSelect,
  depth,
}: TreeNodeProps) {
  const [expanded, setExpanded] = useState(true);

  if (node.is_dir) {
    return (
      <div>
        <button
          className={styles.folder}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          <span className={styles.folderIcon}>📁</span>
          <span className={styles.folderName}>{node.name}</span>
        </button>
        {expanded &&
          node.children.map((child) => (
            <TreeNode
              key={child.path}
              node={child}
              progressMap={progressMap}
              currentVideo={currentVideo}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
      </div>
    );
  }

  const progress = progressMap[node.path];
  const isCompleted = progress?.status === "completed";
  const isCurrent = currentVideo === node.path;

  return (
    <button
      className={`${styles.video} ${isCurrent ? styles.videoActive : ""}`}
      style={{ paddingLeft: `${depth * 16 + 24}px` }}
      onClick={() => onSelect(node.path)}
    >
      {isCompleted ? (
        <Check size={12} className={styles.iconCompleted} />
      ) : (
        <Circle size={12} className={styles.iconUnwatched} />
      )}
      <span className={isCompleted ? styles.nameCompleted : styles.name}>
        {node.name}
      </span>
    </button>
  );
}
```

- [ ] **Step 2: 创建 VideoTree 样式**

创建 `src/components/VideoTree/VideoTree.module.css`：

```css
.tree {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.folder {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  padding: 6px 8px;
  font-size: 11px;
  color: var(--color-overlay1);
  font-weight: 600;
}

.folder:hover {
  background: var(--color-surface0);
}

.folderIcon {
  font-size: 12px;
}

.folderName {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.video {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 5px 8px 5px 24px;
  font-size: 11px;
  color: var(--color-text);
  border-radius: var(--radius-sm);
  transition: background var(--transition-fast);
}

.video:hover {
  background: var(--color-surface0);
}

.videoActive {
  background: var(--color-surface0);
  border-left: 3px solid var(--color-yellow);
  padding-left: 21px;
}

.iconCompleted {
  color: var(--color-green);
  flex-shrink: 0;
}

.iconUnwatched {
  color: var(--color-surface2);
  flex-shrink: 0;
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nameCompleted {
  composes: name;
  color: var(--color-green);
}
```

- [ ] **Step 3: 创建 BookmarkPanel 组件**

创建 `src/components/BookmarkPanel/BookmarkPanel.tsx`：

```tsx
import { Clock, Trash2 } from "lucide-react";
import type { Bookmark } from "../../types";
import styles from "./BookmarkPanel.module.css";

interface Props {
  bookmarks: Bookmark[];
  onJump: (time: number) => void;
  onRemove: (id: string) => void;
}

export default function BookmarkPanel({ bookmarks, onJump, onRemove }: Props) {
  if (bookmarks.length === 0) {
    return (
      <div className={styles.empty}>
        <p>暂无书签</p>
        <p className={styles.hint}>按 B 键在当前位置添加书签</p>
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {bookmarks.map((bm) => (
        <div key={bm.id} className={styles.item}>
          <div className={styles.itemHeader}>
            <button
              className={styles.timeBtn}
              onClick={() => onJump(bm.time)}
            >
              <Clock size={12} />
              {formatTime(bm.time)}
            </button>
            <button
              className={styles.removeBtn}
              onClick={() => onRemove(bm.id)}
            >
              <Trash2 size={12} />
            </button>
          </div>
          {bm.note && <p className={styles.note}>{bm.note}</p>}
        </div>
      ))}
    </div>
  );
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
```

- [ ] **Step 4: 创建 BookmarkPanel 样式**

创建 `src/components/BookmarkPanel/BookmarkPanel.module.css`：

```css
.list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  color: var(--color-overlay0);
  font-size: 12px;
  gap: 4px;
}

.hint {
  font-size: 11px;
  color: var(--color-overlay0);
  opacity: 0.7;
}

.item {
  background: var(--color-surface0);
  border-radius: var(--radius-md);
  padding: 8px;
  border-left: 3px solid var(--color-accent);
}

.itemHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.timeBtn {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--color-accent);
}

.timeBtn:hover {
  text-decoration: underline;
}

.removeBtn {
  color: var(--color-overlay0);
  padding: 2px;
  opacity: 0;
  transition: opacity var(--transition-fast);
}

.item:hover .removeBtn {
  opacity: 1;
}

.removeBtn:hover {
  color: var(--color-red);
}

.note {
  font-size: 12px;
  color: var(--color-subtext0);
  margin-top: 4px;
  line-height: 1.4;
}
```

- [ ] **Step 5: 创建 VideoPlayer 组件**

创建 `src/components/VideoPlayer/VideoPlayer.tsx`：

```tsx
import { useRef, useEffect, useState, useCallback } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Rewind,
  FastForward,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Bookmark,
} from "lucide-react";
import styles from "./VideoPlayer.module.css";

interface Props {
  filePath: string;
  initialPosition: number;
  onProgress: (position: number, duration: number) => void;
  onEnded: () => void;
  onDurationLoaded: (duration: number) => void;
  bookmarks: { id: string; time: number }[];
  onAddBookmark: () => void;
}

export default function VideoPlayer({
  filePath,
  initialPosition,
  onProgress,
  onEnded,
  onDurationLoaded,
  bookmarks,
  onAddBookmark,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const lastSaveRef = useRef(0);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout>>();

  const videoUrl = filePath ? convertFileSrc(filePath) : "";

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !filePath) return;

    video.src = videoUrl;
    video.load();

    const handleLoaded = () => {
      if (initialPosition > 0 && video.duration > 0) {
        video.currentTime = initialPosition;
      }
      setDuration(video.duration);
      onDurationLoaded(video.duration);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      const now = Date.now();
      if (now - lastSaveRef.current > 2000) {
        lastSaveRef.current = now;
        onProgress(video.currentTime, video.duration);
      }
    };

    const handleEnded = () => {
      setPlaying(false);
      onProgress(video.duration, video.duration);
      onEnded();
    };

    video.addEventListener("loadedmetadata", handleLoaded);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("ended", handleEnded);

    return () => {
      video.removeEventListener("loadedmetadata", handleLoaded);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("ended", handleEnded);
    };
  }, [filePath, videoUrl]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
    }
  }, []);

  const seek = useCallback((delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + delta));
  }, []);

  const seekTo = useCallback((time: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = time;
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  }, []);

  const changePlaybackRate = useCallback((rate: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = rate;
    setPlaybackRate(rate);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
      setIsFullscreen(false);
    } else {
      container.requestFullscreen();
      setIsFullscreen(true);
    }
  }, []);

  const handleProgressClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const bar = progressRef.current;
      if (!bar || !duration) return;
      const rect = bar.getBoundingClientRect();
      const ratio = (e.clientX - rect.left) / rect.width;
      seekTo(ratio * duration);
    },
    [duration, seekTo]
  );

  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (playing) {
      hideTimerRef.current = setTimeout(() => setShowControls(false), 3000);
    }
  }, [playing]);

  // Expose seekTo and togglePlay for parent keyboard shortcuts
  useEffect(() => {
    const handler = (e: CustomEvent) => {
      if (e.detail?.action === "seekTo") seekTo(e.detail.time);
      if (e.detail?.action === "seek") seek(e.detail.delta);
      if (e.detail?.action === "togglePlay") togglePlay();
      if (e.detail?.action === "toggleFullscreen") toggleFullscreen();
      if (e.detail?.action === "changeRate") changePlaybackRate(e.detail.rate);
      if (e.detail?.action === "toggleMute") toggleMute();
    };
    window.addEventListener("video-control", handler as EventListener);
    return () =>
      window.removeEventListener("video-control", handler as EventListener);
  }, [seekTo, seek, togglePlay, toggleFullscreen, changePlaybackRate, toggleMute]);

  const rates = [0.5, 0.75, 1, 1.25, 1.5, 2];

  return (
    <div
      ref={containerRef}
      className={`${styles.container} ${!showControls ? styles.hideCursor : ""}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => playing && setShowControls(false)}
    >
      <video
        ref={videoRef}
        className={styles.video}
        onClick={togglePlay}
        playsInline
      />
      <div
        className={`${styles.controls} ${showControls ? styles.controlsVisible : ""}`}
      >
        <div
          ref={progressRef}
          className={styles.progressBar}
          onClick={handleProgressClick}
        >
          <div
            className={styles.progressFill}
            style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
          />
          {bookmarks.map((bm) => (
            <div
              key={bm.id}
              className={styles.bookmarkMark}
              style={{ left: `${duration ? (bm.time / duration) * 100 : 0}%` }}
              onClick={(e) => {
                e.stopPropagation();
                seekTo(bm.time);
              }}
            />
          ))}
        </div>
        <div className={styles.controlButtons}>
          <button onClick={() => window.dispatchEvent(new CustomEvent("video-prev"))} title="上一集 (P)">
            <SkipBack size={18} />
          </button>
          <button onClick={() => seek(-10)} title="快退10s (←)">
            <Rewind size={18} />
          </button>
          <button onClick={togglePlay} className={styles.playBtn} title="播放/暂停 (空格)">
            {playing ? <Pause size={22} /> : <Play size={22} />}
          </button>
          <button onClick={() => seek(10)} title="快进10s (→)">
            <FastForward size={18} />
          </button>
          <button onClick={() => window.dispatchEvent(new CustomEvent("video-next"))} title="下一集 (N)">
            <SkipForward size={18} />
          </button>

          <div className={styles.separator} />

          <div className={styles.rateSelector}>
            <button className={styles.rateBtn}>{playbackRate}x</button>
            <div className={styles.rateDropdown}>
              {rates.map((r) => (
                <button
                  key={r}
                  className={r === playbackRate ? styles.rateActive : ""}
                  onClick={() => changePlaybackRate(r)}
                >
                  {r}x
                </button>
              ))}
            </div>
          </div>

          <button onClick={toggleMute} title="静音 (M)">
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          <span className={styles.timeDisplay}>
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          <button onClick={onAddBookmark} title="添加书签 (B)">
            <Bookmark size={18} />
          </button>

          <button onClick={toggleFullscreen} title="全屏 (F)">
            {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}

function formatTime(s: number): string {
  if (!s || !isFinite(s)) return "0:00";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}
```

- [ ] **Step 6: 创建 VideoPlayer 样式**

创建 `src/components/VideoPlayer/VideoPlayer.module.css`：

```css
.container {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #000;
  cursor: default;
  overflow: hidden;
}

.hideCursor {
  cursor: none;
}

.video {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.controls {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.8));
  padding: 20px 16px 12px;
  opacity: 0;
  transition: opacity var(--transition-normal);
}

.controlsVisible {
  opacity: 1;
}

.progressBar {
  position: relative;
  width: 100%;
  height: 4px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 2px;
  cursor: pointer;
  margin-bottom: 10px;
}

.progressBar:hover {
  height: 6px;
}

.progressFill {
  height: 100%;
  background: var(--color-accent);
  border-radius: 2px;
  transition: width 0.1s linear;
}

.bookmarkMark {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 3px;
  height: 14px;
  background: var(--color-yellow);
  border-radius: 1px;
  cursor: pointer;
  z-index: 1;
}

.bookmarkMark:hover {
  height: 18px;
  background: var(--color-peach);
}

.controlButtons {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #fff;
}

.controlButtons button {
  color: #fff;
  padding: 4px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background var(--transition-fast);
}

.controlButtons button:hover {
  background: rgba(255, 255, 255, 0.15);
}

.playBtn {
  width: 40px;
  height: 40px;
}

.playBtn:hover {
  background: rgba(255, 255, 255, 0.2) !important;
}

.separator {
  width: 1px;
  height: 20px;
  background: rgba(255, 255, 255, 0.2);
  margin: 0 4px;
}

.rateSelector {
  position: relative;
}

.rateBtn {
  font-size: 12px;
  color: var(--color-green) !important;
  padding: 4px 8px !important;
}

.rateDropdown {
  display: none;
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(20, 20, 30, 0.95);
  border-radius: var(--radius-md);
  padding: 4px;
  margin-bottom: 8px;
  min-width: 60px;
}

.rateSelector:hover .rateDropdown {
  display: block;
}

.rateDropdown button {
  display: block;
  width: 100%;
  padding: 4px 12px !important;
  font-size: 12px;
  text-align: center;
  color: #fff !important;
}

.rateActive {
  color: var(--color-green) !important;
}

.timeDisplay {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}
```

- [ ] **Step 7: 创建 Player 页面**

创建 `src/pages/Player/Player.tsx`：

```tsx
import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { List, Bookmark as BookmarkIcon } from "lucide-react";
import type { VideoProgress, Bookmark as BookmarkType } from "../../types";
import {
  getVideoTree,
  getVideoProgress,
  saveProgress,
  addBookmark,
  removeBookmark,
  getCourseBookmarks,
} from "../../services/tauri";
import VideoPlayer from "../../components/VideoPlayer/VideoPlayer";
import VideoTree from "../../components/VideoTree/VideoTree";
import BookmarkPanel from "../../components/BookmarkPanel/BookmarkPanel";
import styles from "./Player.module.css";

export default function Player() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();

  const [folderPath, setFolderPath] = useState("");
  const [courseName, setCourseName] = useState("");
  const [tree, setTree] = useState<PlayerVideoTreeNode[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, VideoProgress>>({});
  const [currentVideo, setCurrentVideo] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<BookmarkType[]>([]);
  const [sideTab, setSideTab] = useState<"tree" | "bookmarks">("tree");
  const [showAddBookmark, setShowAddBookmark] = useState(false);
  const [bookmarkNote, setBookmarkNote] = useState("");

  const flatVideos = useCallback(
    (nodes: PlayerVideoTreeNode[]): string[] =>
      nodes.flatMap((n) => (n.is_dir ? flatVideos(n.children) : [n.path])),
    []
  );

  useEffect(() => {
    if (!courseId) return;

    (async () => {
      try {
        const [treeData, bmData] = await Promise.all([
          getVideoTree(courseId),
          getCourseBookmarks(courseId),
        ]);
        setTree(treeData);
        setBookmarks(bmData.map((b) => b.bookmark));

        // Load progress for all videos
        const videos = flatVideos(treeData);
        const pMap: Record<string, VideoProgress> = {};
        let lastWatched: string | null = null;
        let lastTime = 0;

        for (const vp of videos) {
          try {
            const p = await getVideoProgress(courseId, vp);
            pMap[vp] = p;
            if (
              p.status === "watching" &&
              p.last_played_at &&
              new Date(p.last_played_at).getTime() > lastTime
            ) {
              lastTime = new Date(p.last_played_at).getTime();
              lastWatched = vp;
            }
          } catch {
            // Video not in progress yet, skip
          }
        }

        setProgressMap(pMap);
        if (lastWatched) {
          setCurrentVideo(lastWatched);
        } else if (videos.length > 0) {
          setCurrentVideo(videos[0]);
        }
      } catch (e) {
        console.error("加载课程失败:", e);
      }
    })();
  }, [courseId, flatVideos]);

  const handleVideoSelect = useCallback((path: string) => {
    setCurrentVideo(path);
  }, []);

  const handleProgress = useCallback(
    (position: number, duration: number) => {
      if (!courseId || !currentVideo) return;
      saveProgress(courseId, currentVideo, position, duration).catch(console.error);
    },
    [courseId, currentVideo]
  );

  const handleEnded = useCallback(() => {
    if (!courseId) return;
    const videos = flatVideos(tree);
    const idx = videos.indexOf(currentVideo || "");
    if (idx >= 0 && idx < videos.length - 1) {
      setCurrentVideo(videos[idx + 1]);
    }
  }, [courseId, currentVideo, tree, flatVideos]);

  const handleAddBookmark = useCallback(() => {
    setShowAddBookmark(true);
    setBookmarkNote("");
  }, []);

  const confirmAddBookmark = useCallback(async () => {
    if (!courseId || !currentVideo) return;
    try {
      const video = document.querySelector("video");
      const time = video?.currentTime ?? 0;
      const bm = await addBookmark(courseId, currentVideo, time, bookmarkNote);
      setBookmarks((prev) => [bm, ...prev]);
      setShowAddBookmark(false);
      setBookmarkNote("");
    } catch (e) {
      console.error("添加书签失败:", e);
    }
  }, [courseId, currentVideo, bookmarkNote]);

  const handleRemoveBookmark = useCallback(
    async (id: string) => {
      if (!courseId || !currentVideo) return;
      try {
        await removeBookmark(courseId, currentVideo, id);
        setBookmarks((prev) => prev.filter((b) => b.id !== id));
      } catch (e) {
        console.error("删除书签失败:", e);
      }
    },
    [courseId, currentVideo]
  );

  const handleJumpBookmark = useCallback((time: number) => {
    window.dispatchEvent(
      new CustomEvent("video-control", { detail: { action: "seekTo", time } })
    );
  }, []);

  const currentVideoPath = currentVideo && folderPath
    ? `${folderPath}\\${currentVideo}`
    : currentVideo
    ? currentVideo
    : "";

  const currentProgress = currentVideo ? progressMap[currentVideo] : null;

  return (
    <div className={styles.page}>
      <div className={styles.breadcrumb}>
        <button className={styles.crumbLink} onClick={() => navigate("/")}>
          课程库
        </button>
        <span className={styles.crumbSep}>›</span>
        <span className={styles.crumbCurrent}>{courseName || courseId}</span>
        {currentVideo && (
          <>
            <span className={styles.crumbSep}>›</span>
            <span className={styles.crumbVideo}>
              {currentVideo.split(/[/\\]/).pop()}
            </span>
          </>
        )}
      </div>
      <div className={styles.content}>
        <div className={styles.playerArea}>
          {currentVideo ? (
            <VideoPlayer
              filePath={currentVideoPath}
              initialPosition={currentProgress?.last_position ?? 0}
              onProgress={handleProgress}
              onEnded={handleEnded}
              onDurationLoaded={() => {}}
              bookmarks={
                currentProgress?.bookmarks.map((b) => ({
                  id: b.id,
                  time: b.time,
                })) ?? []
              }
              onAddBookmark={handleAddBookmark}
            />
          ) : (
            <div className={styles.noVideo}>选择一个视频开始播放</div>
          )}
        </div>
        <div className={styles.sidebar}>
          <div className={styles.sidebarTabs}>
            <button
              className={`${styles.sidebarTab} ${sideTab === "tree" ? styles.sidebarTabActive : ""}`}
              onClick={() => setSideTab("tree")}
            >
              <List size={14} /> 视频列表
            </button>
            <button
              className={`${styles.sidebarTab} ${sideTab === "bookmarks" ? styles.sidebarTabActive : ""}`}
              onClick={() => setSideTab("bookmarks")}
            >
              <BookmarkIcon size={14} /> 书签
            </button>
          </div>
          <div className={styles.sidebarContent}>
            {sideTab === "tree" ? (
              <VideoTree
                tree={tree}
                progressMap={progressMap}
                currentVideo={currentVideo}
                onSelect={handleVideoSelect}
              />
            ) : (
              <BookmarkPanel
                bookmarks={bookmarks.filter(
                  (b) =>
                    currentProgress?.bookmarks.some((pb) => pb.id === b.id) ??
                    false
                )}
                onJump={handleJumpBookmark}
                onRemove={handleRemoveBookmark}
              />
            )}
          </div>
        </div>
      </div>
      {showAddBookmark && (
        <div className={styles.modal}>
          <div className={styles.modalContent}>
            <h3>添加书签</h3>
            <textarea
              value={bookmarkNote}
              onChange={(e) => setBookmarkNote(e.target.value)}
              placeholder="输入笔记内容..."
              rows={3}
              className={styles.modalInput}
            />
            <div className={styles.modalActions}>
              <button
                className={styles.modalCancel}
                onClick={() => setShowAddBookmark(false)}
              >
                取消
              </button>
              <button className={styles.modalConfirm} onClick={confirmAddBookmark}>
                添加
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
```

注意：需要修复 `courseName` 和 `folderPath` 的加载。在 Player 的 `useEffect` 中，需要从课程进度文件获取这些信息。修正：添加对课程信息的读取。

在 `useEffect` 的 async 函数中，需要在 `getVideoTree` 之前调用一个获取课程详情的方法。由于我们目前没有 `get_course` 命令，可以简化处理：从 localStorage 缓存课程名，或者在 `getVideoTree` 中扩展返回值。

简化方案：在 `src/services/tauri.ts` 中添加读取课程的封装，并在 Rust 侧添加一个 `get_course` 命令。但这些在 Task 4/5 中没有定义。最简方案是在 Player 中用 `getVideoProgress` 的返回推断或直接接受 courseName 未显示的情况。

**实际实现时：** 在 `src-tauri/src/commands/course.rs` 中额外添加一个命令：

```rust
#[tauri::command]
pub fn get_course(app: AppHandle, course_id: String) -> Result<Course, String> {
    storage::read_course(&app, &course_id)
}
```

并在 `lib.rs` 中注册。在 `src/services/tauri.ts` 中添加：

```typescript
export const getCourse = (courseId: string): Promise<Course> =>
  invoke("get_course", { courseId });
```

在 Player 中调用 `getCourse` 获取 `folderPath` 和 `name`。

- [ ] **Step 8: 创建 Player 样式**

创建 `src/pages/Player/Player.module.css`：

```css
.page {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: var(--color-crust);
  border-bottom: 1px solid var(--color-surface0);
  font-size: 12px;
  flex-shrink: 0;
}

.crumbLink {
  color: var(--color-accent);
  font-size: 12px;
}

.crumbLink:hover {
  text-decoration: underline;
}

.crumbSep {
  color: var(--color-overlay0);
}

.crumbCurrent {
  color: var(--color-text);
}

.crumbVideo {
  color: var(--color-yellow);
}

.content {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.playerArea {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #000;
  min-width: 0;
}

.noVideo {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--color-overlay0);
  font-size: 16px;
}

.sidebar {
  width: 260px;
  background: var(--color-mantle);
  border-left: 1px solid var(--color-surface0);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  overflow: hidden;
}

.sidebarTabs {
  display: flex;
  border-bottom: 1px solid var(--color-surface0);
}

.sidebarTab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px;
  font-size: 11px;
  color: var(--color-overlay1);
  transition: color var(--transition-fast), border-color var(--transition-fast);
  border-bottom: 2px solid transparent;
}

.sidebarTab:hover {
  color: var(--color-text);
}

.sidebarTabActive {
  color: var(--color-accent);
  border-bottom-color: var(--color-accent);
}

.sidebarContent {
  flex: 1;
  overflow-y: auto;
}

.modal {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modalContent {
  background: var(--color-crust);
  border-radius: var(--radius-lg);
  padding: 20px;
  width: 360px;
  max-width: 90%;
}

.modalContent h3 {
  font-size: 16px;
  margin-bottom: 12px;
  color: var(--color-text);
}

.modalInput {
  width: 100%;
  padding: 8px 12px;
  background: var(--color-surface0);
  border: 1px solid var(--color-surface1);
  border-radius: var(--radius-md);
  color: var(--color-text);
  resize: vertical;
}

.modalInput:focus {
  outline: none;
  border-color: var(--color-accent);
}

.modalActions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}

.modalCancel {
  padding: 6px 16px;
  border-radius: var(--radius-md);
  color: var(--color-subtext0);
}

.modalCancel:hover {
  background: var(--color-surface0);
}

.modalConfirm {
  padding: 6px 16px;
  border-radius: var(--radius-md);
  background: var(--color-accent);
  color: var(--color-base);
  font-weight: 600;
}

.modalConfirm:hover {
  background: var(--color-accent-hover);
}
```

- [ ] **Step 9: 提交**

```bash
git add src/components/VideoTree/ src/components/VideoPlayer/ src/components/BookmarkPanel/ src/pages/Player/
git commit -m "feat: add video player page with player, file tree, and bookmark panel"
```

---

## Task 11: 书签笔记页面

**Files:**
- Create: `src/pages/Notes/Notes.tsx`
- Create: `src/pages/Notes/Notes.module.css`

- [ ] **Step 1: 创建笔记页面**

创建 `src/pages/Notes/Notes.tsx`：

```tsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Clock } from "lucide-react";
import type { BookmarkWithVideo } from "../../types";
import { getAllBookmarks } from "../../services/tauri";
import styles from "./Notes.module.css";

export default function Notes() {
  const navigate = useNavigate();
  const [bookmarks, setBookmarks] = useState<BookmarkWithVideo[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllBookmarks()
      .then(setBookmarks)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const courses = Array.from(
    new Map(bookmarks.map((b) => [b.course_id, b.course_name])).entries()
  );

  const filtered =
    filter === "all"
      ? bookmarks
      : bookmarks.filter((b) => b.course_id === filter);

  const handleJump = (courseId: string, videoPath: string, time: number) => {
    navigate(`/play/${courseId}`, { state: { videoPath, time } });
  };

  if (loading) {
    return <div className={styles.empty}>加载中...</div>;
  }

  return (
    <div className={styles.page}>
      <div className={styles.filters}>
        <button
          className={`${styles.filterBtn} ${filter === "all" ? styles.filterActive : ""}`}
          onClick={() => setFilter("all")}
        >
          全部课程
        </button>
        {courses.map(([id, name]) => (
          <button
            key={id}
            className={`${styles.filterBtn} ${filter === id ? styles.filterActive : ""}`}
            onClick={() => setFilter(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className={styles.list}>
        {filtered.length === 0 ? (
          <div className={styles.empty}>暂无书签笔记</div>
        ) : (
          filtered.map((item) => (
            <div key={item.bookmark.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <span className={styles.courseName}>{item.course_name}</span>
                <span className={styles.sep}>›</span>
                <span className={styles.videoName}>
                  {item.video_path.split(/[/\\]/).pop()}
                </span>
                <span className={styles.sep}>@</span>
                <span className={styles.time}>
                  <Clock size={11} /> {formatTime(item.bookmark.time)}
                </span>
                <span className={styles.date}>
                  {formatTimeAgo(item.bookmark.created_at)}
                </span>
              </div>
              {item.bookmark.note && (
                <p className={styles.note}>{item.bookmark.note}</p>
              )}
              <button
                className={styles.jumpBtn}
                onClick={() =>
                  handleJump(item.course_id, item.video_path, item.bookmark.time)
                }
              >
                <Play size={12} /> 跳转播放
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}:${(m % 60).toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes}分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  return `${days}天前`;
}
```

- [ ] **Step 2: 创建笔记页样式**

创建 `src/pages/Notes/Notes.module.css`：

```css
.page {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.filters {
  display: flex;
  gap: 6px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--color-surface0);
  flex-wrap: wrap;
  flex-shrink: 0;
}

.filterBtn {
  padding: 4px 14px;
  border-radius: 16px;
  font-size: 12px;
  color: var(--color-text);
  background: var(--color-surface0);
  transition: background var(--transition-fast), color var(--transition-fast);
}

.filterBtn:hover {
  background: var(--color-surface1);
}

.filterActive {
  background: var(--color-accent);
  color: var(--color-base);
}

.filterActive:hover {
  background: var(--color-accent-hover);
}

.list {
  flex: 1;
  overflow-y: auto;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.card {
  background: var(--color-crust);
  border-radius: var(--radius-md);
  padding: 12px;
  border-left: 3px solid var(--color-accent);
}

.cardHeader {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 6px;
  font-size: 11px;
}

.courseName {
  color: var(--color-accent);
  font-weight: 600;
}

.sep {
  color: var(--color-overlay0);
}

.videoName {
  color: var(--color-text);
}

.time {
  display: flex;
  align-items: center;
  gap: 3px;
  color: var(--color-yellow);
}

.date {
  color: var(--color-overlay0);
  margin-left: auto;
  font-size: 10px;
}

.note {
  font-size: 13px;
  color: var(--color-subtext0);
  line-height: 1.5;
  margin-bottom: 6px;
}

.jumpBtn {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--color-accent);
  padding: 2px 0;
}

.jumpBtn:hover {
  text-decoration: underline;
}

.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--color-overlay0);
  font-size: 14px;
}
```

- [ ] **Step 3: 提交**

```bash
git add src/pages/Notes/
git commit -m "feat: add bookmark notes page with course filtering"
```

---

## Task 12: 键盘快捷键

**Files:**
- Create: `src/hooks/useKeyboardShortcuts.ts`
- Modify: `src/pages/Player/Player.tsx` (引入 hook)

- [ ] **Step 1: 创建快捷键 Hook**

创建 `src/hooks/useKeyboardShortcuts.ts`：

```typescript
import { useEffect } from "react";

interface ShortcutActions {
  onPrev: () => void;
  onNext: () => void;
}

export function useKeyboardShortcuts({ onPrev, onNext }: ShortcutActions) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't trigger when typing in input/textarea
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      switch (true) {
        case e.code === "Space":
          e.preventDefault();
          window.dispatchEvent(new CustomEvent("video-control", { detail: { action: "togglePlay" } }));
          break;
        case e.code === "ArrowLeft" && e.shiftKey:
          e.preventDefault();
          window.dispatchEvent(new CustomEvent("video-control", { detail: { action: "seek", delta: -30 } }));
          break;
        case e.code === "ArrowRight" && e.shiftKey:
          e.preventDefault();
          window.dispatchEvent(new CustomEvent("video-control", { detail: { action: "seek", delta: 30 } }));
          break;
        case e.code === "ArrowLeft":
          e.preventDefault();
          window.dispatchEvent(new CustomEvent("video-control", { detail: { action: "seek", delta: -5 } }));
          break;
        case e.code === "ArrowRight":
          e.preventDefault();
          window.dispatchEvent(new CustomEvent("video-control", { detail: { action: "seek", delta: 5 } }));
          break;
        case e.code === "ArrowUp":
          e.preventDefault();
          window.dispatchEvent(new CustomEvent("video-control", { detail: { action: "changeVolume", delta: 0.1 } }));
          break;
        case e.code === "ArrowDown":
          e.preventDefault();
          window.dispatchEvent(new CustomEvent("video-control", { detail: { action: "changeVolume", delta: -0.1 } }));
          break;
        case e.key === "n" || e.key === "N":
          onNext();
          break;
        case e.key === "p" || e.key === "P":
          onPrev();
          break;
        case e.key === "f" || e.key === "F":
          window.dispatchEvent(new CustomEvent("video-control", { detail: { action: "toggleFullscreen" } }));
          break;
        case e.key === "m" || e.key === "M":
          window.dispatchEvent(new CustomEvent("video-control", { detail: { action: "toggleMute" } }));
          break;
        case e.key === "[":
          window.dispatchEvent(new CustomEvent("video-control", { detail: { action: "changeRate", delta: -0.25 } }));
          break;
        case e.key === "]":
          window.dispatchEvent(new CustomEvent("video-control", { detail: { action: "changeRate", delta: 0.25 } }));
          break;
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onPrev, onNext]);
}
```

- [ ] **Step 2: 在 Player 页面中引入快捷键**

在 `src/pages/Player/Player.tsx` 中添加 import：

```tsx
import { useKeyboardShortcuts } from "../../hooks/useKeyboardShortcuts";
```

在 Player 组件内部（`const [showAddBookmark, ...]` 之后）添加：

```tsx
  const videos = flatVideos(tree);
  const currentIdx = videos.indexOf(currentVideo || "");

  useKeyboardShortcuts({
    onPrev: () => {
      if (currentIdx > 0) setCurrentVideo(videos[currentIdx - 1]);
    },
    onNext: () => {
      if (currentIdx < videos.length - 1) setCurrentVideo(videos[currentIdx + 1]);
    },
  });
```

注意：需要移除 Player 中之前重复定义的 `flatVideos` 调用，避免变量冲突。

- [ ] **Step 3: 提交**

```bash
git add src/hooks/useKeyboardShortcuts.ts src/pages/Player/Player.tsx
git commit -m "feat: add keyboard shortcuts for video playback control"
```

---

## Task 13: GSAP 动效集成

**Files:**
- Modify: `src/pages/CourseLibrary/CourseLibrary.tsx` (卡片 stagger 动画)
- Modify: `src/components/Layout/Layout.tsx` (页面过渡动画)

- [ ] **Step 1: 课程卡片 stagger 进入动画**

在 `src/pages/CourseLibrary/CourseLibrary.tsx` 中添加 GSAP：

```tsx
import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
```

在 `CourseLibrary` 组件中添加：

```tsx
  const gridRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (gridRef.current) {
      const cards = gridRef.current.querySelectorAll("[data-card]");
      gsap.fromTo(
        cards,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, stagger: 0.08, duration: 0.4, ease: "power2.out" }
      );
    }
  }, { scope: gridRef, dependencies: [courses] });
```

将 grid div 添加 ref 和 data 属性：

```tsx
      <div className={styles.grid} ref={gridRef}>
        {courses.map((course) => (
          <div key={course.id} data-card>
            <CourseCard
              course={course}
              onRemove={handleRemove}
              onRescan={handleRescan}
            />
          </div>
        ))}
```

注意：需要从 `import { useState, useEffect, useCallback } from "react"` 中添加 `useRef`。

- [ ] **Step 2: 页面切换过渡动画**

在 `src/components/Layout/Layout.tsx` 中添加：

```tsx
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
```

在 Layout 组件中添加：

```tsx
  const mainRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (mainRef.current) {
      gsap.fromTo(
        mainRef.current,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }
      );
    }
  }, { scope: mainRef, dependencies: [location.pathname] });
```

将 `<main>` 添加 ref：

```tsx
      <main className={styles.main} ref={mainRef}>
```

需要在顶部注册 GSAP：

```tsx
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
gsap.registerPlugin(useGSAP);
```

- [ ] **Step 3: 注册 GSAP 插件**

在 `src/main.tsx` 顶部添加：

```tsx
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
gsap.registerPlugin(useGSAP);
```

- [ ] **Step 4: 提交**

```bash
git add src/pages/CourseLibrary/CourseLibrary.tsx src/components/Layout/Layout.tsx src/main.tsx
git commit -m "feat: add GSAP animations for card stagger and page transitions"
```

---

## Task 14: 集成测试与修复

**Files:**
- 可能修改多个文件以修复编译错误

- [ ] **Step 1: 前端编译检查**

Run:
```bash
pnpm build
```
Expected: 编译通过。如有 TypeScript 错误，逐一修复。

- [ ] **Step 2: Rust 编译检查**

Run:
```bash
cd src-tauri && cargo check
```
Expected: 编译通过

- [ ] **Step 3: 启动开发模式进行功能测试**

Run:
```bash
pnpm tauri dev
```

验证以下功能：
1. 应用启动，显示课程库空页面
2. 点击 "添加新课程"，选择视频文件夹
3. 课程卡片出现，显示进度信息
4. 点击课程卡片进入播放页
5. 左侧视频树正确显示文件夹结构
6. 点击视频可以播放
7. 切换视频后进度保存
8. 添加/删除书签功能
9. 书签笔记页面显示正确
10. 主题切换正常
11. 键盘快捷键生效

- [ ] **Step 4: 修复发现的问题**

根据测试结果修复 bug。

- [ ] **Step 5: 最终提交**

```bash
git add -A
git commit -m "fix: integration fixes and polish"
```

---

## 自检清单

- [x] **Spec coverage:** 所有设计文档中的功能均有对应 Task
  - 课程管理: Task 4, 9
  - 视频播放 + 进度: Task 5, 10
  - 书签笔记: Task 6, 11
  - 主题系统: Task 7
  - GSAP 动效: Task 13
  - 键盘快捷键: Task 12
  - 路由布局: Task 8
  - 数据模型: Task 2
  - 文件扫描: Task 3
- [x] **Placeholder scan:** 无 TBD / TODO / "implement later"
- [x] **Type consistency:** Rust 类型与 TypeScript 类型对应一致
