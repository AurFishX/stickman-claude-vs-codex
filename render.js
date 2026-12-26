#!/usr/bin/env node
// render.js — headless-Chrome frame renderer + ffmpeg encoder.
//
//   node render.js                      # render all frames -> out/frames, encode out/final (needs out/audio.wav)
//   node render.js --frames 120-180     # render a range
//   node render.js --list 30,120,240    # render specific frames (preview stills)
//   node render.js --step 6             # every 6th frame (quick contact pass)
//   node render.js --workers 6          # parallel pages (default: 6)
//   node render.js --override file.js   # inject a test scene (SCENE_OVERRIDE)
//   node render.js --encode-only        # just mux existing frames + audio
//   node render.js --no-encode
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawnSync } = require('child_process');
const puppeteer = require('puppeteer-core');
const ffmpeg = require('ffmpeg-static');
const CUES = require('./src/cues.js');

const ROOT = __dirname;
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const flag = (k) => argv.includes(k);
const OUT = path.resolve(arg('--out', path.join(ROOT, 'out/frames')));
const WORKERS = +arg('--workers', 6);
const TOTAL = Math.round(CUES.DURATION * CUES.FPS);
const CHROME = process.env.CHROME_PATH || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find((p) => fs.existsSync(p));

function frameList() {
  if (arg('--list')) return arg('--list').split(',').map(Number);
  let a = 0, b = TOTAL - 1;
  if (arg('--frames')) { const [x, y] = arg('--frames').split('-').map(Number); a = x; b = y ?? x; }
  const step = +arg('--step', 1); const L = [];
  for (let f = a; f <= b; f += step) L.push(f);
  return L;
}

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.png': 'image/png' };
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(p).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}

async function renderFrames(frames) {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve();
  const url = `http://127.0.0.1:${srv.address().port}/src/index.html`;
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new', protocolTimeout: 600000,
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--force-color-profile=srgb'],
  });
  const override = arg('--override') ? fs.readFileSync(arg('--override'), 'utf8') : null;
  const queue = frames.slice(); let done = 0; const t0 = Date.now();
  const n = Math.min(WORKERS, frames.length);
  let initChain = Promise.resolve(); // pages initialise one at a time (heavy procedural setup)
  let alive = 0;
  await Promise.all(Array.from({ length: n }, async (_, wi) => {
    let page;
    const ok = await (initChain = initChain.then(async () => {
      try {
        page = await browser.newPage();
        page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warn') console.log(`[page${wi}] ${m.type()}: ${m.text()}`); });
        page.on('pageerror', (e) => console.log(`[page${wi}] pageerror: ${e.message}`));
        await page.setViewport({ width: CUES.W, height: CUES.H, deviceScaleFactor: 1 });
        await page.goto(url, { waitUntil: 'load' });
        await page.waitForFunction('window.READY || window.INIT_ERROR', { timeout: 300000 });
        const err = await page.evaluate(() => window.INIT_ERROR);
        if (err) throw new Error(err);
        if (override) await page.evaluate(override);
        alive++;
        return true;
      } catch (e) { console.log(`\n  [page${wi}] init failed: ${e.message}`); return false; }
    }));
    if (!ok) return;
    while (queue.length) {
      const f = queue.shift();
      const file = path.join(OUT, `f_${String(f).padStart(5, '0')}.png`);
      if (flag('--resume') && fs.existsSync(file)) { done++; continue; }
      for (let attempt = 0; ; attempt++) {
        try {
          await page.evaluate((f) => MAIN.renderFrame(f), f);
          await page.screenshot({ path: file, type: 'png', clip: { x: 0, y: 0, width: CUES.W, height: CUES.H } });
          break;
        } catch (e) {
          console.log(`\n  [page${wi}] frame ${f} attempt ${attempt} failed: ${e.message}`);
          if (attempt >= 2) throw e;
        }
      }
      done++;
      if (done % 25 === 0 || done === frames.length) {
        const el = (Date.now() - t0) / 1000; process.stdout.write(`\r  frames ${done}/${frames.length}  ${(el / done * 1000).toFixed(0)} ms/frame  eta ${((frames.length - done) * el / done).toFixed(0)}s   `);
      }
    }
    await page.close();
  }));
  if (queue.length || !alive) throw new Error('rendering incomplete');
  process.stdout.write('\n');
  await browser.close(); srv.close();
}

function encode() {
  const audio = path.join(ROOT, 'out/audio.wav');
  const dst = path.resolve(arg('--mp4', path.join(ROOT, 'Claude_Code_vs_Codex_intro.mp4')));
  const a = ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(CUES.FPS), '-i', path.join(OUT, 'f_%05d.png')];
  if (fs.existsSync(audio)) a.push('-i', audio);
  a.push('-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-maxrate', '30M', '-bufsize', '60M', '-tune', 'film', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.2',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709');
  if (fs.existsSync(audio)) a.push('-c:a', 'aac', '-b:a', '320k', '-ar', '48000');
  a.push('-t', String(CUES.DURATION), '-movflags', '+faststart', dst);
  console.log('  encoding ->', dst);
  const r = spawnSync(ffmpeg, a, { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg failed');
}

(async () => {
  if (!flag('--encode-only')) {
    const frames = frameList();
    console.log(`Rendering ${frames.length} frame(s) with ${Math.min(WORKERS, frames.length)} worker(s) -> ${OUT}`);
    await renderFrames(frames);
    if (frames.length !== TOTAL || flag('--no-encode')) return;
  }
  encode();
})().catch((e) => { console.error(e); process.exit(1); });
