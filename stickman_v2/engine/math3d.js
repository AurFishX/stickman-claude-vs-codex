// ============================================================================
//  stickman_v2/engine/math3d.js — Core 3D Math, Easings, Noise, Tracks & IK
//  Global: M3 | Pure deterministic functions, zero external deps, zero NaNs.
//  Right-handed 3D: +X right, +Y up, +Z toward audience camera.
// ============================================================================
(function (root) {
  'use strict';

  const PI = Math.PI;
  const TAU = PI * 2;
  const DEG = PI / 180;
  const RAD = 180 / PI;
  const EPS = 1e-6;

  // --- Scalar Helpers -------------------------------------------------------
  function clamp(x, a, b) {
    if (!(x === x)) return a; // NaN guard
    return x < a ? a : (x > b ? b : x);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function inv(a, b, x) {
    const d = b - a;
    if (Math.abs(d) < 1e-9) return x >= b ? 1 : 0;
    return clamp((x - a) / d, 0, 1);
  }

  function smooth(a, b, x) {
    const u = inv(a, b, x);
    return u * u * (3 - 2 * u);
  }

  function smoother(a, b, x) {
    const u = inv(a, b, x);
    return u * u * u * (u * (u * 6 - 15) + 10);
  }

  function lerpAngle(a, b, t) {
    let d = (b - a) % TAU;
    if (d > PI) d -= TAU;
    if (d < -PI) d += TAU;
    return a + d * t;
  }

  // --- Vector3 Helpers (canonical [x, y, z], also accepts {x, y, z}) --------
  function vx(p) { return Array.isArray(p) ? (p[0] || 0) : (p && p.x || 0); }
  function vy(p) { return Array.isArray(p) ? (p[1] || 0) : (p && p.y || 0); }
  function vz(p) { return Array.isArray(p) ? (p[2] || 0) : (p && p.z || 0); }

  function v3(x, y, z) {
    if (x != null && typeof x === 'object') {
      return [vx(x), vy(x), vz(x)];
    }
    return [x || 0, y || 0, z || 0];
  }

  function toV3(p, fallback) {
    if (p == null) {
      return fallback ? [vx(fallback), vy(fallback), vz(fallback)] : [0, 0, 0];
    }
    return [vx(p), vy(p), vz(p)];
  }

  function add(a, b) {
    return [vx(a) + vx(b), vy(a) + vy(b), vz(a) + vz(b)];
  }

  function sub(a, b) {
    return [vx(a) - vx(b), vy(a) - vy(b), vz(a) - vz(b)];
  }

  function mul(a, s) {
    return [vx(a) * s, vy(a) * s, vz(a) * s];
  }

  function mad(a, b, s) {
    return [vx(a) + vx(b) * s, vy(a) + vy(b) * s, vz(a) + vz(b) * s];
  }

  function neg(a) {
    return [-vx(a), -vy(a), -vz(a)];
  }

  function dot(a, b) {
    return vx(a) * vx(b) + vy(a) * vy(b) + vz(a) * vz(b);
  }

  function cross(a, b) {
    const ax = vx(a), ay = vy(a), az = vz(a);
    const bx = vx(b), by = vy(b), bz = vz(b);
    return [
      ay * bz - az * by,
      az * bx - ax * bz,
      ax * by - ay * bx,
    ];
  }

  function lenSq(a) {
    const ax = vx(a), ay = vy(a), az = vz(a);
    return ax * ax + ay * ay + az * az;
  }

  function len(a) {
    const ax = vx(a), ay = vy(a), az = vz(a);
    return Math.sqrt(ax * ax + ay * ay + az * az);
  }

  function norm(a, fallback) {
    const ax = vx(a), ay = vy(a), az = vz(a);
    const l = Math.sqrt(ax * ax + ay * ay + az * az);
    if (!(l > 1e-8)) {
      return fallback ? toV3(fallback) : [0, 1, 0];
    }
    const il = 1 / l;
    return [ax * il, ay * il, az * il];
  }

  function lerp3(a, b, t) {
    const ax = vx(a), ay = vy(a), az = vz(a);
    return [
      ax + (vx(b) - ax) * t,
      ay + (vy(b) - ay) * t,
      az + (vz(b) - az) * t,
    ];
  }

  function dist(a, b) {
    const dx = vx(b) - vx(a);
    const dy = vy(b) - vy(a);
    const dz = vz(b) - vz(a);
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  // --- Right-Handed 3D Rotations --------------------------------------------
  function rotX(v, a) {
    const c = Math.cos(a), s = Math.sin(a);
    const x = vx(v), y = vy(v), z = vz(v);
    return [x, y * c - z * s, y * s + z * c];
  }

  function rotY(v, a) {
    const c = Math.cos(a), s = Math.sin(a);
    const x = vx(v), y = vy(v), z = vz(v);
    return [x * c + z * s, y, -x * s + z * c];
  }

  function rotZ(v, a) {
    const c = Math.cos(a), s = Math.sin(a);
    const x = vx(v), y = vy(v), z = vz(v);
    return [x * c - y * s, x * s + y * c, z];
  }

  function rotAxis(v, axis, a) {
    const k = norm(axis, [0, 1, 0]);
    const c = Math.cos(a), s = Math.sin(a), omc = 1 - c;
    const x = vx(v), y = vy(v), z = vz(v);
    const kx = k[0], ky = k[1], kz = k[2];
    const kv = kx * x + ky * y + kz * z;
    // Rodrigues: v*c + (k x v)*s + k*(k.v)*(1 - c)
    return [
      x * c + (ky * z - kz * y) * s + kx * kv * omc,
      y * c + (kz * x - kx * z) * s + ky * kv * omc,
      z * c + (kx * y - ky * x) * s + kz * kv * omc,
    ];
  }

  // --- Rich Easing Curves (Sakuga & Combat Gods Timing) ---------------------
  const E = {
    linear(t) { return clamp(t, 0, 1); },

    inQuad(t) { t = clamp(t, 0, 1); return t * t; },
    outQuad(t) { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t); },
    inOutQuad(t) {
      t = clamp(t, 0, 1);
      return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
    },

    inCubic(t) { t = clamp(t, 0, 1); return t * t * t; },
    outCubic(t) { t = clamp(t, 0, 1); const u = 1 - t; return 1 - u * u * u; },
    inOutCubic(t) {
      t = clamp(t, 0, 1);
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) * 0.5;
    },

    inQuart(t) { t = clamp(t, 0, 1); return t * t * t * t; },
    outQuart(t) { t = clamp(t, 0, 1); const u = 1 - t; return 1 - u * u * u * u; },
    inOutQuart(t) {
      t = clamp(t, 0, 1);
      return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) * 0.5;
    },

    inQuint(t) { t = clamp(t, 0, 1); return t * t * t * t * t; },
    outQuint(t) { t = clamp(t, 0, 1); const u = 1 - t; return 1 - u * u * u * u * u; },
    inOutQuint(t) {
      t = clamp(t, 0, 1);
      return t < 0.5 ? 16 * Math.pow(t, 5) : 1 - Math.pow(-2 * t + 2, 5) * 0.5;
    },

    inSine(t) { t = clamp(t, 0, 1); return 1 - Math.cos(t * PI * 0.5); },
    outSine(t) { t = clamp(t, 0, 1); return Math.sin(t * PI * 0.5); },
    inOutSine(t) { t = clamp(t, 0, 1); return -(Math.cos(PI * t) - 1) * 0.5; },

    inExpo(t) {
      t = clamp(t, 0, 1);
      return t <= 0 ? 0 : (t >= 1 ? 1 : Math.pow(2, 10 * (t - 1)));
    },
    outExpo(t) {
      t = clamp(t, 0, 1);
      return t <= 0 ? 0 : (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
    },
    inOutExpo(t) {
      t = clamp(t, 0, 1);
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      return t < 0.5
        ? Math.pow(2, 20 * t - 10) * 0.5
        : (2 - Math.pow(2, -20 * t + 10)) * 0.5;
    },

    inBack(t) {
      t = clamp(t, 0, 1);
      const c1 = 1.70158, c3 = c1 + 1;
      return c3 * t * t * t - c1 * t * t;
    },
    outBack(t) {
      t = clamp(t, 0, 1);
      const c1 = 1.70158, c3 = c1 + 1;
      const u = t - 1;
      return 1 + c3 * u * u * u + c1 * u * u;
    },
    inOutBack(t) {
      t = clamp(t, 0, 1);
      const c2 = 1.70158 * 1.525;
      return t < 0.5
        ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) * 0.5
        : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) * 0.5;
    },

    // Explosive instant-snap curve for martial strikes & teleport dashes
    snap(t) {
      t = clamp(t, 0, 1);
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      const u = 1 - t;
      return 1 - u * u * u * u * u * u;
    },

    // Sakuga whip: coiled anticipation pullback -> violent snap -> tiny impact settle
    whip(t) {
      t = clamp(t, 0, 1);
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      if (t < 0.22) {
        const u = t / 0.22;
        return -0.085 * Math.sin(u * PI * 0.5);
      }
      if (t < 0.74) {
        const u = (t - 0.22) / 0.52;
        const w = 1 - Math.pow(1 - u, 4.2);
        return -0.085 + 1.135 * w;
      }
      const u = (t - 0.74) / 0.26;
      const s = u * u * (3 - 2 * u);
      return 1.05 - 0.05 * s;
    },

    // Heavy slam / gravity drop acceleration
    slam(t) {
      t = clamp(t, 0, 1);
      return t * t * t * t * t;
    },

    // Elastic recoil settle
    outElastic(t) {
      t = clamp(t, 0, 1);
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1;
    },
  };

  function resolveEase(e, fallback) {
    if (typeof e === 'function') return e;
    if (typeof e === 'string' && E[e]) return E[e];
    return fallback || E.linear;
  }

  // --- Deterministic Hash, PRNG, Noise & Envelopes --------------------------
  function hashInt(h) {
    h = (h | 0) + 0x9e3779b9;
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function hash(n) {
    if (!(n === n)) n = 0;
    const fi = Math.floor(n);
    const ff = Math.floor((n - fi) * 16777216);
    return hashInt(Math.imul(fi | 0, 374761393) ^ Math.imul(ff | 0, 668265263));
  }

  function rng(seed) {
    let a = (Math.floor((seed == null ? 1 : seed) * 2654435761) | 0) ^ 0x6d2b79f5;
    return function next() {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Smooth 1D value noise in [-1, 1]
  function noise1(x, seed) {
    const s = Math.floor((seed || 0) * 131071) | 0;
    const xi = Math.floor(x);
    const xf = x - xi;
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
    const a = hashInt(Math.imul(xi, 374761393) ^ Math.imul(s, 668265263)) * 2 - 1;
    const b = hashInt(Math.imul(xi + 1, 374761393) ^ Math.imul(s, 668265263)) * 2 - 1;
    return a + (b - a) * u;
  }

  // Smooth 2D value noise in [-1, 1]
  function noise2(x, y, seed) {
    const s = Math.floor((seed || 0) * 131071) | 0;
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const ux = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
    const uy = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
    const h = (ix, iy) =>
      hashInt(Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 2147483647)) * 2 - 1;
    const n00 = h(xi, yi);
    const n10 = h(xi + 1, yi);
    const n01 = h(xi, yi + 1);
    const n11 = h(xi + 1, yi + 1);
    const nx0 = n00 + (n10 - n00) * ux;
    const nx1 = n01 + (n11 - n01) * ux;
    return nx0 + (nx1 - nx0) * uy;
  }

  function fbm1(x, seed, octaves) {
    const oct = octaves || 3;
    let sum = 0, amp = 0.5, freq = 1, normA = 0;
    for (let i = 0; i < oct; i++) {
      sum += noise1(x * freq, (seed || 0) + i * 19.37) * amp;
      normA += amp;
      amp *= 0.5;
      freq *= 2.03;
    }
    return normA > 0 ? sum / normA : 0;
  }

  // Asymmetric impulse envelope: 0 before t0, rises in a, decays in d
  function pulse(t, t0, a, d) {
    const atk = a == null ? 0.04 : Math.max(0, a);
    const dec = d == null ? 0.25 : Math.max(1e-6, d);
    const dt = t - t0;
    if (dt < 0 || dt > atk + dec) return 0;
    if (atk > 1e-6 && dt < atk) {
      const u = dt / atk;
      return u * u * (3 - 2 * u);
    }
    const u = (dt - atk) / dec;
    const r = 1 - clamp(u, 0, 1);
    return r * r;
  }

  // Smooth temporal window [a, b] with fade-in fa and fade-out fb
  function win(t, a, b, fa, fb) {
    if (t < a || t > b) return 0;
    const span = b - a;
    if (span <= 1e-9) return 0;
    let fin = fa == null ? Math.min(0.08, span * 0.25) : Math.max(0, fa);
    let fout = fb == null ? Math.min(0.08, span * 0.25) : Math.max(0, fb);
    if (fin + fout > span) {
      const s = span / (fin + fout);
      fin *= s;
      fout *= s;
    }
    let w = 1;
    if (fin > 1e-6 && t < a + fin) {
      const u = (t - a) / fin;
      w *= u * u * (3 - 2 * u);
    }
    if (fout > 1e-6 && t > b - fout) {
      const u = (b - t) / fout;
      w *= u * u * (3 - 2 * u);
    }
    return clamp(w, 0, 1);
  }

  // --- Deep Value Interpolator & Keyframe Tracks ----------------------------
  function cloneDeep(val) {
    if (val == null || typeof val !== 'object') return val;
    if (Array.isArray(val)) return val.map(cloneDeep);
    const out = {};
    const ks = Object.keys(val);
    for (let i = 0; i < ks.length; i++) out[ks[i]] = cloneDeep(val[ks[i]]);
    return out;
  }

  function lerpDeep(a, b, u) {
    if (a === b) return cloneDeep(a);
    if (typeof a === 'number' && typeof b === 'number') {
      return a + (b - a) * u;
    }
    if (a == null) return cloneDeep(b);
    if (b == null) return cloneDeep(a);
    if (Array.isArray(a) && Array.isArray(b)) {
      const n = Math.min(a.length, b.length);
      const out = new Array(n);
      for (let i = 0; i < n; i++) out[i] = lerpDeep(a[i], b[i], u);
      return out;
    }
    if (typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      const out = {};
      const ka = Object.keys(a);
      const kb = Object.keys(b);
      for (let i = 0; i < ka.length; i++) {
        const k = ka[i];
        out[k] = (k in b) ? lerpDeep(a[k], b[k], u) : cloneDeep(a[k]);
      }
      for (let i = 0; i < kb.length; i++) {
        const k = kb[i];
        if (!(k in a)) out[k] = cloneDeep(b[k]);
      }
      return out;
    }
    // Non-numeric primitives (strings, booleans): crisp switch at midpoint
    return u < 0.5 ? a : b;
  }

  function sortKeysStable(keys) {
    if (!keys || !keys.length) return [];
    return keys
      .map((k, idx) => ({ k, idx }))
      .sort((A, B) => (A.k.t - B.k.t) || (A.idx - B.idx))
      .map(x => x.k);
  }

  function findSegment(sorted, t) {
    const n = sorted.length;
    if (t <= sorted[0].t) {
      // Handle duplicate t at the very start: pick last matching <= t
      let i0 = 0;
      while (i0 + 1 < n && sorted[i0 + 1].t <= t) i0++;
      return { i0, i1: i0, u: 0 };
    }
    if (t >= sorted[n - 1].t) {
      return { i0: n - 1, i1: n - 1, u: 1 };
    }
    let lo = 0, hi = n - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid].t <= t) lo = mid;
      else hi = mid;
    }
    // Advance past duplicate timestamps at lo (supports hard step cuts!)
    while (lo + 1 < n && sorted[lo + 1].t <= t) lo++;
    const i1 = Math.min(lo + 1, n - 1);
    const dt = sorted[i1].t - sorted[lo].t;
    if (dt <= 1e-9) return { i0: i1, i1, u: 0 };
    return { i0: lo, i1, u: clamp((t - sorted[lo].t) / dt, 0, 1) };
  }

  function stripMeta(obj) {
    const out = {};
    const ks = Object.keys(obj);
    for (let i = 0; i < ks.length; i++) {
      const k = ks[i];
      if (k !== 't' && k !== 'e') out[k] = obj[k];
    }
    return out;
  }

  function track(keys, defaultEase) {
    const sorted = sortKeysStable(keys);
    const defE = resolveEase(defaultEase, E.linear);
    if (!sorted.length) return () => 0;

    const usesV = sorted.some(k => Object.prototype.hasOwnProperty.call(k, 'v'));
    // Auto-detect whether easing 'e' lives on start key (k0) or arrival key (k1)
    const easeOnStart = sorted.length > 1 && sorted[0].e != null && sorted[sorted.length - 1].e == null;
    const vals = sorted.map(k => (usesV ? k.v : stripMeta(k)));

    return function evalTrack(t) {
      const seg = findSegment(sorted, t);
      if (seg.i0 === seg.i1) return cloneDeep(vals[seg.i0]);
      const eSpec = easeOnStart ? sorted[seg.i0].e : sorted[seg.i1].e;
      const fn = resolveEase(eSpec, defE);
      const u = fn(seg.u);
      return lerpDeep(vals[seg.i0], vals[seg.i1], u);
    };
  }

  function track3(keys, defaultEase) {
    const sorted = sortKeysStable(keys);
    const defE = resolveEase(defaultEase, E.linear);
    if (!sorted.length) return () => [0, 0, 0];

    const easeOnStart = sorted.length > 1 && sorted[0].e != null && sorted[sorted.length - 1].e == null;
    const pts = sorted.map(k => {
      if (k.v != null) return toV3(k.v);
      if (k.pos != null) return toV3(k.pos);
      if (Array.isArray(k)) return [k[1] || 0, k[2] || 0, k[3] || 0];
      return [k.x || 0, k.y || 0, k.z || 0];
    });

    return function evalTrack3(t) {
      const seg = findSegment(sorted, t);
      if (seg.i0 === seg.i1) {
        const p = pts[seg.i0];
        return [p[0], p[1], p[2]];
      }
      const eSpec = easeOnStart ? sorted[seg.i0].e : sorted[seg.i1].e;
      const fn = resolveEase(eSpec, defE);
      const u = fn(seg.u);
      return lerp3(pts[seg.i0], pts[seg.i1], u);
    };
  }

  // --- Analytical 2-Bone 3D Inverse Kinematics (Rock-Solid, NaN-Free) -------
  // Solves exact mid (knee/elbow) and end (foot/hand) preserving bone lengths
  // l1 and l2 while gracefully clamping hyperextension and degenerate poles.
  function solveIK2(root, target, l1, l2, poleDir) {
    const r = toV3(root);
    const tgt = toV3(target);
    const L1 = Math.max(1e-4, Number(l1) || 0.5);
    const L2 = Math.max(1e-4, Number(l2) || 0.5);
    const pole = poleDir ? toV3(poleDir) : [0, 0, 1];

    const dx = tgt[0] - r[0];
    const dy = tgt[1] - r[1];
    const dz = tgt[2] - r[2];
    const rawDist = Math.sqrt(dx * dx + dy * dy + dz * dz);

    const minReach = Math.abs(L1 - L2) + 1e-4;
    const maxReach = (L1 + L2) * 0.9995; // tiny anatomical cushion avoids straight-line snap
    const d = clamp(rawDist, minReach, maxReach);

    // Limb axis from root -> target
    let dir;
    if (rawDist > 1e-6) {
      const invD = 1 / rawDist;
      dir = [dx * invD, dy * invD, dz * invD];
    } else {
      // Degenerate zero-length target: extend downward or perpendicular to pole
      dir = [0, -1, 0];
    }

    // Project pole vector perpendicular to limb axis dir
    const pDot = pole[0] * dir[0] + pole[1] * dir[1] + pole[2] * dir[2];
    let bx = pole[0] - dir[0] * pDot;
    let by = pole[1] - dir[1] * pDot;
    let bz = pole[2] - dir[2] * pDot;
    let bLen = Math.sqrt(bx * bx + by * by + bz * bz);

    if (bLen < 1e-5) {
      // Fallback orthogonal axis when poleDir is collinear with dir or zero
      const ref = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      const fb = cross(dir, ref);
      bx = fb[0]; by = fb[1]; bz = fb[2];
      bLen = Math.sqrt(bx * bx + by * by + bz * bz) || 1;
    }
    const invB = 1 / bLen;
    bx *= invB; by *= invB; bz *= invB;

    // Law of cosines in the (dir, bendDir) plane
    const a = (L1 * L1 + d * d - L2 * L2) / (2 * d);
    const hSq = L1 * L1 - a * a;
    const h = hSq > 0 ? Math.sqrt(hSq) : 0;

    const mid = [
      r[0] + dir[0] * a + bx * h,
      r[1] + dir[1] * a + by * h,
      r[2] + dir[2] * a + bz * h,
    ];
    const end = [
      r[0] + dir[0] * d,
      r[1] + dir[1] * d,
      r[2] + dir[2] * d,
    ];

    return { mid, end };
  }

  const M3 = {
    PI,
    TAU,
    DEG,
    RAD,
    EPS,

    // Vector3
    v3,
    toV3,
    add,
    sub,
    mul,
    mad,
    neg,
    dot,
    cross,
    lenSq,
    len,
    norm,
    lerp3,
    dist,

    // Rotations
    rotX,
    rotY,
    rotZ,
    rotAxis,

    // Scalars
    clamp,
    lerp,
    inv,
    smooth,
    smoother,
    lerpAngle,

    // Easings
    E,
    resolveEase,

    // Deterministic noise & envelopes
    hash,
    rng,
    noise1,
    noise2,
    fbm1,
    pulse,
    win,

    // Keyframe tracks
    track,
    track3,
    lerpDeep,
    cloneDeep,

    // 3D IK
    solveIK2,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = M3;
  root.M3 = M3;
})(typeof window !== 'undefined' ? window : globalThis);
