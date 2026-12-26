#!/usr/bin/env node
'use strict';
// ============================================================================
//  stickman_v2/audio/synth.js — Deterministic, sample-free 60.0s audio engine
//  for 「Claude Code VS Codex」 (48 kHz / 24-bit stereo WAV).
//
//  CLI:
//    node stickman_v2/audio/synth.js [outPath] [--bits 16|24] [--stems]
//    Default outPath: <repo>/out_stickman/audio.wav
//
//  Signal Flow:
//    music.js ─▶ dry + send ─▶ tight action FDN (2.2s) ─▶ EQ pocket carve
//                ─▶ × sidechain duck × silence_drop vacuum gate ─────────┐
//    sfx.js   ─▶ dry + send ─▶ arena FDN (1.95s) × pre-nuclear vac gate ─┼─▶ 26 Hz HPF
//                                                                        │   + air shelf
//                                                                        │   + fades
//                                                                        │   + -14 LUFS norm
//                                                                        │   + look-ahead limiter (<= -1.2 dBTP)
//                                                                        └─▶ 48 kHz / 24-bit WAV
// ============================================================================

const fs = require('fs');
const path = require('path');
const C = require('../cues.js');
const D = require('../../src/audio/dsp');
const { renderMusic } = require('./music');
const { renderSfx } = require('./sfx');
const { SR } = D;

const TARGET_LUFS = -14.0;
const TP_CEIL_DB = -1.25; // safely <= -1.2 dBTP (and well under -1.0 dBTP)

// ---------------------------------------------------------------------------
//  Two-Bus Stereo Mixer (music / sfx) with calibrated reverb sends
// ---------------------------------------------------------------------------
class Mixer {
  constructor(n) {
    this.n = n;
    const bus = () => ({
      L: new Float32Array(n), R: new Float32Array(n),
      sL: new Float32Array(n), sR: new Float32Array(n),
    });
    this.buses = { music: bus(), sfx: bus() };
  }

  /** sig: mono Float32Array (constant-power pan) or stereo {L,R} (pan = balance). */
  add(name, t, sig, o = {}) {
    const B = this.buses[name];
    const gain = o.gain ?? 1, send = o.send ?? 0, pan = D.clamp(o.pan ?? 0, -1, 1);
    let L, R, gl, gr;
    if (sig instanceof Float32Array) {
      L = R = sig;
      const th = ((pan + 1) * Math.PI) / 4;
      gl = Math.cos(th) * Math.SQRT2;
      gr = Math.sin(th) * Math.SQRT2;
    } else {
      L = sig.L; R = sig.R;
      gl = pan > 0 ? 1 - pan : 1;
      gr = pan < 0 ? 1 + pan : 1;
    }
    gl *= gain; gr *= gain;
    const s0 = Math.round(t * SR), len = L.length;
    const fadeN = Math.max(1, Math.min(96, len >> 2));
    for (let i = 0; i < len; i++) {
      const k = s0 + i;
      if (k < 0) continue;
      if (k >= this.n) break;
      const rem = len - 1 - i;
      const f = rem < fadeN ? rem / fadeN : 1;
      const l = L[i] * gl * f, r = R[i] * gr * f;
      B.L[k] += l; B.R[k] += r;
      if (send) { B.sL[k] += l * send; B.sR[k] += r * send; }
    }
  }
}

// ---------------------------------------------------------------------------
//  Aggressive Anime Action Sidechain Ducking + Hitstop Freeze +
//  COMPLETE Music Mute during silence_drop (51.35 – 51.80s)
// ---------------------------------------------------------------------------
const DUCK_DB = {
  clash: 4.5, clash_big: 9.5, kick_hit: 6.5, punch_crunch: 7.5,
  crater_slam: 10.5, spatial_blast: 11.0, impact_heavy: 10.5, palm_slam: 8.5,
  impact_nuclear: 14.0, portal_tear: 4.5, command_zap: 5.0, sonic_dash: 3.5,
  sword_draw: 3.5, star_chime: 3.5, clone_pop: 2.5, clone_poof: 2.5,
  summon_step: 3.0, blade_brake: 3.0, recall_swoosh: 3.0, portal_shut: 5.0,
  title_slash: 4.5, title_boom: 2.0,
};

const MUSIC_FADER = 0.88;
const SFX_FADER = 1.32;

function buildMusicEnvelopes(n) {
  const red = new Float32Array(n); // dB reduction (max-combined)
  const put = (t0, depth, hold, rel) => {
    const attSec = 0.005;
    const a = Math.round((t0 - attSec) * SR);
    const s0 = Math.round(t0 * SR);
    const h = Math.round((t0 + hold) * SR);
    const e = Math.round((t0 + hold + rel * 4.2) * SR);
    for (let i = Math.max(0, a); i < Math.min(n, e); i++) {
      const t = i / SR;
      let v;
      if (i < s0) v = depth * D.smooth((t - (t0 - attSec)) / attSec);
      else if (i < h) v = depth;
      else v = depth * Math.exp(-(t - t0 - hold) / rel);
      if (v > red[i]) red[i] = v;
    }
  };

  for (const ev of C.events) {
    const d = DUCK_DB[ev.type];
    if (d) put(ev.t, d * (ev.strength ?? 1), 0.025, 0.085 + 0.19 * (ev.strength ?? 1));
  }

  for (const hs of C.hitstops || []) {
    const depth = hs.impact === 'nuclear' ? 16 : 11;
    put(hs.t, depth, hs.dur, 0.075);
  }

  const musicGain = new Float32Array(n);
  const sfxWetGate = new Float32Array(n).fill(1);
  for (let i = 0; i < n; i++) musicGain[i] = D.db(-red[i]);

  // COMPLETE BREATHLESS SILENCE / VACUUM GATE during silence_drop (51.35–51.80s)!
  const sil = C.events.find((e) => e.type === 'silence_drop');
  if (sil) {
    const t0 = sil.t;
    const t1 = sil.t + (sil.dur || 0.45);
    const fadeOut = 0.018; // 18ms smooth click-free vacuum shutoff
    const fadeIn = 0.003;  // instant snap back on nuclear impact at 51.80s!
    const i0 = Math.max(0, Math.round(t0 * SR));
    const i1 = Math.min(n, Math.round(t1 * SR));
    for (let i = i0; i < i1; i++) {
      const t = i / SR;
      let mg = 0;
      if (t < t0 + fadeOut) mg = 1 - D.smooth((t - t0) / fadeOut);
      else if (t > t1 - fadeIn) mg = D.smooth((t - (t1 - fadeIn)) / fadeIn);
      musicGain[i] *= mg;

      // Also suck out lingering pre-51.35s SFX reverb tail (riser/beam_charge)
      // so the final ~190ms before 51.80s is PURE CINEMA VACUUM!
      const sfxOut = 0.14;
      let sg = 0;
      if (t < t0 + sfxOut) sg = 1 - D.smooth((t - t0) / sfxOut);
      else if (t > t1 - fadeIn) sg = D.smooth((t - (t1 - fadeIn)) / fadeIn);
      sfxWetGate[i] = sg;
    }
  }

  return { musicGain, sfxWetGate };
}

function main() {
  const T0 = Date.now();
  const args = process.argv.slice(2);
  const si = args.indexOf('--stems');
  const stems = si >= 0 && !!args.splice(si, 1);
  const bi = args.indexOf('--bits');
  const bits = bi >= 0 ? parseInt(args.splice(bi, 2)[1], 10) : 24;
  const outPath = path.resolve(args[0] || path.join(__dirname, '..', '..', 'out_stickman', 'audio.wav'));
  const N = Math.round(C.DURATION * SR);
  const lap = (msg) => console.log(`  [${((Date.now() - T0) / 1000).toFixed(1)}s] ${msg}`);

  console.log(`Rendering stickman_v2: ${C.DURATION.toFixed(1)}s @ ${SR} Hz, ${C.events.length} cues, ${C.BPM} BPM -> ${outPath}`);
  const mix = new Mixer(N);

  renderMusic(mix, C);
  lap('music rendered (5 Acts @ 140 BPM)');

  const missing = renderSfx(mix, C);
  lap(`sfx rendered (${C.events.length} cues, ${missing.length} missing cues)`);
  if (missing.length > 0) {
    console.error('  MISSING CUE TYPES:', [...new Set(missing)].join(', '));
  }

  // Dual calibrated FDN reverbs: tight punchy action room for music + crisp arena hall for SFX
  const mb = mix.buses.music, sb = mix.buses.sfx;
  const mW = D.reverb(mb.sL, mb.sR, { t60: 2.2, size: 1.05, damp: 0.42, predelay: 0.022, lowcut: 210, highcut: 6800 });
  const sW = D.reverb(sb.sL, sb.sR, { t60: 1.95, size: 0.95, damp: 0.34, predelay: 0.014, lowcut: 190, highcut: 9500 });
  lap('FDN reverbs rendered');

  // EQ pocket carving:
  //   - Music bus: tighten sub below 90 Hz (-3.5 dB) & carve presence pocket @ 3.4 kHz (-3.0 dB)
  //     so razor-sharp metal clangs, bone crunches & electric zaps slice right above the drums!
  //   - SFX bus: tighten sub rumble below 75 Hz (-1.5 dB) so nuclear & crater drops stay punchy,
  //     plus gentle +1.2 dB crisp transient clarity @ 3.8 kHz on dry SFX.
  for (const x of [mb.L, mb.R, mW.L, mW.R]) {
    D.filt(x, 'lowshelf', 90, 0.7, -3.5);
    D.filt(x, 'peak', 3400, 0.85, -3.0);
  }
  for (const x of [sb.L, sb.R]) {
    D.filt(x, 'lowshelf', 75, 0.7, -1.5);
    D.filt(x, 'peak', 3800, 0.9, 1.2);
  }
  for (const x of [sW.L, sW.R]) {
    D.filt(x, 'lowshelf', 110, 0.7, -3.0);
  }

  const { musicGain, sfxWetGate } = buildMusicEnvelopes(N);
  const musL = new Float32Array(N), musR = new Float32Array(N);
  const fxL = new Float32Array(N), fxR = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const mg = musicGain[i] * MUSIC_FADER;
    const sg = sfxWetGate[i];
    musL[i] = (mb.L[i] + mW.L[i]) * mg;
    musR[i] = (mb.R[i] + mW.R[i]) * mg;
    fxL[i] = (sb.L[i] + sW.L[i] * sg) * SFX_FADER;
    fxR[i] = (sb.R[i] + sW.R[i] * sg) * SFX_FADER;
  }

  const L = new Float32Array(N), R = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    L[i] = musL[i] + fxL[i];
    R[i] = musR[i] + fxR[i];
  }

  // Master conditioning: 4th-order HPF @ 26 Hz (zero DC/subsonic mud) + crisp anime air shelf
  for (const x of [L, R]) {
    D.filt(x, 'highpass', 26, 0.54);
    D.filt(x, 'highpass', 26, 1.31);
    D.filt(x, 'highshelf', 10000, 0.7, 1.2);
  }

  // Click-free 5ms fade-in + raised-cosine fade-out from `fade_out` cue (59.30s -> 60.0s)
  const fo = C.events.find((e) => e.type === 'fade_out');
  const foT = fo ? fo.t : C.DURATION - 0.7;
  const fadeEnv = (i) => {
    const t = i / SR;
    let g = Math.min(1, t / 0.005);
    if (t > foT) g *= 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, (t - foT) / (C.DURATION - foT)));
    return g;
  };
  for (let i = 0; i < N; i++) {
    const g = fadeEnv(i);
    L[i] *= g; R[i] *= g;
  }

  // Loudness normalization to -14.0 LUFS + look-ahead limiter enforcing <= -1.2 dBTP
  let ceil = D.db(TP_CEIL_DB - 0.45);
  let gain = D.db(TARGET_LUFS - D.lufs(L, R));
  let out, meas, tp;
  for (let pass = 0; pass < 10; pass++) {
    const gL = new Float32Array(N), gR = new Float32Array(N);
    for (let i = 0; i < N; i++) { gL[i] = L[i] * gain; gR[i] = R[i] * gain; }
    out = D.limit(gL, gR, ceil, 0.0025, 0.085);
    meas = D.lufs(out.L, out.R);
    tp = D.toDb(D.truePeak(out.L, out.R));
    if (tp > TP_CEIL_DB) { ceil *= D.db(TP_CEIL_DB - tp - 0.06); continue; }
    if (Math.abs(meas - TARGET_LUFS) < 0.04) break;
    gain *= D.db(TARGET_LUFS - meas);
  }

  // Verify breathless silence vacuum window (51.62 – 51.78s) and finite sample sanity
  let badSamples = 0;
  for (let i = 0; i < N; i++) {
    if (!Number.isFinite(out.L[i]) || !Number.isFinite(out.R[i])) badSamples++;
  }
  const va = Math.round(51.62 * SR), vb = Math.round(51.78 * SR);
  const vacRms = D.toDb(Math.sqrt((D.rms(out.L, va, vb) ** 2 + D.rms(out.R, va, vb) ** 2) / 2));

  lap(`mastered: ${meas.toFixed(2)} LUFS, true-peak ${tp.toFixed(2)} dBTP, max limiter GR ${out.maxGR.toFixed(1)} dB, vacuum(51.62-51.78s) ${vacRms.toFixed(1)} dBFS, missing cues: ${missing.length}, bad samples: ${badSamples}`);

  // Per-shot balance report (post master gain, pre limiter)
  console.log('  shot            music RMS   sfx RMS    mix RMS (dBFS)');
  for (const s of C.shots) {
    const a = Math.round(s.t0 * SR), b = Math.min(N, Math.round(s.t1 * SR));
    const rDb = (x, y) => D.toDb(Math.sqrt((D.rms(x, a, b) ** 2 + D.rms(y, a, b) ** 2) / 2) * gain);
    const mDb = D.toDb(Math.sqrt((D.rms(out.L, a, b) ** 2 + D.rms(out.R, a, b) ** 2) / 2));
    console.log(`  ${s.id.padEnd(15)} ${rDb(musL, musR).toFixed(1).padStart(8)} ${rDb(fxL, fxR).toFixed(1).padStart(9)} ${mDb.toFixed(1).padStart(10)}`);
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  D.writeWav(outPath, out.L, out.R, bits);
  if (stems) {
    const sc = (x) => { const y = new Float32Array(N); for (let i = 0; i < N; i++) y[i] = x[i] * gain * fadeEnv(i); return y; };
    D.writeWav(outPath.replace(/\.wav$/, '_music.wav'), sc(musL), sc(musR), 24);
    D.writeWav(outPath.replace(/\.wav$/, '_sfx.wav'), sc(fxL), sc(fxR), 24);
  }
  lap(`wrote ${outPath} (${bits}-bit stereo, ${(N / SR).toFixed(3)} s)`);
  if (missing.length > 0 || badSamples > 0) process.exit(1);
}

main();
