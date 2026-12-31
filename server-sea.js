/* 8values³ standalone launcher (Node Single Executable Application).
 * Serves the bundled quiz assets on 127.0.0.1 and opens the default browser.
 * In dev mode (not built as SEA) it reads files from this project directory. */
'use strict';

const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');
const fs = require('node:fs');

const ROOT = __dirname;
const PROJECT = path.dirname(ROOT);

const FILES = [
  'index.html',
  'assets/app.js',
  'assets/chart.js',
  'assets/styles.css',
  'assets/data.js',
  'assets/data-12axes.js',
  'assets/consistency-check.js',
  'assets/ideology-info.js',
  'README.md'
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

let assets = null;
function loadAssets() {
  try {
    const sea = require('node:sea');
    if (sea.isSea && sea.isSea()) {
      const map = {};
      for (const name of FILES) {
        map[name] = Buffer.from(sea.getAsset(name));
      }
      return map;
    }
  } catch (err) { /* not a SEA build */ }
  const map = {};
  for (const name of FILES) {
    const p = path.join(PROJECT, name);
    try { map[name] = fs.readFileSync(p); } catch (err) { /* optional */ }
  }
  return map;
}
assets = loadAssets();

const args = process.argv.slice(2);
const argPort = (() => {
  const i = args.indexOf('--port');
  if (i >= 0 && args[i + 1]) return Number(args[i + 1]);
  const envPort = Number(process.env.PORT8V);
  return Number.isFinite(envPort) && envPort > 0 ? envPort : 0;
})();
const noOpen = args.includes('--no-open') || process.env.NO_OPEN === '1';

function urlOf(port) { return 'http://127.0.0.1:' + port + '/'; }

const server = http.createServer((req, res) => {
  try {
    let p = decodeURIComponent((req.url || '/').split('?')[0]);
    if (p === '/') p = '/index.html';
    if (p.endsWith('/')) p += 'index.html';
    const key = p.replace(/^\//, '').replace(/\\/g, '/');
    const body = assets[key];
    if (!body) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(key)] || 'application/octet-stream',
      'Content-Length': body.length,
      'Cache-Control': 'no-cache'
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch (err) {
    res.writeHead(500); res.end('error');
  }
});

server.listen(argPort, '127.0.0.1', () => {
  const port = server.address().port;
  const url = urlOf(port);
  console.log('8values-3d 已启动: ' + url);
  console.log('保持此窗口开启即可使用；关闭此窗口即退出。');
  if (!noOpen) {
    try {
      if (process.platform === 'win32') {
        spawn('cmd.exe', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
      } else if (process.platform === 'darwin') {
        spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
      } else {
        spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
      }
    } catch (err) { /* user can open manually */ }
  }
});

server.on('error', (err) => {
  console.error('启动失败: ' + err.message);
  if (argPort) {
    console.error('端口被占用？换一个端口：8values3d.exe --port 8899');
  }
  process.exitCode = 1;
});
