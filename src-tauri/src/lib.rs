mod commands;
mod models;
mod scanner;
mod storage;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            commands::course::get_courses,
            commands::course::get_course,
            commands::course::add_course,
            commands::course::remove_course,
            commands::course::rescan_course,
            commands::course::get_video_tree,
            commands::video::get_video_progress,
            commands::video::save_progress,
            commands::bookmark::add_bookmark,
            commands::bookmark::remove_bookmark,
            commands::bookmark::get_course_bookmarks,
            commands::bookmark::get_all_bookmarks,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
