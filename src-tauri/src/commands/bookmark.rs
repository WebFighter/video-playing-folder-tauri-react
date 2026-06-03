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
