#[tauri::command]
fn set_dock_badge(count: i64) {
    #[cfg(target_os = "macos")]
    unsafe {
        use objc::runtime::{Class, Object};
        use objc::{msg_send, sel, sel_impl};
        use std::ffi::CString;

        let app_cls = Class::get("NSApplication").expect("NSApplication");
        let app: *mut Object = msg_send![app_cls, sharedApplication];
        let dock_tile: *mut Object = msg_send![app, dockTile];
        let label = if count > 0 { count.to_string() } else { String::new() };
        let c_str = CString::new(label).unwrap();
        let ns_cls = Class::get("NSString").expect("NSString");
        let badge: *mut Object = msg_send![ns_cls, stringWithUTF8String: c_str.as_ptr()];
        let _: () = msg_send![dock_tile, setBadgeLabel: badge];
        let _: () = msg_send![dock_tile, display];
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    use tauri::Manager;
    use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

    tauri::Builder::default()
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        if let Some(win) = app.get_webview_window("main") {
                            if win.is_visible().unwrap_or(false) {
                                let _ = win.hide();
                            } else {
                                let _ = win.show();
                                let _ = win.set_focus();
                            }
                        }
                    }
                })
                .build(),
        )
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            // Register Cmd+Shift+T to toggle widget visibility
            let shortcut = Shortcut::new(Some(Modifiers::META | Modifiers::SHIFT), Code::KeyT);
            app.global_shortcut().register(shortcut)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![set_dock_badge])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
