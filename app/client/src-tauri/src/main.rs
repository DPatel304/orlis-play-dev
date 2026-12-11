//! Orlis Play for Windows: the game in a window of its own.
//!
//! On every start it: checks for a newer version of the app and installs it
//! if there is one, showing "Updating - back in a moment" (if the check or
//! the download is slow, or the window is closed, it carries on in the
//! background behind the game, and the update - by then just the install -
//! happens once everyone's back on the home screen; offline, it just opens); lists
//! the songs in the family's "Orlis Play" music folder for the game to play;
//! opens the game in the display mode last chosen (a window, or Big Picture:
//! full screen, for the TV); and lets the game use the camera without a
//! question - this window only ever shows Orlis Play's own pages, and the
//! video never leaves the machine.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{path::Path, sync::{atomic::{AtomicBool, AtomicU64, Ordering}, Arc, Mutex}, time::{Duration, Instant}};
use tauri::{AppHandle, LogicalSize, Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent};
use tauri_plugin_updater::{Update, UpdaterExt};

mod creating;
mod pad;
mod setup;

/// Song files the game can play.
const SONGS: &[&str] = &["mp3", "m4a", "aac", "ogg", "oga", "opus", "wav", "flac", "webm"];

/// The display mode a new install starts in: "window" while the games are
/// being made and tried out; "bigpicture" (full screen, for the TV) once
/// Orlis Play is released. Settings > Display changes it, and it's kept.
const DEFAULT_MODE: &str = "window";
const MODES: &[&str] = &["window", "bigpicture"];
/// The window, in window mode.
const WINDOW_SIZE: (f64, f64) = (1280.0, 720.0);

/// How long the update check may hold up the start. A slower one carries on
/// behind the game.
const UPDATE_WAIT: Duration = Duration::from_secs(4);
/// The "Updating" window stays up at least this long, so it can be read.
const SPLASH_AT_LEAST: Duration = Duration::from_millis(1800);
/// Asking GitHub whether there's a newer version gives up after this long.
const CHECK_AT_MOST: Duration = Duration::from_secs(30);
/// The download gives up if nothing new has come in for this long (a
/// stalled connection), or if it has taken this long altogether - and the
/// game carries on as it was, so "Updating" can never stay up for good.
const STALLED: Duration = Duration::from_secs(20);
const DOWNLOAD_AT_MOST: Duration = Duration::from_secs(8 * 60);
/// How long the download at start-up may keep everyone waiting. A slower one
/// (GitHub's downloads are sometimes slow) carries on behind the game.
const START_WAIT_AT_MOST: Duration = Duration::from_secs(20);

/// A newer version found after the game had opened, waiting for the game to
/// say now's a good moment (the home screen, not mid-round).
#[derive(Default)]
struct Pending(Mutex<Option<Update>>);

/// A newer version already downloaded behind the game: updating to it is
/// just the install, a few seconds.
#[derive(Default)]
struct Ready(Mutex<Option<(Update, Vec<u8>)>>);

/// How far a download has got, for the "Updating" window.
#[derive(Default)]
struct Progress {
    got: AtomicU64,
    total: AtomicU64,
}

type Download = tauri::async_runtime::JoinHandle<Result<Vec<u8>, String>>;

/// What became of an update at start-up.
enum Outcome {
    /// installing; the new version starts itself
    Installing,
    /// slow, or the window was closed: the download carries on behind the game
    Behind(Update, Download),
    /// it failed: carry on with this version
    Failed,
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(Pending::default())
        .manage(Ready::default())
        .manage(pad::PadHub::default())
        .invoke_handler(tauri::generate_handler![set_display_mode, check_update, install_update, find_servers, creating::games_list, creating::game_make, creating::game_write, creating::game_read, creating::game_show, creating::claude_open, creating::game_version, setup::setup_status, setup::install_tailscale, setup::tailscale_login, setup::install_claude, setup::claude_signin, setup::open_link, pad::pad_hub_info])
        .setup(|app| {
            let app = app.handle().clone();
            // The pad hub (phones as controllers) starts first, so the game's window can be told where it is.
            pad::start(&app);
            tauri::async_runtime::spawn(async move {
                let mut check = std::pin::pin!(tauri::async_runtime::spawn(find_update(app.clone())));
                // A quick answer: update now, before the game opens.
                let mut late = None;
                let mut behind = None;
                match tokio::time::timeout(UPDATE_WAIT, check.as_mut()).await {
                    Ok(Ok(Some(found))) => match run_update(&app, found, Some(START_WAIT_AT_MOST)).await {
                        Outcome::Installing => return,
                        Outcome::Behind(found, download) => behind = Some((found, download)),
                        Outcome::Failed => {}
                    },
                    Ok(_) => {}
                    Err(_) => late = Some(check),
                }
                if let Err(e) = open(&app) {
                    eprintln!("could not open the game: {e}");
                    app.exit(1);
                }
                // A slow check: download what it finds behind the game.
                if let Some(check) = late {
                    if let Ok(Some(found)) = check.await {
                        let (_, download) = start_download(found.clone());
                        behind = Some((found, download));
                    }
                }
                // Once it's downloaded, keep it and tell the game, which
                // updates when everyone's on the home screen (src/main.js).
                if let Some((found, download)) = behind {
                    match download.await {
                        Ok(Ok(bytes)) => {
                            let version = found.version.clone();
                            *app.state::<Ready>().0.lock().unwrap() = Some((found, bytes));
                            tell_game(&app, &version);
                        }
                        Ok(Err(e)) => eprintln!("update download failed, carrying on with this version: {e}"),
                        Err(e) => eprintln!("update download failed, carrying on with this version: {e}"),
                    }
                }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Orlis Play failed to start");
}

/// Is there a newer version? (None offline, too.)
async fn find_update(app: AppHandle) -> Option<Update> {
    check(&app).await.ok().flatten()
}

/// Ask whether there's a newer version, giving up after CHECK_AT_MOST.
async fn check(app: &AppHandle) -> Result<Option<Update>, String> {
    let updater = app.updater().map_err(|e| e.to_string())?;
    match tokio::time::timeout(CHECK_AT_MOST, updater.check()).await {
        Ok(found) => found.map_err(|e| e.to_string()),
        Err(_) => Err("no answer from the update server".into()),
    }
}

/// Tell the game a newer version is waiting (src/main.js updates once
/// everyone's on the home screen).
fn tell_game(app: &AppHandle, version: &str) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.eval(&format!(
            "window.dispatchEvent(new CustomEvent('orlisupdate', {{ detail: {} }}))",
            serde_json::to_string(version).unwrap_or_else(|_| "\"\"".into())
        ));
    }
}

/// Download a newer version, on its own, so it can carry on whether or not
/// anyone's watching. It gives up if it stalls (STALLED) or drags on
/// (DOWNLOAD_AT_MOST).
fn start_download(found: Update) -> (Arc<Progress>, Download) {
    let progress = Arc::new(Progress::default());
    let seen = progress.clone();
    let task = tauri::async_runtime::spawn(async move {
        let started = Instant::now();
        // when the last bytes came in, in ms since the download started
        let heard = AtomicU64::new(0);
        let download = found.download(
            |chunk, total| {
                heard.store(started.elapsed().as_millis() as u64, Ordering::Relaxed);
                seen.got.fetch_add(chunk as u64, Ordering::Relaxed);
                if let Some(t) = total {
                    seen.total.store(t, Ordering::Relaxed);
                }
            },
            || {},
        );
        let watch = async {
            loop {
                tokio::time::sleep(Duration::from_millis(500)).await;
                let now = started.elapsed();
                if now.saturating_sub(Duration::from_millis(heard.load(Ordering::Relaxed))) > STALLED {
                    return "the download stalled".to_string();
                }
                if now > DOWNLOAD_AT_MOST {
                    return "the download took too long".to_string();
                }
            }
        };
        tokio::select! {
            b = download => b.map_err(|e| e.to_string()),
            why = watch => Err(why),
        }
    });
    (progress, task)
}

/// The small "Updating - back in a moment" window (client/updating.html).
/// Closing it (Alt+F4) is held off, and noted in `closed`.
fn splash(app: &AppHandle, closed: &Arc<AtomicBool>) -> Option<tauri::WebviewWindow> {
    let w = WebviewWindowBuilder::new(app, "updating", WebviewUrl::App("updating.html".into()))
        .title("Orlis Play")
        .inner_size(460.0, 300.0)
        .resizable(false)
        .maximizable(false)
        .decorations(false)
        .always_on_top(true)
        .center()
        .build()
        .ok()?;
    let closed = closed.clone();
    w.on_window_event(move |e| {
        if let WindowEvent::CloseRequested { api, .. } = e {
            // (closed by us, with the game shown, so the app never ends up with no window)
            api.prevent_close();
            closed.store(true, Ordering::SeqCst);
        }
    });
    Some(w)
}

/// Install it: the installer takes over and starts the new version. On a
/// failure the "Updating" window goes and the game comes back as it was.
fn install(app: &AppHandle, found: &Update, bytes: Vec<u8>, splash: &Option<tauri::WebviewWindow>) -> Result<(), String> {
    match found.install(bytes).map_err(|e| e.to_string()) {
        Ok(()) => app.restart(),
        Err(e) => {
            eprintln!("update failed, carrying on with this version: {e}");
            back_to_game(app, splash);
            Err(e)
        }
    }
}

fn back_to_game(app: &AppHandle, splash: &Option<tauri::WebviewWindow>) {
    if let Some(w) = splash {
        // destroy, not close: closing is what's held off in splash()
        let _ = w.destroy();
    }
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.set_focus();
    }
}

/// Update to it: the game's window goes, a small one says "Updating - back
/// in a moment" with how far along (client/updating.html), and once it's
/// downloaded the installer takes over and starts the new version. On a
/// failure (a download that stalls or drags on) the game comes back as it
/// was. With `wait` (at start-up), a download still going after that long,
/// or someone closing the "Updating" window (Alt+F4), doesn't hold everyone
/// up: the game opens and the download carries on behind it.
async fn run_update(app: &AppHandle, found: Update, wait: Option<Duration>) -> Outcome {
    let shown = Instant::now();
    let closed = Arc::new(AtomicBool::new(false));
    let splash = splash(app, &closed);
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.hide();
    }
    let (progress, mut download) = start_download(found.clone());
    let bytes = loop {
        tokio::select! {
            b = &mut download => break b.map_err(|e| e.to_string()).and_then(|b| b),
            _ = tokio::time::sleep(Duration::from_millis(250)) => {}
        }
        if let Some(w) = &splash {
            let got = progress.got.load(Ordering::Relaxed);
            let total = progress.total.load(Ordering::Relaxed);
            if total > 0 {
                let mb = |b: u64| b as f64 / 1_048_576.0;
                let _ = w.eval(&format!(
                    "window.progress && progress({:.3}, {})",
                    got as f64 / total as f64,
                    serde_json::to_string(&format!("{:.0} of {:.0} MB", mb(got), mb(total))).unwrap_or_else(|_| "\"\"".into())
                ));
            }
        }
        let too_long = wait.is_some_and(|w| shown.elapsed() > w);
        if too_long || closed.load(Ordering::SeqCst) {
            if wait.is_some() {
                back_to_game(app, &splash);
                return Outcome::Behind(found, download);
            }
            // (the Update button: closing the window skips it for now)
            download.abort();
            back_to_game(app, &splash);
            return Outcome::Failed;
        }
    };
    match bytes {
        Ok(bytes) => {
            if let Some(w) = &splash {
                let _ = w.eval("window.progress && progress(1)");
            }
            // (long enough to read, however quick the download)
            if let Some(left) = SPLASH_AT_LEAST.checked_sub(shown.elapsed()) {
                tokio::time::sleep(left).await;
            }
            match install(app, &found, bytes, &splash) {
                Ok(()) => Outcome::Installing,
                Err(_) => Outcome::Failed,
            }
        }
        Err(e) => {
            eprintln!("update failed, carrying on with this version: {e}");
            back_to_game(app, &splash);
            Outcome::Failed
        }
    }
}

/// The game's window.
fn open(app: &AppHandle) -> tauri::Result<()> {
    let mode = display_mode(app);
    let script = format!(
        "window.ORLIS_MUSIC = {};\nwindow.ORLIS_LOCAL = true;\nwindow.ORLIS_DISPLAY = {};\nwindow.ORLIS_VERSION = {};\nwindow.ORLIS_PRODUCT = {};\nwindow.ORLIS_MODE = {};\n{}\n{}\n{}",
        serde_json::to_string(&songs(app)).unwrap_or_else(|_| "[]".into()),
        serde_json::to_string(&mode).unwrap_or_else(|_| "\"window\"".into()),
        serde_json::to_string(&app.package_info().version.to_string()).unwrap_or_else(|_| "\"\"".into()),
        serde_json::to_string(&app.config().product_name.clone().unwrap_or_default()).unwrap_or_else(|_| "\"\"".into()),
        // Which app this is, if the build was told (ORLIS_MODE=player or creator): then it is locked to it.
        // Unset (the Beta), it can be switched in Settings, for testing. See src/ui/mode.js.
        serde_json::to_string(option_env!("ORLIS_MODE").unwrap_or("")).unwrap_or_else(|_| "\"\"".into()),
        DISPLAY_SCRIPT,
        UPDATE_SCRIPT,
        pad::init_script(app)
    );
    let title = app.config().product_name.clone().unwrap_or_else(|| "Orlis Play".into());
    let window = WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
        .title(&title)
        .inner_size(WINDOW_SIZE.0, WINDOW_SIZE.1)
        .min_inner_size(640.0, 360.0)
        .center()
        .fullscreen(mode == "bigpicture")
        // Orlis Play's own title bar (src/ui/titlebar.js) instead of
        // Windows' one; the shadow keeps the edges for resizing.
        .decorations(false)
        .shadow(mode != "bigpicture")
        .initialization_script(&script)
        // Sound may start before anyone clicks (the intro's chime, the
        // music), plus the engine's usual defaults, which this replaces.
        .additional_browser_args(
            "--autoplay-policy=no-user-gesture-required \
             --disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection",
        )
        .build()?;
    allow_camera(&window);
    Ok(())
}

/// Where the chosen display mode is kept, in the app's own settings folder.
fn display_file(app: &AppHandle) -> Option<std::path::PathBuf> {
    app.path().app_config_dir().ok().map(|d| d.join("display.json"))
}

/// The display mode last chosen, or the default for a new install.
fn display_mode(app: &AppHandle) -> String {
    display_file(app)
        .and_then(|f| std::fs::read_to_string(f).ok())
        .and_then(|t| serde_json::from_str::<serde_json::Value>(&t).ok())
        .and_then(|v| v.get("mode").and_then(|m| m.as_str()).map(String::from))
        .filter(|m| MODES.contains(&m.as_str()))
        .unwrap_or_else(|| DEFAULT_MODE.into())
}

/// Settings > Display (and F11): switch to a mode, now, and keep it.
#[tauri::command]
fn set_display_mode(app: AppHandle, mode: String) -> Result<String, String> {
    if !MODES.contains(&mode.as_str()) {
        return Err(format!("no such display mode: {mode}"));
    }
    if let Some(f) = display_file(&app) {
        if let Some(dir) = f.parent() {
            let _ = std::fs::create_dir_all(dir);
        }
        let _ = std::fs::write(&f, serde_json::json!({ "mode": mode }).to_string());
    }
    if let Some(w) = app.get_webview_window("main") {
        let big = mode == "bigpicture";
        // (the shadow that keeps a window's edges for resizing leaves a
        // frame round the screen in full screen - off there, back after)
        if big {
            let _ = w.set_shadow(false);
        }
        w.set_fullscreen(big).map_err(|e| e.to_string())?;
        if !big {
            let _ = w.set_shadow(true);
        }
        if !big {
            let _ = w.set_size(LogicalSize::new(WINDOW_SIZE.0, WINDOW_SIZE.1));
            let _ = w.center();
        }
    }
    Ok(mode)
}

/// Settings > Check for updates: is there a newer version than this one?
/// (An error - offline, or no update file published yet - says so, rather
/// than claiming it's up to date.)
#[tauri::command]
async fn check_update(app: AppHandle) -> Result<serde_json::Value, String> {
    let current = app.package_info().version.to_string();
    let found = check(&app).await?;
    Ok(match found {
        Some(u) => serde_json::json!({ "available": true, "version": u.version, "current": current }),
        None => serde_json::json!({ "available": false, "current": current }),
    })
}

/// The Update button, or the game saying now's a good moment for an update
/// found in the background: the "Updating" window, the install, and the
/// restart on the new version. One already downloaded behind the game is
/// just the install.
#[tauri::command]
async fn install_update(app: AppHandle, pending: tauri::State<'_, Pending>, ready: tauri::State<'_, Ready>) -> Result<(), String> {
    let downloaded = ready.0.lock().unwrap().take();
    if let Some((found, bytes)) = downloaded {
        let shown = Instant::now();
        let splash = splash(&app, &Arc::new(AtomicBool::new(false)));
        if let Some(w) = app.get_webview_window("main") {
            let _ = w.hide();
        }
        if let Some(w) = &splash {
            let _ = w.eval("window.progress && progress(1)");
        }
        if let Some(left) = SPLASH_AT_LEAST.checked_sub(shown.elapsed()) {
            tokio::time::sleep(left).await;
        }
        return install(&app, &found, bytes, &splash);
    }
    let kept = pending.0.lock().unwrap().take();
    let found = match kept {
        Some(u) => u,
        None => check(&app).await?
            .ok_or_else(|| "already up to date".to_string())?,
    };
    match run_update(&app, found, None).await {
        Outcome::Installing => Ok(()),
        _ => Err("the update didn't finish; carrying on with this version".into()),
    }
}

/// Where Orlis Server listens for "is there an Orlis server here?" on the
/// home Wi-Fi (server/src/discovery.js).
const DISCOVERY_PORT: u16 = 47870;

/// The machines Tailscale says this PC can reach (its own and any shared with
/// it): their Tailscale addresses, from `tailscale status --json`. None if
/// Tailscale isn't installed or isn't running - that's fine, the Wi-Fi's
/// still looked on. Only IPv4 (what the server's discovery listens on).
fn tailscale_peers() -> Vec<std::net::Ipv4Addr> {
    setup::tailscale_status_json().map(|s| peers_from_status(&s)).unwrap_or_default()
}

/// From Tailscale's status, as JSON: each peer's IPv4 address (online ones
/// first), at most 64.
fn peers_from_status(json: &[u8]) -> Vec<std::net::Ipv4Addr> {
    let Ok(v) = serde_json::from_slice::<serde_json::Value>(json) else { return Vec::new() };
    let Some(peers) = v.get("Peer").and_then(|p| p.as_object()) else { return Vec::new() };
    let mut on = Vec::new();
    let mut off = Vec::new();
    for peer in peers.values() {
        let ip = peer.get("TailscaleIPs").and_then(|a| a.as_array())
            .and_then(|a| a.iter().filter_map(|x| x.as_str()).find_map(|x| x.parse::<std::net::Ipv4Addr>().ok()));
        let Some(ip) = ip else { continue };
        if peer.get("Online").and_then(|o| o.as_bool()).unwrap_or(true) { on.push(ip) } else { off.push(ip) }
    }
    on.extend(off);
    on.truncate(64);
    on
}

/// Orlis servers this PC can reach: call out "orlis?" to the whole Wi-Fi
/// (and to this PC itself, in case the server is running right here), and
/// to each machine shared with it over Tailscale - for someone who lives
/// elsewhere - and collect the answers for a moment. A broadcast never
/// leaves the home network; Tailscale reaches only what's been shared.
#[tauri::command]
async fn find_servers() -> Vec<serde_json::Value> {
    tauri::async_runtime::spawn_blocking(|| {
        use std::net::{Ipv4Addr, SocketAddrV4, UdpSocket};
        use std::time::Instant;
        let mut found: Vec<serde_json::Value> = Vec::new();
        let Ok(sock) = UdpSocket::bind((Ipv4Addr::UNSPECIFIED, 0)) else { return found };
        let _ = sock.set_broadcast(true);
        let _ = sock.set_read_timeout(Some(Duration::from_millis(150)));
        let mut targets = vec![
            SocketAddrV4::new(Ipv4Addr::BROADCAST, DISCOVERY_PORT),
            SocketAddrV4::new(Ipv4Addr::LOCALHOST, DISCOVERY_PORT),
        ];
        let away = tailscale_peers();
        for ip in &away {
            targets.push(SocketAddrV4::new(*ip, DISCOVERY_PORT));
        }
        let started = Instant::now();
        let mut sent = 0;
        let mut buf = [0u8; 2048];
        while started.elapsed() < Duration::from_millis(1500) {
            // (called out three times, in case one goes astray)
            if sent < 3 && started.elapsed() >= Duration::from_millis(400 * sent) {
                for t in &targets {
                    let _ = sock.send_to(b"orlis?", t);
                }
                sent += 1;
            }
            let Ok((n, from)) = sock.recv_from(&mut buf) else { continue };
            let Ok(v) = serde_json::from_slice::<serde_json::Value>(&buf[..n]) else { continue };
            if v.get("app").and_then(|a| a.as_str()) != Some("orlis") {
                continue;
            }
            let port = v.get("port").and_then(|p| p.as_u64()).unwrap_or(47871);
            // (the server on this PC answers from its own address too: one is enough)
            let host = if from.ip().is_loopback() { "localhost".to_string() } else { from.ip().to_string() };
            let url = format!("http://{host}:{port}");
            let name = v.get("name").and_then(|n| n.as_str()).unwrap_or("Orlis server").to_string();
            if found.iter().any(|f| f["name"] == name.as_str()) {
                continue;
            }
            // (over Tailscale: said so, and its address never changes)
            let via = match from.ip() { std::net::IpAddr::V4(a) if away.contains(&a) => "tailscale", _ => "wifi" };
            found.push(serde_json::json!({ "url": url, "name": name, "via": via }));
        }
        found
    })
    .await
    .unwrap_or_default()
}

/// For the game's Settings screen: the version, and checking for updates.
/// The version as people see it: "0.1 Beta - build 27" on the beta, "0.1" on
/// the release (client/VERSION, then the build number the updater uses).
const UPDATE_SCRIPT: &str = r#"
(() => {
  const [a, b, build] = String(window.ORLIS_VERSION || '').split('.');
  const beta = /beta/i.test(document.title + ' ' + (window.ORLIS_PRODUCT || ''));
  window.ORLIS_LABEL = { shown: `${a}.${b}`, build, beta };
})();
window.orlisApp = {
  version: window.ORLIS_VERSION,
  label: () => window.ORLIS_LABEL.beta ? `${window.ORLIS_LABEL.shown} Beta \u00B7 build ${window.ORLIS_LABEL.build}` : window.ORLIS_LABEL.shown,
  /* how a newer one is named on the button: a build on the beta, a version on the release */
  nameOf: (v) => { const [x, y, n] = String(v).split('.'); return window.ORLIS_LABEL.beta ? `build ${n}` : `${x}.${y}`; },
  checkUpdate: () => window.__TAURI__.core.invoke('check_update'),
  installUpdate: () => window.__TAURI__.core.invoke('install_update')
};
"#;

/// The display mode, for the game's Settings screen; and F11 or Alt+Enter,
/// which switch between the two like full screen in Windows games.
const DISPLAY_SCRIPT: &str = r#"
window.orlisDisplay = {
  get mode(){ return window.ORLIS_DISPLAY; },
  async set(mode){
    window.ORLIS_DISPLAY = await window.__TAURI__.core.invoke('set_display_mode', { mode });
    window.dispatchEvent(new Event('orlisdisplay'));
    return window.ORLIS_DISPLAY;
  }
};
addEventListener('keydown', (e) => {
  if (!(e.key === 'F11' || (e.key === 'Enter' && e.altKey))) return;
  e.preventDefault();
  if (e.repeat) return;
  window.orlisDisplay.set(window.ORLIS_DISPLAY === 'bigpicture' ? 'window' : 'bigpicture');
}, true);
"#;

/// The family's songs: every song file in Music\Orlis Play (made if it isn't
/// there, so it's ready to drop songs into), as addresses the game can play.
fn songs(app: &AppHandle) -> Vec<String> {
    let Ok(music) = app.path().audio_dir() else { return vec![] };
    let dir = music.join("Orlis Play");
    let _ = std::fs::create_dir_all(&dir);
    let Ok(entries) = std::fs::read_dir(&dir) else { return vec![] };
    let mut files: Vec<_> = entries
        .filter_map(|e| e.ok().map(|e| e.path()))
        .filter(|p| p.is_file() && is_song(p))
        .collect();
    files.sort();
    files.iter().map(|p| asset_url(p)).collect()
}

fn is_song(p: &Path) -> bool {
    p.extension()
        .and_then(|e| e.to_str())
        .map(|e| SONGS.contains(&e.to_ascii_lowercase().as_str()))
        .unwrap_or(false)
}

/// A file on disk as the app's asset address (allowed for the music folder
/// only, in tauri.conf.json).
fn asset_url(p: &Path) -> String {
    let path = p.to_string_lossy();
    let mut enc = String::new();
    for b in path.as_bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => enc.push(*b as char),
            _ => enc.push_str(&format!("%{b:02X}")),
        }
    }
    if cfg!(windows) {
        format!("http://asset.localhost/{enc}")
    } else {
        format!("asset://localhost/{enc}")
    }
}

/// The camera (and nothing else) allowed without a prompt.
#[cfg(windows)]
fn allow_camera(window: &tauri::WebviewWindow) {
    use webview2_com::Microsoft::Web::WebView2::Win32::{
        ICoreWebView2PermissionRequestedEventArgs, COREWEBVIEW2_PERMISSION_KIND,
        COREWEBVIEW2_PERMISSION_KIND_CAMERA, COREWEBVIEW2_PERMISSION_STATE_ALLOW,
    };
    use webview2_com::PermissionRequestedEventHandler;
    let _ = window.with_webview(|wv| unsafe {
        let Ok(core) = wv.controller().CoreWebView2() else { return };
        let handler = PermissionRequestedEventHandler::create(Box::new(
            |_, args: Option<ICoreWebView2PermissionRequestedEventArgs>| {
                if let Some(args) = args {
                    let mut kind = COREWEBVIEW2_PERMISSION_KIND::default();
                    args.PermissionKind(&mut kind)?;
                    if kind == COREWEBVIEW2_PERMISSION_KIND_CAMERA {
                        args.SetState(COREWEBVIEW2_PERMISSION_STATE_ALLOW)?;
                    }
                }
                Ok(())
            },
        ));
        let mut token = Default::default();
        let _ = core.add_PermissionRequested(&handler, &mut token);
    });
}

#[cfg(not(windows))]
fn allow_camera(_: &tauri::WebviewWindow) {}

#[cfg(test)]
mod tests {
    #[test]
    fn tailscale_status_gives_the_peers_addresses_online_first() {
        let status = br#"{"Self":{"TailscaleIPs":["100.64.0.9"]},"Peer":{
            "a":{"TailscaleIPs":["100.101.0.2","fd7a:115c:a1e0::2"],"Online":false},
            "b":{"TailscaleIPs":["fd7a:115c:a1e0::3","100.101.0.3"],"Online":true},
            "c":{"TailscaleIPs":["fd7a:115c:a1e0::4"],"Online":true}}}"#;
        let got = super::peers_from_status(status);
        assert_eq!(got, vec!["100.101.0.3".parse::<std::net::Ipv4Addr>().unwrap(), "100.101.0.2".parse().unwrap()]);
        assert!(super::peers_from_status(b"not json").is_empty());
        assert!(super::peers_from_status(b"{}").is_empty());
    }
}
