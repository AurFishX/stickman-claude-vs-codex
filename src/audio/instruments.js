'use strict';
// ============================================================================
//  instruments.js — synthesized instrument voices (no samples).
//  Each returns a mono Float32Array or a stereo {L, R}, peak-normalised to
//  `vel` so the score can treat `gain` as a mix fader.
//
//    pluck     Karplus–Strong string with body resonances (古筝 / 琵琶 / 古琴)
//    harmonic  古琴/古筝 泛音 — glassy flageolet partials
//    strings   PolyBLEP-saw string section (sustain / tremolo / spiccato)
//    choir     formant-filtered saw ensemble ("ah" / "oh" / "oo")
//    drone     filtered detuned saws + sub, slow breathing filter
//    dizi      笛子: additive tone + breath noise, grace notes, vibrato, falls
//    taiko     pitched membrane (circular-plate modes) + slap + stick click
//    snare / woodblock / cymbal(镲) / gong(大锣) / bell / metal (modal bank)
// ============================================================================
const D = require('./dsp');
const { SR, TAU, secs, mtof, clamp, lerp, smooth } = D;
const LN2_12 = Math.LN2 / 12;

// ---------------------------------------------------------------------------
//  Karplus–Strong plucked string
// ---------------------------------------------------------------------------
//  b    : loss-filter blend (0 = bright/metallic, 0.5 = classic dark KS)
//  t60  : decay time of the fundamental
//  pick : pluck position (comb-filters the excitation like a real plectrum)
//  res  : [freq, Q, gain] body/soundboard resonances
const BODIES = {
  zheng: { b: 0.13, t60: 3.2, pick: 0.13, dry: 0.8, res: [[110, 4, 0.5], [235, 4, 0.45], [480, 3, 0.35], [1200, 2.5, 0.25], [2900, 2, 0.12]] },
  pipa:  { b: 0.1,  t60: 1.0, pick: 0.09, dry: 0.75, res: [[260, 4, 0.5], [620, 3.5, 0.45], [1450, 3, 0.35], [3100, 2.5, 0.22]] },
  qin:   { b: 0.36, t60: 4.0, pick: 0.21, dry: 0.75, res: [[88, 4, 0.6], [180, 3.5, 0.5], [390, 3, 0.3], [820, 2.5, 0.15]] },
};
/**
 * o: { freq, dur, body, vel, t60, bright, pick, bend:(t)=>semitones,
 *      hits:[{t, vel}] (re-excitations of the same string → 轮指 tremolo), mute }
 */
function pluck(rng, o) {
  const body = BODIES[o.body || 'zheng'];
  const f0 = o.freq, n = secs(o.dur || 2);
  const hits = o.hits || [{ t: 0, vel: o.vel ?? 0.8 }];
  const b = o.bright ?? body.b;
  const g = Math.pow(0.001, 1 / (f0 * (o.t60 ?? body.t60)));
  const pick = o.pick ?? body.pick;
  const P = Math.max(2, Math.round(SR / f0));
  // excitation: one period of velocity-coloured noise, comb-filtered by pick position
  const exc = new Float32Array(n);
  let maxVel = 0;
  for (const h of hits) {
    maxVel = Math.max(maxVel, h.vel);
    const s0 = Math.round(h.t * SR);
    const a = clamp(0.72 - 0.6 * h.vel, 0.05, 0.9); // harder pluck → brighter
    const tmp = new Float32Array(P); let lp = 0;
    for (let i = 0; i < P; i++) { lp += (1 - a) * (rng.bi() - lp); tmp[i] = lp; }
    const pk = Math.max(1, Math.round(pick * P));
    for (let i = 0; i < P; i++) { const k = s0 + i; if (k >= n) break; exc[k] += h.vel * (tmp[i] - (i >= pk ? tmp[i - pk] : 0)); }
  }
  let size = 1; while (size < Math.ceil((SR / f0) * 2.5) + 8) size <<= 1;
  const buf = new Float32Array(size), mask = size - 1;
  const out = new Float32Array(n);
  const baseD = SR / f0, bend = o.bend;
  const muteAt = o.mute != null ? Math.round(o.mute * SR) : n;
  const gm = Math.pow(0.001, 1 / (f0 * 0.06));
  let w = 0, prev = 0;
  for (let i = 0; i < n; i++) {
    let Dl = bend ? baseD * Math.exp(-bend(i / SR) * LN2_12) : baseD;
    Dl -= b; // the two-point loss filter adds `b` samples of delay
    const x = D.cubicRead(buf, mask, w - Dl);
    const y = (i < muteAt ? g : gm) * ((1 - b) * x + b * prev);
    prev = x;
    const v = y + exc[i];
    buf[w & mask] = v; w++;
    out[i] = v;
  }
  // soundboard: parallel resonators + DC block
  const res = body.res.map(([f, q, gn]) => ({ bq: new D.Biquad('bandpass', f, q), gn }));
  const hp = new D.Biquad('highpass', Math.min(60, f0 * 0.5), 0.7);
  for (let i = 0; i < n; i++) {
    const x = out[i]; let s = x * body.dry;
    for (const r of res) s += r.gn * r.bq.process(x);
    out[i] = hp.process(s);
  }
  D.edgeFade(out, 0.03);
  return D.peakNorm(out, maxVel);
}

// ---------------------------------------------------------------------------
//  Generic modal bank: sum of exponentially-decaying sinusoids, each with an
//  optional slightly detuned "twin" (beating/shimmer).  decays = time constants.
// ---------------------------------------------------------------------------
function metal(rng, o) {
  const { freqs, amps, decays, dur = 1, twin = 0.004, glide, envFn, attack = 0.0004 } = o;
  const n = secs(dur), out = new Float32Array(n);
  for (let k = 0; k < freqs.length; k++) {
    const f = freqs[k];
    if (!(f > 0) || f >= SR * 0.45) continue;
    const reps = twin > 0 ? 2 : 1;
    for (let r = 0; r < reps; r++) {
      const fr = r === 0 ? f : f * (1 + twin * rng.range(0.3, 1));
      const dk = Math.exp(-1 / (decays[k] * SR));
      let e = amps[k] * (r === 0 ? 1 : 0.6), ph = rng.next();
      const len = Math.min(n, Math.ceil(decays[k] * 9 * SR));
      for (let i = 0; i < len; i++) {
        ph += (glide ? fr * glide(i / SR) : fr) / SR;
        out[i] += e * Math.sin(TAU * ph);
        e *= dk;
      }
    }
  }
  const na = secs(attack);
  for (let i = 0; i < Math.min(n, na); i++) out[i] *= i / na;
  if (envFn) for (let i = 0; i < n; i++) out[i] *= envFn(i / SR);
  D.edgeFade(out, 0.01);
  return D.peakNorm(out, o.vel ?? 1);
}

/** Bell / chime: free-bar style inharmonic partials. */
function bell(rng, o) {
  const { freq, vel = 1, t60 = 2, bright = 1 } = o;
  const P = [[1, 1, 1], [2.0, 0.45, 0.7], [2.76, 0.5 * bright, 0.5], [4.07, 0.28 * bright, 0.35], [5.4, 0.3 * bright, 0.25], [8.93, 0.15 * bright, 0.15]];
  return metal(rng, {
    freqs: P.map((p) => freq * p[0]), amps: P.map((p) => p[1]), decays: P.map((p) => (t60 / 6.9) * p[2]),
    dur: o.dur ?? t60 + 0.1, twin: 0.0015, vel, attack: 0.0012,
  });
}

/** 泛音 harmonic: near-pure flageolet with a faint upper partial and finger tick. */
function harmonic(rng, o) {
  const { freq, vel = 1, t60 = 2.6 } = o;
  const tau = t60 / 6.9;
  return metal(rng, {
    freqs: [freq, freq * 2, freq * 3], amps: [1, 0.12, 0.04], decays: [tau, tau * 0.5, tau * 0.3],
    dur: o.dur ?? t60 + 0.2, twin: 0.0008, vel, attack: 0.002,
  });
}

/** Woodblock / rim tick. */
function woodblock(rng, o) {
  const f = o.f ?? 1000;
  return metal(rng, { freqs: [f, f * 2.68, f * 4.1], amps: [1, 0.5, 0.2], decays: [0.022, 0.011, 0.006], dur: 0.2, twin: 0, vel: o.vel ?? 1, attack: 0.0002 });
}

// ---------------------------------------------------------------------------
//  Taiko: pitched membrane. Circular-membrane mode ratios, fast pitch drop at
//  the strike, band-passed skin slap and a short stick click, mild saturation.
// ---------------------------------------------------------------------------
function taiko(rng, o) {
  const f0 = o.f0 ?? 60, vel = o.vel ?? 1, decay = o.decay ?? 0.45, slap = o.slap ?? 0.5;
  const n = secs(decay * 6 + 0.05), out = new Float32Array(n);
  const modes = [[1, 1, 0.8], [1.59, 0.5, 0.45], [2.14, 0.28, 0.3], [2.3, 0.2, 0.25], [2.65, 0.14, 0.2], [2.92, 0.1, 0.16]];
  const ph = modes.map(() => 0), env = modes.map((m) => m[1]), dk = modes.map((m) => Math.exp(-1 / (decay * m[2] * SR)));
  const drop = 0.4 + 0.6 * vel;
  const nz = new D.Biquad('bandpass', 650 * Math.sqrt(f0 / 60), 0.8);
  const ck = new D.Biquad('highpass', 2500, 0.7);
  let pe1 = 1, pe2 = 1;
  const d1 = Math.exp(-1 / (0.018 * SR)), d2 = Math.exp(-1 / (0.12 * SR));
  let es = 1, ec = 1;
  const ds = Math.exp(-1 / (0.016 * SR)), dc = Math.exp(-1 / (0.0025 * SR));
  for (let i = 0; i < n; i++) {
    const pitch = f0 * (1 + drop * pe1 + 0.08 * pe2);
    pe1 *= d1; pe2 *= d2;
    let s = 0;
    for (let m = 0; m < modes.length; m++) {
      ph[m] += (pitch * modes[m][0]) / SR;
      s += env[m] * Math.sin(TAU * ph[m]);
      env[m] *= dk[m];
    }
    const w = rng.bi();
    s += slap * 1.1 * vel * nz.process(w) * es + slap * 0.5 * vel * ck.process(w) * ec;
    es *= ds; ec *= dc;
    out[i] = Math.tanh(1.5 * s * Math.min(1, i / 24));
  }
  D.edgeFade(out, 0.02);
  return D.peakNorm(out, vel);
}

/** Snare-ish small drum (used for rolls). */
function snare(rng, o) {
  const vel = o.vel ?? 1, decay = o.decay ?? 0.09, tone = o.tone ?? 190;
  const n = secs(decay * 6), out = new Float32Array(n);
  const bp = new D.Biquad('bandpass', 3800, 0.6), hp = new D.Biquad('highpass', 1200, 0.7);
  let p1 = 0, p2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    p1 += (tone * (1 + 0.15 * Math.exp(-t / 0.01))) / SR; p2 += (tone * 1.72) / SR;
    const body = (Math.sin(TAU * p1) + 0.5 * Math.sin(TAU * p2)) * Math.exp(-t / 0.04);
    const w = rng.bi();
    const wires = hp.process(bp.process(w)) * 2.2 * Math.exp(-t / decay);
    out[i] = (0.55 * body + wires) * Math.min(1, i / 16);
  }
  D.edgeFade(out, 0.01);
  return D.peakNorm(out, vel);
}

/** 镲 Chinese crash cymbal: dense inharmonic partial bank + sizzle noise. */
function cymbal(rng, o) {
  const vel = o.vel ?? 1, dur = o.dur ?? 2.5, n = secs(dur);
  const out = new Float32Array(n);
  for (let k = 0; k < 64; k++) {
    const f = 420 * Math.pow(9500 / 420, rng.next());
    const tau = rng.range(0.25, 0.9) * dur * 0.35 * Math.pow(1200 / f, 0.25);
    let e = rng.range(0.2, 1) * Math.pow(500 / f, 0.1), ph = rng.next();
    const dk = Math.exp(-1 / (tau * SR)), len = Math.min(n, Math.ceil(tau * 8 * SR));
    for (let i = 0; i < len; i++) { ph += f / SR; out[i] += e * Math.sin(TAU * ph); e *= dk; }
  }
  D.peakNorm(out, 1);
  const hp = new D.Biquad('highpass', 4000, 0.7), bp = new D.Biquad('bandpass', 2200, 0.8);
  for (let i = 0; i < n; i++) {
    const t = i / SR, w = rng.bi();
    out[i] = (out[i] * 0.8 + 0.9 * hp.process(w) * Math.exp(-t / (dur * 0.22)) + 1.5 * bp.process(w) * Math.exp(-t / 0.012)) * Math.min(1, i / 40);
  }
  D.edgeFade(out, 0.05);
  return D.peakNorm(out, vel);
}

/**
 * 大锣 large Chinese gong: ~44 inharmonic modes with twins (shimmer), high
 * modes "bloom" in late (energy cascade), whole pitch sags (the "bwaang").
 */
function gong(rng, o) {
  const f0 = o.f0 ?? 80, vel = o.vel ?? 1, dur = o.dur ?? 6, bend = o.bend ?? -0.028, bloom = o.bloom ?? 1;
  const n = secs(dur), L = new Float32Array(n), R = new Float32Array(n);
  const N = 44;
  const db = Math.exp(-1 / (0.7 * SR));
  for (let k = 0; k < N; k++) {
    const f = f0 * (k === 0 ? 1 : 1 + 0.82 * Math.pow(k, 1.12) * rng.range(0.94, 1.06));
    if (f > 9000) continue;
    const amp = rng.range(0.5, 1) / Math.pow(1 + k, 0.55);
    const tau = dur * 0.3 * Math.pow(f0 / f, 0.5);
    const atk = 0.002 + bloom * 0.6 * Math.pow(k / N, 1.4);
    const pan = rng.range(-0.7, 0.7), gl = Math.cos(((pan + 1) * Math.PI) / 4), gr = Math.sin(((pan + 1) * Math.PI) / 4);
    for (let r = 0; r < 2; r++) {
      const fr = r ? f * (1 + rng.range(0.0006, 0.003)) : f;
      let e = r ? amp * 0.7 : amp, ae = 1, be = 1, ph = rng.next();
      const dk = Math.exp(-1 / (tau * SR)), da = Math.exp(-1 / (atk * SR));
      const len = Math.min(n, Math.ceil(tau * 8 * SR));
      for (let i = 0; i < len; i++) {
        ph += (fr * (1 + bend * (1 - be))) / SR;
        const s = e * (1 - ae) * Math.sin(TAU * ph);
        L[i] += s * gl; R[i] += s * gr;
        e *= dk; ae *= da; be *= db;
      }
    }
  }
  // mallet strike: soft low thump + felt noise
  const lp = new D.Biquad('lowpass', 900, 0.7);
  for (let i = 0; i < Math.min(n, secs(0.3)); i++) {
    const t = i / SR;
    const s = 0.6 * Math.sin(TAU * f0 * 0.5 * t) * Math.exp(-t / 0.08) + 0.5 * lp.process(rng.bi()) * Math.exp(-t / 0.02);
    L[i] += s; R[i] += s;
  }
  for (const x of [L, R]) D.filt(x, 'highpass', 70, 0.7);
  D.edgeFade(L, 0.3); D.edgeFade(R, 0.3);
  D.peakNorm2(L, R, vel);
  return { L, R };
}

// ---------------------------------------------------------------------------
//  Bowed strings (PolyBLEP saw ensemble)
// ---------------------------------------------------------------------------
/**
 * o: { notes[], dur, att, rel, vel, voices, detune(cents), vib(semis), width,
 *      cutoff, cutoffEnd, trem(Hz), tremEnd, tremDepth, glide:(t)=>semis, envFn }
 */
function strings(rng, o) {
  const notes = o.notes, dur = o.dur, att = o.att ?? 0.1, rel = o.rel ?? 0.3, vel = o.vel ?? 1;
  const voices = o.voices ?? 3, detune = o.detune ?? 8, vib = o.vib ?? 0.08, width = o.width ?? 0.7;
  const cut0 = o.cutoff ?? 2500, cut1 = o.cutoffEnd ?? cut0;
  const trem = o.trem ?? 0, tremEnd = o.tremEnd ?? trem, tremDepth = o.tremDepth ?? 0.6;
  const n = secs(dur + rel), L = new Float32Array(n), R = new Float32Array(n);
  const glide = o.glide;
  for (let ni = 0; ni < notes.length; ni++) {
    const f0 = mtof(notes[ni]);
    for (let v = 0; v < voices; v++) {
      const dc = voices > 1 ? ((v / (voices - 1)) * 2 - 1) * detune : 0;
      const f = f0 * Math.pow(2, (dc + rng.range(-1.5, 1.5)) / 1200);
      const vr = rng.range(4.6, 5.8), vp = rng.range(0, TAU);
      let ph = rng.next();
      const pan = clamp(((ni + v) % 2 ? 1 : -1) * width * rng.range(0.35, 1), -1, 1);
      const gl = Math.cos(((pan + 1) * Math.PI) / 4), gr = Math.sin(((pan + 1) * Math.PI) / 4);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let semi = vib ? vib * Math.sin(TAU * vr * t + vp) * Math.min(1, t * 2.5) : 0;
        if (glide) semi += glide(t);
        const dt = (f * Math.exp(semi * LN2_12)) / SR;
        ph += dt; if (ph >= 1) ph -= 1;
        const s = 2 * ph - 1 - D.blep(ph, dt);
        L[i] += s * gl; R[i] += s * gr;
      }
    }
  }
  const fl = new D.SVF(), fr = new D.SVF();
  const hpf = o.hpf ?? 60;
  const hl = new D.Biquad('highpass', hpf), hr = new D.Biquad('highpass', hpf);
  const pl = new D.Biquad('peak', 2800, 1.2, -3), pr = new D.Biquad('peak', 2800, 1.2, -3); // tame saw fizz
  let tph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, u = clamp(t / dur, 0, 1);
    if ((i & 15) === 0) { const fc = cut0 * Math.pow(cut1 / cut0, u); fl.set(fc, 0.65); fr.set(fc, 0.65); }
    let e = o.envFn ? o.envFn(t) : smooth(t / att) * (1 - smooth((t - dur) / rel));
    if (trem > 0) {
      tph += lerp(trem, tremEnd, u) / SR;
      const p = 0.5 - 0.5 * Math.cos(TAU * tph);
      e *= 1 - tremDepth + tremDepth * Math.pow(p, 0.7);
    }
    L[i] = pl.process(hl.process(fl.process(L[i]))) * e;
    R[i] = pr.process(hr.process(fr.process(R[i]))) * e;
  }
  if (hpf > 75) for (const x of [L, R]) D.filt(x, 'highpass', hpf, 0.7); // 4th-order for pads
  D.edgeFade(L, 0.005); D.edgeFade(R, 0.005);
  D.peakNorm2(L, R, vel);
  return { L, R };
}

// ---------------------------------------------------------------------------
//  Choir: detuned saw ensemble → parallel formant band-passes.
// ---------------------------------------------------------------------------
const VOWELS = {
  ah: [[730, 1.0, 90], [1090, 0.55, 110], [2440, 0.25, 160], [3400, 0.1, 200]],
  oh: [[480, 1.0, 80], [820, 0.5, 90], [2600, 0.12, 140], [3300, 0.06, 180]],
  oo: [[320, 1.0, 60], [720, 0.3, 80], [2500, 0.08, 150]],
};
function choir(rng, o) {
  const { notes, dur, att = 0.6, rel = 0.6, vel = 1, vowel = 'ah', voices = 5, detune = 14, vib = 0.18, glide, envFn } = o;
  const n = secs(dur + rel), sL = new Float32Array(n), sR = new Float32Array(n);
  for (let ni = 0; ni < notes.length; ni++) {
    const f0 = mtof(notes[ni]);
    for (let v = 0; v < voices; v++) {
      const dc = voices > 1 ? ((v / (voices - 1)) * 2 - 1) * detune : 0;
      const f = f0 * Math.pow(2, dc / 1200);
      const vr = rng.range(4.4, 5.8), vp = rng.range(0, TAU), dr1 = rng.range(0.1, 0.3), dr2 = rng.range(0.13, 0.37), dp = rng.range(0, TAU);
      let ph = rng.next();
      const right = (ni + v) % 2 === 1, g = rng.range(0.7, 1);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let semi = vib * Math.sin(TAU * vr * t + vp) * Math.min(1, t * 2) + 0.04 * (Math.sin(TAU * dr1 * t + dp) + Math.sin(TAU * dr2 * t));
        if (glide) semi += glide(t);
        const dt = (f * Math.exp(semi * LN2_12)) / SR;
        ph += dt; if (ph >= 1) ph -= 1;
        const s = (2 * ph - 1 - D.blep(ph, dt)) * g;
        if (right) sR[i] += s; else sL[i] += s;
      }
    }
  }
  const fb = VOWELS[vowel];
  const breath = D.pink(n, rng);
  const out = [sL, sR].map((src, c) => {
    const y = new Float32Array(n);
    const bank = fb.map(([F, gn, bw]) => ({ bq: new D.Biquad('bandpass', F, F / bw), gn }));
    const warm = new D.Biquad('lowpass', 700, 0.7);
    for (let i = 0; i < n; i++) {
      const x = src[i] + 0.6 * breath[(i + c * 997) % n];
      let s = 0.12 * warm.process(src[i]);
      for (const b of bank) s += b.gn * b.bq.process(x);
      const t = i / SR;
      y[i] = s * (envFn ? envFn(t) : smooth(t / att) * (1 - smooth((t - dur) / rel)));
    }
    return y;
  });
  const hpf = o.hpf ?? 110;
  for (const x of out) { D.filt(x, 'highpass', hpf, 0.54); D.filt(x, 'highpass', hpf, 1.31); }
  D.edgeFade(out[0], 0.005); D.edgeFade(out[1], 0.005);
  D.peakNorm2(out[0], out[1], vel);
  return { L: out[0], R: out[1] };
}

// ---------------------------------------------------------------------------
//  Drone: detuned saws + sine sub through a slowly breathing low-pass.
// ---------------------------------------------------------------------------
function drone(rng, o) {
  const { notes, dur, att = 1, rel = 0.5, cutoff = 400, vel = 1, lfo = 0.07, hpf = 0, sub = 0.5 } = o;
  const n = secs(dur + rel), L = new Float32Array(n), R = new Float32Array(n);
  const lowest = Math.min(...notes);
  for (const m of notes) {
    const f0 = mtof(m);
    for (let v = 0; v < 2; v++) {
      const f = f0 * Math.pow(2, (v ? 7 : -7) / 1200);
      let ph = rng.next();
      const dt = f / SR;
      const tgt = v ? R : L, oth = v ? L : R;
      for (let i = 0; i < n; i++) {
        ph += dt; if (ph >= 1) ph -= 1;
        const s = 2 * ph - 1 - D.blep(ph, dt);
        tgt[i] += s * 0.8; oth[i] += s * 0.2;
      }
    }
    if (m === lowest && sub > 0) {
      for (let i = 0; i < n; i++) { const s = sub * Math.sin((TAU * f0 * i) / SR); L[i] += s; R[i] += s; }
    }
  }
  const fl = new D.SVF(), fr = new D.SVF(), p = rng.range(0, TAU);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if ((i & 31) === 0) { const fc = cutoff * (1 + 0.35 * Math.sin(TAU * lfo * t + p)); fl.set(fc, 0.9); fr.set(fc * 1.05, 0.9); }
    const e = smooth(t / att) * (1 - smooth((t - dur) / rel));
    L[i] = fl.process(L[i]) * e; R[i] = fr.process(R[i]) * e;
  }
  if (hpf > 0) for (const x of [L, R]) { D.filt(x, 'highpass', hpf, 0.54); D.filt(x, 'highpass', hpf, 1.31); } // keep pads out of the sub region
  D.edgeFade(L, 0.01); D.edgeFade(R, 0.01);
  D.peakNorm2(L, R, vel);
  return { L, R };
}

// ---------------------------------------------------------------------------
//  Dizi 笛子 (bamboo flute). Notes: [{t, dur, m, grace?, fall?, vel?}]
//  Legato line with portamento, tongued attacks (chiff), delayed vibrato,
//  breath noise tracking the pitch and a membrane (笛膜) "buzz" when loud.
// ---------------------------------------------------------------------------
function dizi(rng, o) {
  const notes = o.notes;
  const end = Math.max(...notes.map((x) => x.t + x.dur)) + 0.25;
  const n = secs(end), pitch = new Float32Array(n).fill(-1), amp = new Float32Array(n), chiff = [];
  for (let k = 0; k < notes.length; k++) {
    const nt = notes[k], prev = notes[k - 1], next = notes[k + 1];
    const legIn = prev && Math.abs(prev.t + prev.dur - nt.t) < 0.02;
    const legOut = next && Math.abs(nt.t + nt.dur - next.t) < 0.02;
    if (!legIn || nt.grace != null) chiff.push(nt.t);
    const s0 = Math.round(nt.t * SR), s1 = Math.round((nt.t + nt.dur) * SR), sEnd = Math.min(n, s1 + (legOut ? 0 : secs(0.09)));
    for (let i = s0; i < sEnd; i++) {
      const tt = i / SR - nt.t;
      let m = nt.m;
      if (nt.grace != null && tt < 0.055) m = nt.grace;
      if (nt.dur >= 0.4) m += 0.2 * Math.sin(TAU * 5.6 * tt) * smooth((tt - 0.18) / 0.3);
      if (nt.fall && tt > nt.dur - 0.25) m -= 3 * smooth((tt - (nt.dur - 0.25)) / 0.25);
      pitch[i] = m;
      let a = legIn ? lerp(0.7, 1, smooth(tt / 0.03)) : smooth(tt / 0.035);
      a *= 0.85 + 0.15 * smooth(tt / Math.max(0.2, nt.dur));
      if (!legOut) a *= 1 - smooth((tt - nt.dur) / 0.09);
      else if (tt > nt.dur - 0.03) a *= lerp(1, 0.78, (tt - (nt.dur - 0.03)) / 0.03);
      if (nt.fall) a *= 1 - smooth((tt - (nt.dur - 0.22)) / 0.22);
      amp[i] = Math.max(amp[i], a * (nt.vel ?? 1));
    }
  }
  // fill silent gaps with neighbouring pitch so glides start from a sensible place
  let last = notes[0].m;
  for (let i = 0; i < n; i++) { if (pitch[i] < 0) pitch[i] = last; else last = pitch[i]; }
  const out = new Float32Array(n);
  const br = new D.SVF(), ch = new D.Biquad('bandpass', 3000, 1.2), hp = new D.Biquad('highpass', 5000, 0.7);
  const kg = 1 - Math.exp(-1 / (0.012 * SR));
  let sm = pitch[0], ph = 0;
  for (let i = 0; i < n; i++) {
    sm += (pitch[i] - sm) * kg;
    const f = mtof(sm);
    ph += f / SR; if (ph >= 1) ph -= 1;
    const a = amp[i], x = TAU * ph;
    let s = Math.sin(x) + 0.3 * Math.sin(2 * x + 0.4) + 0.12 * Math.sin(3 * x) + 0.05 * Math.sin(4 * x);
    s += a * a * (0.06 * Math.sin(5 * x) + 0.04 * Math.sin(6 * x) + 0.025 * Math.sin(7 * x)); // 笛膜 buzz
    if ((i & 31) === 0) br.set(f * 2, 1.6);
    const w = rng.bi();
    const breath = br.bpn(w) * 0.35 + hp.process(w) * 0.05;
    out[i] = a * (0.8 * s + breath);
  }
  for (const t of chiff) {
    const s0 = Math.round(t * SR), len = secs(0.03);
    for (let j = 0; j < len && s0 + j < n; j++) out[s0 + j] += 0.35 * ch.process(rng.bi()) * Math.sin((Math.PI * j) / len);
  }
  D.edgeFade(out, 0.02);
  return D.peakNorm(out, o.vel ?? 1);
}

module.exports = { pluck, metal, bell, harmonic, woodblock, taiko, snare, cymbal, gong, strings, choir, drone, dizi, VOWELS, BODIES };
