#!/usr/bin/env node
// stickman_v2/build_v9_final.js — Reproducible v9 Final Master Assembler
//   0.000–56.367s (1691f): Hardlinked v8 frames (3s eye-direct hook opener + Acts I–V + Agent()/spawn_agent()/close_agent())
//   56.367–60.367s (120f): Fresh 4.00s Style 3 End-Card (Claude Code VS Codex + Next-Episode Teaser + stickman-claude-vs-codex)
//   Total: 1811 frames (60.367s @ 30fps, 1920x1080, 48kHz 320k AAC, zero overwrite of prior cuts!)
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawnSync } = require('child_process');
const puppeteer = require('puppeteer-core');
const ffmpeg = require('ffmpeg-static');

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

const V8_FRAMES = path.resolve(arg('--v8-frames', path.join(ROOT, 'out_stickman/frames_v8')));
const V8_AUDIO = path.resolve(arg('--v8-audio', path.join(ROOT, 'out_stickman/audio_v8.wav')));
const OUT_FRAMES = path.resolve(arg('--out', path.join(ROOT, 'out_stickman/frames_v9')));
const OUT_AUDIO = path.resolve(arg('--audio', path.join(ROOT, 'out_stickman/audio_v9.wav')));
const DST = resolveSafeMp4Path(path.resolve(arg('--mp4', path.join(ROOT, 'Claude_Code_vs_Codex_stickman_v9.mp4'))));

// Frame math:
//   v8 pre-title: frames 0..1690 (1691 frames = 56.3667s; v8 frame 1691 == orig f_01734 == 57.800s title wipe!)
//   v9 end-card:  120 fresh frames rendering orig t = 57.800..61.767s (4.000s exact!)
const PRE_TITLE_FRAMES = 1691;
const END_CARD_FRAMES = 120;
const TOTAL_FRAMES = PRE_TITLE_FRAMES + END_CARD_FRAMES; // 1811 frames = 60.3667s
const TOTAL_DUR = TOTAL_FRAMES / 30;
const ORIG_WIPE_FRAME = 1734; // 1734/30 = 57.800s
const END_CARD_MAX_T = 61.80; // 57.80 + 4.00s

const CHROME = process.env.CHROME_PATH || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find((p) => fs.existsSync(p));

function pad5(n) { return String(n).padStart(5, '0'); }

function runFF(args, label) {
  const r = spawnSync(ffmpeg, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  if (r.status !== 0) {
    console.error(`[ffmpeg failed: ${label}]\n`, r.stderr.toString());
    process.exit(1);
  }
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

async function renderEndCardFrames() {
  fs.rmSync(OUT_FRAMES, { recursive: true, force: true });
  fs.mkdirSync(OUT_FRAMES, { recursive: true });

  // 1. Hardlink exact v8 frames 0..1690 (zero disk duplication, zero re-render!)
  for (let i = 0; i < PRE_TITLE_FRAMES; i++) {
    const src = path.join(V8_FRAMES, `f_${pad5(i)}.png`);
    const dst = path.join(OUT_FRAMES, `f_${pad5(i)}.png`);
    if (!fs.existsSync(src)) throw new Error(`Missing v8 frame: ${src}`);
    try { fs.linkSync(src, dst); } catch (_) { fs.copyFileSync(src, dst); }
  }
  console.log(`  linked ${PRE_TITLE_FRAMES} pre-title v8 frames`);

  // 2. Render 120 fresh end-card frames (orig 1734..1853 -> v9 1691..1810)
  const srv = await serve();
  const url = `http://127.0.0.1:${srv.address().port}/stickman_v2/index.html`;
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new', protocolTimeout: 600000,
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--force-color-profile=srgb'],
  });

  try {
    const queue = Array.from({ length: END_CARD_FRAMES }, (_, i) => i);
    let done = 0;
    const WORKERS = 6;
    const t0 = Date.now();
    const runW = async () => {
      const page = await browser.newPage();
      await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForFunction(() => window.READY === true, { timeout: 60000 });
      await page.evaluate((maxT) => { window.END_CARD_MAX_T = maxT; }, END_CARD_MAX_T);
      const canvas = await page.$('#out');
      while (queue.length) {
        const localIdx = queue.shift();
        const origFrame = ORIG_WIPE_FRAME + localIdx;
        const outFrame = PRE_TITLE_FRAMES + localIdx;
        await page.evaluate((f) => window.MAIN.renderFrame(f), origFrame);
        await canvas.screenshot({ path: path.join(OUT_FRAMES, `f_${pad5(outFrame)}.png`) });
        done++;
        if (done % 30 === 0 || done === END_CARD_FRAMES) {
          process.stdout.write(`\r  end-card frames ${done}/${END_CARD_FRAMES} (${((Date.now() - t0) / done).toFixed(0)} ms/f)   `);
        }
      }
      await page.close();
    };
    await Promise.all(Array.from({ length: WORKERS }, () => runW()));
    console.log('');
  } finally {
    await browser.close();
    srv.closeAllConnections?.();
    srv.close();
  }
}

function buildAudio() {
  // v8 audio is 58.5667s; title wipe starts at 56.3667s, title boom rings 56.52..58.567s.
  // Keep 0.000..57.500s 100% untouched (full slash + boom impact!), then organically sustain
  // the 57.30..58.55s resonant cinematic reverb tail (atempo=0.50 -> 2.50s + silky fade-out)
  // acrossfade'd smoothly to reach 60.367s!
  runFF([
    '-y',
    '-ss', '0.000',  '-t', '57.550', '-i', V8_AUDIO, // 0: full untouched v8 audio through title_boom!
    '-ss', '57.250', '-t', '1.310',  '-i', V8_AUDIO, // 1: smooth resonant title reverb decay
    '-filter_complex',
    '[1:a]atempo=0.50,afade=t=out:st=1.45:d=1.15[tail];' +
    '[0:a][tail]acrossfade=d=0.20:c1=tri:c2=tri,apad=whole_dur=' + TOTAL_DUR.toFixed(4) +
    ',atrim=0:' + TOTAL_DUR.toFixed(4) + ',afade=t=out:st=59.75:d=0.61[out]',
    '-map', '[out]', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s24le', OUT_AUDIO,
  ], 'audio_v9');
  console.log(`  wrote ${OUT_AUDIO} (${TOTAL_DUR.toFixed(3)}s, 24-bit 48kHz stereo)`);
}

function encodeMaster() {
  console.log('  encoding master ->', DST);
  runFF([
    '-y', '-hide_banner', '-loglevel', 'error',
    '-framerate', '30', '-i', path.join(OUT_FRAMES, 'f_%05d.png'),
    '-i', OUT_AUDIO,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17',
    '-maxrate', '30M', '-bufsize', '60M', '-tune', 'animation',
    '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.2',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709',
    '-c:a', 'aac', '-b:a', '320k', '-ar', '48000',
    '-t', TOTAL_DUR.toFixed(4), '-movflags', '+faststart', DST,
  ], 'encode_v9');
  console.log('  done ->', DST);
}

async function main() {
  await renderEndCardFrames();
  buildAudio();
  encodeMaster();
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
