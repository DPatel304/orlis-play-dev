//! Orlis servers this device can reach. Used by the Android app too (android/src/lib.rs).

use std::time::Duration;

/// Where Orlis Server listens for "is there an Orlis server here?" on the
/// home Wi-Fi (server/src/discovery.js).
const DISCOVERY_PORT: u16 = 47870;

/// The machines Tailscale says this PC can reach (its own and any shared with
/// it): their Tailscale addresses, from `tailscale status --json`. None if
/// Tailscale isn't installed or isn't running - that's fine, the Wi-Fi's
/// still looked on. Only IPv4 (what the server's discovery listens on).
fn tailscale_peers() -> Vec<std::net::Ipv4Addr> {
    crate::setup::tailscale_status_json().map(|s| peers_from_status(&s)).unwrap_or_default()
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
pub async fn find_servers() -> Vec<serde_json::Value> {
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
