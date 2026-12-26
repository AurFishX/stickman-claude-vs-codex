'use strict';
// ============================================================================
//  stickman_v2/audio/music.js — 60.0s · 140 BPM Hybrid Electronic-Taiko-
//  Shamisen-Action Soundtrack for 「Claude Code VS Codex」.
//  Combat Gods × Alan Becker × Jujutsu Kaisen intensity!
//
//  100% deterministic, sample-free procedural DSP reusing ../../src/audio/dsp
//  and ../../src/audio/instruments.
//
//  Acts:
//    Act I   (0–8s)   : Tense wind & sub drone → tight shamisen ostinato →
//                       4.5s drum fill → explosive 140 BPM drop at 5.0s!
//    Act II  (8–20s)  : Relentless 140 BPM martial percussion + syncopated
//                       combat bass + shamisen/synth stabs + 17.1–17.6s
//                       tension drop before spatial blast!
//    Act III (20–33s) : Blistering double-time hi-hats + fiery arpeggiated
//                       shamisen & soaring lead melody driving shadow clones!
//    Act IV  (33–46s) : Heavy dark half-time cinematic Reese bass + ominous
//                       low brass & dark choir chords for spatial domain!
//    Act V   (46–60s) : Epic crescendo (46–51.35s) → COMPLETE VACUUM SILENCE
//                       (51.35–51.80s) → NUCLEAR SUB-BASS + ORCHESTRAL-TAIKO
//                       CLIMAX → haunting solo guqin/shamisen recall motif
//                       (54.5–57.8s) → huge final taiko + sub + gong smash!
// ============================================================================

const D = require('../../src/audio/dsp');
const I = require('../../src/audio/instruments');
const { SR, TAU, secs, mtof, clamp, lerp, smooth, Rng } = D;

const LN2_12 = Math.LN2 / 12;

// D minor pentatonic / Japanese combat scale (D, F, G, A, C)
const PENTA = [0, 3, 5, 7, 10];
const deg = (d, base = 62) => base + 12 * Math.floor(d / 5) + PENTA[((d % 5) + 5) % 5];

// ============================================================================
//  CUSTOM HYBRID ACTION INSTRUMENTS (Combat Gods / JJK punch)
// ============================================================================

/** Punchy EDM/breakbeat-hybrid kick: razor transient click + tight 48Hz chest slam. */
function punchKick(rng, o = {}) {
  const f0 = o.f0 ?? 47, vel = o.vel ?? 1, dur = o.dur ?? 0.24, drive = o.drive ?? 1.85;
  const n = secs(dur), out = new Float32Array(n);
  const ckF = new D.Biquad('bandpass', 2700, 0.9);
  const lp = new D.Biquad('lowpass', 3800, 0.7);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    // Rapid pitch drop: 240 Hz -> f0 in ~18ms
    const f = f0 + 185 * Math.exp(-t / 0.011) + 32 * Math.exp(-t / 0.045);
    ph += f / SR;
    const bodyEnv = Math.min(1, t / 0.0012) * Math.exp(-t / (dur * 0.36));
    const sub = Math.sin(TAU * ph) * bodyEnv;
    const click = ckF.process(rng.bi()) * Math.exp(-t / 0.0022) * 0.85;
    const thump = Math.sin(TAU * 135 * t) * Math.exp(-t / 0.012) * 0.4;
    out[i] = Math.tanh(drive * (sub + thump)) + lp.process(click) * 0.7;
  }
  D.filt(out, 'highpass', 32, 0.7);
  D.edgeFade(out, 0.012);
  return D.peakNorm(out, vel);
}

/** Crisp snapped anime breakbeat snare: tight shell punch + bright wide wires. */
function crackSnare(rng, o = {}) {
  const vel = o.vel ?? 1, tone = o.tone ?? 205, decay = o.decay ?? 0.145, snap = o.snap ?? 1.0;
  const n = secs(decay * 4.5 + 0.05), L = new Float32Array(n), R = new Float32Array(n);
  const hpL = new D.Biquad('highpass', 1500, 0.7), hpR = new D.Biquad('highpass', 1500, 0.7);
  const bpL = new D.Biquad('bandpass', 4200, 0.65), bpR = new D.Biquad('bandpass', 4400, 0.65);
  const rimF = new D.Biquad('bandpass', 1850, 2.2);
  let p1 = 0, p2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const pitch = tone * (1 + 0.65 * Math.exp(-t / 0.006));
    p1 += pitch / SR; p2 += (tone * 1.62) / SR;
    const body = (Math.sin(TAU * p1) + 0.42 * Math.sin(TAU * p2)) * Math.exp(-t / 0.042);
    const rim = rimF.process(rng.bi()) * Math.exp(-t / 0.0038) * 1.6 * snap;
    const wEnv = Math.exp(-t / decay) * (1 - 0.35 * Math.exp(-t / 0.004));
    const wL = hpL.process(bpL.process(rng.bi())) * 2.1 * wEnv;
    const wR = hpR.process(bpR.process(rng.bi())) * 2.1 * wEnv;
    const atk = Math.min(1, i / 10);
    L[i] = Math.tanh(1.5 * (0.72 * body + 0.5 * rim + wL)) * atk;
    R[i] = Math.tanh(1.5 * (0.72 * body + 0.5 * rim + wR)) * atk;
  }
  D.edgeFade(L, 0.01); D.edgeFade(R, 0.01);
  D.peakNorm2(L, R, vel);
  return { L, R };
}

/** Crisp 808/909-inspired metallic hi-hat (tight double-time closed or sizzle open). */
function hihat(rng, o = {}) {
  const vel = o.vel ?? 0.7, open = !!o.open;
  const dur = o.dur ?? (open ? 0.28 : 0.048);
  const tau = open ? dur * 0.36 : dur * 0.25;
  const n = secs(dur), out = new Float32Array(n);
  const ratios = [1, 1.342, 1.2312, 1.6532, 1.9523, 2.1523];
  const base = 315;
  const ph = ratios.map(() => rng.next());
  const hp = new D.Biquad('highpass', 6800, 0.75);
  const bp = new D.Biquad('bandpass', 9800, 0.9);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let m = 0;
    for (let k = 0; k < ratios.length; k++) {
      ph[k] += (base * ratios[k]) / SR;
      if (ph[k] >= 1) ph[k] -= 1;
      m += ph[k] < 0.5 ? 1 : -1;
    }
    const sig = hp.process(m * 0.22 + rng.bi() * 0.85) + 0.45 * bp.process(rng.bi());
    const env = Math.min(1, i / 8) * Math.exp(-t / tau);
    out[i] = sig * env;
  }
  D.edgeFade(out, 0.005);
  return D.peakNorm(out, vel);
}

/**
 * Tsugaru-Shamisen: sharp skin-stretched soundboard, crisp wooden bachi slap,
 * and signature 'sawari' neck buzz on accented strikes. Cuts cleanly through
 * 140 BPM breakbeats!
 */
function shamisen(rng, o = {}) {
  const f0 = o.freq, vel = o.vel ?? 0.85, dur = o.dur ?? 0.65;
  const t60 = o.t60 ?? 0.85, bachi = o.bachi ?? 0.85, sawari = o.sawari ?? 0.35;
  const n = secs(dur);
  const P = Math.max(2, Math.round(SR / f0));
  const b = clamp(0.08 + 0.08 * (1 - vel), 0.05, 0.22);
  const g = Math.pow(0.001, 1 / (f0 * t60));
  const hits = o.hits || [{ t: 0, vel }];

  const exc = new Float32Array(n);
  let maxV = 0;
  for (const h of hits) {
    maxV = Math.max(maxV, h.vel);
    const s0 = Math.round(h.t * SR);
    const tmp = new Float32Array(P);
    let lp = 0;
    const a = clamp(0.45 - 0.35 * h.vel, 0.04, 0.55);
    for (let i = 0; i < P; i++) { lp += (1 - a) * (rng.bi() - lp); tmp[i] = lp; }
    const pk = Math.max(1, Math.round(0.11 * P)); // sharp bridge-side pluck
    for (let i = 0; i < P; i++) {
      const k = s0 + i;
      if (k >= n) break;
      exc[k] += h.vel * (tmp[i] - (i >= pk ? tmp[i - pk] : 0));
    }
  }

  let size = 1;
  while (size < Math.ceil((SR / f0) * 2.2) + 8) size <<= 1;
  const buf = new Float32Array(size), mask = size - 1;
  const out = new Float32Array(n);
  const baseD = SR / f0, bend = o.bend;
  const muteAt = o.mute != null ? Math.round(o.mute * SR) : n;
  const gm = Math.pow(0.001, 1 / (f0 * 0.035));
  let w = 0, prev = 0;
  for (let i = 0; i < n; i++) {
    let Dl = bend ? baseD * Math.exp(-bend(i / SR) * LN2_12) : baseD;
    Dl = clamp(Dl - b, 2, size - 4);
    const x = D.cubicRead(buf, mask, w - Dl);
    const y = (i < muteAt ? g : gm) * ((1 - b) * x + b * prev);
    prev = x;
    const v = y + exc[i];
    buf[w & mask] = v;
    w++;
    out[i] = v;
  }

  // Stretched-skin body resonances + post-loop sawari buzz (100% unconditionally stable!)
  const res = [
    [320, 3.2, 0.55], [760, 3.0, 0.48], [1680, 2.8, 0.42], [3350, 2.2, 0.25],
  ].map(([f, q, gn]) => ({ bq: new D.Biquad('bandpass', f, q), gn }));
  const hp = new D.Biquad('highpass', Math.min(90, f0 * 0.55), 0.7);
  const slapBp = new D.Biquad('bandpass', 1450, 1.1);
  const skinLo = new D.Biquad('bandpass', 240, 2.0);
  const peakRaw = D.peakOf(out) + 1e-9;
  for (let i = 0; i < n; i++) {
    const xn = out[i] / peakRaw;
    // Asymmetric sawari neck-rattle buzz outside the feedback loop (even+odd bite, zero blowup)
    const buzz = sawari > 0 ? sawari * 0.24 * (Math.tanh(2.8 * xn + 0.15) - Math.tanh(0.15)) : 0;
    const x = xn + buzz;
    let s = x * 0.72;
    for (const r of res) s += r.gn * r.bq.process(x);
    out[i] = hp.process(s);
  }
  // Add crisp bachi wooden strike on each hit
  for (const h of hits) {
    const s0 = Math.round(h.t * SR);
    const len = Math.min(n - s0, secs(0.025));
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      const wNoise = rng.bi();
      const sl = (slapBp.process(wNoise) * Math.exp(-t / 0.0028) * 0.55 +
                  skinLo.process(wNoise) * Math.exp(-t / 0.0085) * 0.65) * bachi * h.vel;
      out[s0 + i] += sl;
    }
  }
  D.edgeFade(out, 0.018);
  return D.peakNorm(out, maxV);
}

/**
 * Gritty hybrid combat bass: dual detuned PolyBLEP saws + tight sub sine +
 * snappy resonant SVF filter envelope + soft saturation.
 * Mono sub below 130 Hz, stereo midrange grit!
 */
function combatBass(rng, o = {}) {
  const f0 = mtof(o.note), dur = o.dur ?? 0.35, vel = o.vel ?? 0.9;
  const cut0 = o.cut0 ?? 1600, cut1 = o.cut1 ?? 280, grit = o.grit ?? 2.2;
  const att = o.att ?? 0.004, rel = o.rel ?? 0.04, detune = o.detune ?? 11;
  const glide = o.glide;
  const n = secs(dur + rel), L = new Float32Array(n), R = new Float32Array(n);
  const fL = f0 * Math.pow(2, -detune / 1200), fR = f0 * Math.pow(2, detune / 1200);
  let pL = rng.next(), pR = rng.next(), pSub = 0;
  const svfL = new D.SVF(), svfR = new D.SVF();
  const q = o.q ?? 1.6;
  for (let i = 0; i < n; i++) {
    const t = i / SR, u = clamp(t / dur, 0, 1);
    const gm = glide ? Math.exp(glide(t) * LN2_12) : 1;
    const dtL = (fL * gm) / SR, dtR = (fR * gm) / SR, dtS = (f0 * gm) / SR;
    pL += dtL; if (pL >= 1) pL -= 1;
    pR += dtR; if (pR >= 1) pR -= 1;
    pSub += dtS; if (pSub >= 1) pSub -= 1;
    const sL = (2 * pL - 1 - D.blep(pL, dtL)) + 0.45 * (pL < 0.5 ? 1 : -1);
    const sR = (2 * pR - 1 - D.blep(pR, dtR)) + 0.45 * (pR < 0.5 ? 1 : -1);
    if ((i & 7) === 0) {
      const fc = cut1 + (cut0 - cut1) * Math.exp(-t / (o.fDecay ?? 0.085));
      svfL.set(fc, q); svfR.set(fc * 1.03, q);
    }
    const env = smooth(t / att) * (1 - smooth((t - dur) / rel));
    const sub = Math.sin(TAU * pSub) * (o.sub ?? 0.85);
    L[i] = (Math.tanh(grit * svfL.process(sL) * 0.5) + sub) * env;
    R[i] = (Math.tanh(grit * svfR.process(sR) * 0.5) + sub) * env;
  }
  for (const x of [L, R]) D.filt(x, 'highpass', 30, 0.7);
  D.edgeFade(L, 0.006); D.edgeFade(R, 0.006);
  D.peakNorm2(L, R, vel);
  return { L, R };
}

/**
 * Fiery anime action synth/erhu hybrid lead: blazing legato line with
 * portamento, biting formant edge, and vibrato.
 */
function actionLead(rng, o = {}) {
  const notes = o.notes;
  const end = Math.max(...notes.map((x) => x.t + x.dur)) + 0.25;
  const n = secs(end), pitch = new Float32Array(n).fill(-1), amp = new Float32Array(n);
  for (let k = 0; k < notes.length; k++) {
    const nt = notes[k], prev = notes[k - 1], next = notes[k + 1];
    const legIn = prev && Math.abs(prev.t + prev.dur - nt.t) < 0.025;
    const legOut = next && Math.abs(nt.t + nt.dur - next.t) < 0.025;
    const s0 = Math.round(nt.t * SR), s1 = Math.round((nt.t + nt.dur) * SR);
    const sEnd = Math.min(n, s1 + (legOut ? 0 : secs(0.08)));
    for (let i = s0; i < sEnd; i++) {
      const tt = i / SR - nt.t;
      let m = nt.m;
      if (nt.grace != null && tt < 0.04) m = nt.grace;
      if (nt.dur >= 0.28) m += 0.22 * Math.sin(TAU * 6.2 * tt) * smooth((tt - 0.1) / 0.18);
      pitch[i] = m;
      let a = legIn ? lerp(0.78, 1, smooth(tt / 0.015)) : smooth(tt / 0.014);
      if (!legOut) a *= 1 - smooth((tt - nt.dur) / 0.08);
      amp[i] = Math.max(amp[i], a * (nt.vel ?? 1));
    }
  }
  let last = notes[0].m;
  for (let i = 0; i < n; i++) { if (pitch[i] < 0) pitch[i] = last; else last = pitch[i]; }

  const L = new Float32Array(n), R = new Float32Array(n);
  const kg = 1 - Math.exp(-1 / (0.010 * SR));
  let sm = pitch[0];
  let p1 = 0, p2 = 0.23, p3 = 0.61;
  const fL = new D.SVF(), fR = new D.SVF();
  const pkL = new D.Biquad('peak', 2350, 1.8, 4.5), pkR = new D.Biquad('peak', 2450, 1.8, 4.5);
  for (let i = 0; i < n; i++) {
    sm += (pitch[i] - sm) * kg;
    const f = mtof(sm);
    const dt1 = f / SR, dt2 = (f * 1.0045) / SR, dt3 = (f * 0.9955) / SR;
    p1 += dt1; if (p1 >= 1) p1 -= 1;
    p2 += dt2; if (p2 >= 1) p2 -= 1;
    p3 += dt3; if (p3 >= 1) p3 -= 1;
    const s1 = 2 * p1 - 1 - D.blep(p1, dt1);
    const s2 = 2 * p2 - 1 - D.blep(p2, dt2);
    const s3 = 2 * p3 - 1 - D.blep(p3, dt3);
    const a = amp[i];
    if ((i & 15) === 0) {
      const cut = 1800 + 3600 * a;
      fL.set(cut, 1.1); fR.set(cut * 1.04, 1.1);
    }
    L[i] = Math.tanh(1.4 * pkL.process(fL.process(0.6 * s1 + 0.5 * s2))) * a;
    R[i] = Math.tanh(1.4 * pkR.process(fR.process(0.6 * s1 + 0.5 * s3))) * a;
  }
  for (const x of [L, R]) D.filt(x, 'highpass', 220, 0.7);
  D.edgeFade(L, 0.015); D.edgeFade(R, 0.015);
  D.peakNorm2(L, R, o.vel ?? 1);
  return { L, R };
}

/**
 * Epic cinematic low brass / horn section: powerful PolyBLEP saw choir with
 * brassy attack flare (low-pass opens sharply on attack) + rich low-mid growl.
 */
function epicBrass(rng, o = {}) {
  const notes = o.notes, dur = o.dur, att = o.att ?? 0.08, rel = o.rel ?? 0.25, vel = o.vel ?? 1;
  const cut0 = o.cut0 ?? 380, cutPk = o.cutPk ?? 2400, cutSus = o.cutSus ?? 1250;
  const voices = o.voices ?? 4, detune = o.detune ?? 10;
  const n = secs(dur + rel), L = new Float32Array(n), R = new Float32Array(n);
  for (let ni = 0; ni < notes.length; ni++) {
    const f0 = mtof(notes[ni]);
    for (let v = 0; v < voices; v++) {
      const dc = voices > 1 ? ((v / (voices - 1)) * 2 - 1) * detune : 0;
      const f = f0 * Math.pow(2, (dc + rng.range(-1.5, 1.5)) / 1200);
      let ph = rng.next();
      const pan = clamp(((ni + v) % 2 ? 1 : -1) * rng.range(0.2, 0.75), -1, 1);
      const gl = Math.cos(((pan + 1) * Math.PI) / 4), gr = Math.sin(((pan + 1) * Math.PI) / 4);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        // Slight heroic brass pitch scoop on initial lip buzz
        const scoop = -0.35 * Math.exp(-t / 0.03);
        const dt = (f * Math.exp(scoop * LN2_12)) / SR;
        ph += dt; if (ph >= 1) ph -= 1;
        const s = 2 * ph - 1 - D.blep(ph, dt);
        L[i] += s * gl; R[i] += s * gr;
      }
    }
  }
  const fL = new D.SVF(), fR = new D.SVF();
  const hpf = o.hpf ?? 55;
  const hpL = new D.Biquad('highpass', hpf, 0.7), hpR = new D.Biquad('highpass', hpf, 0.7);
  const bL = new D.Biquad('peak', 850, 1.2, 3.0), bR = new D.Biquad('peak', 850, 1.2, 3.0);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if ((i & 15) === 0) {
      const flare = smooth(t / Math.max(0.03, att * 1.4));
      const fc = t < att * 2
        ? lerp(cut0, cutPk, flare)
        : lerp(cutPk, cutSus, smooth((t - att * 2) / Math.max(0.15, dur * 0.4)));
      fL.set(fc, 1.15); fR.set(fc * 1.03, 1.15);
    }
    const env = o.envFn ? o.envFn(t) : smooth(t / att) * (1 - smooth((t - dur) / rel));
    L[i] = Math.tanh(1.35 * bL.process(hpL.process(fL.process(L[i])) * 0.25)) * env;
    R[i] = Math.tanh(1.35 * bR.process(hpR.process(fR.process(R[i])) * 0.25)) * env;
  }
  D.edgeFade(L, 0.01); D.edgeFade(R, 0.01);
  D.peakNorm2(L, R, vel);
  return { L, R };
}

/** Ominous heavy Reese bass pad (Act IV spatial domain). */
function reeseBass(rng, o = {}) {
  const f0 = mtof(o.note), dur = o.dur, att = o.att ?? 0.12, rel = o.rel ?? 0.25, vel = o.vel ?? 1;
  const cut0 = o.cut0 ?? 380, cut1 = o.cut1 ?? 650;
  const n = secs(dur + rel), L = new Float32Array(n), R = new Float32Array(n);
  const dets = [-16, -5, 6, 17];
  const phs = dets.map(() => rng.next());
  const dts = dets.map((c) => (f0 * Math.pow(2, c / 1200)) / SR);
  let pSub = 0;
  const dtS = f0 / SR;
  const svfL = new D.SVF(), svfR = new D.SVF();
  for (let i = 0; i < n; i++) {
    const t = i / SR, u = clamp(t / dur, 0, 1);
    let sL = 0, sR = 0;
    for (let k = 0; k < 4; k++) {
      phs[k] += dts[k]; if (phs[k] >= 1) phs[k] -= 1;
      const s = 2 * phs[k] - 1 - D.blep(phs[k], dts[k]);
      if (k % 2 === 0) sL += s; else sR += s;
    }
    pSub += dtS; if (pSub >= 1) pSub -= 1;
    const sub = Math.sin(TAU * pSub) * 0.9;
    if ((i & 15) === 0) {
      const wobble = 1 + 0.22 * Math.sin(TAU * 1.15 * t);
      const fc = lerp(cut0, cut1, u) * wobble;
      svfL.set(fc, 1.35); svfR.set(fc * 1.05, 1.35);
    }
    const env = smooth(t / att) * (1 - smooth((t - dur) / rel));
    L[i] = (Math.tanh(1.9 * svfL.process(sL * 0.45)) + sub) * env;
    R[i] = (Math.tanh(1.9 * svfR.process(sR * 0.45)) + sub) * env;
  }
  for (const x of [L, R]) D.filt(x, 'highpass', 28, 0.7);
  D.edgeFade(L, 0.01); D.edgeFade(R, 0.01);
  D.peakNorm2(L, R, vel);
  return { L, R };
}

/** Rapid shamisen/pipa tremolo hit timestamps. */
const tremHits = (rng, dur, v0, v1, r0 = 15, r1 = 21) => {
  const h = []; let t = 0;
  while (t < dur) {
    const u = t / dur;
    h.push({ t, vel: lerp(v0, v1, u) * rng.range(0.82, 1.0) });
    t += (1 / lerp(r0, r1, u)) * rng.range(0.93, 1.07);
  }
  return h;
};

// Guqin expression helpers
const yin = (start, depth) => (t) =>
  t < start ? 0 : depth * Math.sin(TAU * 5.0 * (t - start)) * smooth((t - start) / 0.28) * Math.exp(-(t - start) / 2.2);
const slide = (t0, len, semis) => (t) => semis * smooth((t - t0) / len);

// ============================================================================
//  TIMELINE DERIVATION (100% synced to stickman_v2/cues.js @ 140 BPM)
// ============================================================================
function timeline(C) {
  const beat = 60 / C.BPM; // 0.4285714s
  const s16 = beat / 4;    // 0.1071429s
  const s32 = beat / 8;    // 0.0535714s
  const bar = beat * 4;    // 1.7142857s
  const hitstops = C.hitstops || [];
  const slowmos = C.slowmos || [];
  const ev = (type) => C.events.find((e) => e.type === type);

  const sil = ev('silence_drop') || { t: 51.35, dur: 0.45 };
  const nuc = ev('impact_nuclear') || { t: 51.80 };
  const tSlash = ev('title_slash') || { t: 57.85 };
  const tBoom = ev('title_boom') || { t: 58.05 };

  return {
    beat, s16, s32, bar, end: C.DURATION,
    hitstops, slowmos,
    inHitstop: (t) => hitstops.some((h) => t > h.t + 0.005 && t < h.t + h.dur - 0.005),
    inSlowmo: (t) => slowmos.some((s) => t >= s.t0 && t < s.t1),
    sil0: sil.t,
    sil1: nuc.t,
    nucT: nuc.t,
    tSlash: tSlash.t,
    tBoom: tBoom.t,
    step: (t, anchor = 5.0) => ((Math.round((t - anchor) / s16) % 16) + 16) % 16,
  };
}

// ============================================================================
//  ACT I (0.00 – 8.00s): Cold Tension → Shamisen Build → 4.5s Fill → 5.0s DROP!
// ============================================================================
function act1(T, M, r) {
  // 0.00–3.00s: Tense dark sub drone + icy high string harmonics + sparse heartbeat taiko
  M(0.0, I.drone(r, { notes: [38, 45, 50], dur: 4.5, att: 1.4, rel: 0.5, cutoff: 320, hpf: 45, sub: 0.45 }), 0.18, 0, 0.35);
  M(0.3, I.strings(r, { notes: [62, 69, 74], dur: 2.8, att: 1.2, rel: 0.4, cutoff: 1400, cutoffEnd: 2200, vib: 0.06, hpf: 240 }), 0.075, 0, 0.55);
  // Sparse cold shamisen/qin notes establishing Eastern dojo tension
  M(0.65, I.pluck(r, { body: 'qin', freq: mtof(50), dur: 2.4, t60: 3.0, vel: 0.85, bend: yin(0.4, 0.14) }), 0.24, -0.18, 0.45);
  M(1.90, I.pluck(r, { body: 'qin', freq: mtof(57), dur: 1.8, t60: 2.2, vel: 0.65, bend: slide(0.12, 0.25, 1) }), 0.20, 0.22, 0.45);
  M(2.45, I.harmonic(r, { freq: mtof(81), t60: 1.8 }), 0.10, -0.25, 0.6);
  // Deep ominous heartbeat taiko
  M(0.05, I.taiko(r, { f0: 46, vel: 0.72, decay: 0.55, slap: 0.25 }), 0.34, 0, 0.38);
  M(1.55, I.taiko(r, { f0: 44, vel: 0.78, decay: 0.55, slap: 0.30 }), 0.36, 0, 0.38);

  // 3.00–4.50s (S02_eyes): Tight rhythmic Shamisen ostinato + taut pulse bass building!
  const ost = [0, 0, 3, 2, 0, 0, 5, 3, 0, 0, 3, 4, 5, 3]; // 14 steps of 16ths (3.00 -> 4.50s)
  for (let k = 0; k < ost.length; k++) {
    const t = 3.00 + k * T.s16;
    if (t >= 4.48) break;
    const u = k / ost.length;
    const accent = (k === 0 || k === 8) ? 1.0 : (k % 2 === 0 ? 0.78 : 0.56);
    M(t, shamisen(r, { freq: mtof(deg(ost[k], 50)), dur: 0.32, t60: 0.45, vel: accent * lerp(0.7, 1.0, u), bachi: 0.95 }), 0.22, k % 2 ? 0.22 : -0.22, 0.2);
    // Tight shime-daiko tick accelerating tension
    M(t, I.taiko(r, { f0: 360, vel: lerp(0.35, 0.9, u) * accent, decay: 0.04, slap: 1 }), 0.10, 0.3, 0.14);
    // Pulsing 8th-note sub-grit bass
    if (k % 2 === 0) {
      M(t, combatBass(r, { note: k < 8 ? 38 : 37, dur: T.s16 * 1.7, vel: lerp(0.55, 0.92, u), cut0: lerp(450, 1400, u), cut1: 220 }), 0.26, 0, 0.1);
    }
  }
  // Cut accents at 3.00 and 3.85
  M(3.00, I.taiko(r, { f0: 54, vel: 0.9, decay: 0.35, slap: 0.7 }), 0.42, -0.15, 0.28);
  M(3.85, I.taiko(r, { f0: 52, vel: 0.95, decay: 0.35, slap: 0.75 }), 0.44, 0.15, 0.28);
  // Rising tense string tremolo 3.00–4.92s
  M(3.00, I.strings(r, { notes: [50, 57, 62], dur: 1.92, att: 1.6, rel: 0.05, trem: 12, tremEnd: 19, tremDepth: 0.65, cutoff: 800, cutoffEnd: 4200, hpf: 140 }), 0.18, 0, 0.25);

  // 4.50–4.96s: Blistering pre-drop drum fill + rapid shamisen tremolo!
  M(4.50, shamisen(r, { freq: mtof(62), dur: 0.47, t60: 0.6, hits: tremHits(r, 0.44, 0.55, 1.0, 18, 26), mute: 0.45 }), 0.26, 0, 0.2);
  const fillSteps = [0, 0.09, 0.17, 0.24, 0.30, 0.355, 0.40, 0.44];
  fillSteps.forEach((dt, idx) => {
    const u = idx / (fillSteps.length - 1);
    M(4.50 + dt, crackSnare(r, { vel: lerp(0.5, 1.0, u), decay: 0.085 }), 0.36, idx % 2 ? 0.28 : -0.28, 0.18);
    M(4.50 + dt, I.taiko(r, { f0: 95 + 35 * u, vel: lerp(0.55, 1.0, u), decay: 0.14, slap: 0.9 }), 0.32, idx % 2 ? -0.22 : 0.22, 0.2);
  });

  // 5.00–8.00s (S03_orbit_clash): EXPLOSIVE 140 BPM HYBRID DROP!
  M(5.00, I.cymbal(r, { dur: 2.0, vel: 0.95 }), 0.16, 0, 0.35);
  M(5.00, epicBrass(r, { notes: [38, 45, 50, 57], dur: 0.72, att: 0.025, rel: 0.22, cut0: 500, cutPk: 3000, cutSus: 1400 }), 0.34, 0, 0.28);
  M(6.714, epicBrass(r, { notes: [34, 41, 46, 53], dur: 0.65, att: 0.03, rel: 0.22, cut0: 500, cutPk: 2600, cutSus: 1200 }), 0.30, 0, 0.28);

  const KICK1  = 'X..x..X...X.x...';
  const SNARE1 = '....X.......X..x';
  const SHAM1  = [0, -1, 0, 3, 5, -1, 3, 2, 0, -1, 3, 5, 6, 5, 3, 2];
  const BASS1  = [
    [0, 38, 0.32], [3, 38, 0.20], [6, 41, 0.32], [10, 43, 0.22], [12, 41, 0.20], [14, 40, 0.20],
  ];
  const BASS1B = [
    [0, 34, 0.32], [3, 34, 0.20], [6, 36, 0.32], [10, 38, 0.22], [12, 36, 0.20], [14, 33, 0.20],
  ];

  for (let k = 0; ; k++) {
    const t = 5.00 + k * T.s16;
    if (t >= 7.98) break;
    if (T.inHitstop(t)) continue;
    const st = k % 16;
    const barIdx = Math.floor(k / 16);
    const rootOff = barIdx === 0 ? 0 : -2; // D -> A/B♭ shift
    const isEndFill = t >= 7.56;

    if (isEndFill) {
      const u = clamp((t - 7.56) / 0.42, 0, 1);
      M(t, I.taiko(r, { f0: 88 + 40 * u, vel: lerp(0.65, 1, u), decay: 0.14, slap: 0.9 }), 0.40, st % 2 ? 0.25 : -0.25, 0.2);
      if (st % 2 === 0) M(t, crackSnare(r, { vel: lerp(0.6, 1, u), decay: 0.10 }), 0.34, 0, 0.18);
    } else {
      if (KICK1[st] !== '.') {
        const v = KICK1[st] === 'X' ? 1.0 : 0.72;
        M(t, punchKick(r, { vel: v, f0: 47 }), 0.62, 0, 0.05);
        M(t, I.taiko(r, { f0: 56, vel: v * 0.85, decay: 0.28, slap: 0.55 }), 0.40, r.range(-0.1, 0.1), 0.22);
      }
      if (SNARE1[st] !== '.') {
        const v = SNARE1[st] === 'X' ? 1.0 : 0.55;
        M(t, crackSnare(r, { vel: v, decay: 0.14 }), 0.50, 0, 0.22);
        if (SNARE1[st] === 'X') M(t, I.taiko(r, { f0: 122, vel: 0.85, decay: 0.16, slap: 0.9 }), 0.26, 0.18, 0.2);
      }
      M(t, hihat(r, { vel: st % 2 === 0 ? 0.85 : 0.48, open: st === 14 }), 0.15, st % 2 ? 0.22 : -0.18, 0.1);
    }

    // Slashing Tsugaru-shamisen combat riff
    if (SHAM1[st] >= 0) {
      const m = deg(SHAM1[st] + rootOff, 62);
      M(t, shamisen(r, { freq: mtof(m), dur: 0.38, t60: 0.55, vel: st === 0 || st === 6 || st === 12 ? 1.0 : 0.76 }), 0.26, st % 2 ? 0.34 : -0.34, 0.22);
    }

    // Syncopated combat bassline
    const bPat = barIdx === 0 ? BASS1 : BASS1B;
    const bh = bPat.find((x) => x[0] === st);
    if (bh) {
      M(t, combatBass(r, { note: bh[1], dur: bh[2], vel: 0.96, cut0: 2100, cut1: 290, grit: 2.35 }), 0.42, 0, 0.08);
    }
  }
}

// ============================================================================
//  ACT II (8.00 – 20.00s): 140 BPM Martial Groove + Debris Chase + Tension Drop
// ============================================================================
function act2(T, M, r) {
  const PROG = [
    { root: 0,  bass: [38, 38, 41, 43, 41, 40], chord: [50, 53, 57] }, // Dm
    { root: -2, bass: [34, 34, 38, 41, 38, 36], chord: [46, 50, 53] }, // B♭
    { root: -1, bass: [36, 36, 38, 43, 41, 38], chord: [48, 52, 55] }, // C
    { root: -3, bass: [33, 33, 36, 38, 40, 36], chord: [45, 49, 52] }, // A
  ];
  const KICK   = 'X..x..X...X.x...';
  const KICK_B = 'X..x..X.x.X...x.'; // extra bounce during debris hop!
  const SNARE  = '....X.......X...';
  const RIFF_A = [0, 3, 5, -1, 6, 5, 3, 2, 0, 3, 5, 6, 7, 6, 5, 3];
  const RIFF_B = [5, 7, 10, 7, 8, 7, 5, 3, 5, 7, 10, 12, 10, 8, 7, 5]; // high chase energy!
  const BASS_STEPS = [0, 3, 6, 10, 12, 14];

  // Downbeat crash at 8.00s and 12.50s (debris chase launch!)
  M(8.00, I.cymbal(r, { dur: 2.1, vel: 0.95 }), 0.15, 0, 0.35);
  M(12.50, I.cymbal(r, { dur: 2.0, vel: 0.90 }), 0.14, 0, 0.35);

  for (let k = 0; ; k++) {
    const t = 8.00 + k * T.s16;
    if (t >= 19.95) break;

    // 17.10 – 17.60s: BRIEF TENSION DROP before Codex's point-blank spatial blast!
    if (t >= 17.08 && t < 17.60) continue;
    // Hitstop freezes (11.20–11.33s crater slam, 17.60–17.76s spatial blast)
    if (T.inHitstop(t)) continue;

    const st = k % 16;
    const barIdx = Math.floor(k / 16);
    const ch = PROG[barIdx % 4];
    const inDebrisSlow = (t >= 11.33 && t < 12.10);
    const inDebrisChase = (t >= 12.50 && t < 16.50);
    const inAfterBlast = (t >= 17.76);

    if (inDebrisSlow) {
      // Slow-mo debris lifting: half-time thunderous taiko + dark filtered sub pulse
      if (st === 0 || st === 8) {
        M(t, I.taiko(r, { f0: 48, vel: 0.95, decay: 0.55, slap: 0.4 }), 0.48, 0, 0.35);
        M(t, combatBass(r, { note: ch.bass[0], dur: 0.55, vel: 0.85, cut0: 520, cut1: 180, grit: 1.8 }), 0.34, 0, 0.14);
      }
      continue;
    }

    if (inAfterBlast) {
      // 17.76 – 20.00s: Heavy recovery & coiled tension into Act III starburst
      if (st === 0 || st === 6 || st === 12) {
        M(t, I.taiko(r, { f0: 52, vel: 0.85, decay: 0.36, slap: 0.55 }), 0.40, 0, 0.28);
        M(t, combatBass(r, { note: 38, dur: 0.34, vel: 0.80, cut0: 900, cut1: 220 }), 0.30, 0, 0.1);
      }
      if (t >= 19.15) {
        // Coiled shamisen low ostinato leading cleanly to 20.00s
        M(t, shamisen(r, { freq: mtof(deg(st % 4, 50)), dur: 0.28, vel: lerp(0.55, 0.95, (t - 19.15) / 0.85) }), 0.20, st % 2 ? 0.25 : -0.25, 0.2);
      }
      continue;
    }

    // Main driving 140 BPM martial groove (8.00–11.20, 12.10–17.08)
    const isPreChaseFill = (t >= 12.10 && t < 12.50);
    if (isPreChaseFill) {
      const u = clamp((t - 12.10) / 0.40, 0, 1);
      M(t, crackSnare(r, { vel: lerp(0.55, 1.0, u), decay: 0.10 }), 0.42, st % 2 ? 0.24 : -0.24, 0.2);
      M(t, I.taiko(r, { f0: 95 + 45 * u, vel: lerp(0.6, 1.0, u), decay: 0.14, slap: 0.9 }), 0.34, st % 2 ? -0.2 : 0.2, 0.2);
      continue;
    }

    const kPat = inDebrisChase ? KICK_B : KICK;
    if (kPat[st] !== '.') {
      const v = kPat[st] === 'X' ? 1.0 : 0.72;
      M(t, punchKick(r, { vel: v, f0: 47 }), 0.62, 0, 0.05);
      M(t, I.taiko(r, { f0: 56, vel: v * 0.85, decay: 0.28, slap: 0.5 }), 0.40, r.range(-0.1, 0.1), 0.22);
    }
    if (SNARE[st] === 'X') {
      M(t, crackSnare(r, { vel: 1.0, decay: 0.14 }), 0.52, 0, 0.22);
      M(t, I.taiko(r, { f0: 124, vel: 0.88, decay: 0.15, slap: 0.92 }), 0.26, 0.16, 0.2);
    } else if (st === 7 || st === 15) {
      // Crisp breakbeat ghost snare
      M(t, crackSnare(r, { vel: 0.44, decay: 0.075, tone: 220 }), 0.26, -0.15, 0.16);
    }

    // Crisp hi-hats + offbeat shime-daiko during chase
    M(t, hihat(r, { vel: st % 2 === 0 ? 0.88 : 0.50, open: st === 14 || (inDebrisChase && st === 6) }), 0.155, st % 2 ? 0.24 : -0.2, 0.1);
    if (inDebrisChase && st % 2 === 1) {
      M(t, I.taiko(r, { f0: 375, vel: 0.68, decay: 0.04, slap: 1.0 }), 0.12, -0.32, 0.14);
    }

    // Syncopated combat bassline
    const bIdx = BASS_STEPS.indexOf(st);
    if (bIdx >= 0) {
      M(t, combatBass(r, {
        note: ch.bass[bIdx], dur: bIdx === 0 || bIdx === 2 ? 0.30 : 0.20,
        vel: 0.95, cut0: inDebrisChase ? 2450 : 1950, cut1: 280, grit: 2.4,
      }), 0.42, 0, 0.08);
    }

    // Sharp shamisen riff + brass/synth chord stabs on beat 1 & syncopated beat 2.5
    const riff = inDebrisChase ? RIFF_B : RIFF_A;
    if (riff[st] >= 0) {
      const m = deg(ch.root + riff[st], 62);
      M(t, shamisen(r, {
        freq: mtof(m), dur: 0.32, t60: 0.52,
        vel: (st % 4 === 0 || st === 6) ? 1.0 : 0.72, bachi: 0.92,
      }), inDebrisChase ? 0.27 : 0.24, st % 2 ? 0.36 : -0.36, 0.22);
    }
    if (st === 0 || st === 6) {
      M(t, epicBrass(r, {
        notes: ch.chord, dur: 0.24, att: 0.018, rel: 0.14,
        cut0: 600, cutPk: 2600, cutSus: 1100, voices: 3,
      }), st === 0 ? 0.28 : 0.22, st === 0 ? -0.18 : 0.18, 0.22);
    }
  }

  // Fiery melodic action-lead hook soaring over the Act II Debris-Hop Chase (12.60–16.40s)
  const chaseLead = [
    [0.0, 0.5, 74, 72], [0.5, 0.5, 77], [1.0, 1.0, 79], [2.0, 0.5, 81], [2.5, 0.5, 79],
    [3.0, 1.0, 77], [4.0, 0.5, 74], [4.5, 0.5, 77], [5.0, 1.0, 81], [6.0, 0.5, 84],
    [6.5, 0.5, 81], [7.0, 1.5, 79],
  ].map(([b, len, m, grace]) => ({ t: b * T.beat, dur: len * T.beat, m, grace }));
  M(12.50, actionLead(r, { notes: chaseLead, vel: 0.94 }), 0.24, -0.1, 0.3);

  // 17.10 – 17.58s: Tense rising string tremolo + synth whistle during Tension Drop!
  M(17.10, I.strings(r, {
    notes: [57, 64, 69], dur: 0.46, att: 0.38, rel: 0.02,
    trem: 15, tremEnd: 22, tremDepth: 0.7, cutoff: 1100, cutoffEnd: 5200, hpf: 180,
    glide: (t) => 3 * (t / 0.46),
  }), 0.26, 0, 0.25);

  // 17.60s: Spatial Blast musical crash!
  M(17.60, epicBrass(r, { notes: [38, 45, 50, 56], dur: 1.1, att: 0.02, rel: 0.35, cut0: 700, cutPk: 3200, cutSus: 950 }), 0.34, 0, 0.35);
  M(17.60, I.cymbal(r, { dur: 2.2, vel: 0.9 }), 0.14, 0, 0.4);
}

// ============================================================================
//  ACT III (20.00 – 33.00s): Claude's Shadow Clone Blitz!
//  Faster double-time hi-hats + fiery high-energy arpeggiated shamisen & lead!
// ============================================================================
function act3(T, M, r) {
  // 20.00 – 21.95s (S07_star_seal): Starburst chime + surging shamisen tremolo + build!
  M(20.00, I.strings(r, {
    notes: [50, 57, 62, 69], dur: 1.92, att: 1.4, rel: 0.03,
    trem: 14, tremEnd: 22, tremDepth: 0.65, cutoff: 1100, cutoffEnd: 5400, hpf: 150,
  }), 0.28, 0, 0.3);
  M(20.15, shamisen(r, { freq: mtof(69), dur: 1.78, t60: 1.0, hits: tremHits(r, 1.74, 0.4, 1.0, 16, 24), mute: 1.75 }), 0.28, -0.25, 0.24);
  M(20.80, shamisen(r, { freq: mtof(74), dur: 1.14, t60: 1.0, hits: tremHits(r, 1.10, 0.45, 1.0, 18, 26), mute: 1.11 }), 0.28, 0.25, 0.24);
  // Accelerating hi-hat + snare buildup into 22.00s clone blitz!
  let bt = 20.80, biv = 0.12, bk = 0;
  while (bt < 21.93) {
    const u = (bt - 20.80) / 1.13;
    M(bt, crackSnare(r, { vel: lerp(0.35, 1.0, u * u), decay: 0.08 }), 0.40, bk % 2 ? 0.22 : -0.22, 0.18);
    M(bt, hihat(r, { vel: lerp(0.45, 0.95, u) }), 0.14, bk % 2 ? -0.25 : 0.25, 0.08);
    biv = Math.max(0.042, biv * 0.91);
    bt += biv; bk++;
  }

  // 22.00 – 30.20s (S08_clone_blitz + S09_real_drop): BLISTERING DOUBLE-TIME CLONE BLITZ!
  M(22.00, I.cymbal(r, { dur: 2.2, vel: 1.0 }), 0.17, 0, 0.35);
  M(25.43, I.cymbal(r, { dur: 1.8, vel: 0.85 }), 0.13, 0, 0.32);
  M(28.86, I.cymbal(r, { dur: 1.5, vel: 0.90 }), 0.15, 0, 0.32);

  // Fiery 4-bar minor anime progression: Dm -> C -> B♭ -> A7 (high octane!)
  const PROG3 = [
    { root: 0,  bass: 38, arp: [0, 2, 3, 5, 7, 5, 3, 2, 5, 7, 8, 10, 8, 7, 5, 3] },
    { root: -1, bass: 36, arp: [0, 2, 4, 5, 7, 5, 4, 2, 4, 5, 7, 9,  7, 5, 4, 2] },
    { root: -2, bass: 34, arp: [0, 3, 5, 7, 8, 7, 5, 3, 5, 7, 8, 10, 8, 7, 5, 3] },
    { root: -3, bass: 33, arp: [0, 2, 5, 7, 8, 7, 5, 4, 5, 7, 8, 10, 12, 10, 8, 7] },
  ];
  // Blistering breakbeat / DnB-infused 140 BPM pattern
  const KICK3  = 'X..x..X...X.x.x.';
  const SNARE3 = '....X.......X..x';

  for (let k = 0; ; k++) {
    const t = 22.00 + k * T.s16;
    if (t >= 30.18) break;
    if (T.inHitstop(t)) continue;
    const st = k % 16;
    const barIdx = Math.floor(k / 16);
    const p = PROG3[barIdx % 4];
    const inDiveBuild = (t >= 29.20); // 29.20–30.18s soaring dive buildup into real Claude finisher!

    if (inDiveBuild) {
      const u = clamp((t - 29.20) / 0.98, 0, 1);
      M(t, I.taiko(r, { f0: 62 + 65 * u, vel: lerp(0.7, 1.0, u), decay: 0.14, slap: 0.95 }), 0.44, st % 2 ? 0.25 : -0.25, 0.22);
      M(t, crackSnare(r, { vel: lerp(0.6, 1.0, u), decay: 0.09 }), 0.40, st % 2 ? -0.22 : 0.22, 0.2);
    } else {
      if (KICK3[st] !== '.') {
        const v = KICK3[st] === 'X' ? 1.0 : 0.72;
        M(t, punchKick(r, { vel: v, f0: 49, dur: 0.20 }), 0.62, 0, 0.05);
        M(t, I.taiko(r, { f0: 58, vel: v * 0.82, decay: 0.24, slap: 0.6 }), 0.36, r.range(-0.1, 0.1), 0.2);
      }
      if (SNARE3[st] !== '.') {
        const v = SNARE3[st] === 'X' ? 1.0 : 0.54;
        M(t, crackSnare(r, { vel: v, decay: 0.125, tone: 215 }), 0.52, 0, 0.2);
      }
    }

    // DOUBLE-TIME HI-HATS (16th + 32nd-note subdivisions!) driving frantic clone blitz!
    M(t, hihat(r, { vel: st % 2 === 0 ? 0.92 : 0.58, open: st === 6 || st === 14 }), 0.16, st % 2 ? 0.28 : -0.24, 0.08);
    if (st % 2 === 0 || t >= 25.0) {
      // Blistering 32nd-note double-time off-hat!
      M(t + T.s32, hihat(r, { vel: 0.48, dur: 0.032 }), 0.125, st % 2 ? -0.26 : 0.28, 0.06);
    }

    // Driving octave-pumping 8th-note bassline!
    if (st % 2 === 0) {
      const oct = (st % 4 === 2) ? 12 : 0;
      M(t, combatBass(r, {
        note: p.bass + oct, dur: T.s16 * 1.75, vel: oct ? 0.82 : 0.96,
        cut0: 2500, cut1: 320, grit: 2.35, fDecay: 0.065,
      }), 0.40, 0, 0.08);
    }

    // Fiery virtuosic 16th-note arpeggiated Tsugaru-shamisen!
    const noteMidi = deg(p.root + p.arp[st], 62);
    M(t, shamisen(r, {
      freq: mtof(noteMidi), dur: 0.26, t60: 0.45,
      vel: (st % 4 === 0) ? 1.0 : 0.78, bachi: 0.95, sawari: 0.3,
    }), 0.28, lerp(-0.45, 0.45, (st % 8) / 7), 0.22);
  }

  // Soaring high-octane anime lead melody flying over the shadow clones (22.00 – 29.80s)
  const blitzLead = [
    // Phrase 1 (22.00 – 25.43s)
    [0.0, 0.5, 81, 79], [0.5, 0.5, 84], [1.0, 1.0, 86], [2.0, 0.5, 88], [2.5, 0.5, 86],
    [3.0, 0.5, 84], [3.5, 0.5, 81], [4.0, 1.0, 79], [5.0, 0.5, 81], [5.5, 0.5, 84],
    [6.0, 1.5, 86], [7.5, 0.5, 84],
    // Phrase 2 (25.43 – 28.86s, climbing higher!)
    [8.0, 0.5, 86, 84], [8.5, 0.5, 89], [9.0, 1.0, 91], [10.0, 0.5, 89], [10.5, 0.5, 86],
    [11.0, 0.5, 84], [11.5, 0.5, 86], [12.0, 1.0, 88], [13.0, 0.5, 89], [13.5, 0.5, 91],
    [14.0, 2.0, 93],
    // Real Claude dive scream (28.86 – 30.15s)
    [16.0, 0.5, 91], [16.5, 0.5, 93], [17.0, 1.9, 98],
  ].map(([b, len, m, grace]) => ({ t: b * T.beat, dur: len * T.beat, m, grace }));
  M(22.00, actionLead(r, { notes: blitzLead, vel: 0.96 }), 0.26, 0.08, 0.30);

  // 30.20 – 33.00s: Colossal Vermilion Finisher hit + slow-mo aftermath decay!
  M(30.20, epicBrass(r, { notes: [38, 45, 50, 57, 62], dur: 1.6, att: 0.025, rel: 0.7, cut0: 800, cutPk: 3400, cutSus: 1000 }), 0.30, 0, 0.38);
  M(30.20, I.cymbal(r, { dur: 2.5, vel: 1.0 }), 0.16, 0, 0.40);
  // Slow-mo booming taiko echoes + lingering shamisen decay into cold Act IV drop
  M(30.80, I.taiko(r, { f0: 46, vel: 0.95, decay: 0.65, slap: 0.45 }), 0.46, 0, 0.38);
  M(31.65, I.taiko(r, { f0: 44, vel: 0.65, decay: 0.6, slap: 0.25 }), 0.34, -0.2, 0.42);
  M(30.50, I.strings(r, { notes: [50, 57, 62], dur: 2.2, att: 0.25, rel: 0.55, cutoff: 1800, cutoffEnd: 480, hpf: 120 }), 0.18, 0, 0.45);
}

// ============================================================================
//  ACT IV (33.00 – 46.00s): Codex's Indigo Spatial Domain & 4 Spirit Warriors!
//  Heavy darker half-time cinematic Reese bass + ominous low brass & choir!
// ============================================================================
function act4(T, M, r) {
  // 33.00 – 34.10s: Eerie cold dark drop as Codex plants halberd upright
  M(33.00, I.drone(r, { notes: [38, 44], dur: 1.25, att: 0.3, rel: 0.3, cutoff: 300, hpf: 50, sub: 0.5 }), 0.20, 0, 0.35);

  // 34.10 – 46.00s: INDIGO SPATIAL DOMAIN — Crushing dark half-timePhrygian score!
  // Chord progression: Dm(♭9) -> E♭(dark) -> B♭m -> A7sus4/A7 (menacing imperial dread)
  const DOMAIN_SEGS = [
    { t0: 34.10, t1: 37.53, bass: 38, brass: [38, 45, 50, 53], choir: [50, 53, 57, 63] }, // Dm(♭9)
    { t0: 37.53, t1: 40.96, bass: 39, brass: [39, 46, 51, 55], choir: [51, 55, 58, 62] }, // E♭maj7
    { t0: 40.96, t1: 43.53, bass: 34, brass: [34, 41, 46, 49], choir: [46, 49, 53, 58] }, // B♭m
    { t0: 43.53, t1: 46.05, bass: 33, brass: [33, 40, 45, 49], choir: [45, 52, 57, 61] }, // A7 (dominant build into Act V!)
  ];

  // Heavy grinding Reese cinematic bass + ominous low brass + dark choir pads
  for (const s of DOMAIN_SEGS) {
    const dur = s.t1 - s.t0;
    M(s.t0, reeseBass(r, { note: s.bass, dur, att: 0.08, rel: 0.18, vel: 0.96, cut0: 340, cut1: 700 }), 0.28, 0, 0.12);
    M(s.t0, epicBrass(r, {
      notes: s.brass, dur, att: 0.12, rel: 0.22, vel: 0.94,
      cut0: 320, cutPk: 1800, cutSus: 1050, voices: 4, detune: 12,
    }), 0.24, 0, 0.36);
    M(s.t0 + 0.06, I.choir(r, {
      notes: s.choir, dur: dur - 0.06, att: 0.45, rel: 0.35,
      vowel: s.bass === 33 ? 'ah' : 'oh', voices: 5, detune: 16, vel: 0.92,
    }), 0.17, 0, 0.50);
  }

  // Heavy half-time cinematic war percussion (70 BPM feel inside 140 BPM grid!)
  // Kick on 0 & 6 & 10, colossal cavern snare+taiko slam on 8 (beat 3 half-time!)
  const HT_KICK  = 'X.....x...X.....';
  const HT_SLAM  = '........X.......';
  const HT_MARCH = 'X...x...X...x.x.'; // 41.5–46.0 persistent war-march stomp!

  for (let k = 0; ; k++) {
    const t = 34.10 + k * T.s16;
    if (t >= 45.98) break;
    if (T.inHitstop(t)) continue;
    const st = k % 16;
    const inRush = (t >= 36.80 && t < 41.50);
    const inFormation = (t >= 41.50);

    if (inFormation) {
      // Towering steady menacing war march as 4 spirits lock formation & raise weapons!
      if (HT_MARCH[st] !== '.') {
        const heavy = HT_MARCH[st] === 'X';
        M(t, I.taiko(r, { f0: heavy ? 46 : 56, vel: heavy ? 1.0 : 0.7, decay: 0.45, slap: 0.5 }), heavy ? 0.50 : 0.34, st % 4 === 0 ? -0.15 : 0.15, 0.36);
        if (heavy) M(t, punchKick(r, { vel: 0.92, f0: 44, dur: 0.28 }), 0.44, 0, 0.08);
      }
      if (st === 8) M(t, crackSnare(r, { vel: 0.88, decay: 0.22, tone: 170 }), 0.38, 0, 0.38);
      // Rising aggressive snare/taiko anticipation on final bar (44.8–46.0s)
      if (t >= 44.80) {
        const u = clamp((t - 44.80) / 1.20, 0, 1);
        M(t, I.taiko(r, { f0: 95 + 40 * u, vel: lerp(0.5, 1.0, u), decay: 0.15, slap: 0.9 }), 0.34, st % 2 ? 0.28 : -0.28, 0.28);
      }
    } else {
      // 34.10 – 41.50s: Heavy dark half-time stomp + spirit rush hits
      if (HT_KICK[st] !== '.') {
        const v = HT_KICK[st] === 'X' ? 1.0 : 0.76;
        M(t, punchKick(r, { vel: v, f0: 43, dur: 0.30 }), 0.54, 0, 0.08);
        M(t, I.taiko(r, { f0: 48, vel: v * 0.95, decay: 0.48, slap: 0.45 }), 0.44, 0, 0.34);
      }
      if (HT_SLAM[st] === 'X') {
        M(t, crackSnare(r, { vel: 1.0, decay: 0.24, tone: 165 }), 0.46, 0, 0.40);
        M(t, I.taiko(r, { f0: 92, vel: 1.0, decay: 0.26, slap: 0.9 }), 0.38, 0, 0.35);
      }
      if (inRush && st % 2 === 0) {
        // Dark metallic industrial pulse + aggressive low brass punches during 4-way pincer!
        M(t, hihat(r, { vel: st % 4 === 0 ? 0.72 : 0.40, open: st === 14 }), 0.11, st % 4 ? 0.32 : -0.32, 0.18);
      }
    }
  }

  // Punctuating ominous low brass war-horn stabs aligned to Spirit Warriors' rush (37.65–39.95s)
  for (const [ts, notes] of [
    [36.80, [38, 45, 50]], [37.65, [39, 46, 51]], [38.75, [38, 44, 50]], [39.95, [34, 41, 46, 53]], [43.90, [33, 40, 45, 52]],
  ]) {
    M(ts, epicBrass(r, { notes, dur: 0.42, att: 0.02, rel: 0.22, cut0: 550, cutPk: 2800, cutSus: 1100 }), 0.29, 0.15, 0.32);
  }

  // Cold glassy spatial-void chime glints drifting stereo across Act IV
  for (let t = 34.60; t < 45.40; t += r.range(0.32, 0.62)) {
    const note = r.pick([74, 75, 79, 81, 86, 87]); // D Phrygian eerie chimes
    M(t, I.bell(r, { freq: mtof(note), vel: r.range(0.35, 0.8), t60: 2.0, bright: 0.85 }), 0.045, r.bi() * 0.85, 0.68);
  }
}

// ============================================================================
//  ACT V (46.00 – 60.00s): Epic Crescendo → COMPLETE SILENCE VACUUM (51.35–51.80)
//  → NUCLEAR DROP + ORCHESTRAL CLIMAX → Haunting Solo Guqin/Shamisen Recall
//  → Huge Final Taiko + Sub + Gong Title Smash!
// ============================================================================
function act5(T, M, r) {
  const sil0 = T.sil0; // 51.35s — HARD VACUUM SILENCE START!
  const nucT = T.nucT; // 51.80s — NUCLEAR COLLISION!

  // -------------------------------------------------------------------------
  //  46.00 – 51.35s (S13_star_dive): SOARING EPIC CLIMAX CRESCENDO!
  // -------------------------------------------------------------------------
  M(46.00, I.cymbal(r, { dur: 2.5, vel: 1.0 }), 0.18, 0, 0.38);

  // Epic heroic-tragic ascending chord progression culminating at 51.34s!
  const CLIMAX_CHORDS = [
    { t0: 46.00, t1: 47.71, bass: 34, brass: [34, 41, 46, 53, 58], choir: [53, 58, 62, 65] }, // B♭maj
    { t0: 47.71, t1: 49.42, bass: 36, brass: [36, 43, 48, 55, 60], choir: [55, 60, 64, 67] }, // Cmaj
    { t0: 49.42, t1: 50.45, bass: 38, brass: [38, 45, 50, 57, 62], choir: [57, 62, 65, 69] }, // Dm (heroic peak!)
    { t0: 50.45, t1: sil0 - 0.015, bass: 33, brass: [33, 40, 45, 52, 57], choir: [57, 64, 69, 73] }, // A7 soaring climax!
  ];
  for (const c of CLIMAX_CHORDS) {
    const d = Math.max(0.15, c.t1 - c.t0);
    M(c.t0, epicBrass(r, {
      notes: c.brass, dur: d, att: 0.05, rel: 0.015, vel: 1.0,
      cut0: 750, cutPk: 3600, cutSus: 2100, voices: 4, detune: 12,
    }), 0.26, 0, 0.30);
    M(c.t0, I.choir(r, {
      notes: c.choir, dur: d, att: 0.18, rel: 0.015,
      vowel: 'ah', voices: 5, detune: 14, vel: 1.0,
    }), 0.18, 0, 0.40);
    M(c.t0, reeseBass(r, { note: c.bass, dur: d, att: 0.03, rel: 0.015, vel: 0.96, cut0: 580, cut1: 1250 }), 0.25, 0, 0.08);
  }

  // Soaring ascending octave string/tremolo crescendo (47.50 -> 51.33s, cuts hard at silence_drop!)
  const riseDur = sil0 - 47.50 - 0.02;
  M(47.50, I.strings(r, {
    notes: [50, 57, 62, 69], dur: riseDur, att: riseDur * 0.9, rel: 0.01,
    trem: 14, tremEnd: 24, tremDepth: 0.65, cutoff: 1400, cutoffEnd: 7500, hpf: 140,
    glide: (t) => 12 * Math.pow(clamp(t / riseDur, 0, 1), 2.0),
  }), 0.24, 0, 0.26);

  // Relentless driving climax percussion + double-time shamisen tremolos (46.00 -> 51.32s)
  for (let k = 0; ; k++) {
    const t = 46.00 + k * T.s16;
    if (t >= sil0 - 0.03) break;
    const st = k % 16;
    const u = clamp((t - 46.00) / (sil0 - 46.00), 0, 1);

    if (t < 49.42) {
      // Full blazing 140 BPM double-time charge
      if (st % 4 === 0 || st === 6 || st === 14) {
        M(t, punchKick(r, { vel: 1.0, f0: 48, dur: 0.22 }), 0.56, 0, 0.05);
        M(t, I.taiko(r, { f0: 54, vel: 0.95, decay: 0.30, slap: 0.6 }), 0.42, r.range(-0.12, 0.12), 0.25);
      }
      if (st === 4 || st === 12) M(t, crackSnare(r, { vel: 1.0, decay: 0.14 }), 0.46, 0, 0.22);
      M(t, hihat(r, { vel: 0.85, open: st === 14 }), 0.14, st % 2 ? 0.25 : -0.25, 0.08);
      M(t + T.s32, hihat(r, { vel: 0.5, dur: 0.03 }), 0.11, st % 2 ? -0.25 : 0.25, 0.06);
    } else {
      // 49.42 -> 51.32s: Colossal relentless accelerating taiko + snare war-crescendo!
      M(t, I.taiko(r, { f0: 52 + 45 * u, vel: lerp(0.75, 1.0, u), decay: 0.18, slap: 0.9 }), 0.48, st % 2 ? 0.25 : -0.25, 0.25);
      M(t, crackSnare(r, { vel: lerp(0.7, 1.0, u), decay: 0.11 }), 0.42, st % 2 ? -0.22 : 0.22, 0.20);
      if (t >= 50.45) {
        M(t + T.s32, I.taiko(r, { f0: 118, vel: 0.9, decay: 0.10, slap: 1.0 }), 0.36, 0, 0.2);
      }
    }
    // Blistering high shamisen arpeggio climbing into heaven
    const arpDeg = [0, 3, 5, 7, 10, 7, 5, 3][st % 8] + (t >= 49.42 ? 5 : 0);
    M(t, shamisen(r, { freq: mtof(deg(arpDeg, 62)), dur: 0.24, t60: 0.4, vel: lerp(0.8, 1.0, u), bachi: 0.95 }), 0.23, st % 2 ? 0.42 : -0.42, 0.22);
  }

  // Soaring anime climax lead screaming up to D7 at 51.32s!
  const skyLead = [
    [0.0, 1.0, 86], [1.0, 1.0, 89], [2.0, 2.0, 91],
    [4.0, 1.0, 89], [5.0, 1.0, 91], [6.0, 2.0, 93],
    [8.0, 1.0, 93], [9.0, 1.0, 96], [10.0, 2.35, 98],
  ].map(([b, len, m]) => ({ t: b * T.beat, dur: Math.min(len * T.beat, sil0 - 0.03 - 46.0 - b * T.beat), m }))
    .filter((x) => x.dur > 0.05);
  M(46.00, actionLead(r, { notes: skyLead, vel: 1.0 }), 0.24, 0, 0.30);

  // -------------------------------------------------------------------------
  //  51.35 – 51.80s: COMPLETE BREATHLESS MUSICAL SILENCE (VACUUM DROP!)
  //  Note: synth.js also hard-gates BOTH dry & wet music bus to 0.0 here!
  // -------------------------------------------------------------------------

  // -------------------------------------------------------------------------
  //  51.80 – 54.50s (S14_cataclysm): NUCLEAR SUB-BASS DROP + EPIC CLIMAX!
  // -------------------------------------------------------------------------
  // Colossal monumental open-fifth + minor-9th orchestral-taiko climax chord!
  M(nucT, epicBrass(r, {
    notes: [38, 45, 50, 57, 62, 65], dur: 2.35, att: 0.015, rel: 0.45,
    vel: 1.0, cut0: 1200, cutPk: 4200, cutSus: 1400, voices: 4, detune: 13,
  }), 0.31, 0, 0.42);
  M(nucT + 0.02, I.choir(r, {
    notes: [50, 57, 62, 65, 69], dur: 2.35, att: 0.14, rel: 0.48,
    vowel: 'ah', voices: 5, detune: 15, vel: 1.0,
  }), 0.21, 0, 0.55);
  M(nucT, I.strings(r, {
    notes: [50, 57, 62, 64, 69, 74], dur: 2.30, att: 0.04, rel: 0.50,
    cutoff: 3800, cutoffEnd: 950, vib: 0.10, hpf: 120,
  }), 0.21, 0, 0.48);
  // Clean heavy sub-bass drop anchor under the orchestral climax
  M(nucT, reeseBass(r, { note: 38, dur: 2.1, att: 0.01, rel: 0.45, vel: 1.0, cut0: 1100, cut1: 200 }), 0.29, 0, 0.08);
  // Triple wide epic taiko thunder + huge crash + gong shimmer!
  M(nucT, I.taiko(r, { f0: 46, vel: 1.0, decay: 0.72, slap: 0.65 }), 0.56, -0.32, 0.40);
  M(nucT + 0.012, I.taiko(r, { f0: 52, vel: 1.0, decay: 0.72, slap: 0.65 }), 0.56, 0.32, 0.40);
  M(nucT, I.cymbal(r, { dur: 2.6, vel: 1.0 }), 0.20, 0, 0.45);
  // Slow-mo echoing war taikos in the aftermath (52.08–54.2s)
  M(52.75, I.taiko(r, { f0: 48, vel: 0.82, decay: 0.62, slap: 0.35 }), 0.44, -0.25, 0.45);
  M(53.55, I.taiko(r, { f0: 44, vel: 0.62, decay: 0.58, slap: 0.25 }), 0.36, 0.25, 0.48);
  M(52.40, I.harmonic(r, { freq: mtof(86), t60: 2.2 }), 0.09, 0.35, 0.65);

  // -------------------------------------------------------------------------
  //  54.50 – 57.80s (S15_recall): Quiet, haunting SINGLE-INSTRUMENT motif!
  //  Intimate solo guqin / shamisen breathing in stillness as Codex recalls!
  // -------------------------------------------------------------------------
  // Whisper-soft ghostly sub-air pad so the transition feels cinematic, never dry
  M(54.55, I.drone(r, { notes: [50, 57], dur: 2.95, att: 0.6, rel: 0.35, cutoff: 260, hpf: 90, sub: 0 }), 0.075, 0, 0.5);

  // Expressive haunting solo guqin/shamisen recall phrase (D4 -> A3 -> F4 -> E4 -> D4 -> A4 harmonic)
  const qNote = (t, m, vel, pan, opts = {}) =>
    M(t, I.pluck(r, Object.assign({ body: 'qin', freq: mtof(m), dur: 2.2, t60: 3.0, vel }, opts)), 0.42, pan, 0.52);

  qNote(54.68, 62, 0.90, -0.12, { bend: yin(0.32, 0.16) });           // D4 (Claude standing alone)
  qNote(55.32, 57, 0.72,  0.10, {});                                   // A3
  qNote(55.82, 65, 0.85, -0.08, { bend: slide(0.10, 0.22, -1) });      // F4 ↘ E4 (poignant)
  qNote(56.45, 62, 0.80,  0.08, { bend: yin(0.25, 0.12) });            // D4 (final spirit recalled)
  M(56.95, I.harmonic(r, { freq: mtof(81), t60: 1.8 }), 0.14, 0.18, 0.62); // A5 glassy 泛音 as portal snaps shut!

  // Clean reverse cymbal swell pulling straight into 57.85s title slash!
  const revCym = D.reverse(I.cymbal(r, { dur: 0.62, vel: 0.85 }));
  for (let i = 0; i < revCym.length; i++) revCym[i] *= Math.pow(i / revCym.length, 2.0);
  M(T.tSlash - 0.62, revCym, 0.22, 0, 0.3);

  // -------------------------------------------------------------------------
  //  57.85 – 60.00s (S16_title): Huge Final Taiko + Sub + Resonant Gong Smash!
  // -------------------------------------------------------------------------
  // 57.85s: Razor-sharp shamisen power-fifth accent on title ink slash!
  M(T.tSlash, shamisen(r, { freq: mtof(50), dur: 1.5, t60: 1.4, vel: 1.0, bachi: 1.0, sawari: 0.45 }), 0.34, -0.35, 0.32);
  M(T.tSlash + 0.015, shamisen(r, { freq: mtof(57), dur: 1.5, t60: 1.4, vel: 0.95, bachi: 1.0 }), 0.32, 0.35, 0.32);

  // 58.05s: MONUMENTAL FINAL SMASH (Taiko Ensemble + Deep Sub + Large Gong + Open-5th Brass/Strings!)
  const rem = T.end - T.tBoom;
  M(T.tBoom, I.taiko(r, { f0: 44, vel: 1.0, decay: 0.85, slap: 0.7 }), 0.62, -0.32, 0.42);
  M(T.tBoom + 0.008, I.taiko(r, { f0: 50, vel: 1.0, decay: 0.85, slap: 0.7 }), 0.62, 0, 0.42);
  M(T.tBoom + 0.016, I.taiko(r, { f0: 56, vel: 1.0, decay: 0.85, slap: 0.7 }), 0.62, 0.32, 0.42);
  M(T.tBoom, reeseBass(r, { note: 38, dur: rem - 0.25, att: 0.008, rel: 0.25, vel: 1.0, cut0: 950, cut1: 180 }), 0.31, 0, 0.10);
  M(T.tBoom + 0.005, I.gong(r, { f0: 92, dur: rem + 0.4, vel: 1.0, bloom: 0.7 }), 0.54, 0, 0.48);
  M(T.tBoom, I.cymbal(r, { dur: rem, vel: 0.9 }), 0.18, 0, 0.42);
  M(T.tBoom, epicBrass(r, {
    notes: [38, 45, 50, 57, 62], dur: rem - 0.15, att: 0.02, rel: 0.15,
    vel: 0.95, cut0: 1000, cutPk: 3400, cutSus: 900,
  }), 0.27, 0, 0.44);
}

// ============================================================================
//  MAIN ENTRY
// ============================================================================
function renderMusic(mix, C) {
  const T = timeline(C);
  const M = (t, sig, gain, pan = 0, send = 0.22) => mix.add('music', t, sig, { gain, pan, send });
  const acts = { act1, act2, act3, act4, act5 };
  for (const [name, fn] of Object.entries(acts)) fn(T, M, new Rng('stickman_v2:music:' + name));
  return T;
}

module.exports = { renderMusic, timeline, deg, punchKick, crackSnare, hihat, shamisen, combatBass, actionLead, epicBrass };
