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

    let progress = course.videos.entry(video_path).or_insert_with(|| VideoProgress {
        status: "watching".to_string(),
        last_position: 0.0,
        duration: 0.0,
        last_played_at: None,
        bookmarks: vec![],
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
