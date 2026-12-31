//! Orlis Play for Android: the same game page and files as the Windows app, full screen on a TV box.
//!
//! The games know nothing about it. What both apps need (the phones' hub, finding the family's server, checking a
//! signature) is the Windows app's own code, used from where it is. Turning the screen, the remote and starting with
//! the box are Android's side: overlay/.

use std::{fs, path::PathBuf};
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

#[path = "../../app/client/src-tauri/src/pad.rs"]
mod pad;
#[path = "../../app/client/src-tauri/src/servers.rs"]
mod servers;
#[path = "../../app/client/src-tauri/src/signed.rs"]
mod signed;

/// No Tailscale on a box: the family's server is looked for on the Wi-Fi only.
mod setup {
    pub fn tailscale_status_json() -> Option<Vec<u8>> { None }
}

/// Where the phones' pages are: Android keeps an app's files packed, so `unpack` puts these on the disk for the hub.
mod web {
    use super::*;
    pub fn resources(app: &AppHandle) -> Option<PathBuf> { app.path().app_local_data_dir().ok().map(|d| d.join("phones")) }
    pub fn pad_dir(app: &AppHandle) -> Option<PathBuf> { resources(app).map(|r| r.join("dist-pad")) }
}

fn unpack(app: &AppHandle) -> Option<()> {
    let to = web::resources(app)?;
    let _ = fs::remove_dir_all(&to);
    let files = app.asset_resolver();
    for (name, _) in files.iter() {
        let name = name.trim_start_matches('/');
        if !name.starts_with("dist-pad/") && !name.starts_with("pads/") { continue; }
        let file = to.join(name);
        fs::create_dir_all(file.parent()?).ok()?;
        fs::write(file, files.get(name.into())?.bytes).ok()?;
    }
    Some(())
}

/// The disk the app keeps its games on: its size, and what is free, in bytes (services/own-games.js).
#[tauri::command]
fn disk(app: AppHandle) -> Option<(u64, u64)> {
    let dir = std::ffi::CString::new(app.path().app_local_data_dir().ok()?.to_str()?).ok()?;
    let mut s: libc::statvfs = unsafe { std::mem::zeroed() };
    if unsafe { libc::statvfs(dir.as_ptr(), &mut s) } != 0 { return None; }
    let block = s.f_frsize as u64;
    Some((s.f_blocks as u64 * block, s.f_bavail as u64 * block))
}

fn open(app: &AppHandle) -> tauri::Result<()> {
    let version = app.package_info().version.to_string();
    let (shown, build) = version.rsplit_once('.').unwrap_or((&version, "0"));
    let script = format!(
        "window.ORLIS_BOX = true;\nwindow.ORLIS_LOCAL = true;\nwindow.ORLIS_VERSION = '{version}';\n\
         window.ORLIS_LABEL = {{ shown: '{shown}', build: '{build}', beta: true }};\n{}",
        pad::init_script(app)
    );
    WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into())).initialization_script(&script).build()?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(pad::PadHub::default())
        .invoke_handler(tauri::generate_handler![signed::signed, disk, servers::find_servers, pad::pad_hub_info])
        .setup(|app| {
            let app = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                unpack(&app);
                pad::start(&app).await;
                if let Err(e) = open(&app) { eprintln!("could not open the game: {e}"); }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Orlis Play failed to start");
}
