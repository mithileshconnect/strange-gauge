#!/usr/bin/env node
// tools/motioncheck.mjs: per-frame motion audit, run from the workspace root:
//   node tools/motioncheck.mjs episodes/<slug>/index.html [--q "m=film"]   joints, without a render: for every character the frames where a joint's speed jumps (m/s from one frame to the next),
//                                                                        where an elbow travels without its hand (m), and the fastest head and chest turns (degrees per frame)
//   node tools/motioncheck.mjs episodes/<slug>/out/picture.mp4            picture: frames that change far more than both neighbours (a switched drawing, a snapped limb, a camera jolt)
// Each entry is value@seconds, largest first; cuts in api.cuts are skipped. It reports and never fails a film: look at the named frames and their neighbours.
// The film's api (the object film.js build returns) lists its characters: actors: [otto, mae] or actors: { otto, mae } (puppets from actor() or make(), they carry their joints in .J).
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { existsSync } from 'node:fs'; import { spawnSync } from 'node:child_process'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const a = process.argv.slice(2), ROOT = process.cwd(), page = a[0], q = a.includes('--q') ? a[a.indexOf('--q') + 1] : '';
if (!page || page.startsWith('--') || !existsSync(page)) { console.error('usage: node tools/motioncheck.mjs episodes/<slug>/index.html [--q "m=film"]  |  node tools/motioncheck.mjs film.mp4'); process.exit(2); }
const top = (v, n = 8) => v.sort((x, y) => y[0] - x[0]).slice(0, n).map(([x, t]) => `${x.toFixed(2)}@${t.toFixed(2)}`).join('  ');

if (!/\.html?$/.test(page)) {
  const W = 270, H = 480, fps = (([x, y]) => x / y)((spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', page], { encoding: 'utf8' }).stdout ?? '').split(/[\/,\r\n]/));
  const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', page, '-vf', `scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 2 ** 31 - 1 }).stdout, S = W * H, n = Math.floor((raw?.length ?? 0) / S), d = [];
  if (n < 4 || !fps) { console.error('cannot read ' + page); process.exit(1); }
  for (let i = 1; i < n; i++) { let c = 0; for (let k = 0; k < S; k++) if (Math.abs(raw[i * S + k] - raw[(i - 1) * S + k]) > 40) c++; d.push(100 * c / S); }
  const j = d.map((x, i) => [x - Math.max(d[i - 1] ?? x, d[i + 1] ?? x), (i + 1) / fps]).filter(x => x[0] > .05);
  console.log(`${n} frames, largest change ${Math.max(...d).toFixed(2)} % of the picture\njumps above both neighbours (extra % @ s): ${top(j) || 'none'}`); process.exit(0);
}

let puppeteer; for (const p of [['lib', 'esm', 'puppeteer', 'puppeteer-core.js'], ['lib', 'puppeteer', 'puppeteer-core.js']]) { const f = path.join(ROOT, 'node_modules', 'puppeteer-core', ...p); if (!puppeteer && existsSync(f)) puppeteer = (await import(pathToFileURL(f).href)).default; }
const env = process.env, chrome = [env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ...[env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).map(b => path.join(b, 'Google', 'Chrome', 'Application', 'chrome.exe')), '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && existsSync(p));
if (!puppeteer || !chrome) { console.error(!chrome ? 'Chrome not found; set CHROME_PATH.' : 'puppeteer-core not found; run npm install in the workspace.'); process.exit(1); }
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer(async (r, s) => { const u = decodeURIComponent(new URL(r.url, 'http://x').pathname); let p = path.join(ROOT, u); if (!p.startsWith(ROOT + path.sep)) { s.writeHead(403); return s.end(); } if (!existsSync(p) && u.startsWith('/gw/')) p = path.join(ROOT, 'engine', u);
  try { const b = await readFile(p); s.writeHead(200, { 'content-type': mime[path.extname(p)] || 'application/octet-stream' }); s.end(b); } catch { s.writeHead(404); s.end(); } });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const gpu = process.platform === 'darwin' ? ['--use-angle=metal'] : process.platform === 'win32' ? ['--use-angle=d3d11'] : [];
const b = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu', ...gpu, '--no-first-run'], protocolTimeout: 900000 });
let code = 0;
try {
  const tab = await b.newPage(); tab.on('pageerror', e => console.error('PAGE', e.message));
  await tab.goto(`http://127.0.0.1:${server.address().port}/${path.relative(ROOT, path.resolve(page)).replaceAll('\\', '/')}?s=.25&sm=512&nocap=1&${q}`); await tab.waitForFunction('window.READY===true', { timeout: 120000 });
  const r = await tab.evaluate(() => {
    // A character in a later room may not have joint positions until its first draw.
    const api = window.GC.api, A = Object.entries(api.actors ?? {}).filter(([, p]) => p?.J?.Hc || p?.mesh || typeof p?.draw === "function").map(([k, p]) => [p.def?.name || k, p]); if (!A.length) return null;
    const cuts = [0, ...(api.cuts ?? []).map(c => c.t)], R = {}, add = (k, v, t) => (R[k] ??= []).push([v, t]), joints = ['Hc', 'N', 'elL', 'elR', 'haL', 'haR', 'knL', 'knR'], deg = 180 / Math.PI;
    let p = null, o = null, shot = -1;
    for (let i = 0; i / 30 <= api.dur + 1e-6; i++) {
      const t = i / 30, s = cuts.findLastIndex(c => t >= c - 1e-6); api.update(t, t); if (s !== shot) { p = o = null; shot = s; }
      const n = A.map(([, x]) => !x.J?.Hc || (x.mesh && !x.mesh.visible) ? null : Object.fromEntries([...joints, 'Fh', 'Fc'].map(j => [j, x.J[j].clone()])));
      A.forEach(([name], k) => { const c = n[k], e = p?.[k], f = o?.[k]; if (!c || !e) return;
        for (const h of ['L', 'R']) add(name + ' elbow ' + h + ' beyond hand, m', c['el' + h].distanceTo(e['el' + h]) - c['ha' + h].distanceTo(e['ha' + h]), t);
        add(name + ' head turn, deg/frame', c.Fh.angleTo(e.Fh) * deg, t); add(name + ' chest turn, deg/frame', c.Fc.angleTo(e.Fc) * deg, t);
        if (f) for (const j of joints) add(name + ' ' + j + ' speed jump, m/s', c[j].clone().sub(e[j]).distanceTo(e[j].clone().sub(f[j])) * 30, t); });
      o = p; p = n; }
    return R; });
  if (r && Object.keys(r).length) for (const k in r) console.log(`${k}: ${top(r[k], 6)}`); else { console.error('no measurable character motion data: return actors: [otto, mae] from build() in film.js'); code = 1; }
} finally { await b.close(); server.close(); }
process.exit(code);
