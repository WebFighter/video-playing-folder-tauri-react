# 安装前端依赖
install:
    pnpm install

# 启动开发服务器（Vite + Tauri 桌面窗口）
dev:
    pnpm tauri dev

# 仅启动前端开发服务器（不带 Tauri 窗口）
dev-web:
    pnpm dev

# TypeScript 类型检查 + Vite 构建
build:
    pnpm build

# 构建生产环境 Tauri 应用程序
build-release:
    pnpm tauri build

# 本地预览 Vite 构建
preview:
    pnpm preview

# 运行 Rust 测试
test-rust:
    cd src-tauri && cargo test

# 运行 Rust clippy 检查
lint-rust:
    cd src-tauri && cargo clippy

# 格式化 Rust 代码
fmt-rust:
    cd src-tauri && cargo fmt

# 检查 Rust 代码格式
fmt-rust-check:
    cd src-tauri && cargo fmt --check
