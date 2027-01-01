#!/usr/bin/env node
// tools/playcheck.mjs: plays a finished film to the end in Chrome, in real time, and reports length, frames, dropped frames and stalls. Run from the workspace root:
//   node tools/playcheck.mjs episodes/<slug>/out/final.mp4
// Exit 1 when Chrome cannot play it, the sound is missing, it stalls, or more than 1 % of the frames drop.
import { pathToFileURL } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
const film = process.argv[2]; if (!film || !fs.existsSync(film)) { console.error('usage: node tools/playcheck.mjs film.mp4'); process.exit(2); }
let puppeteer; for (const p of [['lib', 'esm', 'puppeteer', 'puppeteer-core.js'], ['lib', 'puppeteer', 'puppeteer-core.js']]) { const f = path.resolve('node_modules', 'puppeteer-core', ...p); if (!puppeteer && fs.existsSync(f)) puppeteer = (await import(pathToFileURL(f).href)).default; }
const env = process.env, chrome = [env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ...[env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).map(b => path.join(b, 'Google', 'Chrome', 'Application', 'chrome.exe')), '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p));
if (!puppeteer || !chrome) { console.error(!chrome ? 'Chrome not found; set CHROME_PATH.' : 'puppeteer-core not found; run npm install in the workspace.'); process.exit(1); }
const file = path.resolve(film), size = fs.statSync(file).size;
const server = http.createServer((q, s) => { if (q.url === '/') { s.setHeader('content-type', 'text/html'); return s.end('<video id=v src=/v.mp4 width=540></video>'); } if (q.url !== '/v.mp4') { s.statusCode = 404; return s.end(); }
  const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || 'bytes=0-'), a = +m[1], b = m[2] ? +m[2] : size - 1; s.writeHead(206, { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1 }); fs.createReadStream(file, { start: a, end: b }).pipe(s); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const b = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'], protocolTimeout: 900000 });
let r;
try { const tab = await b.newPage(); await tab.goto(`http://127.0.0.1:${server.address().port}/`);
  r = await tab.evaluate(() => new Promise(done => { const v = document.getElementById('v'), t = performance.now(); let stalls = 0; v.onwaiting = () => stalls++; v.onerror = () => done({ error: v.error.message }); if (v.error) v.onerror();
    v.onended = () => { const q = v.getVideoPlaybackQuality(); done({ duration: v.duration, size: v.videoWidth + 'x' + v.videoHeight, played_s: +((performance.now() - t) / 1000).toFixed(2), frames: q.totalVideoFrames, dropped: q.droppedVideoFrames, stalls, audioBytes: v.webkitAudioDecodedByteCount }); }; v.play().catch(e => done({ error: e.message })); }));
} finally { await b.close(); server.close(); }
const bad = r.error || !r.audioBytes && 'no sound' || r.stalls && 'stalls' || r.dropped > r.frames * .01 && 'dropped frames'; console.log(JSON.stringify(r)); console.log(bad ? 'PLAYCHECK: FAIL (' + bad + ')' : 'PLAYCHECK: pass'); process.exit(bad ? 1 : 0);
