import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import http from 'http';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const DURATION = 40.75;
const FRAMES = Math.ceil(FPS * DURATION);
const OUT_DIR = path.join(__dirname, 'frames');
const VIDEO_OUT = path.join(__dirname, 'tehachapi_test.mp4');
const PORT = 8083;
const BASE_DIR = __dirname;

if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

const mime = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.mjs': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.wav': 'audio/wav',
  '.ttf': 'font/ttf'
};

const server = http.createServer((req, res) => {
  // Strip query string from URL
  const urlPath = req.url.split('?')[0];
  let filePath = path.join(BASE_DIR, urlPath === '/' ? 'index.html' : urlPath);
  filePath = path.normalize(filePath);
  if (!filePath.startsWith(BASE_DIR)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    const ext = path.extname(filePath);
    const contentType = mime[ext] || 'application/octet-stream';
    console.log('Serving:', req.url, '->', filePath, 'ext:', ext, 'type:', contentType);
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

server.listen(PORT, () => console.log('HTTP server on port', PORT));

// Detect GPU availability
const hasGpu = !!process.env.NVIDIA_VISIBLE_DEVICES || !!process.env.CUDA_VISIBLE_DEVICES;
const useSwiftShader = process.env.USE_SWIFTSHADER === 'true' || !hasGpu;

function getBrowserArgs() {
  const baseArgs = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu-sandbox',
    '--window-size=' + WIDTH + ',' + HEIGHT,
    '--force-device-scale-factor=1',
    '--hide-scrollbars',
    '--mute-audio',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--enable-gpu-rasterization',
    '--enable-zero-copy',
    '--enable-webgl2-compute-context'
  ];

  if (useSwiftShader) {
    // CPU fallback (GitHub Actions, no GPU) - SwiftShader config
    return [
      ...baseArgs,
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--disable-gpu',
      '--disable-gpu-compositing'
      // Note: DON'T use --disable-software-rasterizer with SwiftShader
    ];
  } else {
    // GPU path (Colab T4, Kaggle, local GPU)
    return [
      ...baseArgs,
      '--use-gl=angle',
      '--use-angle=gl-egl',
      '--enable-gpu-memory-buffers'
    ];
  }
}

async function main() {
  console.log('GPU mode:', hasGpu ? 'GPU (T4)' : 'CPU');
  console.log('SwiftShader:', useSwiftShader ? 'ON' : 'OFF');
  console.log('Browser args:', getBrowserArgs().join(' '));
  console.log('Working dir:', __dirname);
  console.log('Frames dir:', OUT_DIR);
  console.log('Video out:', VIDEO_OUT);

  const browser = await chromium.launch({
    headless: true,
    // executablePath: process.env.CHROME_EXE || '/root/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome',
    // Let Playwright use its bundled chromium (auto-detected path)
    args: getBrowserArgs(),
    env: {
      ...process.env,
      ...(useSwiftShader ? { LIBGL_ALWAYS_SOFTWARE: '1', MESA_LOADER_DRIVER_OVERRIDE: 'swrast' } : {})
    }
  });

  const page = await browser.newPage();
  await page.setViewportSize({ width: WIDTH, height: HEIGHT });
  page.on('console', msg => console.log('PAGE:', msg.text()));
  page.on('pageerror', err => console.error('PAGE ERROR:', err.message));

  const url = 'http://localhost:' + PORT;
  console.log('Loading:', url);
  await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 });

  console.log('Waiting for renderer...');
  await page.waitForFunction(() => window.renderer && window.renderer.info, { timeout: 180000 });

  console.log('Renderer found, capturing frames...');
  for (let f = 0; f < FRAMES; f++) {
    const t = f / FPS;
    await page.evaluate((time) => {
      if (window.film && window.film.update) {
        window.film.update(time, time);
      }
    }, t);

    const framePath = path.join(OUT_DIR, 'frame_' + String(f).padStart(5, '0') + '.png');
    // Increase timeout for SwiftShader CPU rendering (can take >30s per frame)
    await page.screenshot({ path: framePath, fullPage: false, timeout: 120000 });

    if (f % 30 === 0) console.log('Frame', f, '/', FRAMES, '(' + Math.round(f/FRAMES*100) + '%)');
  }

  await browser.close();
  server.close();
  console.log('Frames captured, encoding video...');

  const { spawn } = await import('child_process');
  const ffmpeg = spawn('ffmpeg', [
    '-y',
    '-framerate', String(FPS),
    '-i', path.join(OUT_DIR, 'frame_%05d.png'),
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-r', String(FPS),
    VIDEO_OUT
  ]);

  ffmpeg.stdout.on('data', d => process.stdout.write(d));
  ffmpeg.stderr.on('data', d => process.stderr.write(d));

  await new Promise((resolve, reject) => {
    ffmpeg.on('close', code => code === 0 ? resolve() : reject(new Error('ffmpeg exit ' + code)));
    ffmpeg.on('error', reject);
  });

  console.log('Video saved to', VIDEO_OUT);
}

main().catch(e => { console.error(e); process.exit(1); });