//! Is it signed with the update key? Used by the Android app too (android/src/lib.rs).

use tauri::AppHandle;

/// Is this text signed with the update key? (The list of our own games, services/own-games.js: they play in the app's page, so only a genuine one is taken.)
#[tauri::command]
pub fn signed(app: AppHandle, text: String, signature: String) -> bool { genuine(&app, text.as_bytes(), &signature).is_ok() }

/// Signed with the update key in tauri.conf.json?
pub fn genuine(app: &AppHandle, data: &[u8], signature: &str) -> Result<(), String> {
    use base64::{engine::general_purpose::STANDARD, Engine};
    let plain = |b64: &str| STANDARD.decode(b64.trim()).map_err(text).and_then(|b| String::from_utf8(b).map_err(text));
    let key = app.config().plugins.0.get("updater").and_then(|u| u["pubkey"].as_str()).ok_or("no update key")?;
    minisign_verify::PublicKey::decode(&plain(key)?).map_err(text)?
        .verify(data, &minisign_verify::Signature::decode(&plain(signature)?).map_err(text)?, false).map_err(text)
}

fn text(e: impl std::fmt::Display) -> String { e.to_string() }
