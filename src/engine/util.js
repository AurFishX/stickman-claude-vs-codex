// util.js — math, deterministic randomness, noise, easing, keyframe tracks
'use strict';
const U = (() => {
  const TAU = Math.PI * 2;
  const DEG = Math.PI / 180;
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const inv = (a, b, x) => clamp((x - a) / (b - a));
  const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
  const fract = (x) => x - Math.floor(x);

  // ---- hashing / PRNG (deterministic) ----
  function hash(n) { // int-ish -> [0,1)
    let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
    x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  }
  const hash2 = (a, b) => hash(Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663));
  function rng(seed) { // mulberry32
    let s = seed >>> 0;
    const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.range = (a, b) => a + (b - a) * f();
    f.sign = () => (f() < 0.5 ? -1 : 1);
    f.gauss = () => { let u = 0; for (let i = 0; i < 4; i++) u += f(); return (u - 2) / 0.58; };
    return f;
  }

  // ---- value noise ----
  function noise1(x, seed = 0) {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return lerp(hash(i + seed * 1013), hash(i + 1 + seed * 1013), u) * 2 - 1;
  }
  function noise2(x, y, seed = 0) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const s = seed * 7919;
    const a = hash2(ix + s, iy), b = hash2(ix + 1 + s, iy), c = hash2(ix + s, iy + 1), d = hash2(ix + 1 + s, iy + 1);
    return lerp(lerp(a, b, ux), lerp(c, d, ux), uy) * 2 - 1;
  }
  function fbm1(x, oct = 4, seed = 0) { let v = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { v += a * noise1(x * f, seed + i * 31); f *= 2.03; a *= 0.5; } return v; }
  function fbm2(x, y, oct = 4, seed = 0) { let v = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { v += a * noise2(x * f, y * f, seed + i * 31); f *= 2.03; a *= 0.5; } return v; }

  // ---- easing ----
  const E = {
    linear: (t) => t,
    inQuad: (t) => t * t,
    outQuad: (t) => 1 - (1 - t) * (1 - t),
    inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    inCubic: (t) => t * t * t,
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outQuart: (t) => 1 - Math.pow(1 - t, 4),
    inQuart: (t) => t * t * t * t,
    outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    inExpo: (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
    inOutExpo: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2),
    outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    inBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return c3 * t * t * t - c1 * t * t; },
    snap: (t) => (t < 1 ? 0 : 1),               // hold then cut (anime pose-to-pose)
    // fast-in strong settle: most of motion in first 30%
    whip: (t) => 1 - Math.pow(1 - t, 5),
  };
  const ease = (e) => (typeof e === 'function' ? e : E[e] || E.inOutCubic);

  // ---- keyframe track: keys [{t, v, e}] ; v number | object of numbers ----
  function lerpVal(a, b, k) {
    if (typeof a === 'number') return lerp(a, b, k);
    const o = {};
    for (const key in a) o[key] = (key in b) ? (typeof a[key] === 'number' ? lerp(a[key], b[key], k) : (k < 0.5 ? a[key] : b[key])) : a[key];
    for (const key in b) if (!(key in o)) o[key] = b[key];
    return o;
  }
  function track(keys) {
    keys = keys.slice().sort((a, b) => a.t - b.t);
    return (t) => {
      if (t <= keys[0].t) return keys[0].v;
      const n = keys.length;
      if (t >= keys[n - 1].t) return keys[n - 1].v;
      let i = 0; while (i < n - 1 && keys[i + 1].t < t) i++;
      const a = keys[i], b = keys[i + 1];
      const k = ease(b.e)(clamp((t - a.t) / (b.t - a.t)));
      return lerpVal(a.v, b.v, k);
    };
  }

  const v2 = {
    add: (a, b) => ({ x: a.x + b.x, y: a.y + b.y }),
    sub: (a, b) => ({ x: a.x - b.x, y: a.y - b.y }),
    mul: (a, s) => ({ x: a.x * s, y: a.y * s }),
    len: (a) => Math.hypot(a.x, a.y),
    norm: (a) => { const l = Math.hypot(a.x, a.y) || 1; return { x: a.x / l, y: a.y / l }; },
    lerp: (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) }),
    perp: (a) => ({ x: -a.y, y: a.x }),
    dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  };

  // pulse envelope: 0 before t0, attack, then exponential decay
  const pulse = (t, t0, attack = 0.02, decay = 0.3) => { const d = t - t0; if (d < 0) return 0; if (d < attack) return d / attack; return Math.exp(-(d - attack) / decay); };
  // window: 0..1..0 with fade in/out
  const win = (t, a, b, fin = 0.15, fout = 0.15) => Math.min(smooth(a, a + fin, t), 1 - smooth(b - fout, b, t));

  return { TAU, DEG, clamp, lerp, inv, smooth, fract, hash, hash2, rng, noise1, noise2, fbm1, fbm2, E, ease, track, v2, pulse, win };
})();
