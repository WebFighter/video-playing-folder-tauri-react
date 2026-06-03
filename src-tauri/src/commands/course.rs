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
pub fn get_course(app: AppHandle, course_id: String) -> Result<Course, String> {
    storage::read_course(&app, &course_id)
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
