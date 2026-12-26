#!/usr/bin/env node
'use strict';
// ============================================================================
//  synth.js — offline, deterministic, sample-free audio renderer for
//  「Claude Code 大战 Codex」. Reads ALL timing from src/cues.js.
//
//    node src/audio/synth.js [outPath] [--bits 16|24] [--stems]   (default out/audio.wav)
//
//  Signal flow
//    music.js ─┐ dry + send ─▶ hall FDN (3.6 s) ─┐
//              └──────────────────────────────────┴─▶ × sidechain duck ─┐
//    sfx.js ───┐ dry + send ─▶ hall FDN (2.6 s) ─────────────────────────┼─▶ HPF ▶ fades
//              └────────────────────────────────────────────────────────┘    ▶ gain → −14 LUFS
//                                                                         ▶ look-ahead limiter (≤ −1 dBTP)
//                                                                         ▶ 48 kHz / 24-bit WAV
// ============================================================================
const fs = require('fs');
const path = require('path');
const C = require('../cues.js');
const D = require('./dsp');
const { renderMusic } = require('./music');
const { renderSfx } = require('./sfx');
const { SR } = D;

const TARGET_LUFS = -14;
const TP_CEIL_DB = -1.2; // a little margin under the −1 dBTP spec

// ---------------------------------------------------------------------------
//  Mixer: two stereo buses (music / sfx), each with a reverb-send pair.
// ---------------------------------------------------------------------------
class Mixer {
  constructor(n) {
    this.n = n;
    const bus = () => ({ L: new Float32Array(n), R: new Float32Array(n), sL: new Float32Array(n), sR: new Float32Array(n) });
    this.buses = { music: bus(), sfx: bus() };
  }
  /** sig: mono Float32Array (constant-power pan, centre = unity) or stereo {L,R} (pan = balance). */
  add(name, t, sig, o = {}) {
    const B = this.buses[name], gain = o.gain ?? 1, send = o.send ?? 0, pan = D.clamp(o.pan ?? 0, -1, 1);
    let L, R, gl, gr;
    if (sig instanceof Float32Array) {
      L = R = sig;
      const th = ((pan + 1) * Math.PI) / 4;
      gl = Math.cos(th) * Math.SQRT2; gr = Math.sin(th) * Math.SQRT2;
    } else {
      L = sig.L; R = sig.R;
      gl = pan > 0 ? 1 - pan : 1; gr = pan < 0 ? 1 + pan : 1;
    }
    gl *= gain; gr *= gain;
    const s0 = Math.round(t * SR), len = L.length, fadeN = Math.max(1, Math.min(96, len >> 2));
    for (let i = 0; i < len; i++) {
      const k = s0 + i;
      if (k < 0) continue;
      if (k >= this.n) break;
      const rem = len - 1 - i, f = rem < fadeN ? rem / fadeN : 1; // safety tail fade
      const l = L[i] * gl * f, r = R[i] * gr * f;
      B.L[k] += l; B.R[k] += r;
      if (send) { B.sL[k] += l * send; B.sR[k] += r * send; }
    }
  }
}

// ---------------------------------------------------------------------------
//  Sidechain-style ducking of the music under big hits, plus a deeper dip
//  during hit-stop freeze frames (the music "holds its breath").
// ---------------------------------------------------------------------------
const DUCK_DB = {
  clash: 4.5, clash_big: 9, impact_heavy: 8, palm_slam: 6, impact_ultimate: 14, summon: 2.5, seal_stamp: 3, title_hit: 1.5,
  spark_chime: 3, clone_split: 2.5, clone_vanish: 2, command: 2.5, sword_draw: 3, war_cry: 2,
};
const MUSIC_FADER = 0.95;
function buildDuck(n) {
  const red = new Float32Array(n); // dB of reduction, max-combined
  const put = (t0, depth, hold, rel) => {
    const a = Math.round((t0 - 0.006) * SR), h = Math.round((t0 + hold) * SR), e = Math.round((t0 + hold + rel * 4) * SR);
    for (let i = Math.max(0, a); i < Math.min(n, e); i++) {
      const t = i / SR;
      let v;
      if (i < Math.round(t0 * SR)) v = depth * D.smooth((t - (t0 - 0.006)) / 0.006);
      else if (i < h) v = depth;
      else v = depth * Math.exp(-(t - t0 - hold) / rel);
      if (v > red[i]) red[i] = v;
    }
  };
  for (const ev of C.events) {
    const d = DUCK_DB[ev.type];
    if (d) put(ev.t, d * (ev.strength ?? 1), 0.03, 0.1 + 0.25 * (ev.strength ?? 1));
  }
  for (const hs of C.hitstops || []) put(hs.t, 9, hs.dur, 0.08);
  const g = new Float32Array(n);
  for (let i = 0; i < n; i++) g[i] = D.db(-red[i]);
  return g;
}

function main() {
  const T0 = Date.now();
  const args = process.argv.slice(2);
  const si = args.indexOf('--stems');
  const stems = si >= 0 && !!args.splice(si, 1);
  const bi = args.indexOf('--bits');
  const bits = bi >= 0 ? parseInt(args.splice(bi, 2)[1], 10) : 24;
  const outPath = path.resolve(args[0] || path.join(__dirname, '..', '..', 'out', 'audio.wav'));
  const N = Math.round(C.DURATION * SR);
  const lap = (msg) => console.log(`  [${((Date.now() - T0) / 1000).toFixed(1)}s] ${msg}`);

  console.log(`Rendering ${C.DURATION}s @ ${SR} Hz, ${C.events.length} cues, ${C.BPM} BPM → ${outPath}`);
  const mix = new Mixer(N);
  renderMusic(mix, C); lap('music rendered');
  const missing = renderSfx(mix, C); missing.forEach((m) => console.log(m)); lap('sfx rendered');

  const mb = mix.buses.music, sb = mix.buses.sfx;
  const mW = D.reverb(mb.sL, mb.sR, { t60: 3.6, size: 1.25, damp: 0.35, predelay: 0.03, lowcut: 200, highcut: 7000 });
  const sW = D.reverb(sb.sL, sb.sR, { t60: 2.6, size: 1.0, damp: 0.3, predelay: 0.015, lowcut: 180, highcut: 9000 });
  lap('reverbs');

  // music-bus EQ: thin the sub (taiko/bass keep their punch above ~60 Hz) and carve a
  // 2–5 kHz pocket so clangs, sword rings and dissolves sit on top of the band
  for (const x of [mb.L, mb.R, mW.L, mW.R]) { D.filt(x, 'lowshelf', 110, 0.7, -5); D.filt(x, 'peak', 3200, 0.8, -2.5); }
  // sfx-bus: trim the sub tails of the impacts a little (the punch lives at 60–150 Hz)
  for (const x of [sb.L, sb.R, sW.L, sW.R]) D.filt(x, 'lowshelf', 90, 0.7, -3);
  const duck = buildDuck(N);
  const musL = new Float32Array(N), musR = new Float32Array(N), fxL = new Float32Array(N), fxR = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const g = duck[i] * MUSIC_FADER;
    musL[i] = (mb.L[i] + mW.L[i]) * g; musR[i] = (mb.R[i] + mW.R[i]) * g;
    fxL[i] = sb.L[i] + sW.L[i]; fxR[i] = sb.R[i] + sW.R[i];
  }
  let L = new Float32Array(N), R = new Float32Array(N);
  for (let i = 0; i < N; i++) { L[i] = musL[i] + fxL[i]; R[i] = musR[i] + fxR[i]; }

  // master: remove DC / sub-rumble (4th-order HPF @ 24 Hz), gentle air shelf
  for (const x of [L, R]) { D.filt(x, 'highpass', 24, 0.54); D.filt(x, 'highpass', 24, 1.31); D.filt(x, 'highshelf', 9000, 0.7, 1.0); }

  // fades: 5 ms in; fade_out cue → raised-cosine to silence at DURATION
  const fo = C.events.find((e) => e.type === 'fade_out');
  const foT = fo ? fo.t : C.DURATION - 0.8;
  const env = (i) => {
    const t = i / SR;
    let g = Math.min(1, t / 0.005);
    if (t > foT) g *= 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, (t - foT) / (C.DURATION - foT)));
    return g;
  };
  for (let i = 0; i < N; i++) { const g = env(i); L[i] *= g; R[i] *= g; }

  // loudness normalisation + limiting (iterate until integrated = target)
  let ceil = D.db(TP_CEIL_DB - 0.5);
  let gain = D.db(TARGET_LUFS - D.lufs(L, R)), out, meas, tp;
  for (let pass = 0; pass < 8; pass++) {
    const gL = new Float32Array(N), gR = new Float32Array(N);
    for (let i = 0; i < N; i++) { gL[i] = L[i] * gain; gR[i] = R[i] * gain; }
    out = D.limit(gL, gR, ceil, 0.0025, 0.09);
    meas = D.lufs(out.L, out.R);
    tp = D.toDb(D.truePeak(out.L, out.R));
    if (tp > TP_CEIL_DB) { ceil *= D.db(TP_CEIL_DB - tp - 0.05); continue; }
    if (Math.abs(meas - TARGET_LUFS) < 0.05) break;
    gain *= D.db(TARGET_LUFS - meas);
  }
  lap(`mastered: ${meas.toFixed(2)} LUFS, true-peak ${tp.toFixed(2)} dBTP, max limiter GR ${out.maxGR.toFixed(1)} dB`);

  // per-shot balance report (post master gain, pre limiter)
  console.log('  shot            music RMS   sfx RMS    mix RMS (dBFS)');
  for (const s of C.shots) {
    const a = Math.round(s.t0 * SR), b = Math.min(N, Math.round(s.t1 * SR));
    const r = (x, y) => D.toDb(Math.sqrt((D.rms(x, a, b) ** 2 + D.rms(y, a, b) ** 2) / 2) * gain);
    console.log(`  ${s.id.padEnd(14)} ${r(musL, musR).toFixed(1).padStart(8)} ${r(fxL, fxR).toFixed(1).padStart(9)} ${D.toDb(Math.sqrt((D.rms(out.L, a, b) ** 2 + D.rms(out.R, a, b) ** 2) / 2)).toFixed(1).padStart(10)}`);
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  D.writeWav(outPath, out.L, out.R, bits);
  if (stems) { // debug/inspection stems (post master gain, pre limiter)
    const sc = (x) => { const y = new Float32Array(N); for (let i = 0; i < N; i++) y[i] = x[i] * gain * env(i); return y; };
    D.writeWav(outPath.replace(/\.wav$/, '_music.wav'), sc(musL), sc(musR), 24);
    D.writeWav(outPath.replace(/\.wav$/, '_sfx.wav'), sc(fxL), sc(fxR), 24);
  }
  lap(`wrote ${outPath} (${bits}-bit stereo, ${(N / SR).toFixed(3)} s)`);
}

main();
