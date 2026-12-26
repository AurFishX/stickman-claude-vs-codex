'use strict';
// ============================================================================
//  sfx.js — one synthesized sound design per cue `type`.
//  Each designer returns a stereo stem {L, R} (peak-normalised; positioned in
//  the stereo field: Claude = screen-left, Codex = screen-right, clashes
//  centre). The dispatcher scales by strength, sets reverb send, and drops it
//  on the timeline at ev.t.
// ============================================================================
const D = require('./dsp');
const I = require('./instruments');
const { SR, TAU, secs, clamp, lerp, smooth, mtof, Rng } = D;

// ---------------------------------------------------------------------------
//  building blocks
// ---------------------------------------------------------------------------
const expd = (t, tau) => Math.exp(-t / tau);
const att = (t, a) => (t < a ? t / a : 1);
const cp = (p) => { const th = ((clamp(p, -1, 1) + 1) * Math.PI) / 4; return [Math.cos(th) * Math.SQRT2, Math.sin(th) * Math.SQRT2]; };
const src = (rng, n, color) => (color === 'pink' ? D.pink(n, rng) : color === 'brown' ? D.brown(n, rng) : D.white(n, rng));

/** Noise through a swept band-pass. f/env get (u = 0..1 progress, t = seconds). */
function bandNoise(rng, dur, o) {
  const n = secs(dur), x = src(rng, n, o.color), f = new D.SVF(), out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const u = i / n, t = i / SR;
    if ((i & 15) === 0) f.set(o.f(u, t), typeof o.q === 'function' ? o.q(u, t) : o.q ?? 1);
    out[i] = f.bpn(x[i]) * o.env(u, t);
  }
  return D.edgeFade(out, 0.004, 0.0005);
}
/** Noise through a swept low-pass. */
function lowNoise(rng, dur, o) {
  const n = secs(dur), x = src(rng, n, o.color), f = new D.SVF(), out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const u = i / n, t = i / SR;
    if ((i & 15) === 0) f.set(o.f(u, t), o.q ?? 0.7);
    out[i] = f.process(x[i]) * o.env(u, t);
  }
  return D.edgeFade(out, 0.004, 0.0005);
}
/** Phase-continuous swept tone with optional harmonic recipe [[ratio, amp]]. */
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
/** Sparse grains: tiny windowed noise ticks or sine sparkles (density = rate(u) per second). */
function grains(rng, dur, o) {
  const n = secs(dur), out = new Float32Array(n);
  const { rate, env = () => 1, fLo = 2000, fHi = 8000, len = [0.001, 0.004], kind = 'noise' } = o;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    if (rng.next() < rate(u) / SR) {
      const gl = secs(rng.range(len[0], len[1])), amp = env(u) * rng.range(0.3, 1), f = fLo * Math.pow(fHi / fLo, rng.next());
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
/** Mix mono arrays: items = [arr, gain, dtSeconds]. */
function mix(...items) {
  let n = 0;
  for (const [a, , dt = 0] of items) n = Math.max(n, secs(dt) + a.length);
  const out = new Float32Array(n);
  for (const [a, g, dt = 0] of items) { const o = Math.round(dt * SR); for (let i = 0; i < a.length; i++) out[o + i] += a[i] * g; }
  return out;
}
/** Mono → stereo with a linear pan sweep. */
function panSweep(mono, p0, p1) {
  const n = mono.length, L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) { const [gl, gr] = cp(lerp(p0, p1, i / n)); L[i] = mono[i] * gl; R[i] = mono[i] * gr; }
  return { L, R };
}
/** Short early-reflection "room" (sword fights in a valley) → stereo. */
function room(mono) {
  const taps = [[0.0071, 0.5, -0.6], [0.0113, 0.42, 0.55], [0.0167, 0.36, -0.3], [0.0229, 0.3, 0.75], [0.0311, 0.24, -0.8], [0.0397, 0.18, 0.4], [0.0523, 0.12, -0.2]];
  const s = D.filt(Float32Array.from(mono), 'lowpass', 4500, 0.7);
  const n = s.length + secs(0.06), L = new Float32Array(n), R = new Float32Array(n);
  for (const [d, g, p] of taps) {
    const o = secs(d), [gl, gr] = cp(p);
    for (let i = 0; i < s.length; i++) { L[o + i] += s[i] * g * gl; R[o + i] += s[i] * g * gr; }
  }
  return { L, R };
}
/** Assemble layers [{sig (mono|{L,R}), dt, gain, pan}] into a normalised stereo stem. */
function stem(layers, post) {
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
  D.edgeFade(L, 0.005); D.edgeFade(R, 0.005);
  D.peakNorm2(L, R, 1);
  return { L, R };
}
const stereoOf = (rng, fn) => ({ L: fn(rng), R: fn(rng) }); // independent L/R renders = natural width

/** Sword-on-sword clang: inharmonic plate modes 2–9 kHz + body modes + tick + zing. */
function clang(rng, s, big) {
  const base = big ? rng.range(1350, 1650) : rng.range(1900, 2500);
  const freqs = [], amps = [], decays = [];
  [1, 1.34, 1.71, 2.17, 2.61, 3.09, 3.62, 4.2].forEach((r, k) => {
    const f = base * r * rng.range(0.97, 1.03);
    if (f > 10000) return;
    freqs.push(f); amps.push(rng.range(0.6, 1) / (1 + 0.3 * k));
    decays.push((big ? 0.4 : 0.26) * (0.5 + 0.5 * s) * Math.pow(base / f, 0.8));
  });
  const bf = rng.range(650, 900);
  freqs.push(bf, bf * 1.53); amps.push(0.5, 0.3); decays.push(0.07, 0.05);
  const ring = I.metal(rng, { freqs, amps, decays, dur: big ? 1.8 : 1.0, twin: 0.006 });
  const tick = bandNoise(rng, 0.03, { f: () => 3000, q: 0.5, env: (u, t) => expd(t, 0.0025) });
  const zing = bandNoise(rng, 0.3, { f: (u) => 6000 - 1500 * u, q: 3, env: (u, t) => expd(t, 0.06) });
  const m = mix([ring, 1], [tick, 1.4], [zing, 0.6]);
  for (let i = 0; i < m.length; i++) m[i] = Math.tanh(1.3 * m[i]);
  return m;
}
const IMPACTS = ['clash', 'clash_big', 'impact_heavy', 'impact_ultimate', 'palm_slam'];

// ---------------------------------------------------------------------------
//  sound designers, keyed by cue type
// ---------------------------------------------------------------------------
const SFX = {
  wind_start(rng, ev, ctx) {
    const nx = ctx.next(ev, ['whoosh', 'clash_big', 'clash'], 10);
    const dur = clamp((nx ? nx.t : ev.t + 3.6) - ev.t + 0.5, 2, 10);
    const ph = [0, 1, 2, 3].map(() => rng.range(0, TAU));
    const gust = (t) => clamp(0.5 + 0.22 * Math.sin(TAU * 0.17 * t + ph[0]) + 0.17 * Math.sin(TAU * 0.41 * t + ph[1]) + 0.11 * Math.sin(TAU * 0.73 * t + ph[2]), 0, 1);
    const fade = (t) => smooth(t / 1.1) * (1 - smooth((t - (dur - 0.7)) / 0.7));
    const side = (lag) => mix(
      [bandNoise(rng, dur, { color: 'pink', f: (u, t) => 280 + 900 * gust(t + lag), q: 0.8, env: (u, t) => fade(t) * (0.35 + 0.65 * Math.pow(gust(t + lag), 1.5)) }), 1],
      [bandNoise(rng, dur, { f: (u, t) => 1300 + 1100 * gust(t + lag), q: 12, env: (u, t) => fade(t) * Math.pow(gust(t + lag), 3) }), 1.6],
    );
    return stem([{ sig: { L: side(0), R: side(0.7) } }]);
  },

  ink_drop(rng, ev) {
    const plip = (f0, f1, dur, tau) => tone(dur, { f: (u, t) => f0 + (f1 - f0) * (1 - expd(t, 0.01)), env: (u, t) => att(t, 0.0008) * expd(t, tau) });
    const air = () => bandNoise(rng, 2.2, { f: (u) => 1800 - 900 * u, q: 0.6, env: (u, t) => smooth(t / 0.5) * expd(Math.max(0, t - 0.5), 0.5) });
    return stem([
      { sig: plip(650, 1900, 0.15, 0.025) },
      { sig: plip(900, 2400, 0.12, 0.018), dt: 0.17, gain: 0.35 * ev.strength, pan: 0.15 },
      { sig: bandNoise(rng, 0.05, { f: () => 4500, q: 0.7, env: (u, t) => expd(t, 0.004) }), gain: 0.4 },
      // the bloom: ink spreading through wet paper
      { sig: tone(1.6, { f: (u) => 150 - 30 * u, harm: [[1, 1], [2, 0.4]], env: (u, t) => smooth(t / 0.2) * expd(Math.max(0, t - 0.2), 0.45) }), gain: 0.22 },
      { sig: bandNoise(rng, 2.4, { color: 'pink', f: (u, t) => 300 + 900 * smooth(t / 0.4) * (1 - u), q: 0.7, env: (u, t) => smooth(t / 0.35) * expd(Math.max(0, t - 0.35), 0.6) }), gain: 0.8 },
      { sig: { L: air(), R: air() }, gain: 0.5 },
    ]);
  },

  brush_stroke(rng, ev, ctx) {
    const dur = 0.5 + 0.2 * ev.strength;
    const press = (u) => smooth(u / 0.08) * (0.75 + 0.25 * Math.sin(TAU * 2.3 * u + 1)) * (1 - smooth((u - 0.8) / 0.2));
    const flutter = D.peakNorm(lowNoise(rng, dur, { f: () => 45, env: () => 1 }), 1);
    const bristle = bandNoise(rng, dur, { f: (u) => 2600 + 1400 * u + 2500 * smooth((u - 0.78) / 0.22), q: 1.3, env: (u) => press(u) });
    for (let i = 0; i < bristle.length; i++) bristle[i] *= 0.4 + 0.6 * Math.abs(flutter[i]);
    const grit = grains(rng, dur, { rate: (u) => 1200 * press(u), env: press, fLo: 3000, fHi: 9000, len: [0.0005, 0.0015] });
    const paper = bandNoise(rng, dur, { color: 'pink', f: () => 850, q: 0.8, env: (u) => press(u) });
    const mono = mix([bristle, 1], [grit, 0.5], [paper, 0.6]);
    const p0 = ctx.occ % 2 === 0 ? -0.55 : 0.3;
    return stem([{ sig: panSweep(mono, p0, p0 + 0.25) }]);
  },

  sword_draw(rng, ev) {
    const dr = 0.2; // the blade clears the scabbard after 200 ms → "铮"
    const cut = (t) => 1 - smooth((t - dr) / 0.02);
    const scrape = mix(
      [bandNoise(rng, dr + 0.03, { f: (u) => 1800 + 4800 * Math.pow(u, 1.3), q: 5, env: (u, t) => (0.25 + 0.75 * t / dr) * cut(t) }), 1],
      [bandNoise(rng, dr + 0.03, { f: (u) => 2700 + 6500 * Math.pow(u, 1.3), q: 3, env: (u, t) => (0.25 + 0.75 * t / dr) * cut(t) }), 0.6],
    );
    const base = rng.range(1150, 1250);
    const freqs = [1, 2.756, 5.404, 8.933].map((r) => base * r), amps = [1, 0.7, 0.45, 0.25], decays = [0.4, 0.28, 0.18, 0.1];
    for (let k = 0; k < 6; k++) { freqs.push(rng.range(3000, 9000)); amps.push(rng.range(0.1, 0.3)); decays.push(rng.range(0.06, 0.2)); }
    const ring = I.metal(rng, {
      freqs, amps, decays, dur: 2.4, twin: 0.003,
      glide: (t) => (t < dr ? 0.94 + 0.06 * (t / dr) : 1),
      envFn: (t) => (t < dr ? 0.1 + 0.25 * (t / dr) : 0.35 + 0.65 * smooth((t - dr) / 0.003)),
    });
    const shing = bandNoise(rng, 0.2, { f: () => 6500, q: 0.8, env: (u, t) => att(t, 0.001) * expd(t, 0.04) });
    return stem([{ sig: scrape, gain: 0.7, pan: -0.35 }, { sig: ring, pan: -0.3 }, { sig: shing, dt: dr, gain: 0.5, pan: -0.3 }]);
  },

  seal_hum(rng, ev, ctx) {
    const nx = ctx.next(ev, ['whoosh', ...IMPACTS], 2); // let the hum die away as the action starts
    const dur = Math.min(0.9 + 0.6 * ev.strength, nx ? nx.t - ev.t + 0.1 : 9), rel = 0.45, T = dur + rel;
    const env = (t) => smooth(t / 0.2) * (1 - smooth((t - dur) / rel));
    const hum = (det) => tone(T, {
      f: (u, t) => 220 * (1 + 0.002 * Math.sin(TAU * 0.35 * t + det * 900)),
      harm: [[1, 0.55], [1.0035 + det, 0.45], [1.5, 0.35], [2, 0.5], [2.004 + det, 0.4], [3, 0.25], [4, 0.14], [4.012 + det, 0.1], [6, 0.05]],
      env: (u, t) => env(t),
    });
    const shimmer = tone(T, { f: () => 1760, env: (u, t) => env(t) * (0.5 + 0.5 * Math.sin(TAU * 7 * t)) });
    const airy = () => bandNoise(rng, T, { f: () => 5200, q: 2, env: (u, t) => env(t) });
    const sparks = grains(rng, T, { rate: () => 22, env: (u) => env(u * T), fLo: 3000, fHi: 6500, len: [0.01, 0.03], kind: 'sine' });
    return stem([
      { sig: { L: hum(0), R: hum(0.0021) } },
      { sig: shimmer, gain: 0.1, pan: 0.3 },
      { sig: { L: airy(), R: airy() }, gain: 0.35 },
      { sig: sparks, gain: 0.25, pan: 0.45 },
    ], (L, R) => { for (let i = 0; i < L.length; i++) { L[i] *= 0.6; } }); // lean right: Codex
  },

  drum_roll(rng, ev) {
    const dur = ev.dur || 0.6, layers = [];
    let t = 0, k = 0;
    while (t < dur) {
      const u = t / dur;
      layers.push({ sig: I.taiko(rng, { f0: 135 + rng.range(-6, 6), vel: lerp(0.3, 1, Math.pow(u, 1.3)), decay: 0.14, slap: 0.8 }), dt: t, pan: k % 2 ? 0.2 : -0.2 });
      t += 1 / lerp(11, 26, u); k++;
    }
    layers.push({ sig: tone(dur + 0.35, { f: () => 52, env: (u, t2) => Math.pow(clamp(t2 / dur, 0, 1), 2) * (1 - smooth((t2 - dur) / 0.3)) }), gain: 0.3 });
    return stem(layers);
  },

  whoosh(rng, ev, ctx) {
    const s = ev.strength, nx = ctx.next(ev, IMPACTS, 0.75);
    let dur = 0.3 + 0.35 * s, peak = 0.62;
    if (nx) { const gap = nx.t - ev.t; dur = gap + 0.12; peak = (gap - 0.03) / dur; } // crest lands on the hit
    const env = (u) => (u < peak ? Math.pow(u / peak, 2.2) : Math.pow(Math.max(0, 1 - (u - peak) / (1 - peak)), 1.6));
    const fc = (u) => { const e = u < peak ? u / peak : 1 - ((u - peak) / (1 - peak)) * 0.6; return 250 + (1200 + 2600 * s) * Math.pow(e, 1.5); };
    const mono = mix(
      [bandNoise(rng, dur, { color: 'pink', f: fc, q: 1.1, env }), 1],
      [bandNoise(rng, dur, { f: (u) => fc(u) * 2.2, q: 2.5, env: (u) => env(u) * 0.4 }), 0.6],
      [lowNoise(rng, dur, { f: (u) => 120 + 200 * env(u), q: 0.8, env }), 0.8 * s],
    );
    const dir = ctx.occ % 2 ? -1 : 1;
    return stem([{ sig: panSweep(mono, -0.65 * dir, 0.65 * dir) }]);
  },

  clash(rng, ev) {
    const m = clang(rng, ev.strength, false);
    return stem([{ sig: m, pan: rng.range(-0.15, 0.15) }, { sig: room(m), gain: 0.4 }]);
  },
  clash_big(rng, ev) { return heavy(rng, ev, true); },
  impact_heavy(rng, ev) { return heavy(rng, ev, false); },

  slide(rng, ev) {
    const dur = 0.5 + 0.3 * ev.strength;
    const env = (u, t) => att(t, 0.01) * Math.pow(1 - u, 1.4);
    const one = () => mix(
      [bandNoise(rng, dur, { color: 'brown', f: (u) => 1100 - 600 * u, q: 0.9, env }), 1],
      [grains(rng, dur, { rate: (u) => 700 * (1 - u) + 60, env: (u) => Math.pow(1 - u, 1.2), fLo: 1500, fHi: 5000, len: [0.0006, 0.002] }), 0.7],
    );
    return stem([{ sig: panSweep(one(), -0.1, -0.6), gain: 0.85 }, { sig: panSweep(one(), 0.1, 0.6) }]);
  },

  spark_chime(rng, ev) {
    const layers = [86, 88, 93, 98, 100].map((m, k) => ({ sig: I.bell(rng, { freq: mtof(m), vel: 1 - k * 0.12, t60: 1.6 }), dt: k * 0.045, pan: -0.55 + k * 0.1, gain: 0.5 }));
    const sp = () => grains(rng, 1.0, { rate: (u) => 140 * (1 - u), env: (u) => 1 - u, fLo: 5000, fHi: 11000, len: [0.004, 0.012], kind: 'sine' });
    layers.push({ sig: { L: sp(), R: sp() }, gain: 0.35, pan: -0.3 });
    layers.push({ sig: tone(1.0, { f: () => 147, harm: [[1, 1], [2, 0.3]], env: (u, t) => smooth(t / 0.15) * expd(Math.max(0, t - 0.15), 0.3) }), gain: 0.15, pan: -0.3 });
    layers.push({ sig: bandNoise(rng, 1.0, { f: () => 8000, q: 1.5, env: (u, t) => att(t, 0.01) * expd(t, 0.25) }), gain: 0.2, pan: -0.4 });
    return stem(layers);
  },

  clone_split(rng, ev) {
    const N = ev.strength >= 0.95 ? 8 : 5;
    const layers = [{ sig: tone(0.4, { f: (u, t) => 90 + 60 * expd(t, 0.03), env: (u, t) => att(t, 0.003) * expd(t, 0.1) }), gain: 0.6, pan: -0.3 }];
    const pans = Array.from({ length: N }, (_, k) => lerp(-0.8, 0.8, k / (N - 1)));
    const order = [...pans.keys()].sort((a, b) => Math.abs(pans[a] + 0.3) - Math.abs(pans[b] + 0.3)); // burst outward from Claude
    let dt = 0.03;
    for (const k of order) {
      const p = pans[k];
      layers.push({ sig: bandNoise(rng, 0.22, { f: (u) => 700 + 3200 * Math.pow(u, 0.7), q: 1.4, env: (u, t) => att(t, 0.006) * Math.pow(1 - u, 2) }), dt, pan: p, gain: 0.8 });
      layers.push({ sig: tone(0.12, { f: (u, t) => 70 + 60 * expd(t, 0.02), env: (u, t) => att(t, 0.002) * expd(t, 0.035) }), dt, pan: p * 0.5, gain: 0.5 });
      layers.push({ sig: I.bell(rng, { freq: mtof(rng.pick([86, 88, 91, 93, 95, 98])), vel: 0.6, t60: 0.7 }), dt: dt + 0.02, pan: p, gain: 0.12 });
      dt += rng.range(0.045, 0.065);
    }
    const sp = () => grains(rng, 1.0, { rate: (u) => 90 * (1 - u), env: (u) => 1 - u, fLo: 4500, fHi: 10000, len: [0.004, 0.012], kind: 'sine' });
    layers.push({ sig: { L: sp(), R: sp() }, dt: 0.1, gain: 0.3 });
    return stem(layers);
  },

  // "fsssh" — ink dispersing: density of grains collapses, filter sinks, airy tail, tiny glint
  clone_vanish(rng, ev, ctx) {
    const one = (dur) => mix(
      [bandNoise(rng, dur, { f: (u) => 7000 * Math.pow(0.3, u), q: 0.9, env: (u, t) => att(t, 0.03) * Math.pow(1 - u, 2.2) }), 0.9],
      [bandNoise(rng, 0.12, { color: 'pink', f: () => 900, q: 0.7, env: (u, t) => att(t, 0.008) * expd(t, 0.035) }), 0.5],
      [grains(rng, dur, { rate: (u) => 1800 * Math.pow(0.012, u), env: (u) => Math.pow(1 - u, 1.3), fLo: 2500, fHi: 9000, len: [0.002, 0.006] }), 0.8],
      [I.bell(rng, { freq: mtof(rng.pick([98, 100, 103, 105])), vel: 0.5, t60: 0.5 }), 0.1, dur * 0.3],
    );
    if (ev.strength < 0.95) {
      const p = [0.15, 0.4, -0.05, 0.55, 0.3][ctx.occ % 5];
      return stem([{ sig: panSweep(one(0.6), p, p + 0.15) }]);
    }
    const layers = [];
    for (let k = 0; k < 8; k++) layers.push({ sig: one(rng.range(0.9, 1.3)), dt: k * 0.03, pan: (k % 2 ? 1 : -1) * lerp(0.2, 0.85, k / 7), gain: 0.5 });
    const air = () => bandNoise(rng, 1.6, { f: (u) => 5000 * Math.pow(0.4, u), q: 0.7, env: (u, t) => smooth(t / 0.1) * Math.pow(1 - u, 2) });
    layers.push({ sig: { L: air(), R: air() }, gain: 0.5 });
    return stem(layers);
  },

  palm_slam(rng) {
    const rum = () => lowNoise(rng, 2.0, { color: 'brown', f: () => 130, q: 0.8, env: (u, t) => att(t, 0.03) * expd(t, 0.4) * (0.75 + 0.25 * Math.sin(TAU * 9 * t)) });
    return stem([
      { sig: tone(1.2, { f: (u, t) => 40 + 50 * expd(t, 0.06), env: (u, t) => att(t, 0.002) * expd(t, 0.32) }), pan: 0.15 },
      { sig: I.taiko(rng, { f0: 70, vel: 1, decay: 0.25, slap: 0.4 }), gain: 0.8, pan: 0.2 },
      { sig: lowNoise(rng, 0.2, { f: () => 2000, env: (u, t) => expd(t, 0.012) }), gain: 0.5, pan: 0.25 },
      { sig: { L: rum(), R: rum() }, gain: 0.55 },
      { sig: grains(rng, 1.0, { rate: (u) => 120 * (1 - u), env: (u) => 1 - u, fLo: 800, fHi: 4000, len: [0.002, 0.008] }), gain: 0.35, pan: 0.35 },
    ]);
  },

  portal_open(rng, ev) {
    const d = ev.dur || 1.0, pk = d * 0.85, T = d + 2.5;
    const swellEnv = (t) => (t < pk ? Math.pow(t / pk, 3) : expd(t - pk, 0.6));
    const sw = () => bandNoise(rng, T, { color: 'pink', q: 0.6, f: (u, t) => 250 + 3500 * Math.pow(clamp(t / pk, 0, 1), 2) * (t > pk ? expd(t - pk, 0.5) : 1), q: 0.9, env: (u, t) => swellEnv(t) });
    const drone = tone(T, { f: () => mtof(50), harm: [[1, 1], [2, 0.6], [3, 0.3], [1.5, 0.4], [4, 0.12]], env: (u, t) => smooth(t / (d * 0.8)) * (1 - smooth((t - (T - 1.2)) / 1.2)) });
    const wd = d + 0.5;
    const wh = bandNoise(rng, wd, { f: (u) => 400 + 1800 * Math.sin(Math.PI * u), q: 1.5, env: (u) => Math.sin(Math.PI * u) });
    const rot = { L: new Float32Array(wh.length), R: new Float32Array(wh.length) };
    for (let i = 0; i < wh.length; i++) { const [gl, gr] = cp(0.85 * Math.sin((TAU * 1.6 * i) / SR)); rot.L[i] = wh[i] * gl; rot.R[i] = wh[i] * gr; }
    return stem([
      { sig: { L: sw(), R: sw() }, gain: 0.8 },
      { sig: drone, gain: 0.22 },
      { sig: rot, gain: 0.55 },
      { sig: tone(1.2, { f: (u, t) => 45 + 30 * expd(t, 0.1), env: (u, t) => att(t, 0.01) * expd(t, 0.4) }), dt: pk, gain: 0.8, pan: 0.2 },
    ]);
  },

  summon(rng, ev, ctx) {
    const p = [0.25, 0.6, 0.85, 0.45][ctx.occ % 4];
    const layers = [
      { sig: I.taiko(rng, { f0: 64, vel: 1, decay: 0.2, slap: 0.6 }), pan: p * 0.6, gain: 0.75 },
      { sig: lowNoise(rng, 0.3, { f: () => 450, env: (u, t) => att(t, 0.002) * expd(t, 0.05) }), gain: 0.6, pan: p },
    ];
    for (let k = 0; k < 4; k++) {
      const b = rng.range(2500, 5000);
      layers.push({ sig: I.metal(rng, { freqs: [b, b * 1.52, b * 2.31], amps: [1, 0.6, 0.3], decays: [0.06, 0.04, 0.025], dur: 0.4, twin: 0.004 }), dt: 0.01 + k * rng.range(0.025, 0.045), pan: clamp(p + rng.range(-0.2, 0.2), -1, 1), gain: 0.22 });
    }
    const sb = rng.range(1800, 2400);
    layers.push({ sig: I.metal(rng, { freqs: [sb, sb * 1.41, sb * 2.13, sb * 2.94], amps: [1, 0.7, 0.5, 0.3], decays: [0.5, 0.4, 0.3, 0.2], dur: 1.4, twin: 0.003, envFn: (t) => smooth(t / 0.15) }), gain: 0.2, pan: p });
    const breath = mix(
      [bandNoise(rng, 0.9, { color: 'pink', f: (u) => 500 + 300 * Math.sin(Math.PI * u), q: 3, env: (u, t) => smooth(t / 0.15) * Math.pow(1 - u, 1.5) }), 1],
      [bandNoise(rng, 0.9, { color: 'pink', f: (u) => 1100 + 300 * Math.sin(Math.PI * u), q: 3, env: (u, t) => smooth(t / 0.15) * Math.pow(1 - u, 1.5) }), 0.6],
    );
    layers.push({ sig: breath, dt: 0.04, gain: 0.5, pan: p });
    return stem(layers);
  },

  // 小锣 "tsiang!": Peking-opera small gong whose pitch glides UP, plus a woodblock tick
  command(rng) {
    const f0 = 620;
    return stem([
      { sig: I.metal(rng, { freqs: [1, 1.47, 2.09, 2.74, 3.52, 4.63].map((r) => f0 * r), amps: [1, 0.6, 0.45, 0.3, 0.2, 0.12], decays: [0.3, 0.2, 0.15, 0.1, 0.07, 0.05], dur: 1.6, twin: 0.003, glide: (t) => 1 + 0.13 * (1 - expd(t, 0.06)) }), pan: 0.35 },
      { sig: I.woodblock(rng, { f: 1100 }), gain: 0.5, pan: 0.35 },
      { sig: tone(0.6, { f: () => 110, harm: [[1, 1], [2, 0.3]], env: (u, t) => att(t, 0.003) * expd(t, 0.15) }), gain: 0.45, pan: 0.2 },
    ]);
  },

  armor_settle(rng) {
    const layers = [];
    for (const [ft, p] of [[0, 0.35], [0.2, 0.6]]) {
      layers.push({ sig: I.taiko(rng, { f0: 75, vel: 0.8, decay: 0.1, slap: 0.4 }), dt: ft, pan: p, gain: 0.6 });
      for (let k = 0; k < 5; k++) {
        const b = rng.range(2200, 4800);
        layers.push({ sig: I.metal(rng, { freqs: [b, b * 1.52, b * 2.31, b * 3.1], amps: [1, 0.6, 0.35, 0.2], decays: [rng.range(0.03, 0.06), 0.03, 0.02, 0.015], dur: 0.35, twin: 0.005 }), dt: ft + rng.range(0, 0.13), pan: clamp(p + rng.range(-0.25, 0.25), -1, 1), gain: rng.range(0.25, 0.45) });
      }
    }
    return stem(layers);
  },

  riser(rng, ev) {
    const d = ev.dur || 2, cut = d - 0.12;
    const layers = [];
    let t = 0, iv = 0.14, k = 0;
    while (t < cut) { // accelerating snare roll
      const u = t / cut;
      layers.push({ sig: I.snare(rng, { vel: lerp(0.25, 1, Math.pow(u, 1.5)), decay: 0.07 }), dt: t, pan: k % 2 ? 0.15 : -0.15, gain: 0.55 });
      iv = Math.max(0.022, iv * 0.93); t += iv; k++;
    }
    const sweep = () => bandNoise(rng, cut, { f: (u) => 300 * Math.pow(8000 / 300, Math.pow(u, 1.2)), q: 2, env: (u) => Math.pow(u, 2.2) });
    layers.push({ sig: { L: sweep(), R: sweep() }, gain: 0.9 });
    layers.push({ sig: tone(cut, { f: (u) => 140 * Math.pow(2, 2.5 * Math.pow(u, 1.6)), harm: [[1, 1], [2, 0.5], [3, 0.33], [4, 0.25], [5, 0.2], [6, 0.16]], env: (u) => u * u }), gain: 0.35 });
    layers.push({ sig: tone(cut, { f: () => 41, env: (u) => Math.pow(u, 3) }), gain: 0.25 });
    const cs = Math.round((cut - 0.012) * SR), ce = Math.round(cut * SR);
    return stem(layers, (L, R) => { // hard "suck-out" gap before the impact
      for (let i = cs; i < L.length; i++) { const g = i >= ce ? 0 : 1 - (i - cs) / (ce - cs); L[i] *= g; R[i] *= g; }
    });
  },

  war_cry(rng) {
    const dur = 0.95;
    const envFn = (t) => smooth(t / 0.06) * (t < 0.4 ? 1 : lerp(1, 0.45, smooth((t - 0.4) / 0.35))) * (1 - smooth((t - (dur - 0.25)) / 0.25));
    const ch = I.choir(rng, { notes: [38, 45, 50, 57], dur, rel: 0.05, vowel: 'oh', voices: 6, detune: 25, vib: 0.25, glide: (t) => -4 * (1 - smooth(t / 0.14)), envFn });
    const hah = mix(
      [bandNoise(rng, dur, { color: 'pink', f: () => 650, q: 3, env: (u, t) => envFn(t) * expd(t, 0.25) }), 1],
      [bandNoise(rng, dur, { color: 'pink', f: () => 1100, q: 3, env: (u, t) => envFn(t) * expd(t, 0.25) }), 0.6],
    );
    return stem([{ sig: ch, pan: 0.3 }, { sig: hah, gain: 0.5, pan: 0.35 }]);
  },

  impact_ultimate(rng) {
    const blast = () => lowNoise(rng, 3, { f: (u, t) => 400 + 12000 * expd(t, 0.35), q: 0.6, env: (u, t) => att(t, 0.003) * expd(t, 0.45) });
    const rum = () => lowNoise(rng, 3, { color: 'brown', f: () => 160, env: (u, t) => smooth(t / 0.05) * expd(t, 0.8) });
    const crack = mix(
      [bandNoise(rng, 0.08, { f: () => 3500, q: 0.5, env: (u, t) => expd(t, 0.006) }), 1.5],
      [grains(rng, 0.3, { rate: (u) => 3000 * Math.pow(0.03, u), env: (u) => 1 - u, fLo: 2000, fHi: 9000, len: [0.0005, 0.002] }), 0.8],
    );
    for (let i = 0; i < crack.length; i++) crack[i] = Math.tanh(2 * crack[i]);
    return stem([
      { sig: tone(3, { f: (u, t) => 30 + 60 * expd(t, 0.12), harm: [[1, 1], [2, 0.3]], env: (u, t) => att(t, 0.002) * expd(t, 0.7) }) },
      { sig: crack, gain: 0.8 },
      { sig: clang(rng, 1, true), gain: 0.6 },
      { sig: { L: blast(), R: blast() }, gain: 0.8 },
      { sig: { L: rum(), R: rum() }, gain: 0.5 },
      { sig: I.taiko(rng, { f0: 50, vel: 1, decay: 0.6 }), gain: 0.6, pan: -0.3 },
      { sig: I.taiko(rng, { f0: 56, vel: 1, decay: 0.6 }), dt: 0.008, gain: 0.6 },
      { sig: I.taiko(rng, { f0: 62, vel: 1, decay: 0.6 }), dt: 0.015, gain: 0.6, pan: 0.3 },
    ]);
  },

  recall(rng, ev, ctx) {
    const dur = 0.5;
    const env = (u) => Math.pow(u, 1.8) * (1 - smooth((u - 0.94) / 0.06));
    const mono = mix(
      [bandNoise(rng, dur, { f: (u) => 6000 * Math.pow(500 / 6000, u), q: 1.6, env }), 1],
      [bandNoise(rng, dur, { f: (u) => 4200 - 1200 * u, q: 2.5, env: (u) => env(u) * (1 - 0.5 * u) }), 0.8], // airy presence edge
      [tone(dur, { f: (u) => 1400 * Math.pow(180 / 1400, u), harm: [[1, 1], [1.5, 0.3]], env: (u) => env(u) * 0.5 }), 0.3],
    );
    const p0 = [-0.8, 0.9, -0.5, 0.7][ctx.occ % 4];
    return stem([
      { sig: panSweep(mono, p0, 0.25) },
      { sig: tone(0.2, { f: (u, t) => 90 + 40 * expd(t, 0.02), env: (u, t) => att(t, 0.002) * expd(t, 0.04) }), dt: dur - 0.01, pan: 0.25, gain: 0.5 },
    ]);
  },

  seal_stamp(rng, ev) {
    return stem([
      { sig: I.metal(rng, { freqs: [190, 430, 960, 1850].map((f) => f * rng.range(0.97, 1.03)), amps: [1, 0.7, 0.45, 0.25], decays: [0.09, 0.06, 0.04, 0.025], dur: 0.5, twin: 0 }) },
      { sig: bandNoise(rng, 0.03, { f: () => 2500, q: 0.6, env: (u, t) => expd(t, 0.003) }), gain: 0.6 },
      { sig: tone(0.5, { f: (u, t) => 80 + 50 * expd(t, 0.02), env: (u, t) => att(t, 0.001) * expd(t, 0.09) }), gain: 0.9 },
      { sig: bandNoise(rng, 0.12, { f: () => 1200, q: 1.2, env: (u, t) => att(t, 0.001) * expd(t, 0.02) }), gain: 0.35 * ev.strength },
      { sig: bandNoise(rng, 0.25, { color: 'pink', f: () => 700, q: 0.8, env: (u, t) => att(t, 0.004) * expd(t, 0.06) }), gain: 0.3 },
    ]);
  },

  title_hit(rng) {
    return stem([
      { sig: I.taiko(rng, { f0: 48, vel: 1, decay: 0.6 }), gain: 0.7, pan: -0.35 },
      { sig: I.taiko(rng, { f0: 54, vel: 1, decay: 0.6 }), dt: 0.01, gain: 0.7 },
      { sig: I.taiko(rng, { f0: 60, vel: 1, decay: 0.6 }), dt: 0.018, gain: 0.7, pan: 0.35 },
      { sig: tone(2.5, { f: (u, t) => 34 + 40 * expd(t, 0.1), env: (u, t) => att(t, 0.002) * expd(t, 0.6) }), gain: 0.7 },
      { sig: I.gong(rng, { f0: 98, dur: 6.5 }), dt: 0.005, gain: 0.85 },
      { sig: I.cymbal(rng, { dur: 3 }), gain: 0.3 },
    ]);
  },

  caption(rng) {
    const sp = grains(rng, 0.8, { rate: (u) => 40 * (1 - u), env: (u) => 1 - u, fLo: 6000, fHi: 11000, len: [0.004, 0.01], kind: 'sine' });
    return stem([
      { sig: I.bell(rng, { freq: mtof(86), vel: 1, t60: 1.4, bright: 0.6 }) },
      { sig: I.bell(rng, { freq: mtof(93), vel: 1, t60: 1.2, bright: 0.6 }), dt: 0.07, gain: 0.5, pan: 0.2 },
      { sig: sp, gain: 0.3, pan: -0.2 },
    ]);
  },
};

function heavy(rng, ev, metalFocus) {
  const s = ev.strength, m = clang(rng, s, true);
  const crunch = new Float32Array(secs(0.3));
  for (let i = 0; i < crunch.length; i++) crunch[i] = Math.tanh(5 * rng.bi()) * expd(i / SR, 0.05);
  D.filt(crunch, 'lowpass', 3500, 0.7);
  return stem([
    { sig: m, gain: metalFocus ? 1 : 0.7 },
    { sig: room(m), gain: 0.4 },
    { sig: tone(1.0, { f: (u, t) => 36 + 38 * expd(t, 0.09), env: (u, t) => att(t, 0.002) * expd(t, 0.28) }), gain: 0.85 },
    { sig: crunch, gain: 0.45 },
    { sig: lowNoise(rng, 0.8, { color: 'pink', f: () => 320, env: (u, t) => att(t, 0.002) * expd(t, 0.18) }), gain: 0.9 },
    { sig: I.taiko(rng, { f0: 54, vel: 1, decay: 0.4, slap: 0.6 }), gain: metalFocus ? 0.5 : 0.8 },
  ]);
}

// ---------------------------------------------------------------------------
//  mix levels (pre-normalisation faders) and reverb sends per cue type
// ---------------------------------------------------------------------------
const LEVEL = {
  wind_start: 0.45, ink_drop: 0.55, brush_stroke: 0.32, sword_draw: 0.75, seal_hum: 0.3, drum_roll: 0.55,
  whoosh: 0.6, clash: 0.85, clash_big: 0.95, impact_heavy: 0.9, slide: 0.35, spark_chime: 0.6,
  clone_split: 0.6, clone_vanish: 0.75, palm_slam: 0.9, portal_open: 0.6, summon: 0.55, command: 0.55,
  armor_settle: 0.4, riser: 0.6, war_cry: 0.6, impact_ultimate: 1.0, recall: 0.65, seal_stamp: 0.6,
  title_hit: 0.95, caption: 0.2,
};
const SEND = {
  wind_start: 0.15, ink_drop: 0.5, brush_stroke: 0.25, sword_draw: 0.35, seal_hum: 0.45, drum_roll: 0.3,
  whoosh: 0.2, clash: 0.35, clash_big: 0.45, impact_heavy: 0.45, slide: 0.15, spark_chime: 0.5,
  clone_split: 0.4, clone_vanish: 0.55, palm_slam: 0.4, portal_open: 0.5, summon: 0.45, command: 0.45,
  armor_settle: 0.3, riser: 0.3, war_cry: 0.6, impact_ultimate: 0.5, recall: 0.45, seal_stamp: 0.35,
  title_hit: 0.5, caption: 0.55,
};

// presence boost (dB @ 3.3 kHz, plus a 90 Hz high-pass) so blades & dissolves cut through the band
const PRESENCE = { clash: 4, sword_draw: 4, clone_vanish: 5, recall: 5, clone_split: 3, spark_chime: 2, command: 2, armor_settle: 3 };

function renderSfx(mix, C) {
  const evs = C.events.slice().sort((a, b) => a.t - b.t);
  const occ = {}, log = [];
  evs.forEach((ev, idx) => {
    const k = occ[ev.type] = (occ[ev.type] ?? -1) + 1;
    const fn = SFX[ev.type];
    if (!fn) { if (ev.type !== 'fade_out') log.push(`  (no sfx for type "${ev.type}")`); return; }
    const ctx = {
      occ: k,
      next: (e, types, within) => evs.find((x) => x !== e && x.t > e.t + 0.05 && x.t - e.t <= within && types.includes(x.type)),
    };
    const rng = new Rng(`sfx:${ev.type}:${k}`);
    const sig = fn(rng, ev, ctx);
    const pres = PRESENCE[ev.type];
    if (pres) for (const x of [sig.L, sig.R]) { D.filt(x, 'peak', 3300, 0.9, pres); D.filt(x, 'highpass', 90, 0.7); }
    const s = clamp(ev.strength ?? 0.7, 0, 1);
    mix.add('sfx', ev.t, sig, { gain: (LEVEL[ev.type] ?? 0.4) * lerp(0.45, 1, s), send: SEND[ev.type] ?? 0.3 });
  });
  return log;
}

module.exports = { renderSfx, SFX, LEVEL, SEND };
