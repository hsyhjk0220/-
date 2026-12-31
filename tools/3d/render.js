const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname;
const srv = http.createServer((q, s) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); s.end(d); });
}).listen(8765);
(async () => {
  const scenes = process.argv.slice(2);
  const dpr = +(process.env.DPR || 1);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const s of scenes) {
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: dpr });
    p.on('console', m => { if (m.type() === 'error' || m.type()==='warning') console.log(s, m.text().slice(0, 200)); });
    p.on('pageerror', e => console.log(s, 'ERR', e.message));
    const t = Date.now();
    await p.goto(`http://localhost:8765/scene.html?s=${s}&dpr=${dpr}`);
    await p.waitForFunction('window.__done === true', null, { timeout: 300000 });
    await p.locator('canvas').screenshot({ path: `out-${s}.png` });
    console.log(s, 'rendered in', ((Date.now() - t) / 1000).toFixed(1), 's');
    await p.close();
  }
  await b.close(); srv.close();
})();
