#!/usr/bin/env node
/* A secure door to the phone hub, for an iPhone (the owner, 2026-12-21: the phone camera lag test from an iPhone). Safari only lets a page use the
   camera over https, and the hub in Orlis Play speaks plain http. This passes everything (the pad page and its WebSocket) from https on PORT to the
   hub on this computer, with a certificate made on the spot for this computer, so Safari warns once ("This Connection Is Not Private": Show Details,
   visit this website). The pad page already picks wss on an https page.

   Usage (from app/, with Orlis Play running):  node tools/https-pads.mjs [hub port, default 47880]
   Then on the iPhone, on the same Wi-Fi, open the https address it prints. */
import https from 'node:https';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import { generate } from 'selfsigned';

const HUB = Number(process.argv[2] || 47880), PORT = 47443;
const lan = Object.values(os.networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal).map(a => a.address);
const { private: key, cert } = await generate([{ name: 'commonName', value: 'Orlis Play' }],
  { days: 30, extensions: [{ name: 'subjectAltName', altNames: lan.map(ip => ({ type: 7, ip })) }] });

const server = https.createServer({ key, cert }, (req, res) => {
  const up = http.request({ host: '127.0.0.1', port: HUB, path: req.url, method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
  up.on('error', () => { res.writeHead(502); res.end('Start Orlis Play on this computer first.'); });
  req.pipe(up);
});
/* the WebSocket: send the upgrade request on to the hub as it came, then join the two sockets */
server.on('upgrade', (req, sock, head) => {
  const hub = net.connect(HUB, '127.0.0.1', () => {
    hub.write(`${req.method} ${req.url} HTTP/1.1\r\n${Object.entries(req.headers).map(([k, v]) => `${k}: ${v}`).join('\r\n')}\r\n\r\n`);
    hub.write(head); hub.pipe(sock); sock.pipe(hub);
  });
  hub.setNoDelay(true); sock.setNoDelay(true);
  const end = () => { hub.destroy(); sock.destroy(); };
  hub.on('error', end); sock.on('error', end); hub.on('close', end); sock.on('close', end);
});
server.listen(PORT, () => console.log(`On the iPhone, open:\n${lan.map(ip => `  https://${ip}:${PORT}/`).join('\n')}\n(hub on port ${HUB}; Ctrl+C to stop)`));
