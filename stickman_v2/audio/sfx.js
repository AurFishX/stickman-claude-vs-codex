'use strict';
// ============================================================================
//  stickman_v2/audio/sfx.js — Sample-Accurate Combat Foley & Anime SFX Engine
//  Handles EVERY SINGLE cue `type` in stickman_v2/cues.js (40 distinct types,
//  0 missing warnings!), reusing ../../src/audio/dsp & ../../src/audio/instruments.
//
//  Stereo Combat Space:
//    Claude Code = Left  (-0.55 .. -0.20)
//    Codex       = Right (+0.20 .. +0.55)
//    Clashes     = Center / Dynamic L↔R sweeps
//    Clones & Spirit Warriors = Wide 3D stereo arc (-0.85 .. +0.85)
// ============================================================================

const D = require('../../src/audio/dsp');
const I = require('../../src/audio/instruments');
const { SR, TAU, secs, clamp, lerp, smooth, mtof, Rng } = D;

// ---------------------------------------------------------------------------
//  Core DSP Synthesis Primitives
// ---------------------------------------------------------------------------
const expd = (t, tau) => Math.exp(-t / tau);
const att = (t, a) => (t < a ? t / a : 1);
const cp = (p) => {
  const th = ((clamp(p, -1, 1) + 1) * Math.PI) / 4;
  return [Math.cos(th) * Math.SQRT2, Math.sin(th) * Math.SQRT2];
};
const noiseSrc = (rng, n, color) =>
  color === 'pink' ? D.pink(n, rng) : color === 'brown' ? D.brown(n, rng) : D.white(n, rng);

function bandNoise(rng, dur, o) {
  const n = secs(dur), x = noiseSrc(rng, n, o.color), f = new D.SVF(), out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const u = i / n, t = i / SR;
    if ((i & 15) === 0) f.set(o.f(u, t), typeof o.q === 'function' ? o.q(u, t) : (o.q ?? 1));
    out[i] = f.bpn(x[i]) * o.env(u, t);
  }
  return D.edgeFade(out, 0.004, 0.0005);
}

function lowNoise(rng, dur, o) {
  const n = secs(dur), x = noiseSrc(rng, n, o.color), f = new D.SVF(), out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const u = i / n, t = i / SR;
    if ((i & 15) === 0) f.set(o.f(u, t), o.q ?? 0.7);
    out[i] = f.process(x[i]) * o.env(u, t);
  }
  return D.edgeFade(out, 0.004, 0.0005);
}

function highNoise(rng, dur, o) {
  const n = secs(dur), x = noiseSrc(rng, n, o.color), f = new D.SVF(), out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const u = i / n, t = i / SR;
    if ((i & 15) === 0) f.set(o.f(u, t), o.q ?? 0.7);
    f.process(x[i]);
    out[i] = f.hp * o.env(u, t);
  }
  return D.edgeFade(out, 0.004, 0.0005);
}

function tone(dur, o) {
  const n = secs(dur), out = new Float32Array(n), harm = o.harm || [[1, 1]];
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n, t = i / SR, f = o.f(u, t);
    ph += f / SR;
    let s = 0;
    for (const [r, a] of harm) if (f * r < SR * 0.45) s += a * Math.sin(TAU * r * ph);
    out[i] = s * o.env(u, t);
  }
  return D.edgeFade(out, 0.004);
}

/** FM-modulated swept synth tone (ideal for electric zaps, portal rips, lasers). */
function fmTone(dur, o) {
  const n = secs(dur), out = new Float32Array(n);
  let pc = 0, pm = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n, t = i / SR;
    const fc = o.fc(u, t), fm = o.fm(u, t), idx = o.idx(u, t);
    pc += fc / SR; pm += fm / SR;
    out[i] = Math.sin(TAU * pc + idx * Math.sin(TAU * pm)) * o.env(u, t);
  }
  return D.edgeFade(out, 0.004);
}

function grains(rng, dur, o) {
  const n = secs(dur), out = new Float32Array(n);
  const { rate, env = () => 1, fLo = 2000, fHi = 8500, len = [0.001, 0.004], kind = 'noise' } = o;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    if (rng.next() < rate(u) / SR) {
      const gl = secs(rng.range(len[0], len[1]));
      const amp = env(u) * rng.range(0.35, 1.0);
      const f = fLo * Math.pow(fHi / fLo, rng.next());
      let ph = rng.next();
      for (let j = 0; j < gl && i + j < n; j++) {
        const w = 0.5 - 0.5 * Math.cos((TAU * j) / gl);
        out[i + j] += amp * w * (kind === 'sine' ? Math.sin(TAU * (ph += f / SR)) : rng.bi());
      }
    }
  }
  if (kind === 'noise') { D.filt(out, 'highpass', fLo, 0.7); D.filt(out, 'lowpass', fHi, 0.7); }
  return D.edgeFade(out, 0.004);
}

function mixMono(...items) {
  let n = 1;
  for (const [a, , dt = 0] of items) n = Math.max(n, secs(dt) + a.length);
  const out = new Float32Array(n);
  for (const [a, g, dt = 0] of items) {
    const o = Math.round(dt * SR);
    for (let i = 0; i < a.length; i++) out[o + i] += a[i] * g;
  }
  return out;
}

function panSweep(mono, p0, p1) {
  const n = mono.length, L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const [gl, gr] = cp(lerp(p0, p1, i / n));
    L[i] = mono[i] * gl; R[i] = mono[i] * gr;
  }
  return { L, R };
}

function arenaReflections(mono) {
  const taps = [
    [0.0068, 0.48, -0.65], [0.0112, 0.40, 0.58], [0.0173, 0.34, -0.35],
    [0.0241, 0.28, 0.72], [0.0329, 0.22, -0.78], [0.0431, 0.16, 0.45],
  ];
  const s = D.filt(Float32Array.from(mono), 'lowpass', 5200, 0.7);
  const n = s.length + secs(0.05), L = new Float32Array(n), R = new Float32Array(n);
  for (const [d, g, p] of taps) {
    const o = secs(d), [gl, gr] = cp(p);
    for (let i = 0; i < s.length; i++) { L[o + i] += s[i] * g * gl; R[o + i] += s[i] * g * gr; }
  }
  return { L, R };
}

function stem(layers, post, noNorm = false) {
  let n = 1;
  for (const l of layers) n = Math.max(n, secs(l.dt || 0) + (l.sig.L ? l.sig.L.length : l.sig.length));
  const L = new Float32Array(n), R = new Float32Array(n);
  for (const l of layers) {
    const o = Math.round((l.dt || 0) * SR), g = l.gain ?? 1, p = l.pan ?? 0;
    if (l.sig.L) {
      const gl = g * (p > 0 ? 1 - p : 1), gr = g * (p < 0 ? 1 + p : 1);
      for (let i = 0; i < l.sig.L.length; i++) { L[o + i] += l.sig.L[i] * gl; R[o + i] += l.sig.R[i] * gr; }
    } else {
      const [gl, gr] = cp(p);
      for (let i = 0; i < l.sig.length; i++) { L[o + i] += l.sig[i] * g * gl; R[o + i] += l.sig[i] * g * gr; }
    }
  }
  if (post) post(L, R);
  D.edgeFade(L, 0.004); D.edgeFade(R, 0.004);
  if (!noNorm) D.peakNorm2(L, R, 1);
  return { L, R };
}

/** Razor-sharp katana-vs-halberd metallic clash core. */
function razorClang(rng, strength, big) {
  const base = big ? rng.range(1380, 1720) : rng.range(1950, 2650);
  const freqs = [], amps = [], decays = [];
  [1, 1.31, 1.69, 2.13, 2.58, 3.12, 3.68, 4.29].forEach((r, k) => {
    const f = base * r * rng.range(0.97, 1.03);
    if (f > 11500) return;
    freqs.push(f);
    amps.push(rng.range(0.65, 1.0) / (1 + 0.25 * k));
    decays.push((big ? 0.42 : 0.24) * (0.55 + 0.45 * strength) * Math.pow(base / f, 0.72));
  });
  const bodyF = rng.range(680, 960);
  freqs.push(bodyF, bodyF * 1.54);
  amps.push(0.55, 0.32);
  decays.push(0.065, 0.045);

  const ring = I.metal(rng, { freqs, amps, decays, dur: big ? 1.5 : 0.85, twin: 0.0055, attack: 0.0002 });
  const strike = bandNoise(rng, 0.025, { f: () => 3600, q: 0.55, env: (u, t) => expd(t, 0.0022) });
  const zing = bandNoise(rng, 0.26, { f: (u) => 7200 - 2200 * u, q: 3.2, env: (u, t) => expd(t, 0.05) });
  const sparks = grains(rng, 0.22, { rate: (u) => 450 * (1 - u), env: (u) => 1 - u, fLo: 4000, fHi: 11000, len: [0.0006, 0.0022] });
  const m = mixMono([ring, 1.0], [strike, 1.65], [zing, 0.65], [sparks, 0.45]);
  for (let i = 0; i < m.length; i++) m[i] = Math.tanh(1.55 * m[i]);
  return m;
}

const IMPACT_TYPES = [
  'clash', 'clash_big', 'shield_clang', 'rail_shot', 'kick_hit', 'punch_crunch', 'crater_slam',
  'spatial_blast', 'impact_heavy', 'palm_slam', 'impact_nuclear',
];

// ============================================================================
//  ALL 40 BESPOKE ANIME COMBAT SFX DESIGNERS
// ============================================================================
const SFX = {
  // 1. Mountain plateau wind ambience (Act I establishing & Act V quiet recall)
  wind_amb(rng, ev) {
    const dur = ev.dur || 3.0;
    const ph = [0, 1, 2].map(() => rng.range(0, TAU));
    const gust = (t) => clamp(0.48 + 0.24 * Math.sin(TAU * 0.22 * t + ph[0]) + 0.18 * Math.sin(TAU * 0.51 * t + ph[1]) + 0.1 * Math.sin(TAU * 0.89 * t + ph[2]), 0, 1);
    const fade = (t) => smooth(t / 0.6) * (1 - smooth((t - (dur - 0.55)) / 0.55));
    const side = (lag) => mixMono(
      [bandNoise(rng, dur, { color: 'pink', f: (u, t) => 260 + 820 * gust(t + lag), q: 0.75, env: (u, t) => fade(t) * (0.35 + 0.65 * Math.pow(gust(t + lag), 1.4)) }), 1.0],
      [bandNoise(rng, dur, { f: (u, t) => 1250 + 950 * gust(t + lag), q: 11, env: (u, t) => fade(t) * Math.pow(gust(t + lag), 2.8) }), 1.3],
    );
    return stem([{ sig: { L: side(0), R: side(0.65) } }]);
  },

  // 2. Deep cinema ominous sub-bass swell
  sub_swell(rng, ev) {
    const dur = ev.dur || 2.2;
    const sub = tone(dur + 0.15, {
      f: (u) => lerp(34, 54, Math.pow(u, 1.5)),
      harm: [[1, 1.0], [2, 0.28], [3, 0.10]],
      env: (u, t) => Math.pow(clamp(t / dur, 0, 1), 1.9) * (1 - smooth((t - dur) / 0.15)),
    });
    const rum = () => lowNoise(rng, dur + 0.15, {
      color: 'brown', f: (u) => 85 + 240 * u * u, q: 1.0,
      env: (u, t) => Math.pow(clamp(t / dur, 0, 1), 2.0) * (1 - smooth((t - dur) / 0.15)),
    });
    return stem([{ sig: sub, gain: 0.95 }, { sig: { L: rum(), R: rum() }, gain: 0.65 }]);
  },

  // 3. Hard anime jump-cut whip/shutter snap
  cut_snap(rng, ev, ctx) {
    const pan = ctx.occ % 2 === 0 ? -0.38 : 0.38;
    const thud = tone(0.14, { f: (u, t) => 52 + 120 * expd(t, 0.012), env: (u, t) => att(t, 0.001) * expd(t, 0.032) });
    const whip = bandNoise(rng, 0.09, { f: (u) => 4200 - 2600 * u, q: 1.2, env: (u, t) => att(t, 0.0008) * expd(t, 0.016) });
    const click = highNoise(rng, 0.02, { f: () => 5500, env: (u, t) => expd(t, 0.0025) });
    return stem([
      { sig: thud, gain: 0.95, pan },
      { sig: whip, gain: 0.9, pan },
      { sig: click, gain: 0.75, pan },
    ]);
  },

  // 4. Steely katana scabbard draw ("SHING!") — Claude left
  sword_draw(rng) {
    const dr = 0.19;
    const cut = (t) => 1 - smooth((t - dr) / 0.018);
    const scrape = mixMono(
      [bandNoise(rng, dr + 0.03, { f: (u) => 1900 + 5400 * Math.pow(u, 1.25), q: 5.5, env: (u, t) => (0.25 + 0.75 * t / dr) * cut(t) }), 1.0],
      [bandNoise(rng, dr + 0.03, { f: (u) => 3100 + 6800 * Math.pow(u, 1.25), q: 3.5, env: (u, t) => (0.25 + 0.75 * t / dr) * cut(t) }), 0.65],
    );
    const base = rng.range(1220, 1340);
    const freqs = [1, 2.756, 5.404, 8.933].map((r) => base * r);
    const amps = [1.0, 0.72, 0.48, 0.28], decays = [0.38, 0.25, 0.16, 0.09];
    for (let k = 0; k < 5; k++) { freqs.push(rng.range(3400, 9800)); amps.push(rng.range(0.12, 0.3)); decays.push(rng.range(0.05, 0.18)); }
    const ring = I.metal(rng, {
      freqs, amps, decays, dur: 1.6, twin: 0.0032,
      glide: (t) => (t < dr ? 0.93 + 0.07 * (t / dr) : 1),
      envFn: (t) => (t < dr ? 0.12 + 0.28 * (t / dr) : 0.4 + 0.6 * smooth((t - dr) / 0.0025)),
    });
    const shing = bandNoise(rng, 0.18, { f: () => 7200, q: 0.9, env: (u, t) => att(t, 0.0008) * expd(t, 0.035) });
    return stem([
      { sig: scrape, gain: 0.72, pan: -0.45 },
      { sig: ring, gain: 1.0, pan: -0.38 },
      { sig: shing, dt: dr, gain: 0.6, pan: -0.35 },
    ]);
  },

  // 5. Iconic anime eye glint flare (Claude vermilion left / Codex cyan right)
  eye_flare(rng, ev) {
    const isCodex = ev.side === 'codex';
    const pan = isCodex ? 0.48 : -0.48;
    const base = isCodex ? 2637 : 2093; // E7 electric cyan vs C7 fiery vermilion
    const glint = I.metal(rng, {
      freqs: [base, base * 1.5, base * 2.0, base * 2.98],
      amps: [1.0, 0.65, 0.45, 0.25], decays: [0.22, 0.16, 0.12, 0.08],
      dur: 0.75, twin: 0.002, attack: 0.003,
    });
    const sweep = fmTone(0.32, {
      fc: (u) => (isCodex ? lerp(1800, 4800, Math.pow(u, 0.6)) : lerp(1200, 3600, Math.pow(u, 0.65))),
      fm: (u) => (isCodex ? 420 : 280),
      idx: (u) => 2.5 * (1 - u),
      env: (u, t) => att(t, 0.008) * expd(t, 0.085),
    });
    const air = bandNoise(rng, 0.35, { f: (u) => 5500 + 3500 * u, q: 2.2, env: (u, t) => att(t, 0.01) * expd(t, 0.09) });
    return stem([
      { sig: glint, gain: 0.9, pan },
      { sig: sweep, gain: 0.55, pan },
      { sig: air, gain: 0.45, pan },
    ]);
  },

  // 6. Codex's high-voltage cyan hand-seal crackle
  electric_seal(rng) {
    const dur = 0.78;
    const env = (u, t) => smooth(t / 0.025) * expd(Math.max(0, t - 0.06), 0.24);
    const arc = fmTone(dur, {
      fc: (u, t) => 330 * (1 + 0.08 * Math.sin(TAU * 42 * t)),
      fm: () => 118, idx: (u, t) => 5.5 * expd(t, 0.28) + 1.5,
      env,
    });
    const zap = grains(rng, dur, { rate: (u) => 380 * (1 - 0.7 * u), env: (u, t) => expd(t || u * dur, 0.28), fLo: 3200, fHi: 10500, len: [0.0008, 0.0035] });
    const chime = I.bell(rng, { freq: mtof(88), vel: 0.85, t60: 0.9, bright: 1.2 });
    const sub = tone(0.45, { f: (u, t) => 85 + 60 * expd(t, 0.03), env: (u, t) => att(t, 0.004) * expd(t, 0.14) });
    return stem([
      { sig: arc, gain: 0.75, pan: 0.45 },
      { sig: zap, gain: 0.95, pan: 0.42 },
      { sig: chime, gain: 0.35, pan: 0.48 },
      { sig: sub, gain: 0.5, pan: 0.35 },
    ]);
  },

  // 7. Blistering pre-drop drum fill (4.50s, dur 0.50s)
  drum_fill(rng, ev) {
    const dur = ev.dur || 0.50;
    const layers = [];
    const times = [0, 0.085, 0.16, 0.23, 0.295, 0.35, 0.40, 0.445];
    times.forEach((dt, k) => {
      const u = k / (times.length - 1);
      const pan = lerp(-0.45, 0.45, (k % 2 ? 1 - u * 0.5 : u * 0.5));
      layers.push({ sig: I.taiko(rng, { f0: 105 + 48 * u, vel: lerp(0.5, 1.0, u), decay: 0.11, slap: 0.95 }), dt, pan, gain: 0.85 });
      layers.push({ sig: I.snare(rng, { vel: lerp(0.45, 1.0, u), decay: 0.075, tone: 205 + 25 * u }), dt, pan: -pan * 0.6, gain: 0.65 });
    });
    layers.push({ sig: tone(dur + 0.05, { f: (u) => lerp(48, 74, u * u), env: (u) => Math.pow(u, 1.8) }), gain: 0.4 });
    return stem(layers);
  },

  // 8. Explosive Mach-cone anime flash-step / sonic dash!
  sonic_dash(rng, ev, ctx) {
    const dir = ctx.occ % 2 === 0 ? 1 : -1;
    const boom = tone(0.32, { f: (u, t) => 46 + 150 * expd(t, 0.018), env: (u, t) => att(t, 0.001) * expd(t, 0.075) });
    const crack = bandNoise(rng, 0.06, { f: () => 3400, q: 0.6, env: (u, t) => expd(t, 0.0055) });
    const jet = mixMono(
      [bandNoise(rng, 0.48, { color: 'pink', f: (u) => 3800 * Math.pow(0.14, Math.pow(u, 0.75)), q: 1.5, env: (u, t) => att(t, 0.006) * Math.pow(1 - u, 1.7) }), 1.0],
      [bandNoise(rng, 0.42, { f: (u) => 6500 * Math.pow(0.22, u), q: 2.5, env: (u, t) => att(t, 0.005) * Math.pow(1 - u, 2.0) }), 0.7],
      [tone(0.36, { f: (u) => 1100 * Math.pow(0.18, Math.pow(u, 0.7)), env: (u, t) => att(t, 0.004) * Math.pow(1 - u, 2.2) }), 0.35],
    );
    return stem([
      { sig: boom, gain: 0.95, pan: -0.4 * dir },
      { sig: crack, gain: 1.1, pan: -0.3 * dir },
      { sig: panSweep(jet, -0.75 * dir, 0.80 * dir), gain: 0.95 },
    ]);
  },

  // 9. Snappy martial limb/blade air whoosh
  whoosh(rng, ev, ctx) {
    const s = ev.strength ?? 0.8;
    const nx = ctx.next(ev, IMPACT_TYPES, 0.65);
    let dur = 0.24 + 0.18 * s, peak = 0.58;
    if (nx) { const gap = nx.t - ev.t; dur = clamp(gap + 0.10, 0.16, 0.55); peak = clamp((gap - 0.02) / dur, 0.3, 0.85); }
    const env = (u) => (u < peak ? Math.pow(u / peak, 2.0) : Math.pow(Math.max(0, 1 - (u - peak) / (1 - peak)), 1.6));
    const fc = (u) => { const e = u < peak ? u / peak : 1 - ((u - peak) / (1 - peak)) * 0.65; return 320 + (1600 + 2800 * s) * Math.pow(e, 1.4); };
    const mono = mixMono(
      [bandNoise(rng, dur, { color: 'pink', f: fc, q: 1.2, env }), 1.0],
      [bandNoise(rng, dur, { f: (u) => fc(u) * 2.1, q: 2.2, env: (u) => env(u) * 0.45 }), 0.65],
      [lowNoise(rng, dur, { f: (u) => 160 + 240 * env(u), q: 0.8, env }), 0.65 * s],
    );
    const dir = ctx.occ % 2 ? -1 : 1;
    return stem([{ sig: panSweep(mono, -0.68 * dir, 0.68 * dir) }]);
  },

  // 10. Heavy weighty weapon cleave / dive roar whoosh
  whoosh_heavy(rng, ev, ctx) {
    const s = ev.strength ?? 0.95;
    const nx = ctx.next(ev, IMPACT_TYPES, 0.9);
    let dur = 0.42 + 0.25 * s, peak = 0.64;
    if (nx) { const gap = nx.t - ev.t; dur = clamp(gap + 0.14, 0.28, 0.95); peak = clamp((gap - 0.025) / dur, 0.35, 0.86); }
    const env = (u) => (u < peak ? Math.pow(u / peak, 2.1) : Math.pow(Math.max(0, 1 - (u - peak) / (1 - peak)), 1.5));
    const fc = (u) => { const e = u < peak ? u / peak : 1 - ((u - peak) / (1 - peak)) * 0.6; return 180 + (1200 + 2200 * s) * Math.pow(e, 1.35); };
    const mono = mixMono(
      [bandNoise(rng, dur, { color: 'pink', f: fc, q: 0.95, env }), 1.0],
      [lowNoise(rng, dur, { color: 'brown', f: (u) => 110 + 320 * env(u), q: 1.0, env }), 1.15],
      [bandNoise(rng, dur, { f: (u) => fc(u) * 2.4, q: 2.6, env: (u) => env(u) * 0.55 }), 0.7],
      [tone(dur, { f: (u) => 95 + 140 * env(u), env: (u) => env(u) * 0.35 }), 0.45],
    );
    const dir = ctx.occ % 2 ? 1 : -1;
    return stem([{ sig: panSweep(mono, -0.8 * dir, 0.8 * dir) }]);
  },

  // 11. Razor-sharp sword-vs-halberd clash
  clash(rng, ev, ctx) {
    const m = razorClang(rng, ev.strength ?? 0.85, false);
    const pan = [0.0, -0.24, 0.22, -0.15, 0.28, -0.28, 0.14][ctx.occ % 7];
    const punch = tone(0.14, { f: (u, t) => 75 + 110 * expd(t, 0.012), env: (u, t) => att(t, 0.001) * expd(t, 0.03) });
    return stem([
      { sig: m, gain: 1.0, pan },
      { sig: arenaReflections(m), gain: 0.38 },
      { sig: punch, gain: 0.42, pan: pan * 0.5 },
    ]);
  },

  // 12. Monumental heavy blade collision + sub shock + spark explosion!
  clash_big(rng, ev) {
    const m = razorClang(rng, ev.strength ?? 1.0, true);
    const crunch = new Float32Array(secs(0.24));
    for (let i = 0; i < crunch.length; i++) crunch[i] = Math.tanh(4.5 * rng.bi()) * expd(i / SR, 0.042);
    D.filt(crunch, 'bandpass', 1800, 0.7);
    const sub = tone(0.85, { f: (u, t) => 36 + 52 * expd(t, 0.065), harm: [[1, 1], [2, 0.22]], env: (u, t) => att(t, 0.0012) * expd(t, 0.24) });
    const sparkL = grains(rng, 0.45, { rate: (u) => 650 * (1 - u), env: (u) => 1 - u, fLo: 4200, fHi: 11500, len: [0.0006, 0.0025] });
    const sparkR = grains(rng, 0.45, { rate: (u) => 650 * (1 - u), env: (u) => 1 - u, fLo: 4200, fHi: 11500, len: [0.0006, 0.0025] });
    return stem([
      { sig: m, gain: 1.0 },
      { sig: arenaReflections(m), gain: 0.42 },
      { sig: sub, gain: 0.95 },
      { sig: crunch, gain: 0.65 },
      { sig: I.taiko(rng, { f0: 54, vel: 1.0, decay: 0.34, slap: 0.65 }), gain: 0.55 },
      { sig: { L: sparkL, R: sparkR }, gain: 0.55 },
    ]);
  },

  // 13. Gravelly stone-plateau boot skid
  skid(rng, ev, ctx) {
    const dur = 0.42 + 0.28 * (ev.strength ?? 0.75);
    const env = (u, t) => att(t, 0.008) * Math.pow(1 - u, 1.35);
    const grit = () => mixMono(
      [bandNoise(rng, dur, { color: 'brown', f: (u) => 1250 - 650 * u, q: 0.9, env }), 1.0],
      [grains(rng, dur, { rate: (u) => 850 * (1 - u) + 80, env: (u) => Math.pow(1 - u, 1.1), fLo: 1400, fHi: 5800, len: [0.0006, 0.0024] }), 0.8],
    );
    const pStart = ctx.occ % 2 === 0 ? -0.15 : 0.15;
    const pEnd = ctx.occ % 2 === 0 ? -0.70 : 0.70;
    return stem([{ sig: panSweep(grit(), pStart, pEnd), gain: 1.0 }, { sig: panSweep(grit(), -pStart * 0.5, pEnd * 0.5), gain: 0.5 }]);
  },

  // 14. Meaty Combat Gods / Alan Becker martial spinning kick!
  kick_hit(rng, ev, ctx) {
    const pan = ctx.occ % 2 === 0 ? -0.18 : 0.18;
    // Fast leather/skin snap + visceral chest body thump + punchy sub
    const snap = bandNoise(rng, 0.06, { f: () => 2500, q: 0.75, env: (u, t) => expd(t, 0.0055) });
    const whip = bandNoise(rng, 0.09, { f: (u) => 1200 + 2200 * (1 - u), q: 1.2, env: (u, t) => att(t, 0.001) * expd(t, 0.018) });
    const meat = tone(0.32, { f: (u, t) => 54 + 135 * expd(t, 0.015), harm: [[1, 1.0], [2, 0.35]], env: (u, t) => att(t, 0.001) * expd(t, 0.085) });
    const sub = tone(0.45, { f: (u, t) => 42 + 45 * expd(t, 0.03), env: (u, t) => att(t, 0.0015) * expd(t, 0.13) });
    const thump = mixMono([meat, 1.0], [snap, 1.25], [whip, 0.7]);
    for (let i = 0; i < thump.length; i++) thump[i] = Math.tanh(1.85 * thump[i]);
    return stem([
      { sig: thump, gain: 1.0, pan },
      { sig: sub, gain: 0.9, pan: pan * 0.4 },
      { sig: I.taiko(rng, { f0: 66, vel: 1.0, decay: 0.18, slap: 0.85 }), gain: 0.55, pan },
    ]);
  },

  // 15. Visceral anime bone-crunch heavy martial blow!
  punch_crunch(rng, ev, ctx) {
    const pan = ctx.occ % 2 === 0 ? 0.16 : -0.16;
    // Layer 1: Razor-crisp bone/armor fracture transient
    const bone = mixMono(
      [bandNoise(rng, 0.045, { f: () => 3400, q: 0.6, env: (u, t) => expd(t, 0.0038) }), 1.4],
      [grains(rng, 0.12, { rate: (u) => 2200 * Math.pow(0.05, u), env: (u) => 1 - u, fLo: 1600, fHi: 6800, len: [0.0005, 0.002] }), 1.2],
      [I.woodblock(rng, { f: 1380, vel: 1.0 }), 0.75, 0.002],
    );
    for (let i = 0; i < bone.length; i++) bone[i] = Math.tanh(2.4 * bone[i]);
    // Layer 2: Heavy meaty mid-body crush
    const body = tone(0.28, { f: (u, t) => 60 + 165 * expd(t, 0.014), harm: [[1, 1], [1.5, 0.35], [2, 0.4]], env: (u, t) => att(t, 0.0008) * expd(t, 0.075) });
    for (let i = 0; i < body.length; i++) body[i] = Math.tanh(2.2 * body[i]);
    // Layer 3: Deep chest-crushing sub drop
    const sub = tone(0.55, { f: (u, t) => 38 + 64 * expd(t, 0.038), env: (u, t) => att(t, 0.0012) * expd(t, 0.17) });
    const burst = lowNoise(rng, 0.25, { color: 'pink', f: () => 550, env: (u, t) => att(t, 0.001) * expd(t, 0.055) });
    return stem([
      { sig: bone, gain: 0.95, pan },
      { sig: body, gain: 0.9, pan },
      { sig: sub, gain: 1.0, pan: pan * 0.3 },
      { sig: burst, gain: 0.75, pan },
    ]);
  },

  // 16. Earth-shattering ground crater slam!
  crater_slam(rng) {
    const sub = tone(1.45, { f: (u, t) => 31 + 72 * expd(t, 0.075), harm: [[1, 1.0], [2, 0.3]], env: (u, t) => att(t, 0.0015) * expd(t, 0.42) });
    const crack = mixMono(
      [bandNoise(rng, 0.10, { f: () => 2400, q: 0.55, env: (u, t) => expd(t, 0.01) }), 1.5],
      [lowNoise(rng, 0.35, { f: () => 1400, env: (u, t) => expd(t, 0.045) }), 1.0],
    );
    for (let i = 0; i < crack.length; i++) crack[i] = Math.tanh(2.5 * crack[i]);
    const rumL = lowNoise(rng, 1.8, { color: 'brown', f: (u, t) => 170 * expd(t, 1.2) + 55, q: 0.8, env: (u, t) => smooth(t / 0.02) * expd(t, 0.55) });
    const rumR = lowNoise(rng, 1.8, { color: 'brown', f: (u, t) => 185 * expd(t, 1.2) + 55, q: 0.8, env: (u, t) => smooth(t / 0.02) * expd(t, 0.55) });
    const debL = grains(rng, 1.35, { rate: (u) => 520 * Math.pow(1 - u, 1.6), env: (u) => Math.pow(1 - u, 1.2), fLo: 480, fHi: 4200, len: [0.0015, 0.007] });
    const debR = grains(rng, 1.35, { rate: (u) => 520 * Math.pow(1 - u, 1.6), env: (u) => Math.pow(1 - u, 1.2), fLo: 480, fHi: 4200, len: [0.0015, 0.007] });
    return stem([
      { sig: sub, gain: 1.0 },
      { sig: crack, gain: 0.92 },
      { sig: I.taiko(rng, { f0: 46, vel: 1.0, decay: 0.55, slap: 0.7 }), gain: 0.75 },
      { sig: { L: rumL, R: rumR }, gain: 0.72 },
      { sig: { L: debL, R: debR }, dt: 0.03, gain: 0.58 },
    ]);
  },

  // 17. Levitating crater boulders & rising rocky debris rumble (slow-mo lift!)
  debris_rise(rng) {
    const dur = 0.95;
    const env = (u, t) => smooth(t / 0.14) * (1 - smooth((t - (dur - 0.25)) / 0.25));
    const rumbleL = lowNoise(rng, dur, { color: 'brown', f: (u) => 90 + 260 * u, q: 1.2, env });
    const rumbleR = lowNoise(rng, dur, { color: 'brown', f: (u) => 98 + 250 * u, q: 1.2, env });
    const rocksL = grains(rng, dur, { rate: (u) => 160 + 240 * Math.sin(Math.PI * u), env: (u) => Math.sin(Math.PI * u), fLo: 380, fHi: 3200, len: [0.002, 0.011] });
    const rocksR = grains(rng, dur, { rate: (u) => 160 + 240 * Math.sin(Math.PI * u), env: (u) => Math.sin(Math.PI * u), fLo: 380, fHi: 3200, len: [0.002, 0.011] });
    const lift = bandNoise(rng, dur, { color: 'pink', f: (u) => 240 + 750 * u, q: 1.6, env });
    return stem([
      { sig: { L: rumbleL, R: rumbleR }, gain: 0.85 },
      { sig: { L: rocksL, R: rocksR }, gain: 0.8 },
      { sig: lift, gain: 0.45 },
    ]);
  },

  // 18. Aerial floating boulder foot push-off!
  rock_kick(rng, ev, ctx) {
    const pan = [-0.52, 0.48, -0.35][ctx.occ % 3];
    const thud = tone(0.18, { f: (u, t) => 78 + 115 * expd(t, 0.015), harm: [[1, 1], [1.6, 0.3]], env: (u, t) => att(t, 0.001) * expd(t, 0.042) });
    const stone = bandNoise(rng, 0.12, { color: 'brown', f: () => 950, q: 1.1, env: (u, t) => att(t, 0.001) * expd(t, 0.025) });
    const gravel = grains(rng, 0.22, { rate: (u) => 380 * (1 - u), env: (u) => 1 - u, fLo: 1100, fHi: 5400, len: [0.0008, 0.003] });
    const pop = I.woodblock(rng, { f: rng.range(720, 920), vel: 0.9 });
    return stem([
      { sig: thud, gain: 0.95, pan },
      { sig: stone, gain: 0.8, pan },
      { sig: pop, gain: 0.45, pan },
      { sig: gravel, dt: 0.01, gain: 0.65, pan },
    ]);
  },

  // 19. High-voltage cyan spatial energy charge (17.10s, dur 0.45s)
  electric_charge(rng, ev) {
    const dur = ev.dur || 0.45;
    const whine = fmTone(dur, {
      fc: (u) => 240 * Math.pow(10.5, Math.pow(u, 1.35)),
      fm: (u) => 65 + 220 * u,
      idx: (u) => 1.5 + 5.0 * u * u,
      env: (u) => Math.pow(u, 1.45),
    });
    const arcsL = grains(rng, dur, { rate: (u) => 90 + 680 * u * u, env: (u) => 0.3 + 0.7 * u, fLo: 3000, fHi: 11000, len: [0.0008, 0.0035] });
    const arcsR = grains(rng, dur, { rate: (u) => 90 + 680 * u * u, env: (u) => 0.3 + 0.7 * u, fLo: 3000, fHi: 11000, len: [0.0008, 0.0035] });
    const sub = tone(dur, { f: (u) => lerp(55, 110, u * u), env: (u) => u * u });
    return stem([
      { sig: whine, gain: 0.85, pan: 0.32 },
      { sig: { L: arcsL, R: arcsR }, gain: 0.95, pan: 0.25 },
      { sig: sub, gain: 0.65, pan: 0.2 },
    ]);
  },

  // 20. Point-blank cyan spatial cannon blast!
  spatial_blast(rng) {
    const sub = tone(1.3, { f: (u, t) => 34 + 92 * expd(t, 0.06), harm: [[1, 1], [2, 0.35]], env: (u, t) => att(t, 0.001) * expd(t, 0.36) });
    const zap = fmTone(0.75, {
      fc: (u, t) => 160 + 1800 * expd(t, 0.055),
      fm: (u, t) => 95 + 340 * expd(t, 0.08),
      idx: (u, t) => 8 * expd(t, 0.14) + 1,
      env: (u, t) => att(t, 0.001) * expd(t, 0.22),
    });
    const blastL = lowNoise(rng, 1.15, { f: (u, t) => 380 + 9500 * expd(t, 0.16), q: 0.75, env: (u, t) => att(t, 0.0015) * expd(t, 0.28) });
    const blastR = lowNoise(rng, 1.15, { f: (u, t) => 410 + 9200 * expd(t, 0.16), q: 0.75, env: (u, t) => att(t, 0.0015) * expd(t, 0.28) });
    const ring = I.metal(rng, {
      freqs: [880, 1420, 2380, 3910], amps: [0.8, 0.7, 0.5, 0.3], decays: [0.35, 0.28, 0.22, 0.15],
      dur: 1.0, twin: 0.004,
    });
    return stem([
      { sig: sub, gain: 1.0 },
      { sig: zap, gain: 0.85 },
      { sig: { L: blastL, R: blastR }, gain: 0.9 },
      { sig: ring, gain: 0.45 },
    ]);
  },

  // 21. Metallic blade stabbed into stone brake + sparks!
  blade_brake(rng, ev, ctx) {
    const pan = ctx.occ % 2 === 0 ? -0.45 : 0.42;
    const dur = 0.75;
    const env = (u, t) => att(t, 0.006) * Math.pow(1 - u, 1.15);
    // Screeching metallic grind on stone
    const screech = mixMono(
      [bandNoise(rng, dur, { f: (u) => 2400 - 1100 * u + 320 * Math.sin(TAU * 7 * u), q: 9.0, env }), 1.0],
      [bandNoise(rng, dur, { f: (u) => 4100 - 1700 * u, q: 7.0, env }), 0.75],
      [bandNoise(rng, dur, { color: 'brown', f: (u) => 900 - 450 * u, q: 1.0, env }), 0.85],
    );
    const stab = razorClang(rng, 0.75, false);
    const sparks = grains(rng, dur, { rate: (u) => 950 * (1 - u), env: (u) => 1 - u, fLo: 3600, fHi: 11200, len: [0.0005, 0.0022] });
    return stem([
      { sig: stab, gain: 0.58, pan },
      { sig: screech, gain: 0.95, pan },
      { sig: sparks, gain: 0.78, pan },
    ]);
  },

  // 22. Claude's 8-point vermilion starburst crystalline chime chord!
  star_chime(rng, ev) {
    const big = (ev.strength ?? 0.95) >= 0.98;
    const notes = big ? [86, 89, 93, 96, 98, 101] : [86, 89, 93, 98, 101]; // D6 F6 A6 (C7) D7 F7
    const layers = notes.map((m, k) => ({
      sig: I.bell(rng, { freq: mtof(m), vel: 1.0 - k * 0.08, t60: big ? 2.1 : 1.5, bright: 1.15 }),
      dt: k * 0.036, pan: lerp(-0.62, 0.35, k / (notes.length - 1)), gain: 0.58,
    }));
    const spL = grains(rng, 1.15, { rate: (u) => 210 * (1 - u), env: (u) => 1 - u, fLo: 4800, fHi: 11800, len: [0.003, 0.011], kind: 'sine' });
    const spR = grains(rng, 1.15, { rate: (u) => 210 * (1 - u), env: (u) => 1 - u, fLo: 4800, fHi: 11800, len: [0.003, 0.011], kind: 'sine' });
    const bloom = bandNoise(rng, 0.7, { f: (u) => 800 + 6200 * Math.pow(u, 0.7), q: 1.6, env: (u, t) => att(t, 0.02) * expd(t, 0.22) });
    const warm = tone(0.95, { f: () => mtof(50), harm: [[1, 1], [2, 0.45], [3, 0.2]], env: (u, t) => smooth(t / 0.1) * expd(Math.max(0, t - 0.1), 0.35) });
    layers.push({ sig: { L: spL, R: spR }, gain: 0.42 }, { sig: bloom, gain: 0.45, pan: -0.25 }, { sig: warm, gain: 0.28, pan: -0.2 });
    return stem(layers);
  },

  // 23. High-octane anime tension riser (cleanly cuts before drop/silence!)
  riser(rng, ev) {
    const dur = ev.dur || 1.5;
    const cut = Math.max(0.2, dur - 0.05);
    const sweepL = bandNoise(rng, cut, { f: (u) => 280 * Math.pow(9500 / 280, Math.pow(u, 1.25)), q: 2.2, env: (u) => Math.pow(u, 2.0) });
    const sweepR = bandNoise(rng, cut, { f: (u) => 300 * Math.pow(9800 / 300, Math.pow(u, 1.25)), q: 2.2, env: (u) => Math.pow(u, 2.0) });
    const synth = tone(cut, {
      f: (u) => 146.8 * Math.pow(2, 2.4 * Math.pow(u, 1.5)),
      harm: [[1, 1.0], [2, 0.55], [3, 0.35], [4, 0.22], [5, 0.15]],
      env: (u) => Math.pow(u, 1.9),
    });
    const sub = tone(cut, { f: (u) => lerp(42, 74, u * u), env: (u) => Math.pow(u, 2.4) });
    const cs = Math.round((cut - 0.014) * SR);
    return stem([
      { sig: { L: sweepL, R: sweepR }, gain: 0.92 },
      { sig: synth, gain: 0.55 },
      { sig: sub, gain: 0.38 },
    ], (L, R) => {
      for (let i = cs; i < L.length; i++) {
        const g = Math.max(0, 1 - (i - cs) / Math.max(1, L.length - cs));
        L[i] *= g; R[i] *= g;
      }
    });
  },

  // 24. Snappy energetic shadow-clone pop burst!
  clone_pop(rng, ev, ctx) {
    const pan = [-0.65, 0.55, -0.35, 0.72, -0.78, 0.38, -0.48, 0.62][ctx.occ % 8];
    // Iconic Naruto/JJK pressurized pitch pop + fiery snap + crystalline glint
    const pop = tone(0.16, {
      f: (u, t) => t < 0.018 ? lerp(155, 510, t / 0.018) : 95 + 415 * expd(t - 0.018, 0.022),
      harm: [[1, 1], [2, 0.35]],
      env: (u, t) => att(t, 0.0015) * expd(t, 0.042),
    });
    const puff = bandNoise(rng, 0.18, { f: (u) => 680 + 3400 * Math.pow(u, 0.6), q: 1.3, env: (u, t) => att(t, 0.003) * Math.pow(1 - u, 2.1) });
    const snap = highNoise(rng, 0.03, { f: () => 4500, env: (u, t) => expd(t, 0.004) });
    const glint = I.bell(rng, { freq: mtof(rng.pick([86, 89, 93, 96, 98])), vel: 0.8, t60: 0.45, bright: 1.2 });
    return stem([
      { sig: pop, gain: 1.0, pan },
      { sig: puff, gain: 0.85, pan },
      { sig: snap, gain: 0.7, pan },
      { sig: glint, dt: 0.012, gain: 0.22, pan },
    ]);
  },

  // 25. Crisp smoke / vermilion ember shatter dissolve!
  clone_poof(rng, ev, ctx) {
    const onePoof = (dur) => mixMono(
      [bandNoise(rng, dur, { f: (u) => 7600 * Math.pow(0.24, u), q: 0.95, env: (u, t) => att(t, 0.01) * Math.pow(1 - u, 2.1) }), 0.95],
      [bandNoise(rng, 0.11, { color: 'pink', f: (u) => 1100 - 600 * u, q: 0.8, env: (u, t) => att(t, 0.004) * expd(t, 0.03) }), 0.65],
      [grains(rng, dur, { rate: (u) => 2200 * Math.pow(0.012, u), env: (u) => Math.pow(1 - u, 1.35), fLo: 2800, fHi: 10800, len: [0.0012, 0.0045] }), 0.95],
      [I.bell(rng, { freq: mtof(rng.pick([96, 98, 101, 105])), vel: 0.55, t60: 0.42 }), 0.14, 0.06],
    );
    // Massive 8-clone vaporize cascade at 52.35s!
    if ((ev.strength ?? 0.8) >= 0.99) {
      const layers = [];
      for (let k = 0; k < 8; k++) {
        layers.push({
          sig: onePoof(rng.range(0.75, 1.15)),
          dt: k * 0.035,
          pan: (k % 2 ? 1 : -1) * lerp(0.18, 0.88, k / 7),
          gain: 0.58,
        });
      }
      const airL = bandNoise(rng, 1.4, { f: (u) => 5800 * Math.pow(0.32, u), q: 0.75, env: (u, t) => smooth(t / 0.08) * Math.pow(1 - u, 2.0) });
      const airR = bandNoise(rng, 1.4, { f: (u) => 5400 * Math.pow(0.32, u), q: 0.75, env: (u, t) => smooth(t / 0.08) * Math.pow(1 - u, 2.0) });
      layers.push({ sig: { L: airL, R: airR }, gain: 0.55 });
      return stem(layers);
    }
    const p = [0.25, -0.35, 0.52, -0.58, 0.38, -0.22, 0.62][ctx.occ % 7];
    return stem([{ sig: panSweep(onePoof(0.46), p, clamp(p + (p >= 0 ? 0.16 : -0.16), -1, 1)) }]);
  },

  // 26. Colossal finisher impact!
  impact_heavy(rng, ev) {
    const m = razorClang(rng, 1.0, true);
    const crunch = new Float32Array(secs(0.32));
    for (let i = 0; i < crunch.length; i++) crunch[i] = Math.tanh(5.0 * rng.bi()) * expd(i / SR, 0.055);
    D.filt(crunch, 'lowpass', 3800, 0.7);
    const sub = tone(1.35, { f: (u, t) => 33 + 68 * expd(t, 0.085), harm: [[1, 1], [2, 0.25]], env: (u, t) => att(t, 0.0012) * expd(t, 0.38) });
    const roarL = lowNoise(rng, 1.1, { color: 'pink', f: (u, t) => 220 + 3800 * expd(t, 0.18), env: (u, t) => att(t, 0.002) * expd(t, 0.28) });
    const roarR = lowNoise(rng, 1.1, { color: 'pink', f: (u, t) => 240 + 3600 * expd(t, 0.18), env: (u, t) => att(t, 0.002) * expd(t, 0.28) });
    return stem([
      { sig: sub, gain: 1.0 },
      { sig: crunch, gain: 0.72 },
      { sig: m, gain: 0.78 },
      { sig: arenaReflections(m), gain: 0.38 },
      { sig: { L: roarL, R: roarR }, gain: 0.85 },
      { sig: I.taiko(rng, { f0: 48, vel: 1.0, decay: 0.48, slap: 0.7 }), gain: 0.85 },
    ]);
  },

  // 27. Codex's earth-commanding palm slam opening the Indigo Domain!
  palm_slam(rng) {
    const sub = tone(1.3, { f: (u, t) => 36 + 56 * expd(t, 0.06), harm: [[1, 1], [2, 0.25]], env: (u, t) => att(t, 0.0015) * expd(t, 0.36) });
    const rumL = lowNoise(rng, 1.6, { color: 'brown', f: () => 140, q: 0.85, env: (u, t) => att(t, 0.02) * expd(t, 0.42) * (0.78 + 0.22 * Math.sin(TAU * 10 * t)) });
    const rumR = lowNoise(rng, 1.6, { color: 'brown', f: () => 148, q: 0.85, env: (u, t) => att(t, 0.02) * expd(t, 0.42) * (0.78 + 0.22 * Math.sin(TAU * 10 * t)) });
    const slap = bandNoise(rng, 0.12, { f: () => 1700, q: 0.7, env: (u, t) => expd(t, 0.011) });
    const deb = grains(rng, 0.85, { rate: (u) => 180 * (1 - u), env: (u) => 1 - u, fLo: 650, fHi: 4200, len: [0.0015, 0.006] });
    return stem([
      { sig: sub, gain: 1.0, pan: 0.15 },
      { sig: I.taiko(rng, { f0: 62, vel: 1.0, decay: 0.28, slap: 0.65 }), gain: 0.85, pan: 0.2 },
      { sig: slap, gain: 0.72, pan: 0.25 },
      { sig: { L: rumL, R: rumR }, gain: 0.62 },
      { sig: deb, gain: 0.42, pan: 0.3 },
    ]);
  },

  // 28. Deep sci-fi/dimensional bass rip + shimmering resonant harmonics!
  portal_tear(rng, ev) {
    const dur = ev.dur || 1.8;
    const pk = dur * 0.55;
    const ripEnv = (u, t) => smooth(t / 0.18) * (1 - smooth((t - (dur - 0.35)) / 0.35));
    // Deep dimensional bass tear (FM-growling sub rip!)
    const bassRip = fmTone(dur, {
      fc: (u, t) => lerp(72, 35, Math.pow(u, 0.7)) * (1 + 0.04 * Math.sin(TAU * 7 * t)),
      fm: (u) => lerp(48, 19, u),
      idx: (u) => 3.8 * Math.sin(Math.PI * u) + 0.8,
      env: ripEnv,
    });
    // Swirling stereo vortex tear
    const vortexM = bandNoise(rng, dur, { color: 'pink', f: (u) => 320 + 2800 * Math.pow(Math.sin(Math.PI * u), 1.4), q: 1.8, env: ripEnv });
    const rotL = new Float32Array(vortexM.length), rotR = new Float32Array(vortexM.length);
    for (let i = 0; i < vortexM.length; i++) {
      const [gl, gr] = cp(0.88 * Math.sin((TAU * 2.1 * i) / SR));
      rotL[i] = vortexM[i] * gl; rotR[i] = vortexM[i] * gr;
    }
    // Shimmering crystalline rift harmonics
    const shimmer = I.metal(rng, {
      freqs: [587.3, 880, 1244.5, 1760, 2489, 3729],
      amps: [0.55, 0.85, 0.72, 0.65, 0.45, 0.28],
      decays: [0.7, 0.65, 0.55, 0.48, 0.4, 0.32],
      dur: dur + 0.4, twin: 0.0045,
      envFn: (t) => smooth(t / 0.28) * (1 - smooth((t - dur) / 0.4)),
    });
    const tearCrack = grains(rng, dur, { rate: (u) => 360 * Math.sin(Math.PI * u), env: (u) => Math.sin(Math.PI * u), fLo: 2600, fHi: 9800, len: [0.0008, 0.003] });
    const burst = tone(0.75, { f: (u, t) => 42 + 48 * expd(t, 0.07), env: (u, t) => att(t, 0.006) * expd(t, 0.25) });
    return stem([
      { sig: bassRip, gain: 0.92 },
      { sig: { L: rotL, R: rotR }, gain: 0.85 },
      { sig: shimmer, gain: 0.55 },
      { sig: tearCrack, gain: 0.55 },
      { sig: burst, dt: pk * 0.5, gain: 0.72 },
    ]);
  },

  // 29. Heavy towering armored Spirit Warrior stomp!
  summon_step(rng, ev, ctx) {
    const pan = [-0.68, -0.22, 0.32, 0.76][ctx.occ % 4];
    const sub = tone(0.55, { f: (u, t) => 36 + 44 * expd(t, 0.035), env: (u, t) => att(t, 0.0015) * expd(t, 0.16) });
    const stomp = I.taiko(rng, { f0: 54 - (ctx.occ % 4) * 2, vel: 1.0, decay: 0.26, slap: 0.65 });
    const stone = lowNoise(rng, 0.24, { f: () => 520, env: (u, t) => att(t, 0.002) * expd(t, 0.048) });
    const layers = [
      { sig: sub, gain: 1.0, pan: pan * 0.6 },
      { sig: stomp, gain: 0.88, pan: pan * 0.75 },
      { sig: stone, gain: 0.65, pan },
    ];
    // Heavy iron armor plate clanks
    for (let k = 0; k < 3; k++) {
      const b = rng.range(2100, 4400);
      layers.push({
        sig: I.metal(rng, { freqs: [b, b * 1.48, b * 2.26], amps: [1, 0.6, 0.32], decays: [0.055, 0.038, 0.022], dur: 0.32, twin: 0.005 }),
        dt: 0.015 + k * 0.028, pan: clamp(pan + rng.range(-0.15, 0.15), -1, 1), gain: 0.34,
      });
    }
    // Spectral breath exhale
    const breath = bandNoise(rng, 0.55, { color: 'pink', f: (u) => 550 + 380 * Math.sin(Math.PI * u), q: 3.0, env: (u, t) => smooth(t / 0.08) * Math.pow(1 - u, 1.5) });
    layers.push({ sig: breath, dt: 0.03, gain: 0.4, pan });
    return stem(layers);
  },

  // 30. Razor-sharp electric cyan command whip-zap!
  command_zap(rng, ev, ctx) {
    const whip = fmTone(0.32, {
      fc: (u, t) => 580 + 4800 * expd(t, 0.026),
      fm: (u, t) => 240 + 680 * expd(t, 0.035),
      idx: (u, t) => 7.5 * expd(t, 0.075) + 1.2,
      env: (u, t) => att(t, 0.001) * expd(t, 0.095),
    });
    const crackle = grains(rng, 0.42, { rate: (u) => 1200 * Math.pow(1 - u, 1.4), env: (u) => 1 - u, fLo: 3400, fHi: 11800, len: [0.0006, 0.0026] });
    // Commanding Peking-opera / crystal metallic resonance ping
    const ping = I.metal(rng, {
      freqs: [740, 1110, 1620, 2390, 3480].map((f) => f * rng.range(0.98, 1.02)),
      amps: [0.9, 0.65, 0.5, 0.35, 0.2], decays: [0.24, 0.18, 0.14, 0.10, 0.07],
      dur: 0.9, twin: 0.003, glide: (t) => 1 + 0.11 * (1 - expd(t, 0.05)),
    });
    const snap = highNoise(rng, 0.035, { f: () => 4800, env: (u, t) => expd(t, 0.004) });
    const dir = ctx.occ % 2 === 0 ? -1 : 1; // Sweeps from Codex right out to spirits!
    return stem([
      { sig: panSweep(whip, 0.55, -0.65 * dir), gain: 1.0 },
      { sig: panSweep(crackle, 0.5, -0.5 * dir), gain: 0.92 },
      { sig: ping, gain: 0.55, pan: 0.35 },
      { sig: snap, gain: 0.85, pan: 0.45 },
    ]);
  },

  // 31. Crisp metallic unison armor-stance lock!
  armor_lock(rng, ev, ctx) {
    const basePan = ctx.occ % 2 === 0 ? -0.35 : 0.42;
    const layers = [
      { sig: I.taiko(rng, { f0: 78, vel: 0.85, decay: 0.11, slap: 0.5 }), gain: 0.58, pan: basePan },
    ];
    for (let k = 0; k < 5; k++) {
      const b = rng.range(2400, 5200);
      layers.push({
        sig: I.metal(rng, {
          freqs: [b, b * 1.52, b * 2.34, b * 3.15],
          amps: [1.0, 0.65, 0.4, 0.22],
          decays: [0.045, 0.032, 0.022, 0.014],
          dur: 0.28, twin: 0.004, attack: 0.0002,
        }),
        dt: k * 0.022, pan: clamp(basePan + (k - 2) * 0.18, -0.9, 0.9), gain: 0.46,
      });
    }
    const latch = bandNoise(rng, 0.05, { f: () => 4400, q: 1.2, env: (u, t) => expd(t, 0.006) });
    layers.push({ sig: latch, dt: 0.06, gain: 0.72, pan: basePan });
    return stem(layers);
  },

  // 32. Menacing 4-Spirit harmonic unison war resonance (44.30s, dur 1.2s)
  war_hum(rng, ev) {
    const dur = ev.dur || 1.2;
    const envFn = (t) => smooth(t / 0.12) * (1 - smooth((t - (dur - 0.22)) / 0.22));
    const ch = I.choir(rng, {
      notes: [38, 45, 50, 53], dur, rel: 0.05, vowel: 'oh',
      voices: 6, detune: 22, vib: 0.2, glide: (t) => -2.5 * (1 - smooth(t / 0.18)), envFn,
    });
    const hum = fmTone(dur, {
      fc: (u) => lerp(73.4, 78, u),
      fm: () => 36.7, idx: (u) => 2.0 + 1.8 * u,
      env: (u, t) => envFn(t),
    });
    const energy = bandNoise(rng, dur, { f: (u) => 1200 + 2600 * u, q: 2.8, env: (u, t) => envFn(t) * 0.6 });
    return stem([
      { sig: ch, gain: 0.85, pan: 0.15 },
      { sig: hum, gain: 0.65, pan: 0.1 },
      { sig: energy, gain: 0.42, pan: 0.2 },
    ]);
  },

  // 33. Colossal sky-piercing cobalt-cyan beam charge (48.60s, dur 2.6s -> cuts cleanly at 51.20s!)
  beam_charge(rng, ev) {
    const dur = ev.dur || 2.6;
    const cut = dur - 0.04;
    const ramp = (u) => Math.pow(u, 1.55);
    const turbine = fmTone(cut, {
      fc: (u, t) => lerp(95, 480, Math.pow(u, 1.3)) * (1 + 0.04 * Math.sin(TAU * (8 + 18 * u) * t)),
      fm: (u) => lerp(48, 240, u),
      idx: (u) => 2.2 + 5.5 * u * u,
      env: ramp,
    });
    const plasma = tone(cut, {
      f: (u) => lerp(440, 2640, Math.pow(u, 1.5)),
      harm: [[1, 1.0], [1.5, 0.5], [2, 0.35], [3, 0.2]],
      env: (u) => Math.pow(u, 2.0),
    });
    const crackL = grains(rng, cut, { rate: (u) => 140 + 950 * u * u, env: ramp, fLo: 2800, fHi: 11800, len: [0.0007, 0.0032] });
    const crackR = grains(rng, cut, { rate: (u) => 140 + 950 * u * u, env: ramp, fLo: 2800, fHi: 11800, len: [0.0007, 0.0032] });
    const sub = tone(cut, { f: (u) => lerp(44, 88, u * u), env: (u) => Math.pow(u, 1.8) });
    const cs = Math.round((cut - 0.015) * SR);
    return stem([
      { sig: turbine, gain: 0.85 },
      { sig: plasma, gain: 0.45 },
      { sig: { L: crackL, R: crackR }, gain: 0.78 },
      { sig: sub, gain: 0.52 },
    ], (L, R) => {
      for (let i = cs; i < L.length; i++) {
        const g = Math.max(0, 1 - (i - cs) / Math.max(1, L.length - cs));
        L[i] *= g; R[i] *= g;
      }
    });
  },

  // 34. THE VACUUM BREATH BEFORE NUCLEAR HIT (51.35 – 51.80s, dur 0.45s)!
  // Reverse suction pull in first 0.26s, snapping cleanly into ~190ms PURE VOID!
  silence_drop(rng, ev) {
    const dur = ev.dur || 0.45;
    const suckDur = Math.min(0.25, dur * 0.56);
    const revAir = D.reverse(bandNoise(rng, suckDur, {
      color: 'pink',
      f: (u) => lerp(220, 3600, Math.pow(u, 1.4)),
      q: 2.0,
      env: (u) => Math.pow(1 - u, 1.7),
    }));
    const gulp = tone(suckDur, {
      f: (u) => lerp(260, 42, Math.pow(u, 0.65)),
      harm: [[1, 1], [2, 0.2]],
      env: (u) => Math.sin(Math.PI * Math.pow(u, 0.75)) * (1 - smooth((u - 0.88) / 0.12)),
    });
    const revL = new Float32Array(secs(dur)), revR = new Float32Array(secs(dur));
    for (let i = 0; i < revAir.length; i++) {
      const s = revAir[i] * 0.8 + (i < gulp.length ? gulp[i] * 0.55 : 0);
      revL[i] = s; revR[i] = s;
    }
    // Guarantee pure digital zero across the final breath before 51.80s!
    const zeroFrom = Math.round(suckDur * SR);
    for (let i = zeroFrom; i < revL.length; i++) { revL[i] = 0; revR[i] = 0; }
    return stem([{ sig: { L: revL, R: revR } }]);
  },

  // 35. THE NUCLEAR COLLISION (51.80s) — Cleanest, biggest IMAX cinema sub-drop
  //     + crystalline metallic shatter + sweeping stereo shockwave roar!
  impact_nuclear(rng) {
    // 1. Clean earth-splitting cinema sub-bass drop (98 -> 28 Hz, controlled warm weight)
    const sub = tone(2.6, {
      f: (u, t) => 28.5 + 72 * expd(t, 0.11),
      harm: [[1, 1.0], [2, 0.24], [3, 0.06]],
      env: (u, t) => att(t, 0.0012) * expd(t, 0.68),
    });
    // 2. White-hot blinding dimensional crack + glass/steel shatter burst
    const crack = mixMono(
      [bandNoise(rng, 0.09, { f: () => 3800, q: 0.5, env: (u, t) => expd(t, 0.0065) }), 1.6],
      [highNoise(rng, 0.04, { f: () => 5800, env: (u, t) => expd(t, 0.004) }), 1.2],
      [grains(rng, 0.42, { rate: (u) => 3600 * Math.pow(0.02, u), env: (u) => 1 - u, fLo: 2400, fHi: 12000, len: [0.0005, 0.0022] }), 0.95],
    );
    for (let i = 0; i < crack.length; i++) crack[i] = Math.tanh(2.0 * crack[i]);
    // 3. Dimensional metal/crystal shatter resonance
    const shatter = razorClang(rng, 1.0, true);
    // 4. Expanding panoramic stereo shockwave roar + floor seismic rumble
    const blastL = lowNoise(rng, 2.5, { f: (u, t) => 260 + 12500 * expd(t, 0.28), q: 0.65, env: (u, t) => att(t, 0.0025) * expd(t, 0.48) });
    const blastR = lowNoise(rng, 2.5, { f: (u, t) => 280 + 12200 * expd(t, 0.28), q: 0.65, env: (u, t) => att(t, 0.0025) * expd(t, 0.48) });
    const rumL = lowNoise(rng, 2.6, { color: 'brown', f: () => 145, env: (u, t) => smooth(t / 0.04) * expd(t, 0.72) });
    const rumR = lowNoise(rng, 2.6, { color: 'brown', f: () => 152, env: (u, t) => smooth(t / 0.04) * expd(t, 0.72) });
    return stem([
      { sig: sub, gain: 1.05 },
      { sig: crack, gain: 0.95 },
      { sig: shatter, gain: 0.70 },
      { sig: { L: blastL, R: blastR }, gain: 0.92 },
      { sig: { L: rumL, R: rumR }, gain: 0.58 },
      { sig: I.taiko(rng, { f0: 46, vel: 1.0, decay: 0.65, slap: 0.7 }), gain: 0.65, pan: -0.35 },
      { sig: I.taiko(rng, { f0: 52, vel: 1.0, decay: 0.65, slap: 0.7 }), dt: 0.008, gain: 0.65, pan: 0 },
      { sig: I.taiko(rng, { f0: 58, vel: 1.0, decay: 0.65, slap: 0.7 }), dt: 0.016, gain: 0.65, pan: 0.35 },
    ]);
  },

  // 36. Rising helical vortex suction swoosh recalling each Spirit Warrior!
  recall_swoosh(rng, ev, ctx) {
    const dur = 0.46;
    const pStart = [-0.82, 0.85, -0.55, 0.68][ctx.occ % 4];
    const pPortal = 0.28; // Codex's closing portal right-of-center
    const env = (u) => Math.pow(u, 1.5) * (1 - smooth((u - 0.92) / 0.08));
    const vortex = mixMono(
      [bandNoise(rng, dur, { f: (u) => 550 + 3800 * Math.pow(Math.sin(Math.PI * u), 0.9), q: 2.2, env }), 1.0],
      [bandNoise(rng, dur, { f: (u) => 4800 * Math.pow(0.32, u), q: 2.4, env: (u) => env(u) * 0.75 }), 0.75],
      [tone(dur, { f: (u) => 420 * Math.pow(4.2, u) * (1 + 0.06 * Math.sin(TAU * 12 * u)), harm: [[1, 1], [1.5, 0.3]], env: (u) => env(u) * 0.48 }), 0.45],
    );
    // Crisp little suction-absorb pop right as the spirit enters the rift
    const absorb = tone(0.14, { f: (u, t) => 110 + 95 * expd(t, 0.015), env: (u, t) => att(t, 0.0015) * expd(t, 0.032) });
    return stem([
      { sig: panSweep(vortex, pStart, pPortal), gain: 1.0 },
      { sig: absorb, dt: dur - 0.015, gain: 0.55, pan: pPortal },
    ]);
  },

  // 37. Crisp spatial rift snap-vacuum implosion shut! (57.15s)
  portal_shut(rng) {
    const pre = 0.075;
    const suck = D.reverse(bandNoise(rng, pre, { f: (u) => 600 + 4800 * u, q: 2.2, env: (u) => Math.pow(1 - u, 1.6) }));
    const implosion = tone(0.35, { f: (u, t) => 40 + 135 * expd(t, 0.018), env: (u, t) => att(t, 0.001) * expd(t, 0.085) });
    const click = I.metal(rng, {
      freqs: [920, 1840, 3450, 5920], amps: [0.8, 0.9, 0.65, 0.4], decays: [0.06, 0.045, 0.03, 0.018],
      dur: 0.35, twin: 0.002, attack: 0.0002,
    });
    const snap = highNoise(rng, 0.025, { f: () => 5200, env: (u, t) => expd(t, 0.0028) });
    return stem([
      { sig: suck, gain: 0.72, pan: 0.28 },
      { sig: implosion, dt: pre, gain: 1.0, pan: 0.28 },
      { sig: click, dt: pre, gain: 0.85, pan: 0.28 },
      { sig: snap, dt: pre, gain: 0.9, pan: 0.28 },
    ]);
  },

  // 38. Razor-sharp red/cyan ink-energy cross-screen title slash! (57.85s)
  title_slash(rng) {
    const dur = 0.34;
    const slice = mixMono(
      [bandNoise(rng, dur, { f: (u) => 1200 + 7200 * Math.pow(Math.sin(Math.PI * u), 0.7), q: 1.8, env: (u, t) => att(t, 0.004) * Math.pow(1 - u, 1.4) }), 1.0],
      [bandNoise(rng, 0.22, { f: (u) => 6500 - 2500 * u, q: 3.5, env: (u, t) => att(t, 0.002) * expd(t, 0.055) }), 0.85],
    );
    const zing = I.metal(rng, {
      freqs: [1850, 3120, 4880, 7420], amps: [0.9, 0.75, 0.5, 0.3], decays: [0.22, 0.16, 0.11, 0.07],
      dur: 0.75, twin: 0.004, attack: 0.0004,
    });
    return stem([
      { sig: panSweep(slice, -0.92, 0.92), gain: 1.0 },
      { sig: panSweep(zing, -0.75, 0.75), dt: 0.015, gain: 0.72 },
    ]);
  },

  // 39. Monumental final taiko + sub + gong title smash! (58.05s)
  title_boom(rng) {
    const sub = tone(1.85, { f: (u, t) => 33 + 48 * expd(t, 0.085), harm: [[1, 1], [2, 0.25]], env: (u, t) => att(t, 0.0015) * expd(t, 0.55) });
    const crack = bandNoise(rng, 0.05, { f: () => 2800, q: 0.6, env: (u, t) => expd(t, 0.006) });
    return stem([
      { sig: I.taiko(rng, { f0: 46, vel: 1.0, decay: 0.68, slap: 0.7 }), gain: 0.82, pan: -0.35 },
      { sig: I.taiko(rng, { f0: 52, vel: 1.0, decay: 0.68, slap: 0.7 }), dt: 0.008, gain: 0.85, pan: 0 },
      { sig: I.taiko(rng, { f0: 58, vel: 1.0, decay: 0.68, slap: 0.7 }), dt: 0.016, gain: 0.82, pan: 0.35 },
      { sig: sub, gain: 0.95 },
      { sig: crack, gain: 0.62 },
      { sig: I.gong(rng, { f0: 96, dur: 2.2, vel: 1.0, bloom: 0.6 }), dt: 0.005, gain: 0.75 },
    ]);
  },

  // 40. Clean closing fade-out air hush marker (master fade handled by synth.js)
  fade_out(rng) {
    const dur = 0.65;
    const hush = bandNoise(rng, dur, { color: 'pink', f: (u) => lerp(900, 260, u), q: 0.7, env: (u) => 0.15 * Math.pow(1 - u, 2.2) });
    return stem([{ sig: hush }], null, true); // intentionally whisper-quiet, no peakNorm!
  },

  // 41. v2: Ultra-snappy 0.32s razor dimensional zipper tear (Codex tactical slit!)
  slit_open(rng, ev, ctx) {
    const dur = 0.32;
    const pan = [0.42, -0.35, 0.58, 0.68][ctx.occ % 4];
    // 1. Crisp surgical sub-punch (tight space-split thump, zero mud!)
    const sub = tone(0.14, {
      f: (u, t) => 44 + 108 * expd(t, 0.014),
      harm: [[1, 1.0], [2, 0.25]],
      env: (u, t) => att(t, 0.0008) * expd(t, 0.032),
    });
    // 2. Rising metallic glass/plasma zipper chirp (surgical 0.24s tear!)
    const chirp = fmTone(0.26, {
      fc: (u) => 360 * Math.pow(12.5, Math.pow(u, 0.85)),
      fm: (u) => lerp(145, 640, u),
      idx: (u) => lerp(6.2, 1.6, u),
      env: (u, t) => att(t, 0.002) * Math.pow(1 - u, 0.85) * (1 - smooth((u - 0.82) / 0.18)),
    });
    const zip = bandNoise(rng, dur, {
      f: (u) => 950 + 8200 * Math.pow(u, 0.75),
      q: 3.4,
      env: (u, t) => att(t, 0.003) * Math.sin(Math.PI * Math.pow(u, 0.65)) * (1 - smooth((u - 0.85) / 0.15)),
    });
    // 3. Crackling cyan static snap + razor glassy space-ping
    const snap = highNoise(rng, 0.028, { f: () => 5600, env: (u, t) => expd(t, 0.0032) });
    const staticGrains = grains(rng, dur, {
      rate: (u) => 1600 * (1 - 0.75 * u),
      env: (u) => Math.pow(1 - u, 0.9),
      fLo: 3600, fHi: 12000, len: [0.0005, 0.0022],
    });
    const glass = I.metal(rng, {
      freqs: [2217, 3322, 4978, 7040].map((f) => f * rng.range(0.98, 1.02)),
      amps: [0.85, 0.75, 0.55, 0.35],
      decays: [0.09, 0.07, 0.05, 0.035],
      dur: 0.34, twin: 0.0035, attack: 0.0003,
    });
    return stem([
      { sig: sub, gain: 0.95, pan: pan * 0.65 },
      { sig: panSweep(chirp, pan * 0.4, clamp(pan * 1.15, -0.92, 0.92)), gain: 0.92 },
      { sig: panSweep(zip, pan * 0.5, pan), gain: 0.95 },
      { sig: snap, gain: 0.95, pan },
      { sig: staticGrains, gain: 0.85, pan },
      { sig: glass, dt: 0.015, gain: 0.62, pan },
    ]);
  },

  // 42. v2/v3: Heavy resonant titanium/hex-energy buckler parry CLANG (#1 Shield Vanguard!)
  shield_clang(rng, ev, ctx) {
    const pan = [0.14, -0.45, -0.18, 0.42, -0.35, 0.22, -0.10][ctx.occ % 7];
    // 1. Punchy forged low-mid titanium slab impact + guard-shock sub
    const sub = tone(0.68, {
      f: (u, t) => 38 + 68 * expd(t, 0.042),
      harm: [[1, 1.0], [2, 0.32]],
      env: (u, t) => att(t, 0.001) * expd(t, 0.19),
    });
    const slab = tone(0.24, {
      f: (u, t) => 195 + 150 * expd(t, 0.012),
      harm: [[1, 1.0], [1.62, 0.65], [2.41, 0.40]],
      env: (u, t) => att(t, 0.0006) * expd(t, 0.055),
    });
    for (let i = 0; i < slab.length; i++) slab[i] = Math.tanh(2.1 * slab[i]);

    // 2. Heavy titanium gong-plate modal bank (broader & deeper than thin sword clash!)
    const base = rng.range(520, 610);
    const ratios = [1, 1.48, 2.09, 2.74, 3.41, 4.18, 5.12, 6.24];
    const plate = I.metal(rng, {
      freqs: ratios.map((r) => base * r * rng.range(0.985, 1.015)),
      amps: ratios.map((_, k) => 1.0 / (1 + 0.22 * k)),
      decays: ratios.map((_, k) => 0.44 * Math.pow(0.76, k)),
      dur: 1.35, twin: 0.0055, attack: 0.0002,
    });
    // 3. Hex-energy crystalline shield shimmer + razor steel edge ring
    const hexRing = I.metal(rng, {
      freqs: [1760, 2637, 3520, 5274, 7040].map((f) => f * rng.range(0.99, 1.01)),
      amps: [0.85, 0.72, 0.60, 0.38, 0.22],
      decays: [0.34, 0.28, 0.22, 0.15, 0.10],
      dur: 1.15, twin: 0.004, attack: 0.0004,
    });
    const tick = bandNoise(rng, 0.03, { f: () => 4100, q: 0.6, env: (u, t) => expd(t, 0.0028) });
    const sparks = grains(rng, 0.36, { rate: (u) => 620 * (1 - u), env: (u) => 1 - u, fLo: 4200, fHi: 11800, len: [0.0006, 0.0024] });
    const bodyMix = mixMono([plate, 1.0], [hexRing, 0.65], [tick, 1.5]);
    for (let i = 0; i < bodyMix.length; i++) bodyMix[i] = Math.tanh(1.45 * bodyMix[i]);
    return stem([
      { sig: bodyMix, gain: 1.0, pan },
      { sig: arenaReflections(bodyMix), gain: 0.42 },
      { sig: slab, gain: 0.85, pan: pan * 0.6 },
      { sig: sub, gain: 0.92, pan: pan * 0.4 },
      { sig: I.taiko(rng, { f0: 62, vel: 0.95, decay: 0.26, slap: 0.75 }), gain: 0.52, pan: pan * 0.5 },
      { sig: sparks, gain: 0.55, pan },
    ]);
  },

  // 43. v2/v3: Supersonic rail-lance electromagnetic sonic crack (#4 Lancer!)
  rail_shot(rng, ev, ctx) {
    const pre = 0.06; // 0.06s hyper-fast capacitor pitch-up chirp!
    const pStart = [0.85, -0.78, 0.82, -0.70, 0.88][ctx.occ % 5];
    const pEnd = [-0.88, 0.75, -0.82, 0.72, -0.86][ctx.occ % 5];
    // Phase 1 (0 -> 0.06s): Blistering electromagnetic capacitor chirp
    const cap = fmTone(pre, {
      fc: (u) => 340 * Math.pow(17.5, Math.pow(u, 1.15)),
      fm: (u) => 180 + 950 * u,
      idx: (u) => 1.4 + 5.6 * u * u,
      env: (u) => Math.pow(u, 1.25),
    });
    const capSpark = grains(rng, pre, { rate: (u) => 1800 * u + 400, env: (u) => 0.4 + 0.6 * u, fLo: 3600, fHi: 12000, len: [0.0005, 0.0018] });

    // Phase 2 (t = 0.06s): Blinding transient Mach-boom whip crack!
    const crack = mixMono(
      [bandNoise(rng, 0.045, { f: () => 4400, q: 0.5, env: (u, t) => expd(t, 0.0038) }), 1.8],
      [highNoise(rng, 0.03, { f: () => 6400, env: (u, t) => expd(t, 0.0028) }), 1.4],
    );
    for (let i = 0; i < crack.length; i++) crack[i] = Math.tanh(2.5 * crack[i]);

    const machBoom = tone(0.62, {
      f: (u, t) => 35 + 145 * expd(t, 0.024),
      harm: [[1, 1.0], [2, 0.34], [3, 0.12]],
      env: (u, t) => att(t, 0.0008) * expd(t, 0.16),
    });
    const lanceZip = fmTone(0.36, {
      fc: (u, t) => 420 + 5200 * expd(t, 0.022),
      fm: (u, t) => 210 + 900 * expd(t, 0.03),
      idx: (u, t) => 7.2 * expd(t, 0.065) + 0.9,
      env: (u, t) => att(t, 0.0008) * expd(t, 0.09),
    });
    const blastL = lowNoise(rng, 0.65, { f: (u, t) => 260 + 11500 * expd(t, 0.095), q: 0.7, env: (u, t) => att(t, 0.001) * expd(t, 0.14) });
    const blastR = lowNoise(rng, 0.65, { f: (u, t) => 290 + 11200 * expd(t, 0.095), q: 0.7, env: (u, t) => att(t, 0.001) * expd(t, 0.14) });

    // Phase 3: Icy metallic rail-barrel resonance tail + ozone crackle
    const icyTail = I.metal(rng, {
      freqs: [1175, 1980, 3140, 4890, 7250].map((f) => f * rng.range(0.985, 1.015)),
      amps: [0.85, 0.72, 0.58, 0.38, 0.24],
      decays: [0.34, 0.28, 0.22, 0.15, 0.10],
      dur: 0.95, twin: 0.0038, attack: 0.0005,
    });
    const ozone = grains(rng, 0.45, { rate: (u) => 950 * Math.pow(1 - u, 1.5), env: (u) => 1 - u, fLo: 4200, fHi: 12000, len: [0.0005, 0.0024] });

    return stem([
      { sig: cap, gain: 0.78, pan: pStart },
      { sig: capSpark, gain: 0.62, pan: pStart },
      { sig: crack, dt: pre, gain: 1.05, pan: 0 },
      { sig: machBoom, dt: pre, gain: 1.02, pan: pStart * 0.25 },
      { sig: panSweep(lanceZip, pStart, pEnd), dt: pre, gain: 0.96 },
      { sig: { L: blastL, R: blastR }, dt: pre, gain: 0.86 },
      { sig: panSweep(icyTail, pStart * 0.6, pEnd * 0.6), dt: pre + 0.006, gain: 0.54 },
      { sig: panSweep(ozone, pStart * 0.5, pEnd * 0.7), dt: pre + 0.01, gain: 0.58 },
    ]);
  },
};

// ============================================================================
//  MIX LEVELS, REVERB SENDS & PRESENCE CARVE PER CUE TYPE
// ============================================================================
const LEVEL = {
  wind_amb: 0.36, sub_swell: 0.58, cut_snap: 0.65, sword_draw: 0.78, eye_flare: 0.60,
  electric_seal: 0.66, drum_fill: 0.58, sonic_dash: 0.78, whoosh: 0.60, whoosh_heavy: 0.72,
  clash: 0.84, clash_big: 0.98, shield_clang: 1.02, slit_open: 0.92, rail_shot: 1.06,
  skid: 0.42, kick_hit: 0.92, punch_crunch: 0.96,
  crater_slam: 1.00, debris_rise: 0.56, rock_kick: 0.66, electric_charge: 0.72, spatial_blast: 1.00,
  blade_brake: 0.68, star_chime: 0.70, riser: 0.62, clone_pop: 0.68, clone_poof: 0.72,
  impact_heavy: 1.00, palm_slam: 0.96, portal_tear: 0.78, summon_step: 0.74, command_zap: 0.82,
  armor_lock: 0.58, war_hum: 0.62, beam_charge: 0.70, silence_drop: 0.72, impact_nuclear: 1.12,
  recall_swoosh: 0.70, portal_shut: 0.82, title_slash: 0.88, title_boom: 1.02, fade_out: 0.18,
};

const SEND = {
  wind_amb: 0.18, sub_swell: 0.10, cut_snap: 0.12, sword_draw: 0.34, eye_flare: 0.45,
  electric_seal: 0.35, drum_fill: 0.22, sonic_dash: 0.24, whoosh: 0.18, whoosh_heavy: 0.22,
  clash: 0.32, clash_big: 0.42, shield_clang: 0.44, slit_open: 0.28, rail_shot: 0.42,
  skid: 0.16, kick_hit: 0.22, punch_crunch: 0.24,
  crater_slam: 0.42, debris_rise: 0.28, rock_kick: 0.20, electric_charge: 0.25, spatial_blast: 0.45,
  blade_brake: 0.24, star_chime: 0.52, riser: 0.25, clone_pop: 0.26, clone_poof: 0.42,
  impact_heavy: 0.44, palm_slam: 0.38, portal_tear: 0.48, summon_step: 0.38, command_zap: 0.38,
  armor_lock: 0.28, war_hum: 0.50, beam_charge: 0.30,
  silence_drop: 0.0, // CRITICAL: ZERO reverb send so the vacuum gap is pure digital silence!
  impact_nuclear: 0.52, recall_swoosh: 0.42, portal_shut: 0.32, title_slash: 0.36, title_boom: 0.52, fade_out: 0.0,
};

// High-mid presence polish (+dB @ 3.5 kHz) so metal, zaps, cracks & poofs slice above the 140 BPM drums
const PRESENCE = {
  sword_draw: 3.5, eye_flare: 2.5, electric_seal: 3.0, clash: 4.0, clash_big: 3.5,
  shield_clang: 3.5, slit_open: 4.0, rail_shot: 4.2,
  kick_hit: 2.5, punch_crunch: 3.5, blade_brake: 3.0, star_chime: 2.5, clone_pop: 3.0,
  clone_poof: 4.5, command_zap: 4.0, armor_lock: 3.5, recall_swoosh: 4.0, portal_shut: 3.5, title_slash: 4.0,
};

function renderSfx(mix, C) {
  const evs = C.events.slice().sort((a, b) => a.t - b.t);
  const occ = {};
  const missing = [];
  for (const ev of evs) {
    const k = (occ[ev.type] = (occ[ev.type] ?? -1) + 1);
    const fn = SFX[ev.type];
    if (!fn) {
      missing.push(ev.type);
      continue;
    }
    const ctx = {
      occ: k,
      next: (e, types, within) =>
        evs.find((x) => x !== e && x.t > e.t + 0.04 && x.t - e.t <= within && types.includes(x.type)),
    };
    const rng = new Rng(`stickman_v2:sfx:${ev.type}:${k}`);
    const sig = fn(rng, ev, ctx);
    const pres = PRESENCE[ev.type];
    if (pres) {
      for (const ch of [sig.L, sig.R]) D.filt(ch, 'peak', 3500, 0.9, pres);
    }
    const s = clamp(ev.strength ?? 0.8, 0, 1);
    const g = (LEVEL[ev.type] ?? 0.5) * lerp(0.50, 1.0, s);
    mix.add('sfx', ev.t, sig, { gain: g, send: SEND[ev.type] ?? 0.25 });
  }
  return missing;
}

module.exports = { renderSfx, SFX, LEVEL, SEND };
