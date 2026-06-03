use crate::models::VideoTreeNode;
use std::path::Path;

const VIDEO_EXTENSIONS: &[&str] = &["mp4", "webm", "ogg", "mov", "avi", "mkv"];

pub fn is_video_file(path: &Path) -> bool {
    path.extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| VIDEO_EXTENSIONS.contains(&ext.to_lowercase().as_str()))
        .unwrap_or(false)
}

/// Convert a relative path to use forward slashes for consistency
fn to_forward_slash(path: &std::ffi::OsStr) -> String {
    path.to_str()
        .unwrap_or("")
        .replace('\\', "/")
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
                let relative = path.strip_prefix(root)
                    .map(|p| to_forward_slash(p.as_os_str()))
                    .unwrap_or_default();
                nodes.push(VideoTreeNode {
                    name,
                    path: relative,
                    is_dir: true,
                    children,
                });
            }
        } else if is_video_file(&path) {
            let relative = path.strip_prefix(root)
                .map(|p| to_forward_slash(p.as_os_str()))
                .unwrap_or_default();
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
