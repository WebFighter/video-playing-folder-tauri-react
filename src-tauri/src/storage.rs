use crate::models::{Course, CoursesIndex};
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
