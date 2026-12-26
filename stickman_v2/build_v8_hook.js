#!/usr/bin/env node
// stickman_v2/build_v8_hook.js — Reproducible v8 Master Assembler (C-Tweak1 Eye-Direct 3s Hook!)
//   0.000–0.867s (26f): Fresh low-angle Hero Standoff + CLAUDE CODE / CODEX diegetic nameplates (zero fade-in)
//   0.867–1.167s  (9f): Native Crimson Eye Macro (orig f_00062..f_00070)
//   1.167–1.433s  (8f): Native Cyan Eye Macro    (orig f_00078..f_00085)
//   1.433–58.567s (1714f): 100% Untouched Native Split-Screen -> 2.77s BW-Red Clash -> Full Acts I–V (orig f_00086..f_01799)!
//   Total: 1757 frames (58.567s @ 30fps, 1920x1080, 48kHz 320k AAC, zero overwrite of prior cuts!)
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

const BASE_FRAMES = path.resolve(arg('--base-frames', path.join(ROOT, 'out_stickman/frames')));
const BASE_AUDIO = path.resolve(arg('--base-audio', path.join(ROOT, 'out_stickman/audio.wav')));
const OUT_FRAMES = path.resolve(arg('--out', path.join(ROOT, 'out_stickman/frames_v8')));
const OUT_AUDIO = path.resolve(arg('--audio', path.join(ROOT, 'out_stickman/audio_v8.wav')));
const DST = resolveSafeMp4Path(path.resolve(arg('--mp4', path.join(ROOT, 'Claude_Code_vs_Codex_stickman_v8.mp4'))));

const STANDOFF_FRAMES = 26; // 0.8667s
const STANDOFF_DUR = STANDOFF_FRAMES / 30;
const TOTAL_FRAMES = STANDOFF_FRAMES + 9 + 8 + (1800 - 86); // 1757 frames = 58.5667s
const TOTAL_DUR = TOTAL_FRAMES / 30;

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

function linkRange(a, b, dstDir, startIdx) {
  let k = startIdx;
  for (let i = a; i <= b; i++) {
    const src = path.join(BASE_FRAMES, `f_${pad5(i)}.png`);
    const dst = path.join(dstDir, `f_${pad5(k++)}.png`);
    if (!fs.existsSync(src)) throw new Error(`Missing base frame: ${src}`);
    try { fs.linkSync(src, dst); } catch (_) { fs.copyFileSync(src, dst); }
  }
  return k;
}

async function renderStandoffFrames() {
  fs.rmSync(OUT_FRAMES, { recursive: true, force: true });
  fs.mkdirSync(OUT_FRAMES, { recursive: true });
  const srv = await serve();
  const url = `http://127.0.0.1:${srv.address().port}/stickman_v2/index.html`;
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new', protocolTimeout: 600000,
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--force-color-profile=srgb'],
  });

  try {
    const queue = Array.from({ length: STANDOFF_FRAMES }, (_, i) => i);
    let done = 0;
    const WORKERS = 4;
    const runW = async () => {
      const page = await browser.newPage();
      await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForFunction(() => window.READY === true, { timeout: 60000 });
      await page.evaluate((dur) => {
        window.SCENE_OVERRIDE = (t, C) => window.CHOREO_ACT1.renderHeroStandoff(t, dur, C);
      }, STANDOFF_DUR);
      const canvas = await page.$('#out');
      while (queue.length) {
        const idx = queue.shift();
        await page.evaluate((f) => window.MAIN.renderFrame(f), idx);
        await canvas.screenshot({ path: path.join(OUT_FRAMES, `f_${pad5(idx)}.png`) });
        done++;
      }
      await page.close();
    };
    await Promise.all(Array.from({ length: WORKERS }, () => runW()));
    console.log(`  rendered ${done}/${STANDOFF_FRAMES} v8 hero standoff frames`);
  } finally {
    await browser.close();
    srv.closeAllConnections?.();
    srv.close();
  }
}

function buildAudio() {
  // Exact 0ms-drift sample-accurate full-length audio (58.5667s):
  //   0.000–0.867s  (0.867s): orig 0.933–1.800s (+ subtle Frame-0 sub boom)
  //   0.867–1.167s  (0.300s): orig 1.880–2.180s (sword_draw + red eye_flare) + cut_snap @ 0.867s
  //   1.167–1.433s  (0.267s): orig 2.430–2.697s (electric_seal + cyan eye_flare) + cut_snap @ 1.167s
  //   1.433–58.567s (57.133s): ONE UNBROKEN SLICE orig 2.867–60.000s (100% locked to Acts I–V through final fade!)
  runFF([
    '-y',
    '-ss', '0.933', '-t', '0.867',  '-i', BASE_AUDIO, // 0: standoff bed
    '-ss', '1.880', '-t', '0.300',  '-i', BASE_AUDIO, // 1: sword_draw + red eye flare
    '-ss', '2.430', '-t', '0.267',  '-i', BASE_AUDIO, // 2: electric_seal + cyan eye flare
    '-ss', '2.867', '-t', '57.133', '-i', BASE_AUDIO, // 3: 100% native split-screen -> 2.77s clash -> end!
    '-ss', '57.92', '-t', '0.450',  '-i', BASE_AUDIO, // 4: Frame-0 soft sub impact
    '-ss', '1.795', '-t', '0.070',  '-i', BASE_AUDIO, // 5: crisp cut_snap
    '-filter_complex',
    '[0:a]afade=t=in:st=0:d=0.015,afade=t=out:st=0.847:d=0.020[a0];' +
    '[1:a]afade=t=in:st=0:d=0.010,afade=t=out:st=0.280:d=0.020[a1];' +
    '[2:a]afade=t=in:st=0:d=0.010,afade=t=out:st=0.247:d=0.020[a2];' +
    '[3:a]afade=t=in:st=0:d=0.012[a3];' +
    '[a0][a1][a2][a3]concat=n=4:v=0:a=1[seq];' +
    '[4:a]volume=0.36,afade=t=out:st=0.15:d=0.28[hit];' +
    '[5:a]asplit=2[c1raw][c2raw];' +
    '[c1raw]volume=0.75,adelay=862|862[c1];' +
    '[c2raw]volume=0.75,adelay=1162|1162[c2];' +
    `[seq][hit][c1][c2]amix=inputs=4:duration=first:normalize=0,alimiter=limit=0.92,atrim=0:${TOTAL_DUR.toFixed(4)}[out]`,
    '-map', '[out]', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s24le', OUT_AUDIO,
  ], 'audio_v8');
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
  ], 'encode_v8');
  console.log('  done ->', DST);
}

async function main() {
  await renderStandoffFrames();
  let k = STANDOFF_FRAMES;
  k = linkRange(62, 70, OUT_FRAMES, k);     // 9f native Crimson Eye
  k = linkRange(78, 85, OUT_FRAMES, k);     // 8f native Cyan Eye
  k = linkRange(86, 1799, OUT_FRAMES, k);   // 1714f 100% untouched native Split -> End!
  if (k !== TOTAL_FRAMES) throw new Error(`Frame count mismatch: ${k} !== ${TOTAL_FRAMES}`);
  console.log(`  linked ${TOTAL_FRAMES} total frames cleanly into ${OUT_FRAMES}`);
  buildAudio();
  encodeMaster();
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
