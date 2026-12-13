// Local development server. Run with:  node dev-server.js
// Serves the site and runs the same api/feedback.js that Vercel will run in production.
// Reads your key from .env.local or .dev.vars (a line like NVIDIA_API_KEY=your-key).
const http = require('http'), fs = require('fs'), path = require('path');

for (const f of ['.env.local', '.dev.vars']) {
  try {
    for (const line of fs.readFileSync(path.join(__dirname, f), 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  } catch (e) { /* file not there, that's fine */ }
}

const handler = require('./api/feedback.js');
const PORT = process.env.PORT || 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon' };
const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/feedback') {
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 100000) req.destroy(); });
    req.on('end', async () => {
      let body = {}; try { body = JSON.parse(raw || '{}'); } catch (e) {}
      const out = { code: 200, status(c) { this.code = c; return this; }, json(o) { send(res, this.code, o); } };
      try { await handler({ method: req.method, body }, out); }
      catch (e) { console.log(e); send(res, 500, { error: 'Server error' }); }
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Method not allowed' });
  const p = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
  if (p.includes('..') || !/^\/(index\.html|(css|js|images)\/[\w\-./]+)$/.test(p)) return send(res, 404, 'Not found', 'text/plain');
  fs.readFile(path.join(__dirname, p), (err, data) => {
    if (err) return send(res, 404, 'Not found', 'text/plain');
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}).listen(PORT, () => console.log(`UmNom running at http://localhost:${PORT}  (press Ctrl+C to stop)`));