'use strict';
// ============================================================================
//  dsp.js — dependency-free DSP toolkit for the procedural score.
//  Everything here is plain math on Float32Arrays at 48 kHz:
//    seeded PRNG · noise colours · RBJ biquads · TPT state-variable filter ·
//    PolyBLEP saw · fractional delay read · FDN hall reverb · look-ahead
//    limiter · ITU-R BS.1770 loudness · true-peak estimate · WAV writer.
// ============================================================================

const fs = require('fs');

const SR = 48000;
const TAU = Math.PI * 2;

const secs = (s) => Math.max(1, Math.round(s * SR));
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const db = (d) => Math.pow(10, d / 20);
const toDb = (g) => 20 * Math.log10(Math.max(g, 1e-12));
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, u) => a + (b - a) * u;
/** Hermite smoothstep on [0,1] — used for click-free ramps everywhere. */
const smooth = (u) => { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u); };

// ---------------------------------------------------------------------------
//  Seeded PRNG (mulberry32) — every voice gets its own named stream so the
//  render is bit-reproducible and re-timing one cue never reshuffles others.
// ---------------------------------------------------------------------------
function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}
class Rng {
  constructor(seed) { this.s = (typeof seed === 'string' ? hashStr(seed) : seed) >>> 0; }
  next() {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + (b - a) * this.next(); }
  bi() { return this.next() * 2 - 1; }
  int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
}

// ---------------------------------------------------------------------------
//  Noise colours
// ---------------------------------------------------------------------------
function white(n, rng) { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = rng.bi(); return a; }
/** Paul Kellet's refined pink filter (±0.05 dB from 9 Hz). */
function pink(n, rng) {
  const a = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) {
    const w = rng.bi();
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;   b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;   b5 = -0.7616 * b5 - w * 0.016898;
    a[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.16;
    b6 = w * 0.115926;
  }
  return a;
}
/** Leaky-integrated (brown/red) noise. */
function brown(n, rng) {
  const a = new Float32Array(n); let y = 0;
  for (let i = 0; i < n; i++) { y = 0.996 * y + 0.07 * rng.bi(); a[i] = y; }
  return a;
}

// ---------------------------------------------------------------------------
//  Filters
// ---------------------------------------------------------------------------
/** RBJ-cookbook biquad, transposed direct form II. */
class Biquad {
  constructor(type, f, q = 0.7071, gain = 0) { this.z1 = 0; this.z2 = 0; this.set(type, f, q, gain); }
  set(type, f, q = 0.7071, gain = 0) {
    f = clamp(f, 5, SR * 0.49);
    const w0 = (TAU * f) / SR, cw = Math.cos(w0), sw = Math.sin(w0), al = sw / (2 * q), A = Math.pow(10, gain / 40);
    let b0, b1, b2, a0, a1, a2;
    switch (type) {
      case 'lowpass': b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; break;
      case 'highpass': b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; break;
      case 'bandpass': b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; break; // 0 dB peak
      case 'notch': b0 = 1; b1 = -2 * cw; b2 = 1; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; break;
      case 'peak': b0 = 1 + al * A; b1 = -2 * cw; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cw; a2 = 1 - al / A; break;
      case 'lowshelf': {
        const s = 2 * Math.sqrt(A) * al;
        b0 = A * (A + 1 - (A - 1) * cw + s); b1 = 2 * A * (A - 1 - (A + 1) * cw); b2 = A * (A + 1 - (A - 1) * cw - s);
        a0 = A + 1 + (A - 1) * cw + s; a1 = -2 * (A - 1 + (A + 1) * cw); a2 = A + 1 + (A - 1) * cw - s; break;
      }
      case 'highshelf': {
        const s = 2 * Math.sqrt(A) * al;
        b0 = A * (A + 1 + (A - 1) * cw + s); b1 = -2 * A * (A - 1 + (A + 1) * cw); b2 = A * (A + 1 + (A - 1) * cw - s);
        a0 = A + 1 - (A - 1) * cw + s; a1 = 2 * (A - 1 - (A + 1) * cw); a2 = A + 1 - (A - 1) * cw - s; break;
      }
      default: throw new Error('biquad type ' + type);
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
    return this;
  }
  process(x) {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
}
/** Apply a static biquad in place. */
function filt(arr, type, f, q = 0.7071, gain = 0) {
  const b = new Biquad(type, f, q, gain);
  for (let i = 0; i < arr.length; i++) arr[i] = b.process(arr[i]);
  return arr;
}

/** Cytomic/Simper TPT state-variable filter — stable under fast modulation. */
class SVF {
  constructor() { this.ic1 = 0; this.ic2 = 0; this.lp = 0; this.bp = 0; this.hp = 0; this.set(1000, 0.7071); }
  set(fc, q) {
    const g = Math.tan((Math.PI * clamp(fc, 10, SR * 0.45)) / SR);
    this.k = 1 / q; this.a1 = 1 / (1 + g * (g + this.k)); this.a2 = g * this.a1; this.a3 = g * this.a2;
    return this;
  }
  process(x) {
    const v3 = x - this.ic2;
    const v1 = this.a1 * this.ic1 + this.a2 * v3;
    const v2 = this.ic2 + this.a2 * this.ic1 + this.a3 * v3;
    this.ic1 = 2 * v1 - this.ic1; this.ic2 = 2 * v2 - this.ic2;
    this.lp = v2; this.bp = v1; this.hp = x - this.k * v1 - v2;
    return v2;
  }
  /** Band-pass normalised to 0 dB at centre. */
  bpn(x) { this.process(x); return this.bp * this.k; }
}

// ---------------------------------------------------------------------------
//  Oscillator / delay helpers
// ---------------------------------------------------------------------------
/** PolyBLEP residual for band-limited saw/pulse. */
function blep(t, dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}
/** 4-point Hermite read from a power-of-two circular buffer. */
function cubicRead(buf, mask, pos) {
  const i = Math.floor(pos), f = pos - i;
  const xm1 = buf[(i - 1) & mask], x0 = buf[i & mask], x1 = buf[(i + 1) & mask], x2 = buf[(i + 2) & mask];
  const c1 = 0.5 * (x1 - xm1), c2 = xm1 - 2.5 * x0 + 2 * x1 - 0.5 * x2, c3 = 0.5 * (x2 - xm1) + 1.5 * (x0 - x1);
  return ((c3 * f + c2) * f + c1) * f + x0;
}

// ---------------------------------------------------------------------------
//  Array utilities
// ---------------------------------------------------------------------------
function peakOf(a) { let p = 0; for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > p) p = v; } return p; }
function peakNorm(a, target = 1) { const p = peakOf(a); if (p > 1e-12) { const g = target / p; for (let i = 0; i < a.length; i++) a[i] *= g; } return a; }
function peakNorm2(L, R, target = 1) {
  const p = Math.max(peakOf(L), peakOf(R));
  if (p > 1e-12) { const g = target / p; for (let i = 0; i < L.length; i++) { L[i] *= g; R[i] *= g; } }
}
/** Raised-cosine fade at the end (and optionally start) to guarantee no clicks. */
function edgeFade(a, outSec = 0.01, inSec = 0) {
  const n = a.length;
  const mo = Math.min(n >> 1, secs(outSec));
  for (let i = 0; i < mo; i++) a[n - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / mo);
  if (inSec > 0) { const mi = Math.min(n >> 1, secs(inSec)); for (let i = 0; i < mi; i++) a[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / mi); }
  return a;
}
function reverse(a) { const b = new Float32Array(a.length); for (let i = 0; i < a.length; i++) b[i] = a[a.length - 1 - i]; return b; }
function rms(a, s0 = 0, s1 = a.length) { let e = 0; for (let i = s0; i < s1; i++) e += a[i] * a[i]; return Math.sqrt(e / Math.max(1, s1 - s0)); }

// ---------------------------------------------------------------------------
//  FDN hall reverb: input band-limit → 4 series allpass diffusers → 8-line
//  feedback delay network with Hadamard mixing, per-line HF damping and slow
//  delay modulation (kills metallic ringing). Output is auto-calibrated so its
//  impulse-response energy is 1 — i.e. "send" amount == wet/dry amplitude.
// ---------------------------------------------------------------------------
function reverb(inL, inR, o = {}, _calib = false) {
  const t60 = o.t60 ?? 2.8, size = o.size ?? 1, damp = o.damp ?? 0.3, pre = o.predelay ?? 0.02;
  const n = inL.length;
  const xL = Float32Array.from(inL), xR = Float32Array.from(inR);
  for (const x of [xL, xR]) { filt(x, 'highpass', o.lowcut ?? 160, 0.7); filt(x, 'lowpass', o.highcut ?? 9000, 0.7); }
  const diffuse = (x, lens, g) => {
    for (const len of lens) {
      const d = Math.max(1, Math.round(len * SR)), buf = new Float32Array(d);
      let p = 0;
      for (let i = 0; i < n; i++) {
        const bo = buf[p], y = bo - g * x[i];
        buf[p] = x[i] + g * y; x[i] = y;
        if (++p >= d) p = 0;
      }
    }
  };
  diffuse(xL, [0.0047, 0.0036, 0.0127, 0.0093].map((s) => s * size), 0.62);
  diffuse(xR, [0.0051, 0.0033, 0.0119, 0.0101].map((s) => s * size), 0.62);

  const baseMs = [29.7, 37.1, 41.1, 43.7, 50.3, 57.1, 61.7, 68.3];
  const len = baseMs.map((ms) => Math.round(ms * 1e-3 * size * SR));
  const g = len.map((l) => Math.pow(10, (-3 * l) / (t60 * SR)));
  let sz = 1; while (sz < Math.max(...len) + 64) sz <<= 1;
  const mask = sz - 1;
  const lines = len.map(() => new Float32Array(sz));
  const lp = new Float64Array(8), v = new Float64Array(8), modOff = new Float64Array(8);
  const modRate = [0.31, 0.43, 0.53, 0.37, 0.61, 0.47, 0.29, 0.57], modPh = baseMs.map((_, j) => j * 0.77);
  const modDepth = 6 * size;
  const outL = new Float32Array(n), outR = new Float32Array(n);
  const pd = Math.round(pre * SR), a = damp, sc = 1 / Math.sqrt(8);
  let w = 0;
  for (let i = 0; i < n; i++) {
    if ((i & 15) === 0) for (let j = 0; j < 8; j++) modOff[j] = modDepth * (1 + Math.sin(modPh[j] + (TAU * modRate[j] * i) / SR));
    const il = i >= pd ? xL[i - pd] : 0, ir = i >= pd ? xR[i - pd] : 0;
    for (let j = 0; j < 8; j++) {
      const pos = w - len[j] - modOff[j];
      const k = Math.floor(pos), f = pos - k, ln = lines[j];
      const s = ln[k & mask] * (1 - f) + ln[(k + 1) & mask] * f;
      lp[j] = s * (1 - a) + lp[j] * a;
      v[j] = lp[j] * g[j];
    }
    outL[i] = v[0] - v[2] + v[4] - v[6];
    outR[i] = v[1] - v[3] + v[5] - v[7];
    // fast Walsh–Hadamard transform (lossless 8x8 mixing)
    for (let h = 1; h < 8; h <<= 1)
      for (let k = 0; k < 8; k += h << 1)
        for (let j = k; j < k + h; j++) { const x = v[j], y = v[j + h]; v[j] = x + y; v[j + h] = x - y; }
    for (let j = 0; j < 8; j++) lines[j][w & mask] = v[j] * sc + (j & 1 ? ir : il) * (j < 4 ? 1 : -1);
    w++;
  }
  if (_calib) return { L: outL, R: outR };
  // calibrate: impulse-response energy → unity
  const irN = secs(Math.min(6, t60 * 1.3));
  const imp = new Float32Array(irN); imp[0] = 1;
  const ir = reverb(imp, new Float32Array(irN), o, true);
  let e = 0; for (let i = 0; i < irN; i++) e += ir.L[i] * ir.L[i] + ir.R[i] * ir.R[i];
  const k = 1 / Math.sqrt(e / 2 + 1e-12);
  for (let i = 0; i < n; i++) { outL[i] *= k; outR[i] *= k; }
  return { L: outL, R: outR };
}

// ---------------------------------------------------------------------------
//  Look-ahead brick-wall limiter (sample-peak). Gain = trailing average of a
//  forward sliding minimum ⇒ smooth ramp that is fully down by the peak.
// ---------------------------------------------------------------------------
function limit(L, R, ceiling, lookahead = 0.002, release = 0.08) {
  const n = L.length, Lk = Math.max(1, Math.round(lookahead * SR));
  const req = new Float32Array(n);
  for (let i = 0; i < n; i++) { const p = Math.max(Math.abs(L[i]), Math.abs(R[i])); req[i] = p > ceiling ? ceiling / p : 1; }
  const m = new Float32Array(n), dq = new Int32Array(n);
  let h = 0, tl = 0;
  for (let i = n - 1; i >= 0; i--) {
    while (tl > h && req[dq[tl - 1]] >= req[i]) tl--;
    dq[tl++] = i;
    while (dq[h] > i + Lk) h++;
    m[i] = req[dq[h]];
  }
  const oL = new Float32Array(n), oR = new Float32Array(n);
  const rc = 1 - Math.exp(-1 / (release * SR));
  let acc = 0, gg = 1, minG = 1;
  for (let i = 0; i < n; i++) {
    acc += m[i]; if (i >= Lk) acc -= m[i - Lk];
    const s = acc / Math.min(i + 1, Lk);
    gg = s < gg ? s : gg + (s - gg) * rc;
    if (gg < minG) minG = gg;
    oL[i] = clamp(L[i] * gg, -ceiling, ceiling); oR[i] = clamp(R[i] * gg, -ceiling, ceiling);
  }
  return { L: oL, R: oR, maxGR: -toDb(minG) };
}

// ---------------------------------------------------------------------------
//  ITU-R BS.1770-4 integrated loudness (K-weighting, 400 ms / 75 % overlap,
//  absolute −70 LUFS + relative −10 LU gating). Coefficients are for 48 kHz.
// ---------------------------------------------------------------------------
function kWeight(x) {
  const y = new Float64Array(x.length);
  let z1 = 0, z2 = 0, w1 = 0, w2 = 0;
  const [b0, b1, b2, a1, a2] = [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585];
  const [c0, c1, c2, d1, d2] = [1.0, -2.0, 1.0, -1.99004745483398, 0.99007225036621];
  for (let i = 0; i < x.length; i++) {
    const s = b0 * x[i] + z1; z1 = b1 * x[i] - a1 * s + z2; z2 = b2 * x[i] - a2 * s;
    const t = c0 * s + w1; w1 = c1 * s - d1 * t + w2; w2 = c2 * s - d2 * t;
    y[i] = t;
  }
  return y;
}
function lufs(L, R) {
  const kl = kWeight(L), kr = kWeight(R);
  const blk = Math.round(0.4 * SR), hop = Math.round(0.1 * SR);
  const z = [];
  for (let s = 0; s + blk <= L.length; s += hop) {
    let e = 0; for (let i = s; i < s + blk; i++) e += kl[i] * kl[i] + kr[i] * kr[i];
    z.push(e / blk);
  }
  const ld = (v) => -0.691 + 10 * Math.log10(v + 1e-20);
  const abs = z.filter((v) => ld(v) > -70);
  if (!abs.length) return -Infinity;
  const relT = ld(abs.reduce((a, b) => a + b, 0) / abs.length) - 10;
  const g = abs.filter((v) => ld(v) > relT);
  return ld(g.reduce((a, b) => a + b, 0) / g.length);
}
/** True-peak estimate via 4× windowed-sinc interpolation (checked only near loud samples). */
function truePeak(L, R) {
  const taps = 16, phases = [0.25, 0.5, 0.75];
  const H = phases.map((fr) => {
    const h = new Float64Array(taps);
    for (let k = 0; k < taps; k++) {
      const x = k - (taps / 2 - 1) - fr;
      const sinc = Math.abs(x) < 1e-9 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
      const win = 0.5 + 0.5 * Math.cos((Math.PI * x) / (taps / 2 + 1));
      h[k] = sinc * win;
    }
    return h;
  });
  let tp = 0;
  for (const x of [L, R]) {
    const n = x.length;
    for (let i = 0; i < n; i++) {
      const a = Math.abs(x[i]); if (a > tp) tp = a;
      if (a < 0.4 && Math.abs(x[Math.min(n - 1, i + 1)]) < 0.4) continue;
      for (const h of H) {
        let s = 0;
        for (let k = 0; k < taps; k++) { const j = i + k - (taps / 2 - 1); if (j >= 0 && j < n) s += x[j] * h[k]; }
        if (Math.abs(s) > tp) tp = Math.abs(s);
      }
    }
  }
  return tp;
}

// ---------------------------------------------------------------------------
//  WAV writer (PCM 16/24-bit stereo). 16-bit uses seeded TPDF dither.
// ---------------------------------------------------------------------------
function writeWav(file, L, R, bits = 24) {
  const n = L.length, bps = bits / 8, dataLen = n * 2 * bps;
  const buf = Buffer.alloc(44 + dataLen);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + dataLen, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2 * bps, 28); buf.writeUInt16LE(2 * bps, 32); buf.writeUInt16LE(bits, 34);
  buf.write('data', 36); buf.writeUInt32LE(dataLen, 40);
  const max = bits === 24 ? 8388607 : 32767, rng = new Rng('dither');
  let o = 44;
  for (let i = 0; i < n; i++) {
    for (const ch of [L, R]) {
      let v = ch[i] * max;
      if (bits === 16) v += rng.next() - rng.next();
      v = clamp(Math.round(v), -max - 1, max);
      if (bits === 24) buf.writeIntLE(v, o, 3); else buf.writeInt16LE(v, o);
      o += bps;
    }
  }
  fs.writeFileSync(file, buf);
}

module.exports = {
  SR, TAU, secs, mtof, db, toDb, clamp, lerp, smooth,
  Rng, hashStr, white, pink, brown, Biquad, filt, SVF, blep, cubicRead,
  peakOf, peakNorm, peakNorm2, edgeFade, reverse, rms,
  reverb, limit, lufs, truePeak, writeWav,
};
