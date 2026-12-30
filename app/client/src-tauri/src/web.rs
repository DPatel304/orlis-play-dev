//! Small updates: only the files that changed.
//!
//! Nearly every new build changes just the game's own files (client/dist and
//! the phones' page), not this program. So instead of the whole installer
//! (33 MB), the app reads the build's list of files (web-<version>.json,
//! signed with the update key), and takes only the ones it hasn't got out of
//! the build's pack (client/pack-web.mjs). They're kept in the app's data
//! folder, and served in place of the ones built into this program.
//!
//! The whole installer is still used when this program itself changed (its
//! `shell`), or when anything here goes wrong. A small update that twice
//! fails to get as far as the home screen is dropped: the app goes back to
//! the files built into it, and takes that version as an installer instead.
//!
//!   web/state            "<version> <tries>", or "<version> ok" once it has reached Home
//!   web/bad              the version that didn't start
//!   web/<version>/       its changed files, and index.json listing them

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{borrow::Cow, collections::HashSet, fs, path::{Component, Path, PathBuf}, sync::RwLock, time::Duration};
use tauri::{utils::assets::{AssetKey, AssetsIter, CspHash}, AppHandle, Assets, Manager, Wry};
use tauri_plugin_updater::Update;

/// This program's own version of the Rust side (set by the build; without it, only installers).
const SHELL: Option<&str> = option_env!("ORLIS_SHELL");
const PAD: &str = "dist-pad/";
/// Starts a small update gets to reach the home screen.
const TRIES: u32 = 2;
/// Changed files this close together in the pack come in one request.
const GAP: usize = 64 * 1024;

#[derive(Serialize, Deserialize)]
struct Index { version: String, shell: String, files: Vec<Entry> }

#[derive(Clone, Serialize, Deserialize)]
struct Entry { path: String, sha256: String, bytes: u64, at: usize, len: usize }

/// What the update file (latest.json) says about the small update.
#[derive(Deserialize)]
struct Offer { shell: String, index: String, signature: String, pack: String }

struct Active { version: String, dir: PathBuf, files: HashSet<String> }
static ACTIVE: RwLock<Option<Active>> = RwLock::new(None);

/// The game's files: a small update's where it has them, else the ones built in.
pub struct Files(pub Box<dyn Assets<Wry>>);

/// Stands in while the built-in files are moved into `Files`.
pub struct Nothing;
impl Assets<Wry> for Nothing {
    fn get(&self, _: &AssetKey) -> Option<Cow<'_, [u8]>> { None }
    fn iter(&self) -> Box<AssetsIter<'_>> { Box::new(std::iter::empty()) }
    fn csp_hashes(&self, _: &AssetKey) -> Box<dyn Iterator<Item = CspHash<'_>> + '_> { Box::new(std::iter::empty()) }
}

impl Assets<Wry> for Files {
    fn get(&self, key: &AssetKey) -> Option<Cow<'_, [u8]>> {
        updated(key.as_ref().trim_start_matches('/')).map(Cow::Owned).or_else(|| self.0.get(key))
    }
    fn iter(&self) -> Box<AssetsIter<'_>> { self.0.iter() }
    fn csp_hashes(&self, path: &AssetKey) -> Box<dyn Iterator<Item = CspHash<'_>> + '_> { self.0.csp_hashes(path) }
}

fn updated(path: &str) -> Option<Vec<u8>> {
    let active = ACTIVE.read().unwrap();
    let a = active.as_ref().filter(|a| a.files.contains(path))?;
    fs::read(a.dir.join(path)).ok()
}

fn root(app: &AppHandle) -> Option<PathBuf> { app.path().app_local_data_dir().ok().map(|d| d.join("web")) }

/// "<version> <tries or ok>"
fn state(root: &Path) -> Option<(String, String)> {
    let s = fs::read_to_string(root.join("state")).ok()?;
    s.split_once(' ').map(|(v, n)| (v.to_string(), n.to_string()))
}

/// The version running: a small update's, or this program's own.
pub fn version(app: &AppHandle) -> String {
    ACTIVE.read().unwrap().as_ref().map(|a| a.version.clone()).unwrap_or_else(|| app.package_info().version.to_string())
}

/// The phones' page: a small update carries all of it.
pub fn pad_dir(app: &AppHandle) -> Option<PathBuf> {
    ACTIVE.read().unwrap().as_ref().map(|a| a.dir.join(PAD)).or_else(|| app.path().resource_dir().ok().map(|r| r.join(PAD)))
}

/// Use the small update that's here, if it's newer than this program, whole, and hasn't failed to start.
pub fn boot(app: &AppHandle) {
    let Some(root) = root(app) else { return };
    if let Some((version, tries)) = state(&root) {
        let used = tries.parse::<u32>().unwrap_or(0);
        if used >= TRIES {
            eprintln!("update {version} didn't start: back to the files built in");
            let _ = fs::write(root.join("bad"), &version);
        }
        *ACTIVE.write().unwrap() = if used < TRIES { load(app, root.join(&version)) } else { None };
        let _ = if ACTIVE.read().unwrap().is_none() { fs::remove_file(root.join("state")) }
            else if tries != "ok" { fs::write(root.join("state"), format!("{version} {}", used + 1)) }
            else { Ok(()) };
    }
    // older ones, no longer used
    let keep = ACTIVE.read().unwrap().as_ref().map(|a| a.dir.clone());
    for d in fs::read_dir(&root).into_iter().flatten().flatten().map(|d| d.path()) {
        if d.is_dir() && Some(&d) != keep.as_ref() { let _ = fs::remove_dir_all(d); }
    }
}

fn load(app: &AppHandle, dir: PathBuf) -> Option<Active> {
    let index: Index = serde_json::from_slice(&fs::read(dir.join("index.json")).ok()?).ok()?;
    let newer = index.version.parse().is_ok_and(|v| app.package_info().version < v);
    let whole = index.files.iter().all(|f| fs::metadata(dir.join(&f.path)).is_ok_and(|m| m.len() == f.bytes));
    (newer && whole && Some(index.shell.as_str()) == SHELL)
        .then(|| Active { version: index.version, dir, files: index.files.into_iter().map(|f| f.path).collect() })
}

/// The game reached the home screen (or Who's playing): this update works.
#[tauri::command]
pub fn update_works(app: AppHandle) {
    let active = ACTIVE.read().unwrap();
    let (Some(a), Some(root)) = (active.as_ref(), root(&app)) else { return };
    // (not when a newer one is already waiting for the next start)
    if state(&root).is_some_and(|(v, n)| v == a.version && n != "ok") {
        let _ = fs::write(root.join("state"), format!("{} ok", a.version));
    }
}

/// Is this text signed with the update key? (The list of our own games, services/own-games.js: they play in the app's page, so only a genuine one is taken.)
#[tauri::command]
pub fn signed(app: AppHandle, text: String, signature: String) -> bool { genuine(&app, text.as_bytes(), &signature).is_ok() }

/// The disk the app keeps its games on: its size, and what is free, in bytes (how much games may take, services/own-games.js).
#[tauri::command]
pub fn disk(app: AppHandle) -> Option<(u64, u64)> {
    let dir = app.path().app_local_data_dir().ok()?;
    #[cfg(windows)]
    {
        let (mut total, mut free) = (0, 0);
        unsafe { windows::Win32::Storage::FileSystem::GetDiskFreeSpaceExW(&windows_core::HSTRING::from(dir.as_path()), Some(&mut free), Some(&mut total), None) }.ok()?;
        Some((total, free))
    }
    #[cfg(not(windows))]
    { let _ = dir; None }
}

/// Is a small update here, waiting for a restart?
pub fn waiting(app: &AppHandle) -> bool {
    root(app).and_then(|r| state(&r)).is_some_and(|(_, tries)| tries == "0")
}

/// Fetch only what changed, ready for the next `boot`. An error means: use the installer.
pub async fn download(app: AppHandle, found: Update) -> Result<(), String> {
    let done = fetch(&app, &found).await;
    if let Err(e) = &done { eprintln!("no small update to {}: {e}", found.version); }
    done
}

async fn fetch(app: &AppHandle, found: &Update) -> Result<(), String> {
    let offer: Offer = found.raw_json.get("web").cloned().and_then(|w| serde_json::from_value(w).ok()).ok_or("none offered")?;
    if Some(offer.shell.as_str()) != SHELL { return Err("the app itself changed".into()); }
    let root = root(app).ok_or("no data folder")?;
    if fs::read_to_string(root.join("bad")).is_ok_and(|v| v == found.version) { return Err("it didn't start before".into()); }

    let http = reqwest::Client::builder().user_agent("orlis-play").connect_timeout(Duration::from_secs(20))
        .read_timeout(crate::STALLED).timeout(crate::DOWNLOAD_AT_MOST).build().map_err(text)?;
    let list = get(&http, &offer.index, None).await?;
    genuine(app, &list, &offer.signature)?;
    let mut index: Index = serde_json::from_slice(&list).map_err(text)?;
    if index.version != found.version || index.shell != offer.shell { return Err("the list is for another version".into()); }

    let dir = root.join(&index.version);
    let _ = fs::remove_dir_all(&dir);
    let resources = app.path().resource_dir().map_err(text)?;
    let (mut kept, mut missing) = (Vec::new(), Vec::new());
    for f in index.files {
        if !Path::new(&f.path).components().all(|c| matches!(c, Component::Normal(_))) { return Err(format!("a bad path: {}", f.path)); }
        let pad = f.path.starts_with(PAD);
        let same = |b: &Vec<u8>| sha(b) == f.sha256;
        let built_in = if pad { fs::read(resources.join(&f.path)).ok() } else { app.asset_resolver().get(f.path.clone()).map(|a| a.bytes) }.filter(same);
        // (`asset_resolver` already gives an active small update's file where there is one: that has to be carried over)
        let from_update = updated(&f.path).filter(same);
        match from_update.or(if pad { built_in.clone() } else { None }) {
            Some(b) => { save(&dir, &f.path, &b)?; kept.push(f); }
            None if built_in.is_some() => {}
            None => missing.push(f),
        }
    }
    for run in runs(missing) {
        let (from, to) = (run[0].at, run.iter().map(|f| f.at + f.len).max().unwrap_or(0));
        let bytes = get(&http, &offer.pack, Some((from, to))).await?;
        for f in run {
            let mut raw = Vec::with_capacity(f.bytes as usize);
            brotli::BrotliDecompress(&mut &bytes[f.at - from..f.at - from + f.len], &mut raw).map_err(text)?;
            if sha(&raw) != f.sha256 { return Err(format!("{} came through damaged", f.path)); }
            save(&dir, &f.path, &raw)?;
            kept.push(f);
        }
    }
    index.files = kept;
    save(&dir, "index.json", &serde_json::to_vec(&index).map_err(text)?)?;
    save(&root, "state", format!("{} 0", index.version).as_bytes())
}

/// The missing files, in the groups they're fetched in.
fn runs(mut files: Vec<Entry>) -> Vec<Vec<Entry>> {
    files.sort_by_key(|f| f.at);
    let mut out: Vec<Vec<Entry>> = Vec::new();
    for f in files {
        match out.last_mut() {
            Some(run) if run.last().is_some_and(|l| f.at <= l.at + l.len + GAP) => run.push(f),
            _ => out.push(vec![f]),
        }
    }
    out
}

/// All of a file, or bytes from..to of it.
async fn get(http: &reqwest::Client, url: &str, range: Option<(usize, usize)>) -> Result<Vec<u8>, String> {
    let mut ask = http.get(url);
    if let Some((from, to)) = range { ask = ask.header("Range", format!("bytes={from}-{}", to - 1)); }
    let r = ask.send().await.map_err(text)?;
    if r.status().as_u16() != if range.is_some() { 206 } else { 200 } { return Err(format!("{url}: {}", r.status())); }
    let bytes = r.bytes().await.map_err(text)?;
    if range.is_some_and(|(from, to)| bytes.len() != to - from) { return Err(format!("{url}: cut short")); }
    Ok(bytes.into())
}

/// Signed with the update key in tauri.conf.json?
fn genuine(app: &AppHandle, data: &[u8], signature: &str) -> Result<(), String> {
    use base64::{engine::general_purpose::STANDARD, Engine};
    let plain = |b64: &str| STANDARD.decode(b64.trim()).map_err(text).and_then(|b| String::from_utf8(b).map_err(text));
    let key = app.config().plugins.0.get("updater").and_then(|u| u["pubkey"].as_str()).ok_or("no update key")?;
    minisign_verify::PublicKey::decode(&plain(key)?).map_err(text)?
        .verify(data, &minisign_verify::Signature::decode(&plain(signature)?).map_err(text)?, false).map_err(text)
}

fn save(dir: &Path, path: &str, bytes: &[u8]) -> Result<(), String> {
    let to = dir.join(path);
    fs::create_dir_all(to.parent().unwrap_or(dir)).and_then(|_| fs::write(to, bytes)).map_err(text)
}

fn sha(b: &[u8]) -> String { Sha256::digest(b).iter().map(|x| format!("{x:02x}")).collect() }
fn text(e: impl std::fmt::Display) -> String { e.to_string() }
