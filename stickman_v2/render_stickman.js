#!/usr/bin/env node
// stickman_v2/render_stickman.js — Parallel headless-Chrome 1080p renderer + ffmpeg encoder
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawnSync } = require('child_process');
const puppeteer = require('puppeteer-core');
const ffmpeg = require('ffmpeg-static');
const CUES = require('./cues.js');

const ROOT = path.resolve(__dirname, '..');
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const flag = (k) => argv.includes(k);

function resolveSafeMp4Path(p) {
  if (flag('--overwrite') || !fs.existsSync(p)) return p;
  const dir = path.dirname(p);
  const ext = path.extname(p) || '.mp4';
  const base = path.basename(p, ext).replace(/_v\d+$/, '');
  let n = 1;
  while (fs.existsSync(path.join(dir, `${base}_v${n}${ext}`))) n++;
  const next = path.join(dir, `${base}_v${n}${ext}`);
  console.log(`  [no-overwrite] ${path.basename(p)} exists -> writing to ${path.basename(next)}`);
  return next;
}

const OUT = path.resolve(arg('--out', path.join(ROOT, 'out_stickman/frames')));
const AUDIO = path.resolve(arg('--audio', path.join(ROOT, 'out_stickman/audio.wav')));
const DST = resolveSafeMp4Path(path.resolve(arg('--mp4', path.join(ROOT, 'Claude_Code_vs_Codex_stickman.mp4'))));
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
  const step = +arg('--step', 1);
  const L = [];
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
  const url = `http://127.0.0.1:${srv.address().port}/stickman_v2/index.html`;
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new', protocolTimeout: 600000,
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--force-color-profile=srgb'],
  });
  const queue = frames.slice();
  let done = 0;
  const t0 = Date.now();
  const n = Math.min(WORKERS, frames.length);
  let initChain = Promise.resolve();
  let alive = 0;
  const errors = [];

  await Promise.all(Array.from({ length: n }, async (_, wi) => {
    let page;
    const ok = await (initChain = initChain.then(async () => {
      try {
        page = await browser.newPage();
        page.on('console', (m) => { if (m.type() === 'error') { console.log(`[page${wi}] err: ${m.text()}`); errors.push(m.text()); } });
        page.on('pageerror', (e) => { console.log(`[page${wi}] pageerror: ${e.message}`); errors.push(e.message); });
        await page.setViewport({ width: CUES.W, height: CUES.H, deviceScaleFactor: 1 });
        await page.goto(url, { waitUntil: 'load' });
        await page.waitForFunction('window.READY || window.INIT_ERROR', { timeout: 120000 });
        const err = await page.evaluate(() => window.INIT_ERROR);
        if (err) throw new Error(err);
        alive++;
        return true;
      } catch (e) {
        console.log(`\n  [page${wi}] init failed: ${e.message}`);
        errors.push(e.message);
        return false;
      }
    }));
    if (!ok) return;
    while (queue.length) {
      const f = queue.shift();
      const file = path.join(OUT, `f_${String(f).padStart(5, '0')}.png`);
      if (flag('--resume') && fs.existsSync(file)) { done++; continue; }
      for (let attempt = 0; ; attempt++) {
        try {
          await page.evaluate((idx) => MAIN.renderFrame(idx), f);
          await page.screenshot({ path: file, type: 'png', clip: { x: 0, y: 0, width: CUES.W, height: CUES.H } });
          break;
        } catch (e) {
          console.log(`\n  [page${wi}] frame ${f} attempt ${attempt} failed: ${e.message}`);
          if (attempt >= 2) throw e;
        }
      }
      done++;
      if (done % 30 === 0 || done === frames.length) {
        const el = (Date.now() - t0) / 1000;
        process.stdout.write(`\r  frames ${done}/${frames.length}  ${(el / done * 1000).toFixed(0)} ms/frame  eta ${((frames.length - done) * el / done).toFixed(0)}s   `);
      }
    }
    await page.close();
  }));
  process.stdout.write('\n');
  await browser.close();
  if (typeof srv.closeAllConnections === 'function') srv.closeAllConnections();
  srv.close();
  if (queue.length || !alive) throw new Error(`rendering incomplete: ${errors.join(' | ')}`);
}

function encode() {
  const a = ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(CUES.FPS), '-i', path.join(OUT, 'f_%05d.png')];
  if (fs.existsSync(AUDIO)) a.push('-i', AUDIO);
  a.push(
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17',
    '-maxrate', '30M', '-bufsize', '60M', '-tune', 'animation',
    '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.2',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709'
  );
  if (fs.existsSync(AUDIO)) a.push('-c:a', 'aac', '-b:a', '320k', '-ar', '48000');
  a.push('-t', String(CUES.DURATION), '-movflags', '+faststart', DST);
  console.log('  encoding ->', DST);
  const r = spawnSync(ffmpeg, a, { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg encode failed');
}

(async () => {
  if (!flag('--encode-only')) {
    const frames = frameList();
    console.log(`Rendering ${frames.length} frame(s) with ${Math.min(WORKERS, frames.length)} worker(s) -> ${OUT}`);
    await renderFrames(frames);
    if (frames.length !== TOTAL || flag('--no-encode')) process.exit(0);
  }
  encode();
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
