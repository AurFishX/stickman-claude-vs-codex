'use strict';
// ============================================================================
//  stickman_v2/audio/music.js — 60.0s · 140 BPM Hybrid Electronic-Taiko-
//  Shamisen-Action Soundtrack for 「Claude Code VS Codex」.
//  Combat Gods × Alan Becker × Jujutsu Kaisen intensity!
//
//  100% deterministic, sample-free procedural DSP reusing ../../src/audio/dsp
//  and ../../src/audio/instruments.
//
//  Acts (v2 Dynamic Multi-Agent Tactical Battle, 140 BPM · 60.000s):
//    Act I   (0–11s)  : Cold wind/shakuhachi tension (0–1.8s) → snappy build
//                       (1.8–3.3s) → explosive taiko/shamisen drop at 4.20s →
//                       escalating groove through 6.40s Clone #1 & 7.75s Shield!
//    Act II  (11–23s) : 11.20s crater slam + slow-mo sub-swell → high-flying
//                       aerial shamisen/synth drive (13.3–20.4s) → 20.40s drop!
//    Act III (23–35s) : Double-time war drums & shamisen riff (23.15s starburst!)
//                       → 26.85s Breaker dual-cleave → 29.75s Lancer rail-shot →
//                       frantic 3v4 team brawl (30.5–34.8s)!
//    Act IV  (35–46s) : 35.10s midnight-indigo brass/choir & taiko squad relay
//                       (35.4–39.9s) → dramatic drop-out tension (40.8–43.45s) →
//                       43.50s Command #2 launching a relentless surging 140 BPM
//                       4-vector tactical death-rush (43.80–46.00s) forcing Claude skyward!
//    Act V   (46–60s) : Vertical dive riser (46–51.35s) → -75 dBFS VACUUM VOID
//                       (51.35–51.80s) → 51.80s nuclear sub-drop + slow-mo choir
//                       → serene koto/strings 4-spirit recall (54.5–57.8s) →
//                       57.85s katana wipe + 58.05s final taiko/gong fade!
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
//  ACT I (0.00 – 11.00s): Cold Shakuhachi Tension (0–1.8s) → Snappy Build
//  (1.8–3.3s) → Explosive 4.20s Drop → 6.40s Clone #1 & 7.75s Shield Parry!
// ============================================================================
function act1(T, M, r) {
  // 0.00–1.80s (S01_establish): Tight cold wind, dark sub drone & haunting shakuhachi breath
  M(0.0, I.drone(r, { notes: [38, 45, 50], dur: 2.3, att: 0.55, rel: 0.35, cutoff: 340, hpf: 45, sub: 0.45 }), 0.19, 0, 0.35);
  M(0.08, I.strings(r, { notes: [62, 69, 74], dur: 1.72, att: 0.55, rel: 0.25, cutoff: 1500, cutoffEnd: 2400, vib: 0.06, hpf: 240 }), 0.085, 0, 0.52);
  // Cold breathy shakuhachi/bamboo flute motif (D5 -> F5 -> E5 fall)
  M(0.18, I.dizi(r, {
    notes: [
      { t: 0.00, dur: 0.62, m: 74, grace: 72, vel: 0.78 },
      { t: 0.62, dur: 0.42, m: 77, vel: 0.85 },
      { t: 1.04, dur: 0.56, m: 76, fall: true, vel: 0.72 },
    ],
    vel: 0.85,
  }), 0.16, -0.18, 0.52);
  M(0.04, I.taiko(r, { f0: 46, vel: 0.78, decay: 0.52, slap: 0.28 }), 0.36, 0, 0.38);
  M(0.95, I.pluck(r, { body: 'qin', freq: mtof(50), dur: 1.2, t60: 2.2, vel: 0.82, bend: yin(0.25, 0.14) }), 0.24, 0.20, 0.45);

  // 1.80–3.30s (S02_eyes): Snappy shamisen + shime percussion build -> 2.85s drum fill!
  const ost = [0, 0, 3, 2, 0, 3, 5, 3, 0, 3]; // 10 steps of 16ths (1.80 -> 2.85s)
  for (let k = 0; k < ost.length; k++) {
    const t = 1.80 + k * T.s16;
    if (t >= 2.84) break;
    const u = k / ost.length;
    const acc = (k === 0 || k === 5) ? 1.0 : (k % 2 === 0 ? 0.80 : 0.58);
    M(t, shamisen(r, { freq: mtof(deg(ost[k], 50)), dur: 0.28, t60: 0.42, vel: acc * lerp(0.75, 1.0, u), bachi: 0.96 }), 0.25, k % 2 ? 0.24 : -0.24, 0.2);
    M(t, I.taiko(r, { f0: 365, vel: lerp(0.42, 0.92, u) * acc, decay: 0.04, slap: 1 }), 0.11, 0.3, 0.14);
    if (k % 2 === 0) {
      M(t, combatBass(r, { note: k < 6 ? 38 : 37, dur: T.s16 * 1.65, vel: lerp(0.62, 0.95, u), cut0: lerp(550, 1550, u), cut1: 230 }), 0.29, 0, 0.1);
    }
  }
  // Cut accents on 1.80s (Claude) & 2.35s (Codex)
  M(1.80, I.taiko(r, { f0: 54, vel: 0.92, decay: 0.30, slap: 0.72 }), 0.44, -0.18, 0.26);
  M(2.35, I.taiko(r, { f0: 52, vel: 0.96, decay: 0.30, slap: 0.78 }), 0.46, 0.18, 0.26);
  // Rising tense string tremolo (1.80 -> 4.18s)
  M(1.80, I.strings(r, { notes: [50, 57, 62], dur: 2.36, att: 2.0, rel: 0.04, trem: 13, tremEnd: 21, tremDepth: 0.65, cutoff: 850, cutoffEnd: 4800, hpf: 140 }), 0.20, 0, 0.25);

  // 2.85–3.28s: Blistering pre-dash drum fill + rapid shamisen tremolo!
  M(2.85, shamisen(r, { freq: mtof(62), dur: 0.44, t60: 0.55, hits: tremHits(r, 0.42, 0.55, 1.0, 18, 26), mute: 0.43 }), 0.28, 0, 0.2);
  const fillDt = [0, 0.08, 0.155, 0.22, 0.28, 0.335, 0.385, 0.42];
  fillDt.forEach((dt, idx) => {
    const u = idx / (fillDt.length - 1);
    M(2.85 + dt, crackSnare(r, { vel: lerp(0.5, 1.0, u), decay: 0.08 }), 0.38, idx % 2 ? 0.28 : -0.28, 0.18);
    M(2.85 + dt, I.taiko(r, { f0: 96 + 38 * u, vel: lerp(0.55, 1.0, u), decay: 0.13, slap: 0.92 }), 0.34, idx % 2 ? -0.22 : 0.22, 0.2);
  });

  // 3.30–4.18s: Supersonic charge sprint straight into the 4.20s EXPLOSIVE DROP!
  M(3.30, I.taiko(r, { f0: 52, vel: 0.95, decay: 0.32, slap: 0.7 }), 0.44, 0, 0.24);
  for (let k = 0; k < 8; k++) {
    const t = 3.30 + k * T.s16;
    if (t >= 4.16) break;
    const u = k / 7;
    M(t, shamisen(r, { freq: mtof(deg(k % 5, 62)), dur: 0.24, t60: 0.4, vel: lerp(0.75, 1.0, u), bachi: 0.98 }), 0.26, k % 2 ? 0.32 : -0.32, 0.2);
    M(t, I.taiko(r, { f0: 82 + 48 * u, vel: lerp(0.6, 1.0, u), decay: 0.13, slap: 0.88 }), 0.34, k % 2 ? -0.2 : 0.2, 0.2);
    if (k % 2 === 0) M(t, combatBass(r, { note: 38 + (k >= 4 ? 3 : 0), dur: 0.20, vel: 0.92, cut0: lerp(1200, 2400, u), cut1: 260 }), 0.34, 0, 0.08);
  }

  // 4.20–11.00s: EXPLOSIVE 4.20s TAIKO/SHAMISEN DROP -> 6.40s Clone #1 -> 7.75s #1 Shield Parry!
  M(4.20, I.cymbal(r, { dur: 2.1, vel: 1.0 }), 0.17, 0, 0.35);
  M(4.20, epicBrass(r, { notes: [38, 45, 50, 57], dur: 0.65, att: 0.02, rel: 0.22, cut0: 550, cutPk: 3200, cutSus: 1400 }), 0.32, 0, 0.28);
  M(6.40, I.cymbal(r, { dur: 1.6, vel: 0.85 }), 0.13, -0.2, 0.30); // Clone #1 burst accent!
  M(7.75, epicBrass(r, { notes: [34, 41, 46, 53, 57], dur: 0.72, att: 0.018, rel: 0.24, cut0: 600, cutPk: 3100, cutSus: 1200 }), 0.34, 0.15, 0.32); // #1 Shield surprise parry!
  M(7.75, I.cymbal(r, { dur: 1.8, vel: 0.92 }), 0.14, 0.15, 0.34);

  const PROG1 = [
    { root: 0,  bass: [38, 38, 41, 43, 41, 40], chord: [50, 53, 57] }, // Dm (4.20–5.91s)
    { root: -2, bass: [34, 34, 36, 38, 36, 33], chord: [46, 50, 53] }, // B♭ (5.91–7.63s — Clone #1!)
    { root: -1, bass: [36, 36, 38, 41, 38, 36], chord: [48, 52, 55] }, // C  (7.63–9.34s — Shield parry!)
    { root: -3, bass: [33, 33, 36, 38, 40, 38], chord: [45, 49, 52] }, // A  (9.34–11.00s — Codex+Shield combo!)
  ];
  const KICK1  = 'X..x..X...X.x...';
  const SNARE1 = '....X.......X..x';
  const SHAM1  = [0, -1, 0, 3, 5, -1, 3, 2, 0, 3, 5, 6, 7, 5, 3, 2];
  const BASS_ST = [0, 3, 6, 10, 12, 14];

  for (let k = 0; ; k++) {
    const t = 4.20 + k * T.s16;
    if (t >= 11.15) break;
    if (T.inHitstop(t)) continue; // Cleanly freezes on 4.20–4.34 & 7.75–7.89 hitstops!
    const st = k % 16;
    const barIdx = Math.floor(k / 16);
    const ch = PROG1[barIdx % 4];
    const inCloneEsc = (t >= 6.40 && t < 7.75);
    const inShieldClash = (t >= 7.89 && t < 10.65);
    const isEndFill = (t >= 10.65);

    if (isEndFill) {
      const u = clamp((t - 10.65) / 0.50, 0, 1);
      M(t, I.taiko(r, { f0: 82 + 48 * u, vel: lerp(0.65, 1.0, u), decay: 0.14, slap: 0.92 }), 0.44, st % 2 ? 0.25 : -0.25, 0.22);
      M(t, crackSnare(r, { vel: lerp(0.55, 1.0, u), decay: 0.09 }), 0.38, st % 2 ? -0.2 : 0.2, 0.2);
      continue;
    }

    if (KICK1[st] !== '.') {
      const v = KICK1[st] === 'X' ? 1.0 : 0.72;
      M(t, punchKick(r, { vel: v, f0: inShieldClash ? 45 : 47 }), 0.62, 0, 0.05);
      M(t, I.taiko(r, { f0: inShieldClash ? 52 : 56, vel: v * 0.88, decay: 0.28, slap: 0.55 }), 0.40, r.range(-0.1, 0.1), 0.22);
    }
    if (SNARE1[st] !== '.') {
      const v = SNARE1[st] === 'X' ? 1.0 : 0.55;
      M(t, crackSnare(r, { vel: v, decay: 0.135 }), 0.50, 0, 0.22);
      if (SNARE1[st] === 'X') M(t, I.taiko(r, { f0: 122, vel: 0.86, decay: 0.15, slap: 0.92 }), 0.26, 0.18, 0.2);
    }
    M(t, hihat(r, { vel: st % 2 === 0 ? 0.88 : 0.50, open: st === 14 || (inCloneEsc && st === 6) }), 0.15, st % 2 ? 0.22 : -0.18, 0.1);
    if (inCloneEsc && st % 2 === 0) {
      // Escalating double-time 32nd hat burst when Clone #1 enters at 6.40s!
      M(t + T.s32, hihat(r, { vel: 0.48, dur: 0.032 }), 0.12, -0.24, 0.06);
    }

    // Slashing Tsugaru-shamisen combat riff (leaps +5 scale deg during Clone #1 blitz!)
    if (SHAM1[st] >= 0) {
      const lift = inCloneEsc ? 5 : 0;
      const m = deg(SHAM1[st] + ch.root + lift, 62);
      M(t, shamisen(r, { freq: mtof(m), dur: 0.34, t60: 0.52, vel: (st % 4 === 0 || st === 6) ? 1.0 : 0.76, bachi: 0.94 }), 0.26, st % 2 ? 0.35 : -0.35, 0.22);
    }

    // Syncopated combat bassline
    const bIdx = BASS_ST.indexOf(st);
    if (bIdx >= 0) {
      M(t, combatBass(r, {
        note: ch.bass[bIdx], dur: bIdx === 0 || bIdx === 2 ? 0.30 : 0.20,
        vel: 0.96, cut0: inShieldClash ? 1900 : 2150, cut1: 280, grit: 2.38,
      }), 0.41, 0, 0.08);
    }

    // Codex heavy brass guard accents after #1 Shield arrives (7.9–10.65s)
    if (inShieldClash && (st === 0 || st === 6)) {
      M(t, epicBrass(r, { notes: ch.chord, dur: 0.24, att: 0.018, rel: 0.14, cut0: 550, cutPk: 2500, cutSus: 1050, voices: 3 }), 0.24, 0.2, 0.22);
    }
  }
}

// ============================================================================
//  ACT II (11.00 – 23.00s): 11.20s Crater Slam + Slow-Mo Sub-Swell →
//  High-Flying Aerial Shamisen/Synth Drive (13.3–20.4s) → 20.40s Impact Drop!
// ============================================================================
function act2(T, M, r) {
  // 11.20s Crater Slam Drop + 11.33–12.05s Slow-Mo Sub-Swell!
  M(11.20, epicBrass(r, { notes: [38, 45, 50, 56], dur: 0.95, att: 0.018, rel: 0.35, cut0: 650, cutPk: 3200, cutSus: 950 }), 0.34, 0, 0.34);
  M(11.20, I.cymbal(r, { dur: 2.1, vel: 0.95 }), 0.16, 0, 0.38);
  // Slow-mo floating-boulder sub-swell & echoing war taiko (11.33–12.15s)
  M(11.35, reeseBass(r, { note: 38, dur: 0.85, att: 0.22, rel: 0.22, vel: 0.92, cut0: 260, cut1: 680 }), 0.32, 0, 0.14);
  M(11.35, I.strings(r, { notes: [50, 57, 65], dur: 0.95, att: 0.35, rel: 0.2, cutoff: 950, cutoffEnd: 2600, hpf: 160 }), 0.16, 0, 0.42);
  M(11.65, I.taiko(r, { f0: 46, vel: 0.90, decay: 0.58, slap: 0.35 }), 0.46, 0, 0.36);

  // 12.15–13.28s: Rapid rock-hop snare/taiko/shamisen launch into aerial squad fight!
  for (let k = 0; k < 10; k++) {
    const t = 12.15 + k * T.s16;
    if (t >= 13.26) break;
    const u = k / 9;
    M(t, crackSnare(r, { vel: lerp(0.45, 1.0, u), decay: 0.09 }), 0.38, k % 2 ? 0.24 : -0.24, 0.18);
    M(t, I.taiko(r, { f0: 88 + 46 * u, vel: lerp(0.55, 1.0, u), decay: 0.14, slap: 0.9 }), 0.36, k % 2 ? -0.22 : 0.22, 0.2);
    M(t, shamisen(r, { freq: mtof(deg(k % 6, 62)), dur: 0.22, vel: lerp(0.65, 1.0, u) }), 0.24, k % 2 ? 0.32 : -0.32, 0.2);
  }

  // 13.30–20.40s (S06_aerial_squad): High-Flying Aerial Rhythmic Shamisen/Synth Drive!
  M(13.30, I.cymbal(r, { dur: 2.0, vel: 0.95 }), 0.16, 0, 0.35);
  M(16.73, I.cymbal(r, { dur: 1.8, vel: 0.85 }), 0.13, 0, 0.32);

  const PROG2 = [
    { root: 0,  bass: [38, 38, 41, 43, 41, 40], chord: [50, 53, 57] }, // Dm
    { root: -1, bass: [36, 36, 38, 43, 41, 38], chord: [48, 52, 55] }, // C
    { root: -2, bass: [34, 34, 38, 41, 38, 36], chord: [46, 50, 53] }, // B♭
    { root: -3, bass: [33, 33, 36, 38, 40, 38], chord: [45, 49, 52] }, // A7
  ];
  const KICK_AIR  = 'X..x..X.x.X...x.'; // Agile aerial rock-hop bounce!
  const SNARE_AIR = '....X.......X...';
  const RIFF_AIR  = [5, 7, 10, 7, 8, 7, 5, 3, 5, 7, 10, 12, 10, 8, 7, 5];
  const BASS_ST   = [0, 3, 6, 10, 12, 14];

  for (let k = 0; ; k++) {
    const t = 13.30 + k * T.s16;
    if (t >= 20.38) break;
    if (T.inHitstop(t)) continue;
    const st = k % 16;
    const barIdx = Math.floor(k / 16);
    const ch = PROG2[barIdx % 4];
    const inFinalRush = (t >= 19.55); // Build into 20.40s overhead cleave!

    if (inFinalRush) {
      const u = clamp((t - 19.55) / 0.82, 0, 1);
      M(t, I.taiko(r, { f0: 76 + 56 * u, vel: lerp(0.7, 1.0, u), decay: 0.14, slap: 0.94 }), 0.44, st % 2 ? 0.26 : -0.26, 0.22);
      M(t, crackSnare(r, { vel: lerp(0.65, 1.0, u), decay: 0.095 }), 0.42, st % 2 ? -0.22 : 0.22, 0.2);
      M(t, shamisen(r, { freq: mtof(deg(5 + (k % 8), 62)), dur: 0.22, vel: 1.0 }), 0.28, st % 2 ? 0.4 : -0.4, 0.22);
      continue;
    }

    if (KICK_AIR[st] !== '.') {
      const v = KICK_AIR[st] === 'X' ? 1.0 : 0.72;
      M(t, punchKick(r, { vel: v, f0: 48, dur: 0.21 }), 0.62, 0, 0.05);
      M(t, I.taiko(r, { f0: 57, vel: v * 0.84, decay: 0.26, slap: 0.55 }), 0.38, r.range(-0.1, 0.1), 0.22);
    }
    if (SNARE_AIR[st] === 'X') {
      M(t, crackSnare(r, { vel: 1.0, decay: 0.135 }), 0.52, 0, 0.22);
      M(t, I.taiko(r, { f0: 126, vel: 0.88, decay: 0.14, slap: 0.92 }), 0.25, 0.16, 0.2);
    } else if (st === 7 || st === 15) {
      M(t, crackSnare(r, { vel: 0.45, decay: 0.075, tone: 220 }), 0.26, -0.16, 0.16);
    }

    // Agile hi-hats + offbeat shime-daiko + sparkling 32nd aerial accents
    M(t, hihat(r, { vel: st % 2 === 0 ? 0.88 : 0.52, open: st === 6 || st === 14 }), 0.155, st % 2 ? 0.24 : -0.22, 0.1);
    if (st % 2 === 1) M(t, I.taiko(r, { f0: 380, vel: 0.68, decay: 0.04, slap: 1.0 }), 0.12, -0.32, 0.14);
    if (t >= 16.0 && st % 4 === 0) M(t + T.s32, hihat(r, { vel: 0.46, dur: 0.03 }), 0.11, 0.26, 0.06);

    // Syncopated agile aerial bassline
    const bIdx = BASS_ST.indexOf(st);
    if (bIdx >= 0) {
      M(t, combatBass(r, {
        note: ch.bass[bIdx] + (bIdx === 3 ? 12 : 0),
        dur: bIdx === 0 || bIdx === 2 ? 0.28 : 0.19,
        vel: 0.95, cut0: 2450, cut1: 290, grit: 2.38,
      }), 0.41, 0, 0.08);
    }

    // High-flying rhythmic Tsugaru-shamisen arpeggio + brass stabs
    const m = deg(ch.root + RIFF_AIR[st], 62);
    M(t, shamisen(r, { freq: mtof(m), dur: 0.28, t60: 0.48, vel: st % 4 === 0 ? 1.0 : 0.74, bachi: 0.94 }), 0.27, st % 2 ? 0.38 : -0.38, 0.22);
    if (st === 0 || st === 6) {
      M(t, epicBrass(r, { notes: ch.chord, dur: 0.22, att: 0.016, rel: 0.13, cut0: 650, cutPk: 2650, cutSus: 1100, voices: 3 }), st === 0 ? 0.26 : 0.20, st === 0 ? -0.18 : 0.18, 0.22);
    }
  }

  // Soaring high-flying anime synth/erhu lead across S06_aerial_squad (13.30–20.30s)
  const aerialLead = [
    [0.0, 0.5, 74, 72], [0.5, 0.5, 77], [1.0, 1.0, 79], [2.0, 0.5, 81], [2.5, 0.5, 79],
    [3.0, 1.0, 77], [4.0, 0.5, 76], [4.5, 0.5, 79], [5.0, 1.0, 81], [6.0, 0.5, 84],
    [6.5, 0.5, 81], [7.0, 1.0, 79],
    [8.0, 0.5, 81, 79], [8.5, 0.5, 84], [9.0, 1.0, 86], [10.0, 0.5, 88], [10.5, 0.5, 86],
    [11.0, 0.5, 84], [11.5, 0.5, 81], [12.0, 1.0, 86], [13.0, 0.5, 88], [13.5, 0.5, 89],
    [14.0, 2.3, 93],
  ].map(([b, len, m, grace]) => ({ t: b * T.beat, dur: len * T.beat, m, grace }));
  M(13.30, actionLead(r, { notes: aerialLead, vel: 0.95 }), 0.25, -0.08, 0.30);

  // 20.40–23.00s: 20.40s HEAVY IMPACT DROP -> plateau crash -> coiled build into Act III!
  M(20.40, epicBrass(r, { notes: [38, 45, 50, 57, 62], dur: 1.35, att: 0.018, rel: 0.45, cut0: 850, cutPk: 3400, cutSus: 1050 }), 0.34, 0, 0.36);
  M(20.40, I.cymbal(r, { dur: 2.3, vel: 1.0 }), 0.17, 0, 0.38);
  M(20.40, I.taiko(r, { f0: 46, vel: 1.0, decay: 0.65, slap: 0.65 }), 0.52, 0, 0.36);
  M(20.58, reeseBass(r, { note: 38, dur: 1.45, att: 0.05, rel: 0.35, vel: 0.90, cut0: 900, cut1: 240 }), 0.28, 0, 0.12);
  M(21.40, I.taiko(r, { f0: 48, vel: 0.92, decay: 0.52, slap: 0.55 }), 0.48, 0, 0.34); // Boulders slam plateau!
  // Coiled rising shamisen pulse (22.25–22.98s) leading straight into Act III starburst!
  for (let k = 0; k < 7; k++) {
    const t = 22.25 + k * T.s16;
    if (t >= 22.98) break;
    const u = k / 6;
    M(t, shamisen(r, { freq: mtof(deg(k % 4, 50)), dur: 0.26, vel: lerp(0.55, 1.0, u), bachi: 0.95 }), 0.24, k % 2 ? 0.28 : -0.28, 0.22);
    if (k % 2 === 0) M(t, I.taiko(r, { f0: 95 + 30 * u, vel: lerp(0.5, 0.95, u), decay: 0.14, slap: 0.85 }), 0.32, 0, 0.2);
  }
}

// ============================================================================
//  ACT III (23.00 – 35.00s): Double-Time War Drums & Shamisen Clone Wave Blitz
//  (23.15s Starburst!) × 26.85s Breaker Dual-Cleave × 29.75s Lancer Rail-Shot
//  × Frantic 3v4 Full-Squad Team Brawl (30.5–34.8s)!
// ============================================================================
function act3(T, M, r) {
  // 23.00–23.58s: Radiant 8-point starburst flash -> shamisen tremolo snap into 23.60s blitz!
  M(23.05, I.strings(r, { notes: [50, 57, 62, 69], dur: 0.56, att: 0.32, rel: 0.04, trem: 16, tremEnd: 22, tremDepth: 0.65, cutoff: 1600, cutoffEnd: 5600, hpf: 160 }), 0.26, 0, 0.30);
  M(23.15, shamisen(r, { freq: mtof(74), dur: 0.45, t60: 0.8, hits: tremHits(r, 0.42, 0.6, 1.0, 19, 27), mute: 0.43 }), 0.28, -0.2, 0.24);
  M(23.38, crackSnare(r, { vel: 0.82, decay: 0.08 }), 0.38, -0.2, 0.18);
  M(23.49, crackSnare(r, { vel: 0.96, decay: 0.08 }), 0.42, 0.2, 0.18);

  // Downbeat crashes marking key Act III phase escalations!
  M(23.60, I.cymbal(r, { dur: 2.1, vel: 1.0 }), 0.17, 0, 0.35);  // Wave 1 blitz launch
  M(26.85, epicBrass(r, { notes: [34, 41, 46, 53], dur: 0.85, att: 0.016, rel: 0.28, cut0: 750, cutPk: 3400, cutSus: 1050 }), 0.34, 0.15, 0.36); // #3 Breaker dual-cleave!
  M(26.85, I.cymbal(r, { dur: 1.9, vel: 0.95 }), 0.16, 0.15, 0.36);
  M(29.75, epicBrass(r, { notes: [33, 40, 45, 52, 57], dur: 0.68, att: 0.014, rel: 0.22, cut0: 900, cutPk: 3800, cutSus: 1200 }), 0.34, 0, 0.34); // #4 Lancer rail-shot stinger!
  M(30.55, I.cymbal(r, { dur: 2.2, vel: 1.0 }), 0.17, 0, 0.36);  // 3v4 FULL TEAM BRAWL!
  M(33.40, epicBrass(r, { notes: [38, 45, 50, 56], dur: 0.82, att: 0.018, rel: 0.25, cut0: 700, cutPk: 3100, cutSus: 1000 }), 0.30, 0, 0.34); // Breaker+Codex clash_big!

  const PROG3 = [
    { root: 0,  bass: 38, arp: [0, 2, 3, 5, 7, 5, 3, 2, 5, 7, 8, 10, 8, 7, 5, 3], chord: [50, 53, 57] },
    { root: -1, bass: 36, arp: [0, 2, 4, 5, 7, 5, 4, 2, 4, 5, 7, 9,  7, 5, 4, 2], chord: [48, 52, 55] },
    { root: -2, bass: 34, arp: [0, 3, 5, 7, 8, 7, 5, 3, 5, 7, 8, 10, 8, 7, 5, 3], chord: [46, 50, 53] },
    { root: -3, bass: 33, arp: [0, 2, 5, 7, 8, 7, 5, 4, 5, 7, 8, 10, 12, 10, 8, 7], chord: [45, 49, 52] },
  ];
  const KICK3  = 'X..x..X...X.x.x.';
  const SNARE3 = '....X.......X..x';

  for (let k = 0; ; k++) {
    const t = 23.60 + k * T.s16;
    if (t >= 34.82) break;
    if (T.inHitstop(t)) continue; // Respects 26.85–27.00 Breaker hitstop!
    const st = k % 16;
    const barIdx = Math.floor(k / 16);
    const p = PROG3[barIdx % 4];

    // 27.00–27.60s: Breaker dual-clone shatter slow-mo breath!
    if (t >= 27.00 && t < 27.60) {
      if (st % 4 === 0) {
        M(t, I.taiko(r, { f0: 46, vel: 0.90, decay: 0.55, slap: 0.4 }), 0.44, 0, 0.36);
        M(t, combatBass(r, { note: 34, dur: 0.42, vel: 0.85, cut0: 580, cut1: 200, grit: 1.9 }), 0.32, 0, 0.14);
      }
      continue;
    }

    const inLancerFill = (t >= 30.10 && t < 30.52);
    const inTeamBrawl  = (t >= 30.52 && t < 34.45);
    const inOutroBrake = (t >= 34.45);

    if (inOutroBrake) {
      // Smooth 0.65s rising taiko/shime roll + low brass swell bridging Act III brawl -> Act IV 35.10s drop!
      const bu = clamp((t - 34.45) / 0.65, 0, 1);
      M(t, I.taiko(r, { f0: lerp(62, 108, bu), vel: lerp(0.58, 1.0, bu), decay: 0.16, slap: lerp(0.55, 0.95, bu) }), 0.36, st % 2 ? 0.22 : -0.22, 0.28);
      if (bu > 0.35) {
        M(t + T.s32, crackSnare(r, { vel: lerp(0.45, 0.92, bu), decay: 0.085, tone: 195 }), 0.30, st % 2 ? -0.20 : 0.20, 0.22);
      }
      if (st % 2 === 0) {
        M(t, combatBass(r, { note: p.bass, dur: T.s16 * 1.6, vel: lerp(0.75, 0.95, bu), cut0: lerp(1600, 750, bu), cut1: 240, grit: 2.0 }), 0.32, 0, 0.12);
      }
      continue;
    }

    if (inLancerFill) {
      const u = clamp((t - 30.10) / 0.42, 0, 1);
      M(t, crackSnare(r, { vel: lerp(0.6, 1.0, u), decay: 0.085 }), 0.42, st % 2 ? 0.24 : -0.24, 0.2);
      M(t, I.taiko(r, { f0: 96 + 44 * u, vel: lerp(0.65, 1.0, u), decay: 0.13, slap: 0.95 }), 0.40, st % 2 ? -0.22 : 0.22, 0.2);
      continue;
    }

    // Blistering double-time war drums!
    if (KICK3[st] !== '.') {
      const v = KICK3[st] === 'X' ? 1.0 : 0.75;
      M(t, punchKick(r, { vel: v, f0: 49, dur: 0.19 }), 0.62, 0, 0.05);
      M(t, I.taiko(r, { f0: 56, vel: v * 0.88, decay: 0.24, slap: 0.65 }), 0.40, r.range(-0.12, 0.12), 0.22);
    }
    if (SNARE3[st] !== '.') {
      const v = SNARE3[st] === 'X' ? 1.0 : 0.56;
      M(t, crackSnare(r, { vel: v, decay: 0.125, tone: 215 }), 0.52, 0, 0.2);
      if (inTeamBrawl && SNARE3[st] === 'X') M(t, I.taiko(r, { f0: 128, vel: 0.9, decay: 0.14, slap: 0.95 }), 0.28, -0.18, 0.2);
    }

    // Relentless 16th + 32nd double-time hi-hats!
    M(t, hihat(r, { vel: st % 2 === 0 ? 0.92 : 0.58, open: st === 6 || st === 14 }), 0.16, st % 2 ? 0.28 : -0.24, 0.08);
    if (st % 2 === 0 || inTeamBrawl) {
      M(t + T.s32, hihat(r, { vel: 0.48, dur: 0.032 }), 0.125, st % 2 ? -0.26 : 0.28, 0.06);
    }

    // Octave-pumping 8th-note aggressive bassline!
    if (st % 2 === 0) {
      const oct = (st % 4 === 2) ? 12 : 0;
      M(t, combatBass(r, {
        note: p.bass + oct, dur: T.s16 * 1.75, vel: oct ? 0.84 : 0.96,
        cut0: inTeamBrawl ? 2650 : 2450, cut1: 310, grit: 2.4, fDecay: 0.065,
      }), 0.40, 0, 0.08);
    }

    // Fiery virtuosic 16th-note arpeggiated Tsugaru-shamisen!
    const noteMidi = deg(p.root + p.arp[st], 62);
    M(t, shamisen(r, {
      freq: mtof(noteMidi), dur: 0.25, t60: 0.44,
      vel: (st % 4 === 0) ? 1.0 : 0.78, bachi: 0.96, sawari: 0.32,
    }), 0.28, lerp(-0.46, 0.46, (st % 8) / 7), 0.22);

    // During 3v4 Full-Squad Brawl (30.5–34.4s), Codex's dark brass stabs collide with Claude's shamisen!
    if (inTeamBrawl && (st === 0 || st === 6 || st === 12)) {
      M(t, epicBrass(r, { notes: p.chord, dur: 0.20, att: 0.015, rel: 0.12, cut0: 700, cutPk: 2800, cutSus: 1150, voices: 3 }), 0.24, st === 6 ? 0.25 : -0.25, 0.22);
    }
  }

  // Fiery anime lead melody riding Wave 1/2 (23.60–26.80s) & the frantic 3v4 Brawl (30.55–34.35s)
  const waveLead = [
    [0.0, 0.5, 81, 79], [0.5, 0.5, 84], [1.0, 1.0, 86], [2.0, 0.5, 88], [2.5, 0.5, 86],
    [3.0, 0.5, 84], [3.5, 0.5, 81], [4.0, 1.0, 79], [5.0, 0.5, 81], [5.5, 0.5, 84],
    [6.0, 1.4, 86],
  ].map(([b, len, m, grace]) => ({ t: b * T.beat, dur: len * T.beat, m, grace }));
  M(23.60, actionLead(r, { notes: waveLead, vel: 0.95 }), 0.25, 0.08, 0.30);

  const brawlLead = [
    [0.0, 0.5, 86, 84], [0.5, 0.5, 89], [1.0, 1.0, 91], [2.0, 0.5, 89], [2.5, 0.5, 86],
    [3.0, 0.5, 84], [3.5, 0.5, 86], [4.0, 1.0, 88], [5.0, 0.5, 89], [5.5, 0.5, 91],
    [6.0, 1.5, 93], [7.5, 1.2, 91],
  ].map(([b, len, m, grace]) => ({ t: b * T.beat, dur: len * T.beat, m, grace }));
  M(30.55, actionLead(r, { notes: brawlLead, vel: 0.98 }), 0.26, -0.06, 0.30);
}

// ============================================================================
//  ACT IV (35.00 – 46.00s): 35.10s Midnight-Indigo Brass/Choir & Deep Taiko
//  Squad Relay (35.4–39.9s) → Dramatic Persistence Drop-Out Tension (40.8–43.4s)
//  → Triumphant Dark-Epic Swell at 43.50s Second Command Tether!
// ============================================================================
function act4(T, M, r) {
  // -------------------------------------------------------------------------
  //  35.10 – 40.80s (S09_squad_relay): Midnight-Indigo 4-Role Squad Relay Combo!
  // -------------------------------------------------------------------------
  const RELAY_SEGS = [
    { t0: 35.10, t1: 37.85, bass: 38, brass: [38, 45, 50, 53], choir: [50, 53, 57, 63] }, // Dm(♭9)
    { t0: 37.85, t1: 40.75, bass: 39, brass: [39, 46, 51, 55], choir: [51, 55, 58, 62] }, // E♭maj7 dark
  ];
  for (const s of RELAY_SEGS) {
    const dur = s.t1 - s.t0;
    M(s.t0, reeseBass(r, { note: s.bass, dur, att: 0.06, rel: 0.16, vel: 0.96, cut0: 360, cut1: 740 }), 0.29, 0, 0.12);
    M(s.t0, epicBrass(r, {
      notes: s.brass, dur, att: 0.10, rel: 0.20, vel: 0.94,
      cut0: 340, cutPk: 1950, cutSus: 1100, voices: 4, detune: 12,
    }), 0.25, 0, 0.36);
    M(s.t0 + 0.05, I.choir(r, {
      notes: s.choir, dur: dur - 0.05, att: 0.38, rel: 0.28,
      vowel: 'oh', voices: 5, detune: 16, vel: 0.92,
    }), 0.18, 0, 0.50);
  }

  // Heavy dark half-time war taiko ostinato driving the 4-role relay (35.10–40.40s)
  const HT_KICK = 'X.....x...X.....';
  const HT_SLAM = '........X.......';
  for (let k = 0; ; k++) {
    const t = 35.10 + k * T.s16;
    if (t >= 40.40) break;
    if (T.inHitstop(t)) continue; // Respects 38.80–38.94 Breaker decoy slam hitstop!
    const st = k % 16;
    if (t >= 39.20) {
      // Decelerating recoil into 39.90s blade_brake & 40.80s dramatic drop-out!
      if (st === 0 || st === 8) M(t, I.taiko(r, { f0: 46, vel: 0.78, decay: 0.52, slap: 0.4 }), 0.40, 0, 0.36);
      continue;
    }
    if (HT_KICK[st] !== '.') {
      const v = HT_KICK[st] === 'X' ? 1.0 : 0.78;
      M(t, punchKick(r, { vel: v, f0: 43, dur: 0.28 }), 0.56, 0, 0.08);
      M(t, I.taiko(r, { f0: 48, vel: v * 0.95, decay: 0.46, slap: 0.48 }), 0.46, 0, 0.34);
    }
    if (HT_SLAM[st] === 'X') {
      M(t, crackSnare(r, { vel: 1.0, decay: 0.24, tone: 165 }), 0.46, 0, 0.40);
      M(t, I.taiko(r, { f0: 92, vel: 1.0, decay: 0.26, slap: 0.9 }), 0.40, 0, 0.35);
    }
    if (st % 2 === 0) M(t, hihat(r, { vel: st % 4 === 0 ? 0.70 : 0.38, open: st === 14 }), 0.11, st % 4 ? 0.32 : -0.32, 0.16);
  }

  // Precision dark brass war-horn stabs punctuating EVERY step of the 4-role relay!
  for (const [ts, notes] of [
    [35.40, [38, 45, 50]],          // Command Tether #1
    [36.15, [39, 46, 51]],          // Relay 1: #4 Lancer rail-pin!
    [37.00, [38, 44, 50]],          // Relay 2: #2 Twin-Blade uppercut!
    [37.85, [34, 41, 46, 53]],      // Relay 3: #1 Shield buckler slam!
    [38.80, [33, 40, 45, 52, 57]],  // Relay 4: #3 Breaker greatsword smash!
  ]) {
    M(ts, epicBrass(r, { notes, dur: 0.38, att: 0.018, rel: 0.20, cut0: 550, cutPk: 2900, cutSus: 1100 }), 0.30, 0.15, 0.32);
  }

  // -------------------------------------------------------------------------
  //  40.80 – 43.45s (S10_persistence Part 1): DRAMATIC DROP-OUT TENSION!
  //  Stripped back so the audience feels the chill: all 4 Codex spirits
  //  survived intact & lock into diamond formation (41.90 & 42.15 armor_lock)!
  // -------------------------------------------------------------------------
  M(40.80, I.drone(r, { notes: [38, 45], dur: 2.65, att: 0.25, rel: 0.18, cutoff: 260, hpf: 42, sub: 0.55 }), 0.20, 0, 0.35);
  M(40.90, I.strings(r, { notes: [62, 63, 69], dur: 2.55, att: 0.65, rel: 0.15, cutoff: 1450, cutoffEnd: 2400, vib: 0.05, hpf: 240 }), 0.095, 0, 0.58);
  // Slow cold ominous heartbeat taikos + icy spatial void glints
  M(41.10, I.taiko(r, { f0: 44, vel: 0.72, decay: 0.62, slap: 0.22 }), 0.36, 0, 0.42);
  M(42.15, I.taiko(r, { f0: 44, vel: 0.78, decay: 0.62, slap: 0.26 }), 0.38, 0, 0.42);
  M(43.00, I.taiko(r, { f0: 46, vel: 0.85, decay: 0.45, slap: 0.42 }), 0.40, 0, 0.38);

  // Cold glassy spatial-void chime glints drifting stereo across Act IV
  for (let t = 35.60; t < 45.40; t += r.range(0.38, 0.68)) {
    const note = r.pick([74, 75, 79, 81, 86, 87]); // D Phrygian eerie chimes
    M(t, I.bell(r, { freq: mtof(note), vel: r.range(0.35, 0.78), t60: 2.0, bright: 0.85 }), 0.045, r.bi() * 0.85, 0.68);
  }

  // -------------------------------------------------------------------------
  //  43.50 – 46.00s (S10_persistence Part 2): COMMAND #2 -> RELENTLESS SURGING
  //  140 BPM 4-VECTOR TACTICAL DEATH-RUSH FORCING CLAUDE SKYWARD AT 46.00s!
  // -------------------------------------------------------------------------
  // 43.50s Command Tether #2 ignition + surging dark brass/choir/Reese bed
  M(43.50, epicBrass(r, {
    notes: [33, 40, 45, 52, 57], dur: 0.36, att: 0.015, rel: 0.14, vel: 1.0,
    cut0: 650, cutPk: 3400, cutSus: 1800, voices: 4, detune: 12,
  }), 0.32, 0.12, 0.34);
  M(43.50, reeseBass(r, { note: 33, dur: 1.35, att: 0.05, rel: 0.12, vel: 0.96, cut0: 520, cut1: 1200 }), 0.20, 0, 0.10);
  M(44.85, reeseBass(r, { note: 34, dur: 1.15, att: 0.03, rel: 0.08, vel: 0.98, cut0: 760, cut1: 1500 }), 0.22, 0, 0.10);
  M(43.80, epicBrass(r, {
    notes: [33, 40, 45, 52, 57, 61], dur: 2.18, att: 0.08, rel: 0.08, vel: 1.0,
    cut0: 600, cutPk: 3200, cutSus: 2100, voices: 4, detune: 13,
  }), 0.23, 0, 0.36);
  M(43.80, I.choir(r, {
    notes: [45, 52, 57, 61, 64], dur: 2.18, att: 0.22, rel: 0.08,
    vowel: 'ah', voices: 5, detune: 15, vel: 1.0,
  }), 0.20, 0, 0.44);

  // Pinpoint tactical accents locked to every beat of the 4-way converging death-rush!
  M(43.85, I.cymbal(r, { dur: 1.9, vel: 1.0 }), 0.17, 0, 0.36); // 43.85s: ALL 4 SPECIALISTS EXPLODE FORWARD!
  M(43.85, I.taiko(r, { f0: 46, vel: 1.0, decay: 0.42, slap: 0.7 }), 0.52, 0, 0.32);
  M(44.35, epicBrass(r, { notes: [38, 45, 50, 57, 62], dur: 0.32, att: 0.012, rel: 0.14, cut0: 850, cutPk: 3700, cutSus: 1400, voices: 3 }), 0.30, 0.22, 0.30); // 44.35s: Lancer rail-shot lane pin!
  M(44.85, epicBrass(r, { notes: [34, 41, 46, 53, 58], dur: 0.42, att: 0.014, rel: 0.16, cut0: 750, cutPk: 3600, cutSus: 1500, voices: 4 }), 0.32, -0.18, 0.32); // 44.85s: Closing jaws!
  M(44.85, I.taiko(r, { f0: 48, vel: 1.0, decay: 0.38, slap: 0.78 }), 0.50, -0.22, 0.30);
  M(44.85, I.taiko(r, { f0: 54, vel: 0.96, decay: 0.38, slap: 0.78 }), 0.48, 0.22, 0.30);
  M(45.55, epicBrass(r, { notes: [33, 40, 45, 52, 61], dur: 0.42, att: 0.012, rel: 0.08, cut0: 950, cutPk: 3900, cutSus: 2200, voices: 4 }), 0.34, 0, 0.32); // 45.55s: Desperate parry -> skyward launch!
  M(45.55, I.cymbal(r, { dur: 0.65, vel: 0.95 }), 0.15, 0, 0.30);

  // Relentless surging 140 BPM accelerating taiko/shime roll + urgent shamisen ostinato (43.80–45.98s)!
  const RUSH_ARP = [0, 3, 5, 7, 5, 3, 7, 8, 5, 7, 8, 10, 8, 7, 10, 12];
  const RUSH_KICK = 'X..x..X.x.X.x.X.';
  for (let k = 0; ; k++) {
    const t = 43.80 + k * T.s16;
    if (t >= 45.97) break;
    const st = k % 16;
    const u = clamp((t - 43.80) / 2.17, 0, 1);
    const inFinalRocket = (t >= 45.55);

    // Accelerating war taiko + shime-daiko roll
    M(t, I.taiko(r, { f0: 66 + 62 * u, vel: lerp(0.72, 1.0, u), decay: 0.14, slap: 0.94 }), 0.44, st % 2 ? 0.28 : -0.28, 0.24);
    M(t, I.taiko(r, { f0: 365 + 45 * u, vel: lerp(0.65, 1.0, u), decay: 0.04, slap: 1.0 }), 0.14, st % 2 ? -0.34 : 0.34, 0.14);
    if (t >= 44.85) {
      // Double-time 32nd taiko/shime subdivision ratcheting up urgency into 46.00s!
      M(t + T.s32, I.taiko(r, { f0: 98 + 42 * u, vel: lerp(0.65, 1.0, u), decay: 0.10, slap: 0.96 }), 0.36, st % 2 ? -0.22 : 0.22, 0.20);
      M(t + T.s32, I.taiko(r, { f0: 395, vel: lerp(0.55, 0.95, u), decay: 0.035, slap: 1.0 }), 0.12, st % 2 ? 0.32 : -0.32, 0.12);
    }

    // Driving breakbeat kick & snare escalating into final 32nd rocket roll at 45.55s!
    if (inFinalRocket) {
      const ru = clamp((t - 45.55) / 0.42, 0, 1);
      M(t, crackSnare(r, { vel: lerp(0.85, 1.0, ru), decay: 0.085, tone: 220 }), 0.48, st % 2 ? 0.26 : -0.26, 0.20);
      M(t + T.s32, crackSnare(r, { vel: lerp(0.78, 1.0, ru), decay: 0.075, tone: 230 }), 0.42, st % 2 ? -0.24 : 0.24, 0.18);
    } else {
      if (RUSH_KICK[st] !== '.') M(t, punchKick(r, { vel: RUSH_KICK[st] === 'X' ? 1.0 : 0.78, f0: 47, dur: 0.20 }), 0.60, 0, 0.05);
      if (st === 4 || st === 12 || (t >= 44.85 && st % 4 === 2)) {
        M(t, crackSnare(r, { vel: lerp(0.82, 1.0, u), decay: 0.12, tone: 210 }), 0.48, 0, 0.22);
      }
    }
    M(t, hihat(r, { vel: 0.88, open: st === 6 || st === 14 }), 0.15, st % 2 ? 0.26 : -0.26, 0.08);
    M(t + T.s32, hihat(r, { vel: 0.52, dur: 0.03 }), 0.12, st % 2 ? -0.26 : 0.26, 0.06);

    // Urgent ascending 16th-note shamisen ostinato climbing toward Claude's desperate launch!
    const lift = t >= 44.85 ? 5 : 0;
    const smMidi = deg(RUSH_ARP[st] + lift, 62);
    M(t, shamisen(r, { freq: mtof(smMidi), dur: 0.24, t60: 0.42, vel: lerp(0.82, 1.0, u), bachi: 0.98, sawari: 0.35 }), 0.28, st % 2 ? 0.42 : -0.42, 0.22);

    // Syncopated dark combat bass pulse locking with the rush
    if (st % 2 === 0) {
      const bNote = (t >= 44.85 ? 34 : 33) + (st % 4 === 2 ? 12 : 0);
      M(t, combatBass(r, { note: bNote, dur: T.s16 * 1.7, vel: 0.94, cut0: lerp(1800, 2900, u), cut1: 300, grit: 2.45 }), 0.36, 0, 0.08);
    }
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
  //  54.50 – 57.80s (S13_recall): Serene ambient + delicate koto & strings!
  //  Calm sequential 4-spirit recall (55.60, 55.95, 56.30, 56.65 -> 57.15 shut)
  // -------------------------------------------------------------------------
  // Whisper-soft ghostly pad & silky high strings
  M(54.55, I.drone(r, { notes: [50, 57], dur: 2.95, att: 0.6, rel: 0.35, cutoff: 260, hpf: 90, sub: 0 }), 0.075, 0, 0.5);
  M(54.70, I.strings(r, { notes: [62, 69, 74], dur: 2.55, att: 0.85, rel: 0.45, cutoff: 1450, cutoffEnd: 900, vib: 0.05, hpf: 240 }), 0.070, 0, 0.62);

  // Delicate haunting koto (zheng) + guqin recall motif synced to the 4 spirits returning!
  const kNote = (t, m, vel, pan, opts = {}) =>
    M(t, I.pluck(r, Object.assign({ body: 'zheng', freq: mtof(m), dur: 2.2, t60: 2.8, vel }, opts)), 0.34, pan, 0.54);
  const qNote = (t, m, vel, pan, opts = {}) =>
    M(t, I.pluck(r, Object.assign({ body: 'qin', freq: mtof(m), dur: 2.2, t60: 3.0, vel }, opts)), 0.36, pan, 0.52);

  qNote(54.68, 62, 0.90, -0.18, { bend: yin(0.32, 0.16) });           // D4 (Claude sheathing blade)
  kNote(55.25, 69, 0.76,  0.14, {});                                   // A4 (Codex recall hand seal)
  kNote(55.62, 74, 0.80, -0.22, {});                                   // D5 (#1 Shield recalled)
  kNote(55.97, 77, 0.82,  0.22, { bend: slide(0.08, 0.20, -1) });      // F5 ↘ E5 (#2 Twin-Blade recalled)
  kNote(56.32, 74, 0.78, -0.14, {});                                   // D5 (#3 Breaker recalled)
  qNote(56.67, 62, 0.84,  0.10, { bend: yin(0.22, 0.12) });            // D4 (#4 Lancer recalled)
  M(57.15, I.harmonic(r, { freq: mtof(81), t60: 1.8 }), 0.14, 0.22, 0.62); // A5 glassy 泛音 on portal_shut!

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
