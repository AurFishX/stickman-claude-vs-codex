// ============================================================================
//  stickman_v2/engine/vfx3d.js — Combat Gods × Hyun's Dojo × ufotable 3D VFX
//  Global: VFX3D
// ============================================================================
'use strict';

const VFX3D = (() => {
  const TAU = Math.PI * 2;
  const Z_NEAR = 0.55;

  // --- Defensive 3D vector & math utilities ---
  function toArr(v) {
    if (!v) return [0, 0, 0];
    return Array.isArray(v) ? [v[0] || 0, v[1] || 0, v[2] || 0] : [v.x || 0, v.y || 0, v.z || 0];
  }
  function mkV3(x, y, z) { return (typeof M3 !== 'undefined' && M3.v3) ? M3.v3(x, y, z) : [x, y, z]; }
  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, x) { const u = clamp((x - a) / (b - a || 1e-6), 0, 1); return u * u * (3 - 2 * u); }
  function outCubic(u) { const k = 1 - clamp(u, 0, 1); return 1 - k * k * k; }
  function inCubic(u) { const c = clamp(u, 0, 1); return c * c * c; }
  function outExpo(u) { const c = clamp(u, 0, 1); return c >= 1 ? 1 : 1 - Math.pow(2, -10 * c); }
  function outBack(u) {
    const c = clamp(u, 0, 1);
    const s = 1.70158;
    const k = c - 1;
    return 1 + (s + 1) * k * k * k + s * k * k;
  }

  function add3(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul3(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function len3(a) { return Math.hypot(a[0], a[1], a[2]); }
  function cross3(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }
  function norm3(a) {
    const l = Math.hypot(a[0], a[1], a[2]) || 1e-8;
    return [a[0] / l, a[1] / l, a[2] / l];
  }
  function lerp3(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function hash1(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }
  function sHash(n) { return hash1(n) * 2 - 1; }

  // Build orthonormal basis (U, V, N) given plane normal
  function planeBasis(normal3) {
    const N = norm3(toArr(normal3 || [0, 1, 0]));
    const ref = Math.abs(N[1]) < 0.92 ? [0, 1, 0] : [1, 0, 0];
    const U = norm3(cross3(ref, N));
    const V = norm3(cross3(N, U));
    return { U, V, N };
  }

  // Camera basis + near-plane clipping
  function getCamInfo(cam) {
    const pos = toArr(cam.pos || [0, 4, 18]);
    let fwd;
    if (cam.fwd) fwd = norm3(toArr(cam.fwd));
    else if (cam.target) fwd = norm3(sub3(toArr(cam.target), pos));
    else fwd = [0, 0, -1];
    let right = cam.right ? norm3(toArr(cam.right)) : norm3(cross3(fwd, [0, 1, 0]));
    if (len3(right) < 1e-4) right = [1, 0, 0];
    const up = cam.up ? norm3(toArr(cam.up)) : norm3(cross3(right, fwd));
    return { pos, fwd, right, up, focal: cam.focal || 1050, W: cam.W || 1920, H: cam.H || 1080 };
  }
  function camDepth(ci, p) {
    return (p[0] - ci.pos[0]) * ci.fwd[0] + (p[1] - ci.pos[1]) * ci.fwd[1] + (p[2] - ci.pos[2]) * ci.fwd[2];
  }
  function projW(cam, p) { return CAM3D.project(cam, mkV3(p[0], p[1], p[2])); }

  function clipSeg(cam, ci, a, b, zNear = Z_NEAR) {
    const zn = Math.max(Z_NEAR, zNear);
    const da = camDepth(ci, a) - zn;
    const db = camDepth(ci, b) - zn;
    if (da < 0 && db < 0) return null;
    let pa = a, pb = b;
    if (da < 0) {
      const u = da / (da - db);
      pa = lerp3(a, b, u);
    } else if (db < 0) {
      const u = db / (db - da);
      pb = lerp3(b, a, u);
    }
    const p0 = projW(cam, pa);
    const p1 = projW(cam, pb);
    if (!Number.isFinite(p0.x) || !Number.isFinite(p0.y) || !Number.isFinite(p1.x) || !Number.isFinite(p1.y)) return null;
    if (p0.z <= 0.5 || p1.z <= 0.5) return null;
    return [p0, p1];
  }

  function clipPoly(cam, ci, pts3, zNear = Z_NEAR) {
    const n = pts3.length;
    if (n < 3) return null;
    const zn = Math.max(Z_NEAR, zNear);
    const out = [];
    let prev = pts3[n - 1];
    let prevD = camDepth(ci, prev) - zn;
    for (let i = 0; i < n; i++) {
      const curr = pts3[i];
      const currD = camDepth(ci, curr) - zn;
      const prevIn = prevD >= 0;
      const currIn = currD >= 0;
      if (currIn !== prevIn) {
        const u = prevD / (prevD - currD);
        out.push(lerp3(prev, curr, u));
      }
      if (currIn) out.push(curr);
      prev = curr;
      prevD = currD;
    }
    if (out.length < 3) return null;
    const res = new Array(out.length);
    for (let i = 0; i < out.length; i++) {
      const p = projW(cam, out[i]);
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || p.z <= 0.5) return null;
      res[i] = p;
    }
    return res;
  }

  // Flexible color parser -> [r, g, b]
  function parseColor(col, fallback = [255, 72, 24]) {
    if (!col) return fallback;
    if (Array.isArray(col)) return col;
    if (col === 'red' || col === 'vermilion') return [255, 72, 24];
    if (col === 'cyan' || col === 'blue') return [40, 224, 255];
    if (col === 'white') return [255, 255, 255];
    if (col === 'ink' || col === 'black') return [10, 13, 20];
    if (typeof col === 'string') {
      if (col[0] === '#') {
        const hex = col.slice(1);
        if (hex.length === 3) {
          return [
            parseInt(hex[0] + hex[0], 16),
            parseInt(hex[1] + hex[1], 16),
            parseInt(hex[2] + hex[2], 16),
          ];
        }
        if (hex.length >= 6) {
          return [
            parseInt(hex.slice(0, 2), 16),
            parseInt(hex.slice(2, 4), 16),
            parseInt(hex.slice(4, 6), 16),
          ];
        }
      }
      const m = col.match(/rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
      if (m) return [+m[1], +m[2], +m[3]];
    }
    return fallback;
  }
  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamp(a, 0, 1).toFixed(4)})`;
  }

  // Catmull-Rom 3D curve interpolation for silky-smooth curved slash ribbons
  function catmull3(p0, p1, p2, p3, u) {
    const u2 = u * u, u3 = u2 * u;
    const out = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      out[k] = 0.5 * (
        (2 * p1[k]) +
        (-p0[k] + p2[k]) * u +
        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 +
        (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3
      );
    }
    return out;
  }

  // Draw projected 3D polyline with clipping
  function stroke3DPolyline(ctx, cam, ci, pts3, widthPx, color, closed = false) {
    ctx.strokeStyle = color;
    ctx.lineWidth = widthPx;
    ctx.beginPath();
    let moved = false;
    const count = closed ? pts3.length : pts3.length - 1;
    for (let i = 0; i < count; i++) {
      const a = pts3[i];
      const b = pts3[(i + 1) % pts3.length];
      const seg = clipSeg(cam, ci, a, b);
      if (!seg) { moved = false; continue; }
      if (!moved) {
        ctx.moveTo(seg[0].x, seg[0].y);
        moved = true;
      } else {
        ctx.lineTo(seg[0].x, seg[0].y);
      }
      ctx.lineTo(seg[1].x, seg[1].y);
    }
    ctx.stroke();
  }

  // ==========================================================================
  //  1. VFX3D.slashRibbon(C, cam, actorFn, t, opts)
  // ==========================================================================
  function slashRibbon(C, cam, actorFn, t, opts) {
    if (typeof actorFn !== 'function' || typeof RIG3D === 'undefined') return;
    const o = opts || {};
    const samples = Math.max(6, Math.min(20, o.samples ?? 14));
    const dur = o.dur ?? (o.dt ? o.dt * (samples - 1) : 0.14);
    const tipKey = o.tipKey || 'wpnTip';
    const baseKey = o.baseKey || 'wpnBase';
    const widthScale = o.widthScale ?? o.width ?? 1.0;
    const alphaMul = o.alpha ?? 1.0;
    const inkEdge = o.inkEdge !== false;
    const seed = o.seed ?? 1;
    const glowLayer = C[o.glowLayer || 'glowF'] || C.glowF;
    const fg = C.fg;

    const st0 = actorFn(t);
    if (!st0 || (st0.alpha !== undefined && st0.alpha <= 0.02)) return;

    // Respect hard teleport cuts so trails NEVER smear across cuts
    const cuts = o.cuts || actorFn.cuts || st0.cuts || [];
    let tMin = t - dur;
    for (let i = 0; i < cuts.length; i++) {
      const ct = cuts[i];
      if (ct <= t && ct > tMin) tMin = ct + 0.0005;
    }
    const span = t - tMin;
    if (span < 0.008) return;

    const rawTips = [];
    const rawBases = [];
    for (let i = 0; i < samples; i++) {
      const u = i / (samples - 1);
      const ts = t - u * span;
      const st = i === 0 ? st0 : actorFn(ts);
      if (!st || (st.alpha !== undefined && st.alpha <= 0.02)) break;
      const J = RIG3D.solve(st);
      if (!J || !J[tipKey]) break;
      const tip = toArr(J[tipKey]);
      const base = J[baseKey] ? toArr(J[baseKey]) : (J.rHand ? toArr(J.rHand) : lerp3(tip, toArr(J.chest || J.pelvis), 0.45));
      // Keep crescent blade depth sleek (~74% effective width) so wide 180° swings look like razor arcs, not thick sails!
      const effWidth = widthScale * 0.74;
      const adjBase = lerp3(tip, base, effWidth);
      rawTips.push(tip);
      rawBases.push(adjBase);
    }
    if (rawTips.length < 3) return;

    // Velocity gate: fade ribbon cleanly if blade is nearly motionless
    let tipTravel = 0;
    for (let i = 1; i < rawTips.length; i++) tipTravel += len3(sub3(rawTips[i], rawTips[i - 1]));
    const speedFade = smooth(0.18, 0.85, tipTravel);
    if (speedFade <= 0.01) return;

    // Subdivide curve densely (4x Catmull-Rom) + preserve outer swing radius for silky 180° arcs!
    const tips = [];
    const bases = [];
    const M = rawTips.length;
    const SUB = 4;
    for (let i = 0; i < M - 1; i++) {
      const i0 = Math.max(0, i - 1);
      const i1 = i;
      const i2 = i + 1;
      const i3 = Math.min(M - 1, i + 2);
      const len1 = len3(sub3(rawTips[i1], rawBases[i1]));
      const len2 = len3(sub3(rawTips[i2], rawBases[i2]));
      for (let s = 0; s < SUB; s++) {
        const f = s / SUB;
        if (s === 0) {
          tips.push(rawTips[i1]);
          bases.push(rawBases[i1]);
        } else {
          const pb = catmull3(rawBases[i0], rawBases[i1], rawBases[i2], rawBases[i3], f);
          const ptRaw = catmull3(rawTips[i0], rawTips[i1], rawTips[i2], rawTips[i3], f);
          // Prevent chord pinching on super-fast 180° whip swings by gently preserving blade arc radius
          const v = sub3(ptRaw, pb);
          const lv = len3(v);
          const lExp = lerp(len1, len2, f);
          const pt = (lv > 1e-4 && lv < lExp)
            ? add3(pb, mul3(v, lerp(1.0, lExp / lv, 0.78)))
            : ptRaw;
          tips.push(pt);
          bases.push(pb);
        }
      }
    }
    tips.push(rawTips[M - 1]);
    bases.push(rawBases[M - 1]);

    const ci = getCamInfo(cam);
    const accent = parseColor(o.color || st0.accentCol || '#ff4818', [255, 72, 24]);
    const coreRgb = parseColor(o.coreColor || '#ffffff', [255, 255, 255]);
    const baseAlpha = alphaMul * speedFade * (st0.alpha ?? 1);

    const N = tips.length;

    // Precompute razor-crescent taper profile: sleek leading needle -> crisp crescent belly -> rapid wispy tail fade!
    const tapers = new Array(N);
    const taperBases = new Array(N);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const leadIn = Math.pow(smooth(0.0, 0.08, u), 0.62);
      const tailOut = Math.pow(Math.max(0, 1 - u), 1.85);
      const tp = clamp(leadIn * tailOut * 1.12, 0, 1.0);
      tapers[i] = tp;
      taperBases[i] = lerp3(tips[i], bases[i], tp);
    }

    // --- Layer 1 & 2: Swept Razor-Crescent Quad Ribbon Strips ---
    if (glowLayer) {
      glowLayer.save();
      glowLayer.globalCompositeOperation = 'lighter';
    }
    if (fg) fg.save();

    for (let i = 0; i < N - 1; i++) {
      const u0 = i / (N - 1);
      const u1 = (i + 1) / (N - 1);
      const uMid = (u0 + u1) * 0.5;
      const fade = Math.pow(1 - uMid, 1.85) * baseAlpha;
      if (fade < 0.01) continue;
      if (tapers[i] < 0.002 && tapers[i + 1] < 0.002) continue;

      const tA = tips[i], tB = tips[i + 1];
      const bA = taperBases[i], bB = taperBases[i + 1];

      // Tightly conformed crescent outer wash (converges to 0 right at both crescent needle tips!)
      const wA = lerp3(tA, bA, 1.04);
      const wB = lerp3(tB, bB, 1.04);
      const outerPoly = clipPoly(cam, ci, [tA, tB, wB, wA]);

      // Mid saturated crescent blade quad
      const mA = lerp3(tA, bA, 0.58);
      const mB = lerp3(tB, bB, 0.58);
      const midPoly = clipPoly(cam, ci, [tA, tB, mB, mA]);

      // Razor-thin hot leading blade edge strip (0.10 depth)
      const cA = lerp3(tA, bA, 0.10);
      const cB = lerp3(tB, bB, 0.10);
      const corePoly = clipPoly(cam, ci, [tA, tB, cB, cA]);

      // Sharp Combat Gods graphic ink backing + saturated painterly wash on C.fg
      if (inkEdge && fg) {
        const inkPoly = clipPoly(cam, ci, [lerp3(tA, bA, 0.24), lerp3(tB, bB, 0.24), wB, wA]);
        if (inkPoly) {
          fg.fillStyle = `rgba(8, 10, 16, ${(fade * 0.62).toFixed(4)})`;
          fg.beginPath();
          fg.moveTo(inkPoly[0].x, inkPoly[0].y);
          for (let k = 1; k < inkPoly.length; k++) fg.lineTo(inkPoly[k].x, inkPoly[k].y);
          fg.closePath();
          fg.fill();
        }
        if (midPoly) {
          fg.fillStyle = rgba(accent, fade * 0.42);
          fg.beginPath();
          fg.moveTo(midPoly[0].x, midPoly[0].y);
          for (let k = 1; k < midPoly.length; k++) fg.lineTo(midPoly[k].x, midPoly[k].y);
          fg.closePath();
          fg.fill();
        }
      }

      if (glowLayer) {
        if (outerPoly) {
          glowLayer.fillStyle = rgba(accent, fade * 0.13);
          glowLayer.beginPath();
          glowLayer.moveTo(outerPoly[0].x, outerPoly[0].y);
          for (let k = 1; k < outerPoly.length; k++) glowLayer.lineTo(outerPoly[k].x, outerPoly[k].y);
          glowLayer.closePath();
          glowLayer.fill();
        }
        if (midPoly) {
          glowLayer.fillStyle = rgba(accent, fade * 0.28);
          glowLayer.beginPath();
          glowLayer.moveTo(midPoly[0].x, midPoly[0].y);
          for (let k = 1; k < midPoly.length; k++) glowLayer.lineTo(midPoly[k].x, midPoly[k].y);
          glowLayer.closePath();
          glowLayer.fill();
        }
        if (corePoly) {
          glowLayer.fillStyle = rgba(coreRgb, fade * 0.62);
          glowLayer.beginPath();
          glowLayer.moveTo(corePoly[0].x, corePoly[0].y);
          for (let k = 1; k < corePoly.length; k++) glowLayer.lineTo(corePoly[k].x, corePoly[k].y);
          glowLayer.closePath();
          glowLayer.fill();
        }
      }
    }

    // --- Layer 3: Crisp Outer Crescent Ink Edge, Razor Leading Core & Dry-Brush Splatter Streaks ---
    for (let i = 0; i < N - 1; i++) {
      const u = (i + 0.5) / (N - 1);
      const fade = Math.pow(1 - u, 1.25) * baseAlpha;
      const seg = clipSeg(cam, ci, tips[i], tips[i + 1]);
      if (!seg) continue;
      const sc = clamp((seg[0].scale + seg[1].scale) * 0.5 / 60, 0.5, 2.8);
      // Taper stroke width cleanly to needle tips at BOTH leading edge & oldest trailing tail
      const wEnv = clamp(smooth(0.0, 0.08, u) * Math.pow(Math.max(0, 1 - u), 1.15) * 1.15, 0.08, 1.0);

      // Crisp pitch-black outer & inner crescent ink contours on C.fg
      if (inkEdge && fg) {
        fg.strokeStyle = `rgba(7, 9, 15, ${(fade * 0.90).toFixed(4)})`;
        fg.lineWidth = Math.max(0.8, wEnv * 3.2 * sc);
        fg.lineCap = 'round';
        fg.beginPath();
        fg.moveTo(seg[0].x, seg[0].y);
        fg.lineTo(seg[1].x, seg[1].y);
        fg.stroke();

        // Stroke the TAPERED inner crescent curve (never raw untapered base -> ZERO boxy tail!)
        const bSeg = clipSeg(cam, ci, taperBases[i], taperBases[i + 1]);
        if (bSeg) {
          fg.strokeStyle = `rgba(7, 9, 15, ${(fade * 0.72).toFixed(4)})`;
          fg.lineWidth = Math.max(0.6, wEnv * 2.0 * sc);
          fg.beginPath();
          fg.moveTo(bSeg[0].x, bSeg[0].y);
          fg.lineTo(bSeg[1].x, bSeg[1].y);
          fg.stroke();
        }
      }

      if (glowLayer) {
        // Razor-thin hot core streak right down the crescent leading edge
        glowLayer.strokeStyle = rgba(coreRgb, fade * 0.78);
        glowLayer.lineWidth = Math.max(0.7, wEnv * 2.1 * sc);
        glowLayer.lineCap = 'round';
        glowLayer.beginPath();
        glowLayer.moveTo(seg[0].x, seg[0].y);
        glowLayer.lineTo(seg[1].x, seg[1].y);
        glowLayer.stroke();
      }

      // Dry-brush calligraphic ink flicks & trailing splatter droplets whipped off the blade arc
      if (inkEdge && fg && i % 4 === 0 && i < N - 4 && u < 0.78) {
        const bladeDir = sub3(tips[i], bases[i]);
        const bLen = len3(bladeDir) || 1;
        const outDir = mul3(bladeDir, 1 / bLen);
        const tang = norm3(sub3(tips[i + 1], tips[i]));
        const h1 = hash1(seed * 41.3 + i * 17.9 + Math.floor(t * 24) * 3.1);
        if (h1 > 0.25) {
          const flickStart = add3(tips[i], mul3(outDir, 0.04 + h1 * 0.14));
          const flickEnd = add3(
            add3(flickStart, mul3(tang, lerp(0.22, 0.62, hash1(seed * 19 + i * 31)))),
            mul3(outDir, lerp(0.05, 0.28, hash1(seed * 73 + i * 11)))
          );
          const fSeg = clipSeg(cam, ci, flickStart, flickEnd);
          if (fSeg) {
            fg.strokeStyle = `rgba(9, 11, 17, ${(fade * 0.85).toFixed(4)})`;
            fg.lineWidth = Math.max(1.0, lerp(1.5, 3.8, h1) * sc);
            fg.lineCap = 'round';
            fg.beginPath();
            fg.moveTo(fSeg[0].x, fSeg[0].y);
            fg.lineTo(fSeg[1].x, fSeg[1].y);
            fg.stroke();
          }
        }
        // Glowing ember spark whipped off tip
        if (glowLayer && h1 > 0.55) {
          const spStart = add3(tips[i], mul3(outDir, 0.08 + (h1 - 0.5) * 0.45));
          const spEnd = add3(spStart, mul3(tang, 0.32));
          const sSeg = clipSeg(cam, ci, spStart, spEnd);
          if (sSeg) {
            glowLayer.strokeStyle = rgba(accent, fade * 0.9);
            glowLayer.lineWidth = Math.max(1.0, 2.2 * sc);
            glowLayer.beginPath();
            glowLayer.moveTo(sSeg[0].x, sSeg[0].y);
            glowLayer.lineTo(sSeg[1].x, sSeg[1].y);
            glowLayer.stroke();
          }
        }
      }
    }

    if (glowLayer) glowLayer.restore();
    if (fg) fg.restore();
  }

  // ==========================================================================
  //  2. VFX3D.shockRing(C, cam, pos3, normal3, t, t0, opts)
  // ==========================================================================
  function shockRing(C, cam, pos3, normal3, t, t0, opts) {
    const o = opts || {};
    const dur = o.dur ?? 0.45;
    const dt = t - t0;
    if (dt < 0 || dt > dur) return;

    const u = dt / dur;
    const e = outCubic(u);
    const fade = Math.pow(1 - u, 1.35) * (o.alpha ?? 1.0);
    if (fade <= 0.01) return;

    const r0 = o.r0 ?? 0.35;
    const r1 = o.r1 ?? 8.5;
    const r = lerp(r0, r1, e);
    const center = toArr(pos3);
    const { U, V } = planeBasis(normal3 || [0, 1, 0]);
    const ci = getCamInfo(cam);

    const accent = parseColor(o.color || '#ff4818', [255, 72, 24]);
    const coreRgb = parseColor(o.coreColor || '#ffffff', [255, 255, 255]);
    const glowCtx = C[o.layer || 'glowF'] || C.glowF;
    const fg = C.fg;
    const seed = o.seed ?? 1;
    const segs = 36;

    const outerPts = new Array(segs);
    const innerPts = new Array(segs);
    const widthMul = o.width ? clamp(o.width / 10.5, 0.45, 2.6) : 1.0;
    const thickW = (o.thickness ?? (0.34 * widthMul)) * (1 - u * 0.65) * clamp(r * 0.14, 0.3, 2.4);

    for (let i = 0; i < segs; i++) {
      const th = (i / segs) * TAU;
      const wobble = 1 + 0.04 * Math.sin(th * 6 + seed * 3) + 0.025 * Math.cos(th * 11 - seed * 5);
      const radOut = r * wobble;
      const radIn = Math.max(0.05, radOut - thickW * (0.75 + 0.5 * Math.sin(th * 5 + seed)));
      const dir = add3(mul3(U, Math.cos(th)), mul3(V, Math.sin(th)));
      outerPts[i] = add3(center, mul3(dir, radOut));
      innerPts[i] = add3(center, mul3(dir, radIn));
    }

    // Dual-layer thick band quads (for perspective-accurate tapered ring width!)
    if (fg && o.ink !== false) {
      fg.save();
      for (let i = 0; i < segs; i++) {
        const ni = (i + 1) % segs;
        const poly = clipPoly(cam, ci, [outerPts[i], outerPts[ni], innerPts[ni], innerPts[i]]);
        if (!poly) continue;
        fg.fillStyle = `rgba(9, 12, 18, ${(fade * 0.72).toFixed(4)})`;
        fg.beginPath();
        fg.moveTo(poly[0].x, poly[0].y);
        for (let k = 1; k < poly.length; k++) fg.lineTo(poly[k].x, poly[k].y);
        fg.closePath();
        fg.fill();
      }
      fg.restore();
    }

    if (glowCtx) {
      glowCtx.save();
      glowCtx.globalCompositeOperation = 'lighter';
      glowCtx.lineCap = 'round';
      glowCtx.lineJoin = 'round';

      // Center depth scale estimate
      const cDepth = Math.max(1.5, camDepth(ci, center));
      const sc = clamp((ci.focal / cDepth) / 60, 0.45, 3.2);

      // Crisp glowing aura ring (focused, saturated — avoids bloom whiteout on overlapping clashes!)
      stroke3DPolyline(glowCtx, cam, ci, outerPts, Math.max(1.6, (1 - u * 0.55) * 6.4 * widthMul * sc), rgba(accent, fade * 0.50), true);
      // Razor-thin hot white core edge
      stroke3DPolyline(glowCtx, cam, ci, outerPts, Math.max(0.9, (1 - u * 0.65) * 2.0 * widthMul * sc), rgba(coreRgb, fade * 0.74), true);

      // Secondary trailing echo ring for multi-wave sakuga shock impact
      if (o.doubleRing !== false) {
        const r2 = r * 0.68;
        const echoPts = new Array(segs);
        for (let i = 0; i < segs; i++) {
          const th = (i / segs) * TAU;
          const dir = add3(mul3(U, Math.cos(th)), mul3(V, Math.sin(th)));
          echoPts[i] = add3(center, mul3(dir, r2));
        }
        stroke3DPolyline(glowCtx, cam, ci, echoPts, Math.max(1.0, (1 - u * 0.6) * 2.8 * widthMul * sc), rgba(accent, fade * 0.34), true);
      }

      glowCtx.restore();
    }
  }

  // ==========================================================================
  //  3. VFX3D.burstSparks(C, cam, pos3, t, t0, opts)
  // ==========================================================================
  function burstSparks(C, cam, pos3, t, t0, opts) {
    const o = opts || {};
    const dur = o.dur ?? 0.62;
    const dt = t - t0;
    if (dt < 0 || dt > dur) return;

    const u = dt / dur;
    const center = toArr(pos3);
    const ci = getCamInfo(cam);
    const count = o.count ?? 28;
    const inkCount = o.inkCount ?? 12;
    const speed = o.speed ?? 15;
    const gravity = o.gravity ?? 18;
    const drag = o.drag ?? 2.6;
    const sizeMul = o.size ?? 1.0;
    const seed = o.seed ?? 1;
    const accent = parseColor(o.color || '#ff4818', [255, 72, 24]);
    const coreRgb = parseColor(o.coreColor || '#fff6e0', [255, 246, 224]);
    const dirBias = o.dir ? norm3(toArr(o.dir)) : null;
    const spread = o.spread ?? 1.0;
    const glowCtx = C[o.layer || 'glowF'] || C.glowF;
    const fg = C.fg;

    // Analytical damped ballistic helper
    function evalPos(v0, tau) {
      const k = (1 - Math.exp(-drag * tau)) / drag;
      const gy = -gravity * (tau - k) / drag;
      let x = center[0] + v0[0] * k;
      let y = center[1] + v0[1] * k + gy;
      let z = center[2] + v0[2] * k;
      // Ground bounce off y = 0.03
      if (y < 0.03 && center[1] >= -0.2) y = 0.03 + Math.abs(0.03 - y) * 0.35;
      return [x, y, z];
    }

    // Brief crisp star-glint cross flare at moment of impact (dt < 0.08 — sharp cross, NOT a giant white ball!)
    if (dt < 0.08 && glowCtx && camDepth(ci, center) > Z_NEAR) {
      const cp = projW(cam, center);
      const fu = 1 - dt / 0.08;
      const rad = clamp(0.82 * sizeMul * cp.scale * (0.55 + 0.55 * (1 - fu)), 12, 130);
      glowCtx.save();
      glowCtx.globalCompositeOperation = 'lighter';
      const rg = glowCtx.createRadialGradient(cp.x, cp.y, 1, cp.x, cp.y, rad);
      rg.addColorStop(0.0, rgba(coreRgb, fu * 0.68));
      rg.addColorStop(0.32, rgba(accent, fu * 0.48));
      rg.addColorStop(1.0, rgba(accent, 0));
      glowCtx.fillStyle = rg;
      glowCtx.beginPath();
      glowCtx.arc(cp.x, cp.y, rad, 0, TAU);
      glowCtx.fill();

      // Razor 4-point impact cross glint
      glowCtx.fillStyle = rgba(coreRgb, fu * 0.82);
      const arm = rad * 1.55;
      const w = Math.max(1.5, rad * 0.06);
      glowCtx.beginPath();
      glowCtx.moveTo(cp.x - arm, cp.y); glowCtx.lineTo(cp.x, cp.y - w);
      glowCtx.lineTo(cp.x + arm, cp.y); glowCtx.lineTo(cp.x, cp.y + w);
      glowCtx.closePath();
      glowCtx.fill();
      glowCtx.beginPath();
      glowCtx.moveTo(cp.x, cp.y - arm * 0.85); glowCtx.lineTo(cp.x + w, cp.y);
      glowCtx.lineTo(cp.x, cp.y + arm * 0.85); glowCtx.lineTo(cp.x - w, cp.y);
      glowCtx.closePath();
      glowCtx.fill();
      glowCtx.restore();
    }

    // Glowing ballistic velocity-stretched sparks
    if (glowCtx) {
      glowCtx.save();
      glowCtx.globalCompositeOperation = 'lighter';
      glowCtx.lineCap = 'round';
      for (let i = 0; i < count; i++) {
        const s0 = seed * 91.3 + i * 17.7;
        const life = dur * lerp(0.45, 1.0, hash1(s0 + 1));
        if (dt > life) continue;
        const lu = dt / life;
        const alpha = Math.pow(1 - lu, 1.2) * (o.alpha ?? 1.0);

        const phi = hash1(s0 + 2) * TAU;
        const cosT = lerp(-0.45, 0.95, hash1(s0 + 3));
        const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
        let dVec = [Math.cos(phi) * sinT, cosT, Math.sin(phi) * sinT];
        if (dirBias) dVec = norm3(add3(mul3(dirBias, 1.3), mul3(dVec, spread)));

        const spd = speed * lerp(0.42, 1.45, hash1(s0 + 4));
        const v0 = mul3(dVec, spd);

        const pHead = evalPos(v0, dt);
        const tailDt = Math.max(0, dt - lerp(0.022, 0.048, hash1(s0 + 5)));
        const pTail = evalPos(v0, tailDt);

        const seg = clipSeg(cam, ci, pTail, pHead);
        if (!seg) continue;

        const sc = clamp(seg[1].scale / 65, 0.45, 3.0);
        const w = Math.max(1.0, lerp(1.6, 3.6, hash1(s0 + 6)) * sizeMul * sc * (1 - lu * 0.5));

        // Colored outer streak
        glowCtx.strokeStyle = rgba(accent, alpha * 0.88);
        glowCtx.lineWidth = w * 2.1;
        glowCtx.beginPath();
        glowCtx.moveTo(seg[0].x, seg[0].y);
        glowCtx.lineTo(seg[1].x, seg[1].y);
        glowCtx.stroke();

        // Hot white spark core
        glowCtx.strokeStyle = rgba(coreRgb, alpha * 0.96);
        glowCtx.lineWidth = Math.max(0.9, w * 0.85);
        glowCtx.beginPath();
        glowCtx.moveTo(seg[0].x, seg[0].y);
        glowCtx.lineTo(seg[1].x, seg[1].y);
        glowCtx.stroke();
      }
      glowCtx.restore();
    }

    // Crisp black ink splatter droplets & angular shards on C.fg
    if (fg && inkCount > 0) {
      fg.save();
      fg.lineCap = 'round';
      for (let i = 0; i < inkCount; i++) {
        const s0 = seed * 157.1 + i * 23.9;
        const life = dur * lerp(0.5, 1.0, hash1(s0 + 1));
        if (dt > life) continue;
        const lu = dt / life;
        const alpha = (1 - Math.pow(lu, 1.6)) * (o.alpha ?? 1.0);

        const phi = hash1(s0 + 2) * TAU;
        const cosT = lerp(-0.2, 0.92, hash1(s0 + 3));
        const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
        let dVec = [Math.cos(phi) * sinT, cosT, Math.sin(phi) * sinT];
        if (dirBias) dVec = norm3(add3(mul3(dirBias, 1.0), mul3(dVec, spread)));

        const v0 = mul3(dVec, speed * lerp(0.35, 1.15, hash1(s0 + 4)));
        const pHead = evalPos(v0, dt);
        const pTail = evalPos(v0, Math.max(0, dt - 0.024));
        const seg = clipSeg(cam, ci, pTail, pHead);
        if (!seg) continue;

        const sc = clamp(seg[1].scale / 65, 0.45, 2.8);
        const w = Math.max(1.2, lerp(2.2, 5.2, hash1(s0 + 5)) * sizeMul * sc * (1 - lu * 0.45));

        fg.strokeStyle = `rgba(10, 13, 20, ${(alpha * 0.92).toFixed(4)})`;
        fg.lineWidth = w;
        fg.beginPath();
        fg.moveTo(seg[0].x, seg[0].y);
        fg.lineTo(seg[1].x, seg[1].y);
        fg.stroke();
      }
      fg.restore();
    }
  }

  // ==========================================================================
  //  4. VFX3D.starburstSigil(C, cam, pos3, normal3, t, t0, opts)
  //     Claude's Iconic Sleek Calligraphic 8-Pointed Spinning Vermilion Starburst!
  // ==========================================================================
  function starburstSigil(C, cam, pos3, normal3, t, t0, opts) {
    const o = opts || {};
    const dt = t - t0;
    const dur = o.dur ?? 99;
    if (dt < 0 || dt > dur) return;

    const fadeIn = o.fadeIn ?? 0.22;
    const fadeOut = o.fadeOut ?? 0.35;
    const inE = dt < fadeIn ? outBack(dt / fadeIn) : 1.0;
    const outA = dt > dur - fadeOut ? clamp((dur - dt) / fadeOut, 0, 1) : 1.0;
    const alpha = clamp(outA * (o.alpha ?? 1.0), 0, 1);
    if (alpha <= 0.01) return;

    const center = toArr(pos3);
    const ci = getCamInfo(cam);
    if (camDepth(ci, center) < Z_NEAR) return;

    const { U, V } = planeBasis(normal3 || [0, 0, 1]);
    const R = (o.radius ?? 3.6) * Math.max(0.05, inE);
    const spin = dt * (o.spin ?? 0.85);
    const accent = parseColor(o.color || '#ff3410', [255, 52, 16]);
    const coreRgb = parseColor(o.coreColor || '#ffebd0', [255, 235, 208]);
    const glowCtx = C[o.layer || 'glowB'] || C.glowB;
    const fg = C.fg;

    const ptOnPlane = (r, ang) => add3(center, add3(mul3(U, Math.cos(ang) * r), mul3(V, Math.sin(ang) * r)));

    // Sleek, needle-sharp calligraphic 8-pointed starburst (lean long rays, tight inner valleys!)
    const starPts = [];
    const inkOuterPts = [];
    for (let i = 0; i < 16; i++) {
      const ang = spin + (i / 16) * TAU;
      const isTip = i % 2 === 0;
      const rad = isTip ? (i % 4 === 0 ? R * 1.18 : R * 0.86) : R * 0.145;
      starPts.push(ptOnPlane(rad, ang));
      // Slight jagged calligraphic brush expansion for outer dark-ink silhouette edge
      const inkRad = isTip ? rad * 1.04 : rad * 1.16;
      inkOuterPts.push(ptOnPlane(inkRad, ang + (isTip ? 0.0 : 0.012 * (i % 4 === 1 ? 1 : -1))));
    }

    // Inner counter-rotating fine filigree 8-point starburst (stroke-only — NEVER a solid white blob!)
    const subStarPts = [];
    for (let i = 0; i < 16; i++) {
      const ang = -spin * 1.45 + (i / 16) * TAU + Math.PI / 8;
      const rad = (i % 2 === 0) ? R * 0.64 : R * 0.12;
      subStarPts.push(ptOnPlane(rad, ang));
    }

    const starPoly = clipPoly(cam, ci, starPts);
    const inkPoly = clipPoly(cam, ci, inkOuterPts);
    const subPoly = clipPoly(cam, ci, subStarPts);
    const cp = projW(cam, center);
    const sc = clamp(cp.scale / 60, 0.45, 3.0);

    // Measure true projected outer star tip span so fiery radial gradients map 1:1 from core ring -> ember tips!
    let maxTipPx = clamp(R * 1.18 * cp.scale, 28, 1600);
    if (starPoly) {
      let farD = 28;
      for (let i = 0; i < starPoly.length; i++) {
        const d = Math.hypot(starPoly[i].x - cp.x, starPoly[i].y - cp.y);
        if (d > farD) farD = d;
      }
      maxTipPx = clamp(farD, 28, 1800);
    }

    // 1. Crisp Calligraphic Dark-Ink Silhouette Edge + Subtle Inner Rim Backing on C.fg
    if (o.inkRing !== false && fg && inkPoly) {
      fg.save();
      fg.lineJoin = 'miter';
      fg.miterLimit = 6;

      // Radial crimson-charcoal backing stronger near inner valleys, vanishing cleanly into razor tips
      const inkFillG = fg.createRadialGradient(cp.x, cp.y, maxTipPx * 0.08, cp.x, cp.y, maxTipPx * 0.96);
      inkFillG.addColorStop(0.00, `rgba(20, 4, 5, ${(alpha * 0.14).toFixed(4)})`);
      inkFillG.addColorStop(0.28, `rgba(34, 6, 6, ${(alpha * 0.20).toFixed(4)})`);
      inkFillG.addColorStop(0.72, `rgba(28, 4, 5, ${(alpha * 0.08).toFixed(4)})`);
      inkFillG.addColorStop(1.00, 'rgba(20, 4, 5, 0)');
      fg.fillStyle = inkFillG;
      fg.beginPath();
      fg.moveTo(inkPoly[0].x, inkPoly[0].y);
      for (let i = 1; i < inkPoly.length; i++) fg.lineTo(inkPoly[i].x, inkPoly[i].y);
      fg.closePath();
      fg.fill();

      // Calligraphic dark-ink outer star edge (tapering softly into outer tips!)
      const inkStrokeG = fg.createRadialGradient(cp.x, cp.y, maxTipPx * 0.10, cp.x, cp.y, maxTipPx);
      inkStrokeG.addColorStop(0.00, `rgba(9, 4, 6, ${(alpha * 0.84).toFixed(4)})`);
      inkStrokeG.addColorStop(0.62, `rgba(12, 4, 6, ${(alpha * 0.74).toFixed(4)})`);
      inkStrokeG.addColorStop(1.00, `rgba(14, 4, 6, ${(alpha * 0.28).toFixed(4)})`);
      fg.strokeStyle = inkStrokeG;
      fg.lineWidth = Math.max(1.2, 2.2 * sc);
      fg.stroke();

      // Delicate restrained ink brush arc fragments framing the outer sigil ring
      const inkRingSegs = 36;
      fg.strokeStyle = `rgba(10, 5, 7, ${(alpha * 0.36).toFixed(4)})`;
      fg.lineWidth = Math.max(0.9, 1.5 * sc);
      for (let i = 0; i < inkRingSegs; i++) {
        if (i % 9 === 0 || i % 9 === 4 || i % 9 === 7) continue;
        const a0 = -spin * 0.65 + (i / inkRingSegs) * TAU;
        const a1 = -spin * 0.65 + ((i + 0.72) / inkRingSegs) * TAU;
        const seg = clipSeg(cam, ci, ptOnPlane(R * 0.86, a0), ptOnPlane(R * 0.86, a1));
        if (!seg) continue;
        fg.beginPath();
        fg.moveTo(seg[0].x, seg[0].y);
        fg.lineTo(seg[1].x, seg[1].y);
        fg.stroke();
      }
      fg.restore();
    }

    // 2. Fiery Radial-Gradient Star Rays (Bright Vermilion-Gold Center Ring -> Deep Burning Crimson -> Ember Tips!)
    if (glowCtx) {
      glowCtx.save();
      glowCtx.globalCompositeOperation = 'lighter';

      // Subtle ring-weighted ember aura around the center ring (keeps fighters 100% crisp & un-washed-out!)
      const auraR = clamp(maxTipPx * 0.88, 26, 620);
      const hg = glowCtx.createRadialGradient(cp.x, cp.y, auraR * 0.04, cp.x, cp.y, auraR);
      hg.addColorStop(0.00, `rgba(255, 196, 108, ${(alpha * 0.08).toFixed(4)})`);
      hg.addColorStop(0.20, `rgba(255, 128, 44, ${(alpha * 0.20).toFixed(4)})`);
      hg.addColorStop(0.52, `rgba(220, 32, 12, ${(alpha * 0.14).toFixed(4)})`);
      hg.addColorStop(1.00, 'rgba(160, 14, 8, 0)');
      glowCtx.fillStyle = hg;
      glowCtx.beginPath();
      glowCtx.arc(cp.x, cp.y, auraR, 0, TAU);
      glowCtx.fill();

      // Primary 8-pointed theatrical fiery radial-gradient starburst
      if (starPoly) {
        const rayGrad = glowCtx.createRadialGradient(cp.x, cp.y, maxTipPx * 0.04, cp.x, cp.y, maxTipPx);
        rayGrad.addColorStop(0.00, `rgba(255, 224, 152, ${(alpha * 0.14).toFixed(4)})`);
        rayGrad.addColorStop(0.16, `rgba(255, 198, 96, ${(alpha * 0.50).toFixed(4)})`);
        rayGrad.addColorStop(0.32, `rgba(255, 92, 26, ${(alpha * 0.48).toFixed(4)})`);
        rayGrad.addColorStop(0.58, `rgba(218, 26, 10, ${(alpha * 0.34).toFixed(4)})`);
        rayGrad.addColorStop(0.82, `rgba(155, 14, 8, ${(alpha * 0.16).toFixed(4)})`);
        rayGrad.addColorStop(1.00, `rgba(110, 8, 6, ${(alpha * 0.02).toFixed(4)})`);

        const edgeGrad = glowCtx.createRadialGradient(cp.x, cp.y, maxTipPx * 0.06, cp.x, cp.y, maxTipPx);
        edgeGrad.addColorStop(0.00, `rgba(255, 240, 196, ${(alpha * 0.72).toFixed(4)})`);
        edgeGrad.addColorStop(0.28, `rgba(255, 132, 42, ${(alpha * 0.68).toFixed(4)})`);
        edgeGrad.addColorStop(0.68, `rgba(235, 34, 12, ${(alpha * 0.44).toFixed(4)})`);
        edgeGrad.addColorStop(1.00, `rgba(180, 18, 10, ${(alpha * 0.10).toFixed(4)})`);

        glowCtx.fillStyle = rayGrad;
        glowCtx.strokeStyle = edgeGrad;
        glowCtx.lineWidth = Math.max(1.0, 1.85 * sc);
        glowCtx.lineJoin = 'miter';
        glowCtx.miterLimit = 6;
        glowCtx.beginPath();
        glowCtx.moveTo(starPoly[0].x, starPoly[0].y);
        for (let i = 1; i < starPoly.length; i++) glowCtx.lineTo(starPoly[i].x, starPoly[i].y);
        glowCtx.closePath();
        glowCtx.fill();
        glowCtx.stroke();

        // Tapered fiery gold-to-crimson energy spines down each of the 8 razor star blades
        glowCtx.lineCap = 'round';
        for (let i = 0; i < 8; i++) {
          const ang = spin + (i / 8) * TAU;
          const tipR = (i % 2 === 0) ? R * 1.15 : R * 0.83;
          const pInner = ptOnPlane(R * 0.14, ang);
          const pTip = ptOnPlane(tipR, ang);
          const seg = clipSeg(cam, ci, pInner, pTip);
          if (!seg) continue;
          const spG = glowCtx.createLinearGradient(seg[0].x, seg[0].y, seg[1].x, seg[1].y);
          spG.addColorStop(0.00, rgba(coreRgb, alpha * 0.68));
          spG.addColorStop(0.32, `rgba(255, 168, 62, ${(alpha * 0.56).toFixed(4)})`);
          spG.addColorStop(0.75, rgba(accent, alpha * 0.28));
          spG.addColorStop(1.00, rgba(accent, 0));
          glowCtx.strokeStyle = spG;
          glowCtx.lineWidth = Math.max(0.8, 1.3 * sc);
          glowCtx.beginPath();
          glowCtx.moveTo(seg[0].x, seg[0].y);
          glowCtx.lineTo(seg[1].x, seg[1].y);
          glowCtx.stroke();
        }
      }

      // Secondary counter-rotating filigree starburst (delicate stroke-only vermilion-gold geometry)
      if (subPoly) {
        const subG = glowCtx.createRadialGradient(cp.x, cp.y, maxTipPx * 0.05, cp.x, cp.y, maxTipPx * 0.62);
        subG.addColorStop(0.0, `rgba(255, 224, 152, ${(alpha * 0.42).toFixed(4)})`);
        subG.addColorStop(0.55, `rgba(255, 92, 28, ${(alpha * 0.30).toFixed(4)})`);
        subG.addColorStop(1.0, `rgba(200, 24, 12, ${(alpha * 0.08).toFixed(4)})`);
        glowCtx.strokeStyle = subG;
        glowCtx.lineWidth = Math.max(0.75, 1.05 * sc);
        glowCtx.beginPath();
        glowCtx.moveTo(subPoly[0].x, subPoly[0].y);
        for (let i = 1; i < subPoly.length; i++) glowCtx.lineTo(subPoly[i].x, subPoly[i].y);
        glowCtx.closePath();
        glowCtx.stroke();
      }

      // Subtler thin theatrical geometric magic ring arcs (sleek precision sigil framing!)
      const ringSpecs = [
        { rad: R * 0.22, w: 1.15 * sc, col: `rgba(255, 226, 156, ${(alpha * 0.46).toFixed(4)})`, segs: 28, dash: 0 },
        { rad: R * 0.44, w: 0.95 * sc, col: `rgba(255, 142, 52, ${(alpha * 0.34).toFixed(4)})`,  segs: 32, dash: 2 },
        { rad: R * 0.78, w: 1.25 * sc, col: `rgba(245, 58, 22, ${(alpha * 0.38).toFixed(4)})`,   segs: 36, dash: 1 },
        { rad: R * 0.98, w: 0.85 * sc, col: `rgba(215, 34, 14, ${(alpha * 0.24).toFixed(4)})`,   segs: 40, dash: 3 },
      ];
      for (let ri = 0; ri < ringSpecs.length; ri++) {
        const rs = ringSpecs[ri];
        const rot = ri % 2 === 1 ? -spin * 0.7 : spin * 0.5;
        glowCtx.strokeStyle = rs.col;
        glowCtx.lineWidth = Math.max(0.7, rs.w);
        for (let i = 0; i < rs.segs; i++) {
          if (rs.dash === 1 && (i % 9 === 0 || i % 9 === 4)) continue;
          if (rs.dash === 2 && (i % 3 === 0)) continue;
          if (rs.dash === 3 && (i % 5 !== 1 && i % 5 !== 2)) continue;
          const a0 = rot + (i / rs.segs) * TAU;
          const a1 = rot + ((i + 0.78) / rs.segs) * TAU;
          const seg = clipSeg(cam, ci, ptOnPlane(rs.rad, a0), ptOnPlane(rs.rad, a1));
          if (!seg) continue;
          glowCtx.beginPath();
          glowCtx.moveTo(seg[0].x, seg[0].y);
          glowCtx.lineTo(seg[1].x, seg[1].y);
          glowCtx.stroke();
        }
      }

      glowCtx.restore();
    }
  }

  // ==========================================================================
  //  5. VFX3D.clonePoof(C, cam, pos3, t, t0, opts)
  //     Organic Billowing Sumi-Ink Smoke Clouds + Curled Tapering Ink Wisps +
  //     Streaking Dry-Brush Ink Droplets & Directional Vermilion Ember Slivers!
  // ==========================================================================
  function clonePoof(C, cam, pos3, t, t0, opts) {
    const o = opts || {};
    const dur = o.dur ?? 0.56;
    const dt = t - t0;
    if (dt < 0 || dt > dur) return;

    const u = dt / dur;
    const center = toArr(pos3);
    const ci = getCamInfo(cam);
    const scale = o.scale ?? 1.0;
    const seed = o.seed ?? 1;
    const accent = parseColor(o.color || '#ff4214', [255, 66, 20]);
    const fg = C.fg;
    const glowF = C.glowF;

    // 1. Brief asymmetric vermilion slash-shatter flash & crisp ink pop-ring (dt < 0.13)
    if (dt < 0.13 && glowF && camDepth(ci, center) > Z_NEAR) {
      const fu = 1 - dt / 0.13;
      const cp = projW(cam, center);
      const rPx = clamp((0.38 + (1 - fu) * 0.95) * scale * cp.scale, 9, 125);
      glowF.save();
      glowF.globalCompositeOperation = 'lighter';
      // Asymmetric razor cross-slash shatter spark (NOT a uniform cartoon star!)
      for (let k = 0; k < 3; k++) {
        const ang = seed * 1.3 + k * 1.08 + hash1(seed * 17 + k) * 0.45;
        const lenA = rPx * lerp(0.95, 1.55, hash1(seed * 29 + k * 7));
        const wA = Math.max(1.8, rPx * lerp(0.07, 0.13, hash1(seed * 41 + k * 5)));
        const dx = Math.cos(ang), dy = Math.sin(ang);
        const nx = -dy, ny = dx;
        glowF.fillStyle = k === 0 ? `rgba(255, 236, 200, ${(fu * 0.72).toFixed(4)})` : rgba(accent, fu * 0.62);
        glowF.beginPath();
        glowF.moveTo(cp.x - dx * lenA * 0.7, cp.y - dy * lenA * 0.7);
        glowF.lineTo(cp.x + nx * wA, cp.y + ny * wA);
        glowF.lineTo(cp.x + dx * lenA, cp.y + dy * lenA);
        glowF.lineTo(cp.x - nx * wA, cp.y - ny * wA);
        glowF.closePath();
        glowF.fill();
      }
      glowF.restore();

      shockRing(C, cam, center, ci.fwd, t, t0, {
        dur: 0.20, r0: 0.2 * scale, r1: 2.0 * scale,
        color: o.color || '#ff4214', ink: true, doubleRing: false, alpha: 0.60, seed,
      });
    }

    // 2. Organic Billowing Sumi-Ink Smoke Clouds + Curled Tapering Ink Wisps on C.fg
    if (fg) {
      const popEase = outExpo(Math.min(1, u * 1.48));
      const driftEase = outCubic(u);
      const smokeA = Math.pow(1 - u, 1.28);

      // Build asymmetric clustered billowing cloud puffs (3 heavy core billows + 6 mid billows + 4 outer tufts)
      const puffCount = 13;
      const sorted = [];
      for (let i = 0; i < puffCount; i++) {
        const s0 = seed * 67.1 + i * 23.9;
        const isCore = i < 3;
        const isMid = i >= 3 && i < 9;
        // Organic uneven angular clustering (biased slightly upward like rising smoke!)
        const th = hash1(s0 + 1) * TAU;
        const elev = isCore
          ? lerp(-0.15, 0.65, hash1(s0 + 2))
          : lerp(-0.30, 1.05, hash1(s0 + 2));
        const spd = (isCore ? lerp(0.35, 1.15, hash1(s0 + 3))
          : (isMid ? lerp(1.25, 2.85, hash1(s0 + 3)) : lerp(2.35, 4.10, hash1(s0 + 3)))) * scale;
        const p3 = [
          center[0] + Math.cos(th) * spd * popEase,
          center[1] + elev * spd * popEase + driftEase * (isCore ? 0.95 : 1.55) * scale,
          center[2] + Math.sin(th) * spd * popEase,
        ];
        const d = camDepth(ci, p3);
        if (d < Z_NEAR) continue;

        const sizeCurve = u < 0.26
          ? lerp(0.42, 1.14, outCubic(u / 0.26))
          : lerp(1.14, 0.34, Math.pow((u - 0.26) / 0.74, 0.9));
        const baseRad = isCore
          ? lerp(0.56, 0.88, hash1(s0 + 4))
          : (isMid ? lerp(0.34, 0.64, hash1(s0 + 4)) : lerp(0.18, 0.38, hash1(s0 + 4)));
        sorted.push({ p3, d, s0, isCore, rWorld: baseRad * scale * sizeCurve });
      }
      sorted.sort((a, b) => b.d - a.d);

      // Helper: trace an asymmetric organic multi-lobe sumi-ink smoke billow (ZERO star symmetry!)
      // Uses 10–14 uneven angular vertices modulated by 2 asymmetric low-freq cloud lobes +
      // curved billowing outer arcs meeting crisp pinched concave folds!
      function traceInkBillow(ctx, cx, cy, r, s0, rot, stretchX, stretchY) {
        const lobes = 10 + Math.floor(hash1(s0 + 9) * 5); // 10..14 uneven vertices
        const ph1 = hash1(s0 + 11) * TAU;
        const ph2 = hash1(s0 + 13) * TAU;
        const ph3 = hash1(s0 + 15) * TAU;
        const pts = new Array(lobes);
        const ca = Math.cos(rot), sa = Math.sin(rot);

        for (let k = 0; k < lobes; k++) {
          // Uneven angular spacing breaks any regular polygon/star periodicity!
          const a = (k / lobes) * TAU + (hash1(s0 + 30 + k * 4.7) - 0.5) * (TAU / lobes) * 0.42;
          // Sum of organic asymmetric billowing cloud harmonics (1 giant bulge + 2-3 secondary lobes + crisp pinch)
          const h1 = 0.26 * Math.sin(a + ph1);
          const h2 = 0.22 * Math.sin(a * 2 + ph2);
          const h3 = 0.16 * Math.cos(a * 3 + ph3);
          const jitter = (hash1(s0 + 60 + k * 7.3) - 0.5) * 0.24;
          // Occasional sharp scalloped ink-cloud pinch crease (not alternating every vertex!)
          const pinch = hash1(s0 + 90 + k * 11.1) > 0.78 ? -0.22 : 0.0;
          const rk = r * clamp(0.86 + h1 + h2 + h3 + jitter + pinch, 0.38, 1.48);
          const lx = Math.cos(a) * rk * stretchX;
          const ly = Math.sin(a) * rk * stretchY;
          pts[k] = [cx + lx * ca - ly * sa, cy + lx * sa + ly * ca];
        }

        // Draw billowing curved lobes using midpoint quadratic curves (organic brushed cloud silhouettes!)
        ctx.beginPath();
        const mLastX = (pts[lobes - 1][0] + pts[0][0]) * 0.5;
        const mLastY = (pts[lobes - 1][1] + pts[0][1]) * 0.5;
        ctx.moveTo(mLastX, mLastY);
        for (let k = 0; k < lobes; k++) {
          const cur = pts[k];
          const nxt = pts[(k + 1) % lobes];
          const mx = (cur[0] + nxt[0]) * 0.5;
          const my = (cur[1] + nxt[1]) * 0.5;
          // Keep sharp corner on pinched folds, soft billow curve on puffy cloud lobes!
          if (hash1(s0 + 90 + k * 11.1) > 0.78) {
            ctx.lineTo(cur[0], cur[1]);
            ctx.lineTo(mx, my);
          } else {
            ctx.quadraticCurveTo(cur[0], cur[1], mx, my);
          }
        }
        ctx.closePath();
        return pts;
      }

      fg.save();
      fg.lineJoin = 'round';
      fg.lineCap = 'round';

      const cpCenter = camDepth(ci, center) > Z_NEAR ? projW(cam, center) : null;

      for (let i = 0; i < sorted.length; i++) {
        const pf = sorted[i];
        const sp = projW(cam, pf.p3);
        const r = clamp(pf.rWorld * sp.scale, 4, 135);
        // Drift rotation & stretch aligned softly away from burst center
        const outAng = cpCenter ? Math.atan2(sp.y - cpCenter.y, sp.x - cpCenter.x) : hash1(pf.s0 + 5) * TAU;
        const baseRot = outAng + (hash1(pf.s0 + 6) - 0.5) * 1.1 + u * lerp(-0.55, 0.55, hash1(pf.s0 + 7));
        const stretchX = lerp(1.08, 1.48, hash1(pf.s0 + 8));
        const stretchY = lerp(0.76, 1.04, hash1(pf.s0 + 10));

        // Main matte sumi-ink billowing cloud body
        const pts = traceInkBillow(fg, sp.x, sp.y, r, pf.s0, baseRot, stretchX, stretchY);
        fg.fillStyle = `rgba(22, 24, 32, ${(smokeA * 0.90).toFixed(4)})`;
        fg.fill();

        // Clipped inner sumi-ink shadow crescent (hand-brushed 2-tone cel volume!)
        fg.save();
        fg.clip();
        traceInkBillow(fg, sp.x + r * 0.24, sp.y + r * 0.28, r * 0.92, pf.s0 + 5.7, baseRot + 0.35, stretchX, stretchY);
        fg.fillStyle = `rgba(8, 10, 16, ${(smokeA * 0.88).toFixed(4)})`;
        fg.fill();
        fg.restore();

        // Crisp organic dark sumi-ink cloud outline
        traceInkBillow(fg, sp.x, sp.y, r, pf.s0, baseRot, stretchX, stretchY);
        fg.strokeStyle = `rgba(5, 7, 11, ${(smokeA * 0.92).toFixed(4)})`;
        fg.lineWidth = Math.max(1.1, r * 0.048);
        fg.stroke();

        // Subtle curved blast-facing fiery vermilion rim brush highlight on early frames (u < 0.38)
        if (u < 0.38 && pts.length >= 4) {
          const rimA = (1 - u / 0.38) * smokeA * 0.78;
          fg.strokeStyle = rgba(accent, rimA);
          fg.lineWidth = Math.max(1.0, r * 0.038);
          fg.beginPath();
          const sIdx = Math.floor(hash1(pf.s0 + 19) * pts.length);
          const pA = pts[sIdx];
          const pB = pts[(sIdx + 1) % pts.length];
          const pC = pts[(sIdx + 2) % pts.length];
          fg.moveTo(pA[0], pA[1]);
          fg.quadraticCurveTo(pB[0], pB[1], pC[0], pC[1]);
          fg.stroke();
        }
      }

      // 3. Curled Tapering Hand-Brushed Black Sumi-Ink Wisps whipping out of the smoke cluster!
      const wispCount = 8;
      for (let i = 0; i < wispCount; i++) {
        const s0 = seed * 149.7 + i * 31.3;
        const th = (i / wispCount) * TAU + (hash1(s0 + 1) - 0.5) * 0.55;
        const elev = lerp(-0.15, 0.95, hash1(s0 + 2));
        const rStart = lerp(0.25, 0.75, hash1(s0 + 3)) * scale * (0.4 + popEase * 0.85);
        const wLen = lerp(1.05, 2.35, hash1(s0 + 4)) * scale * (0.45 + driftEase * 0.95);
        const curlSign = i % 2 === 0 ? 1 : -1;
        const curlAmp = lerp(0.35, 0.85, hash1(s0 + 5)) * scale * (0.6 + u * 0.7);
        const perpX = -Math.sin(th) * curlSign;
        const perpZ = Math.cos(th) * curlSign;

        // 5-point curled 3D S-hook sumi-ink brush tendril
        const wSteps = 6;
        const scrPts = [];
        for (let k = 0; k <= wSteps; k++) {
          const f = k / wSteps;
          const dist = rStart + f * wLen;
          const curl = Math.sin(f * Math.PI * 1.25) * curlAmp * f;
          const p3 = [
            center[0] + Math.cos(th) * dist + perpX * curl,
            center[1] + elev * dist + driftEase * 1.15 * scale + Math.sin(f * Math.PI) * curlAmp * 0.45,
            center[2] + Math.sin(th) * dist + perpZ * curl,
          ];
          if (camDepth(ci, p3) < Z_NEAR) break;
          scrPts.push(projW(cam, p3));
        }
        if (scrPts.length < 4) continue;

        // Build tapered calligraphic brush ribbon polygon (fat root -> curled needle-sharp tip!)
        const leftEdge = [];
        const rightEdge = [];
        const baseW = clamp(lerp(0.14, 0.28, hash1(s0 + 6)) * scale * scrPts[0].scale * (1 - u * 0.45), 2.0, 26);
        for (let k = 0; k < scrPts.length; k++) {
          const f = k / (scrPts.length - 1);
          const pPrev = scrPts[Math.max(0, k - 1)];
          const pNext = scrPts[Math.min(scrPts.length - 1, k + 1)];
          const dx = pNext.x - pPrev.x, dy = pNext.y - pPrev.y;
          const l = Math.hypot(dx, dy) || 1;
          const nx = -dy / l, ny = dx / l;
          // Smooth calligraphic brush taper: swells near root, whips to razor 0px point at curled tip
          const hw = baseW * Math.pow(1 - f, 1.55) * (0.55 + 0.45 * Math.sin(Math.min(1, f * 3.5) * Math.PI * 0.5));
          leftEdge.push([scrPts[k].x + nx * hw, scrPts[k].y + ny * hw]);
          rightEdge.push([scrPts[k].x - nx * hw, scrPts[k].y - ny * hw]);
        }

        fg.fillStyle = `rgba(7, 9, 14, ${(smokeA * 0.88).toFixed(4)})`;
        fg.beginPath();
        fg.moveTo(leftEdge[0][0], leftEdge[0][1]);
        for (let k = 1; k < leftEdge.length; k++) fg.lineTo(leftEdge[k][0], leftEdge[k][1]);
        for (let k = rightEdge.length - 1; k >= 0; k--) fg.lineTo(rightEdge[k][0], rightEdge[k][1]);
        fg.closePath();
        fg.fill();
      }

      // 4. Streaking Dry-Brush Ink Droplets & Splatter Whip Streaks on C.fg
      const inkSplats = 16;
      fg.lineCap = 'round';
      for (let i = 0; i < inkSplats; i++) {
        const s0 = seed * 109.3 + i * 23.7;
        const life = dur * lerp(0.45, 0.96, hash1(s0 + 1));
        if (dt > life) continue;
        const lu = dt / life;
        const a = Math.pow(1 - lu, 1.32);

        const th = hash1(s0 + 2) * TAU;
        const elev = lerp(-0.3, 0.95, hash1(s0 + 3));
        const spd = lerp(3.4, 9.6, hash1(s0 + 4)) * scale;
        const kNow = (1 - Math.exp(-3.6 * dt)) / 3.6;
        const tPrev = Math.max(0, dt - lerp(0.028, 0.044, hash1(s0 + 6)));
        const kPrev = (1 - Math.exp(-3.6 * tPrev)) / 3.6;

        const pHead = [
          center[0] + Math.cos(th) * spd * kNow,
          center[1] + elev * spd * kNow - 3.5 * dt * dt,
          center[2] + Math.sin(th) * spd * kNow,
        ];
        const pTail = [
          center[0] + Math.cos(th) * spd * kPrev,
          center[1] + elev * spd * kPrev - 3.5 * tPrev * tPrev,
          center[2] + Math.sin(th) * spd * kPrev,
        ];
        const seg = clipSeg(cam, ci, pTail, pHead);
        if (!seg) continue;

        const sc = clamp(seg[1].scale / 62, 0.45, 2.8);
        const dx = seg[1].x - seg[0].x;
        const dy = seg[1].y - seg[0].y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const w = clamp(lerp(1.8, 4.8, hash1(s0 + 5)) * scale * sc * (1 - lu * 0.55), 1.0, 11);

        // Tapered dry-brush ink teardrop droplet streak
        fg.fillStyle = `rgba(7, 9, 14, ${(a * 0.92).toFixed(4)})`;
        fg.beginPath();
        fg.moveTo(seg[0].x, seg[0].y);
        fg.lineTo(seg[1].x + nx * w * 0.52, seg[1].y + ny * w * 0.52);
        fg.lineTo(seg[1].x + (dx / len) * w * 1.15, seg[1].y + (dy / len) * w * 1.15);
        fg.lineTo(seg[1].x - nx * w * 0.52, seg[1].y - ny * w * 0.52);
        fg.closePath();
        fg.fill();

        // Trailing detached tiny ink splatter bead on alternating droplets
        if (i % 2 === 0) {
          const beadR = Math.max(0.9, w * 0.36);
          fg.beginPath();
          fg.arc(seg[0].x - (dx / len) * w * 1.4, seg[0].y - (dy / len) * w * 1.4, beadR, 0, TAU);
          fg.fill();
        }
      }
      fg.restore();
    }

    // 5. Crisp Directional Vermilion Ember Slivers on C.glowF
    if (glowF) {
      const embers = 26;
      glowF.save();
      glowF.globalCompositeOperation = 'lighter';
      glowF.lineCap = 'round';
      for (let i = 0; i < embers; i++) {
        const s0 = seed * 131.7 + i * 29.1;
        const life = dur * lerp(0.50, 1.0, hash1(s0 + 1));
        if (dt > life) continue;
        const lu = dt / life;
        const a = Math.pow(1 - lu, 1.15);

        const th = hash1(s0 + 2) * TAU;
        const phi = lerp(-0.35, 0.98, hash1(s0 + 3));
        const spd = lerp(4.0, 11.2, hash1(s0 + 4)) * scale;
        const drag = 3.0;
        const kNow = (1 - Math.exp(-drag * dt)) / drag;
        const tTail = Math.max(0, dt - lerp(0.030, 0.058, hash1(s0 + 5)));
        const kPrev = (1 - Math.exp(-drag * tTail)) / drag;
        const rise = lerp(0.8, 2.8, hash1(s0 + 6));

        const pHead = [
          center[0] + Math.cos(th) * spd * kNow,
          center[1] + phi * spd * kNow + dt * rise,
          center[2] + Math.sin(th) * spd * kNow,
        ];
        const pTail = [
          center[0] + Math.cos(th) * spd * kPrev,
          center[1] + phi * spd * kPrev + tTail * rise,
          center[2] + Math.sin(th) * spd * kPrev,
        ];
        const seg = clipSeg(cam, ci, pTail, pHead);
        if (!seg) continue;

        const sc = clamp(seg[1].scale / 64, 0.45, 2.8);
        const dx = seg[1].x - seg[0].x, dy = seg[1].y - seg[0].y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const w = clamp(lerp(1.2, 2.8, hash1(s0 + 7)) * scale * sc * (1 - lu * 0.5), 0.9, 6.5);

        // Razor-tapered directional vermilion ember sliver (crisp fiery needle streak!)
        glowF.fillStyle = rgba(accent, a * 0.86);
        glowF.beginPath();
        glowF.moveTo(seg[0].x, seg[0].y);
        glowF.lineTo(lerp(seg[0].x, seg[1].x, 0.72) + nx * w, lerp(seg[0].y, seg[1].y, 0.72) + ny * w);
        glowF.lineTo(seg[1].x + (dx / len) * w * 0.9, seg[1].y + (dy / len) * w * 0.9);
        glowF.lineTo(lerp(seg[0].x, seg[1].x, 0.72) - nx * w, lerp(seg[0].y, seg[1].y, 0.72) - ny * w);
        glowF.closePath();
        glowF.fill();

        // Blazing thin gold-white inner spark core
        glowF.strokeStyle = `rgba(255, 238, 198, ${(a * 0.88).toFixed(4)})`;
        glowF.lineWidth = Math.max(0.7, w * 0.55);
        glowF.beginPath();
        glowF.moveTo(lerp(seg[0].x, seg[1].x, 0.25), lerp(seg[0].y, seg[1].y, 0.25));
        glowF.lineTo(seg[1].x, seg[1].y);
        glowF.stroke();
      }
      glowF.restore();
    }
  }

  // ==========================================================================
  //  6. VFX3D.spatialPortal(C, cam, pos3, normal3, t, t0, tClose, opts)
  //     Stark Pitch-Black/Midnight-Indigo Void + Thin Razor-Sharp Cyan Runes!
  // ==========================================================================
  function spatialPortal(C, cam, pos3, normal3, t, t0, tClose, opts) {
    const o = opts || {};
    const openDur = o.openDur ?? 0.28;
    const closeDur = o.closeDur ?? 0.26;
    const tc = (tClose !== undefined && tClose !== null) ? tClose : 999;
    if (t < t0 || t > tc + closeDur) return;

    // Lifecycle scale: tears open violently at t0, holds, snaps shut sharply at tClose
    let scale = 1.0;
    let tearFlash = 0;
    if (t < t0 + openDur) {
      const u = (t - t0) / openDur;
      scale = outBack(u);
      tearFlash = Math.pow(1 - u, 2.2);
    } else if (t > tc) {
      const u = (t - tc) / closeDur;
      scale = Math.max(0, 1 - Math.pow(u, 1.7));
      tearFlash = Math.sin(u * Math.PI) * 0.85;
    }

    const alpha = clamp(o.alpha ?? 1.0, 0, 1);
    const center = toArr(pos3);
    const ci = getCamInfo(cam);
    if (camDepth(ci, center) < Z_NEAR) return;

    const { U, V } = planeBasis(normal3 || [0, 0, 1]);
    const R = (o.radius ?? 2.4) * Math.max(0.02, scale);
    const spin = (t - t0) * (o.spin ?? 1.1);
    const seed = o.seed ?? 1;
    const cyan = parseColor(o.color || '#28e0ff', [40, 224, 255]);
    const indigo = parseColor(o.innerColor || '#1b3fc8', [27, 63, 200]);
    const glowB = C.glowB;
    const glowF = C.glowF;
    const bg = C.bg;

    const ptOn = (r, ang) => add3(center, add3(mul3(U, Math.cos(ang) * r), mul3(V, Math.sin(ang) * r)));
    const cp = projW(cam, center);
    const sc = clamp(cp.scale / 62, 0.45, 2.8);

    // 1. Hollow-Center Rim-Only Outer Indigo-Cyan Halo on C.glowB (keeps interior void stark dark!)
    if (glowB && scale > 0.04) {
      const auraR = clamp(R * 1.42 * cp.scale, 16, 380);
      glowB.save();
      glowB.globalCompositeOperation = 'lighter';
      const ag = glowB.createRadialGradient(cp.x, cp.y, auraR * 0.05, cp.x, cp.y, auraR);
      ag.addColorStop(0.00, 'rgba(12, 28, 96, 0)');
      ag.addColorStop(0.52, 'rgba(18, 46, 152, 0)');
      ag.addColorStop(0.72, rgba(indigo, alpha * 0.24));
      ag.addColorStop(0.84, rgba(cyan, alpha * 0.17));
      ag.addColorStop(1.00, rgba(cyan, 0));
      glowB.fillStyle = ag;
      glowB.beginPath();
      glowB.arc(cp.x, cp.y, auraR, 0, TAU);
      glowB.fill();
      glowB.restore();
    }

    // 2. Stark Pitch-Black / Midnight-Indigo Dimensional Void Core on C.bg
    //    (Drawn on C.bg so Spirit Warriors emerging on C.fg pop with 100% razor contrast!)
    const voidSegs = 32;
    const voidPts = new Array(voidSegs);
    for (let i = 0; i < voidSegs; i++) {
      const th = (i / voidSegs) * TAU;
      const pulse = 1 + 0.02 * Math.sin(th * 6 + t * 7 + seed);
      voidPts[i] = ptOn(R * 0.90 * pulse, th);
    }
    const voidPoly = clipPoly(cam, ci, voidPts);
    if (voidPoly && bg) {
      bg.save();
      const vR = clamp(R * cp.scale, 12, 420);
      const vg = bg.createRadialGradient(cp.x, cp.y, vR * 0.05, cp.x, cp.y, vR);
      vg.addColorStop(0.00, `rgba(1, 2, 7, ${(alpha * 0.98).toFixed(4)})`);
      vg.addColorStop(0.68, `rgba(4, 9, 24, ${(alpha * 0.96).toFixed(4)})`);
      vg.addColorStop(0.92, `rgba(12, 28, 66, ${(alpha * 0.94).toFixed(4)})`);
      vg.addColorStop(1.00, `rgba(22, 62, 124, ${(alpha * 0.90).toFixed(4)})`);

      bg.fillStyle = vg;
      bg.beginPath();
      bg.moveTo(voidPoly[0].x, voidPoly[0].y);
      for (let i = 1; i < voidPoly.length; i++) bg.lineTo(voidPoly[i].x, voidPoly[i].y);
      bg.closePath();
      bg.fill();

      // Subtle deep abyssal geometric lines etched INSIDE the dark void (adds detail with ZERO bloom fog!)
      bg.strokeStyle = `rgba(20, 56, 124, ${(alpha * 0.45).toFixed(4)})`;
      bg.lineWidth = Math.max(0.8, 1.15 * sc);
      for (let k = 0; k < 8; k++) {
        const a0 = -spin * 1.1 + (k / 8) * TAU;
        const seg = clipSeg(cam, ci, ptOn(R * 0.22, a0), ptOn(R * 0.78, a0 + 0.45));
        if (!seg) continue;
        bg.beginPath();
        bg.moveTo(seg[0].x, seg[0].y);
        bg.lineTo(seg[1].x, seg[1].y);
        bg.stroke();
      }
      bg.restore();
    }

    // 3. Thin, Razor-Sharp, High-Detail Geometric Cyan Runes on C.glowB (~50% widths & alphas!)
    if (glowB && scale > 0.05) {
      glowB.save();
      glowB.globalCompositeOperation = 'lighter';
      glowB.lineJoin = 'miter';

      // Counter-rotating inscribed octagram squares (razor-fine precision magic seal)
      for (let sq = 0; sq < 2; sq++) {
        const angOff = (sq === 0 ? spin : -spin * 0.85) + (sq * Math.PI / 4);
        const sqPts = [];
        for (let k = 0; k < 4; k++) sqPts.push(ptOn(R * 0.85, angOff + (k / 4) * TAU));
        stroke3DPolyline(glowB, cam, ci, sqPts, Math.max(0.8, 1.2 * sc), rgba(cyan, alpha * 0.44), true);
        stroke3DPolyline(glowB, cam, ci, sqPts, Math.max(0.5, 0.55 * sc), `rgba(230,252,255,${(alpha * 0.46).toFixed(4)})`, true);
      }

      // Delicate inner octagon + cardinal notch ticks for ufotable geometric intricacy
      const octPts = [];
      for (let k = 0; k < 8; k++) octPts.push(ptOn(R * 0.62, -spin * 1.15 + (k / 8) * TAU));
      stroke3DPolyline(glowB, cam, ci, octPts, Math.max(0.7, 0.95 * sc), rgba(cyan, alpha * 0.34), true);

      for (let k = 0; k < 8; k++) {
        const aTick = spin * 0.9 + (k / 8) * TAU;
        const seg = clipSeg(cam, ci, ptOn(R * 0.78, aTick), ptOn(R * 0.98, aTick));
        if (!seg) continue;
        glowB.strokeStyle = rgba(cyan, alpha * 0.48);
        glowB.lineWidth = Math.max(0.75, 1.05 * sc);
        glowB.beginPath();
        glowB.moveTo(seg[0].x, seg[0].y);
        glowB.lineTo(seg[1].x, seg[1].y);
        glowB.stroke();
      }

      // Crisp main luminous portal rim (half previous width & alpha -> ZERO cyan cotton-ball!)
      const outerRim = new Array(36);
      for (let i = 0; i < 36; i++) outerRim[i] = ptOn(R * 0.92, (i / 36) * TAU);
      stroke3DPolyline(glowB, cam, ci, outerRim, Math.max(1.4, 2.8 * sc), rgba(cyan, alpha * 0.45), true);
      stroke3DPolyline(glowB, cam, ci, outerRim, Math.max(0.7, 1.0 * sc), `rgba(235,253,255,${(alpha * 0.58).toFixed(4)})`, true);

      // Outer segmented precision orbital rune ring
      const segs = 24;
      for (let i = 0; i < segs; i++) {
        if (i % 3 === 0) continue;
        const a0 = -spin * 0.65 + (i / segs) * TAU;
        const a1 = -spin * 0.65 + ((i + 0.72) / segs) * TAU;
        const seg = clipSeg(cam, ci, ptOn(R * 1.06, a0), ptOn(R * 1.06, a1));
        if (!seg) continue;
        glowB.strokeStyle = rgba(cyan, alpha * 0.38);
        glowB.lineWidth = Math.max(0.7, 1.15 * sc);
        glowB.beginPath();
        glowB.moveTo(seg[0].x, seg[0].y);
        glowB.lineTo(seg[1].x, seg[1].y);
        glowB.stroke();
      }
      glowB.restore();
    }

    // 4. Thin Perimeter Crackling Corona on C.glowF (kept tight on outer rim so Spirits stay 100% readable!)
    if (glowF && scale > 0.08) {
      const tick = Math.floor(t * 20);
      const arcs = 5;
      glowF.save();
      glowF.globalCompositeOperation = 'lighter';
      glowF.lineCap = 'round';
      for (let a = 0; a < arcs; a++) {
        const s0 = seed * 47.3 + a * 19.7 + tick * 7.1;
        const baseA = hash1(s0) * TAU;
        const spanA = lerp(0.28, 0.72, hash1(s0 + 1));
        const pts = [];
        for (let k = 0; k <= 5; k++) {
          const frac = k / 5;
          const ang = baseA + frac * spanA;
          const rJit = R * (0.93 + Math.sin(frac * Math.PI) * lerp(0.06, 0.22, hash1(s0 + k * 3.1)));
          pts.push(ptOn(rJit, ang));
        }
        stroke3DPolyline(glowF, cam, ci, pts, Math.max(0.9, 1.5 * sc), rgba(cyan, alpha * 0.44), false);
        stroke3DPolyline(glowF, cam, ci, pts, Math.max(0.5, 0.65 * sc), `rgba(235,253,255,${(alpha * 0.54).toFixed(4)})`, false);
      }

      // Crisp compact snap-open / snap-close ring flash (NOT a giant whiteout disc!)
      if (tearFlash > 0.04) {
        const fr = clamp((0.35 + tearFlash * 0.95) * (o.radius ?? 2.4) * cp.scale, 12, 180);
        const fgG = glowF.createRadialGradient(cp.x, cp.y, 1, cp.x, cp.y, fr);
        fgG.addColorStop(0.0, `rgba(235,253,255,${clamp(tearFlash * 0.52, 0, 1).toFixed(4)})`);
        fgG.addColorStop(0.35, rgba(cyan, clamp(tearFlash * 0.38, 0, 1)));
        fgG.addColorStop(1.0, rgba(cyan, 0));
        glowF.fillStyle = fgG;
        glowF.beginPath();
        glowF.arc(cp.x, cp.y, fr, 0, TAU);
        glowF.fill();
      }
      glowF.restore();
    }
  }

  // ==========================================================================
  //  6b. VFX3D.spatialSlit(C, cam, pos3, normal3, t, t0, opts)
  //      Ultra-Snappy 0.28–0.45s Solo Leveling / JJK Vertical-Diagonal
  //      Dimensional Tear Crack for Instant Mid-Combat Sub-Agent Deployment!
  // ==========================================================================
  function spatialSlit(C, cam, pos3, normal3, t, t0, opts) {
    const o = opts || {};
    const dur = Math.max(0.08, o.dur ?? 0.42);
    const dt = t - t0;
    if (dt < 0 || dt > dur) return;

    const openDur = clamp(o.openDur ?? 0.10, 0.02, dur * 0.45);
    const closeDur = clamp(o.closeDur ?? 0.14, 0.02, dur * 0.50);
    const height = Math.max(0.4, o.height ?? 2.8);
    const width = Math.max(0.12, o.width ?? 0.72);
    const tilt = o.tilt ?? 0.18;
    const alpha = clamp(o.alpha ?? 1.0, 0, 1);
    if (alpha <= 0.01) return;

    const center = toArr(pos3);
    const ci = getCamInfo(cam);
    if (camDepth(ci, center) < Z_NEAR) return;

    const seed = o.seed ?? 1;
    const cyan = parseColor(o.color || '#28e0ff', [40, 224, 255]);
    const indigo = parseColor(o.innerColor || '#1534b8', [21, 52, 184]);
    const coreRgb = parseColor(o.coreColor || '#eefcff', [238, 252, 255]);

    // 3-phase snappy lifecycle: 0->openDur (outExpo rip), peak hold, dur-closeDur->dur (inCubic snap shut!)
    const tCloseStart = Math.max(openDur, dur - closeDur);
    let hFrac = 1.0;
    let wFrac = 1.0;
    let openFlash = 0.0;
    let closeFlash = 0.0;
    let holdIntensity = 0.0;

    if (dt < openDur) {
      const u = dt / openDur;
      // Vertical tear zips across space instantaneously while horizontal void rips open via outExpo
      hFrac = lerp(0.52, 1.0, outExpo(Math.min(1, u * 2.2)));
      wFrac = outExpo(u);
      openFlash = Math.pow(1 - u, 1.85);
    } else if (dt < tCloseStart) {
      hFrac = 1.0;
      wFrac = 1.0 + 0.045 * Math.sin((dt - openDur) * 48 + seed);
      holdIntensity = 1.0;
    } else {
      const u = clamp((dt - tCloseStart) / Math.max(1e-4, dur - tCloseStart), 0, 1);
      // Snaps horizontally shut sharply (inCubic), leaving a brief needle flash at pinch!
      wFrac = Math.max(0, 1 - inCubic(u));
      hFrac = Math.max(0.15, 1 - Math.pow(u, 2.5) * 0.72);
      closeFlash = Math.sin(u * Math.PI) * Math.pow(u, 0.55);
    }

    // Build slit local axes in plane perpendicular to normal3, tilted by `tilt` radians
    const { U, V } = planeBasis(normal3 || [0, 0, 1]);
    const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
    const axisH = add3(mul3(U, cosT), mul3(V, -sinT)); // Horizontal mouth opening axis
    const axisV = add3(mul3(U, sinT), mul3(V,  cosT)); // Vertical/diagonal spine axis

    const halfH = height * 0.5 * hFrac;
    const halfW = width * 0.5 * wFrac;
    const ptSlit = (h, v) => add3(center, add3(mul3(axisH, h), mul3(axisV, v)));

    const cp = projW(cam, center);
    if (!Number.isFinite(cp.x) || !Number.isFinite(cp.y) || cp.z <= 0.5) return;
    const sc = clamp(cp.scale / 62, 0.45, 2.8);

    // Construct sleek diamond-vesica / jagged katana-cut slit mouth (10 segments along spine)
    const SEGS = 10;
    const leftLip = new Array(SEGS + 1);
    const rightLip = new Array(SEGS + 1);
    const spinePts = new Array(SEGS + 1);
    for (let k = 0; k <= SEGS; k++) {
      const s = (k / SEGS) * 2 - 1; // -1 (bottom tip) -> +1 (top tip)
      const env = Math.max(0, 1 - s * s);
      // Sharp diamond-vesica pinch toward razor top & bottom needle tips
      const vesica = Math.pow(env, 1.32);
      const isEnd = (k === 0 || k === SEGS);
      const jagL = isEnd ? 1.0 : (1.0 + sHash(seed * 31.3 + k * 7.1) * 0.18);
      const jagR = isEnd ? 1.0 : (1.0 + sHash(seed * 53.7 + k * 11.3) * 0.18);
      // Subtle katana-fracture spine wiggle
      const kink = isEnd ? 0.0 : sHash(seed * 19.1 + k * 5.7) * 0.038 * height * env;
      const vPos = s * halfH;
      spinePts[k] = ptSlit(kink, vPos);
      leftLip[k]  = ptSlit(kink - halfW * vesica * jagL, vPos);
      rightLip[k] = ptSlit(kink + halfW * vesica * jagR, vPos);
    }

    const bg = C.bg;
    const glowB = C.glowB;
    const glowF = C.glowF;

    // 1. Pitch-Black Obsidian Dimensional Void Tear + Crisp Ink Serrated Edge + Interior Cyan Rune Ticks on C.bg
    if (bg && wFrac > 0.025) {
      // Closed diamond-vesica polygon: bottom tip -> right lip -> top tip -> left lip down
      const voidPts3 = [];
      for (let k = 0; k <= SEGS; k++) voidPts3.push(rightLip[k]);
      for (let k = SEGS - 1; k >= 1; k--) voidPts3.push(leftLip[k]);
      const voidPoly = clipPoly(cam, ci, voidPts3);

      if (voidPoly) {
        bg.save();
        const topProj = projW(cam, spinePts[SEGS]);
        const botProj = projW(cam, spinePts[0]);
        const spanPx = clamp(Math.hypot(topProj.x - botProj.x, topProj.y - botProj.y) * 0.55, 16, 460);
        const vg = bg.createRadialGradient(cp.x, cp.y, spanPx * 0.04, cp.x, cp.y, spanPx);
        vg.addColorStop(0.00, `rgba(1, 3, 10, ${(alpha * 0.97).toFixed(4)})`);
        vg.addColorStop(0.66, `rgba(4, 10, 28, ${(alpha * 0.96).toFixed(4)})`);
        vg.addColorStop(0.90, `rgba(12, 32, 82, ${(alpha * 0.94).toFixed(4)})`);
        vg.addColorStop(1.00, `rgba(26, 78, 148, ${(alpha * 0.88).toFixed(4)})`);

        bg.fillStyle = vg;
        bg.beginPath();
        bg.moveTo(voidPoly[0].x, voidPoly[0].y);
        for (let i = 1; i < voidPoly.length; i++) bg.lineTo(voidPoly[i].x, voidPoly[i].y);
        bg.closePath();
        bg.fill();

        // Crisp dark obsidian serrated ink border framing the space cut
        bg.strokeStyle = `rgba(2, 4, 12, ${(alpha * 0.95).toFixed(4)})`;
        bg.lineWidth = Math.max(1.4, 2.5 * sc);
        bg.lineJoin = 'miter';
        bg.stroke();

        // Delicate geometric cyan rune ticks & dimensional chevrons etched INSIDE the pitch-black void
        bg.save();
        bg.clip();
        bg.strokeStyle = rgba(cyan, alpha * 0.42);
        bg.lineWidth = Math.max(0.75, 1.05 * sc);
        for (let r = 1; r <= 5; r++) {
          const frac = (r / 6) * 2 - 1; // -0.67 .. +0.67
          const vy = frac * halfH;
          const tickW = halfW * Math.pow(Math.max(0, 1 - frac * frac), 1.2) * 0.72;
          if (tickW < 0.03) continue;
          const sTick = clipSeg(cam, ci, ptSlit(-tickW, vy), ptSlit(tickW, vy));
          if (sTick) {
            bg.beginPath();
            bg.moveTo(sTick[0].x, sTick[0].y);
            bg.lineTo(sTick[1].x, sTick[1].y);
            bg.stroke();
          }
          // Tiny angled geometric fracture chevron
          const sDiag = clipSeg(cam, ci, ptSlit(-tickW * 0.45, vy - 0.14), ptSlit(tickW * 0.45, vy + 0.14));
          if (sDiag) {
            bg.strokeStyle = rgba(indigo, alpha * 0.65);
            bg.beginPath();
            bg.moveTo(sDiag[0].x, sDiag[0].y);
            bg.lineTo(sDiag[1].x, sDiag[1].y);
            bg.stroke();
            bg.strokeStyle = rgba(cyan, alpha * 0.42);
          }
        }
        bg.restore();

        // 2-3 crisp dark fractured space-glass splinters flaking right off the slit edge
        for (let fl = 0; fl < 3; fl++) {
          const s0 = seed * 41.7 + fl * 17.3;
          const sideSign = fl % 2 === 0 ? 1 : -1;
          const sv = lerp(-0.55, 0.55, hash1(s0 + 1));
          const drift = lerp(0.08, 0.24, hash1(s0 + 2)) * (0.5 + (dt / dur) * 1.1);
          const pBase = ptSlit(sideSign * (halfW * (1 - sv * sv) + drift), sv * halfH);
          const pTip1 = ptSlit(sideSign * (halfW * (1 - sv * sv) + drift + 0.12), sv * halfH + 0.16);
          const pTip2 = ptSlit(sideSign * (halfW * (1 - sv * sv) + drift + 0.04), sv * halfH - 0.12);
          const flPoly = clipPoly(cam, ci, [pBase, pTip1, pTip2]);
          if (flPoly) {
            bg.fillStyle = `rgba(4, 10, 26, ${(alpha * 0.85 * (1 - dt / dur)).toFixed(4)})`;
            bg.beginPath();
            bg.moveTo(flPoly[0].x, flPoly[0].y);
            for (let k = 1; k < flPoly.length; k++) bg.lineTo(flPoly[k].x, flPoly[k].y);
            bg.closePath();
            bg.fill();
          }
        }
        bg.restore();
      }
    }

    // 2. Tight Luminous Cyan-Indigo Slit Lip Glow on C.glowB (compact — NO giant bloom blob!)
    if (glowB) {
      glowB.save();
      glowB.globalCompositeOperation = 'lighter';
      glowB.lineCap = 'round';
      glowB.lineJoin = 'miter';

      const lipAlpha = alpha * clamp(0.45 + wFrac * 0.55, 0, 1);
      // Outer indigo-cyan lip rim hugging both torn diamond edges
      stroke3DPolyline(glowB, cam, ci, leftLip,  clamp(3.2 * sc, 1.4, 5.4), rgba(indigo, lipAlpha * 0.52), false);
      stroke3DPolyline(glowB, cam, ci, rightLip, clamp(3.2 * sc, 1.4, 5.4), rgba(indigo, lipAlpha * 0.52), false);
      stroke3DPolyline(glowB, cam, ci, leftLip,  clamp(1.6 * sc, 0.9, 2.8), rgba(cyan, lipAlpha * 0.62), false);
      stroke3DPolyline(glowB, cam, ci, rightLip, clamp(1.6 * sc, 0.9, 2.8), rgba(cyan, lipAlpha * 0.62), false);

      // Compact pinpoint glow halos strictly at top & bottom needle tips
      for (const tip3 of [spinePts[0], spinePts[SEGS]]) {
        if (camDepth(ci, tip3) <= Z_NEAR) continue;
        const tp = projW(cam, tip3);
        if (tp.z <= 0.5) continue;
        const tr = clamp(0.32 * tp.scale, 10, 62);
        const tg = glowB.createRadialGradient(tp.x, tp.y, 1, tp.x, tp.y, tr);
        tg.addColorStop(0.0, rgba(coreRgb, alpha * 0.42));
        tg.addColorStop(0.42, rgba(cyan, alpha * 0.24));
        tg.addColorStop(1.0, rgba(cyan, 0));
        glowB.fillStyle = tg;
        glowB.beginPath();
        glowB.arc(tp.x, tp.y, tr, 0, TAU);
        glowB.fill();
      }
      glowB.restore();
    }

    // 3. Razor-Sharp Electric-Cyan Lightning Lips, Horizontal Needle-Tip Sparks & Tear/Snap Flash on C.glowF
    if (glowF) {
      const tick = Math.floor(t * 24);
      glowF.save();
      glowF.globalCompositeOperation = 'lighter';
      glowF.lineCap = 'round';
      glowF.lineJoin = 'miter';

      // Quantized 24fps crackling lightning tracing both left & right lips
      const crackL = new Array(SEGS + 1);
      const crackR = new Array(SEGS + 1);
      for (let k = 0; k <= SEGS; k++) {
        const isEnd = (k === 0 || k === SEGS);
        const jitL = isEnd ? 0 : sHash(seed * 71.3 + k * 13.7 + tick * 6.1) * 0.065 * width;
        const jitR = isEnd ? 0 : sHash(seed * 97.1 + k * 17.9 + tick * 8.3) * 0.065 * width;
        crackL[k] = add3(leftLip[k],  mul3(axisH, jitL));
        crackR[k] = add3(rightLip[k], mul3(axisH, jitR));
      }
      const cA = alpha * clamp(0.35 + wFrac * 0.65, 0, 1);
      stroke3DPolyline(glowF, cam, ci, crackL, clamp(1.8 * sc, 0.9, 3.0), rgba(cyan, cA * 0.56), false);
      stroke3DPolyline(glowF, cam, ci, crackR, clamp(1.8 * sc, 0.9, 3.0), rgba(cyan, cA * 0.56), false);
      stroke3DPolyline(glowF, cam, ci, crackL, clamp(0.85 * sc, 0.55, 1.5), rgba(coreRgb, cA * 0.78), false);
      stroke3DPolyline(glowF, cam, ci, crackR, clamp(0.85 * sc, 0.55, 1.5), rgba(coreRgb, cA * 0.78), false);

      // Tiny horizontal cyan energy tear sparks peeling sharply off top/bottom needle tips & flanks!
      const sparkEnv = holdIntensity > 0 ? 1.0 : clamp(wFrac * 1.15, 0.25, 1.0);
      const tipSparks = 8;
      for (let i = 0; i < tipSparks; i++) {
        const s0 = seed * 113.7 + i * 21.3 + tick * 3.7;
        const isTip = i < 4;
        const vFrac = isTip
          ? (i < 2 ? lerp(0.72, 1.02, hash1(s0 + 1)) : lerp(-1.02, -0.72, hash1(s0 + 1)))
          : lerp(-0.55, 0.55, hash1(s0 + 1));
        const sideSign = (i % 2 === 0) ? 1 : -1;
        const baseOff = halfW * Math.pow(Math.max(0, 1 - Math.min(1, vFrac * vFrac)), 1.3);
        const sLen = lerp(0.16, 0.44, hash1(s0 + 2)) * (isTip ? 1.15 : 0.85) * sparkEnv;
        const pStart = ptSlit(sideSign * baseOff, vFrac * halfH);
        const pEnd = ptSlit(sideSign * (baseOff + sLen), vFrac * halfH + sHash(s0 + 3) * 0.14);
        const seg = clipSeg(cam, ci, pStart, pEnd);
        if (!seg) continue;

        glowF.strokeStyle = rgba(cyan, alpha * 0.64 * sparkEnv);
        glowF.lineWidth = clamp(1.6 * sc, 0.8, 2.8);
        glowF.beginPath();
        glowF.moveTo(seg[0].x, seg[0].y);
        glowF.lineTo(seg[1].x, seg[1].y);
        glowF.stroke();

        glowF.strokeStyle = rgba(coreRgb, alpha * 0.82 * sparkEnv);
        glowF.lineWidth = clamp(0.75 * sc, 0.5, 1.3);
        glowF.beginPath();
        glowF.moveTo(seg[0].x, seg[0].y);
        glowF.lineTo(seg[1].x, seg[1].y);
        glowF.stroke();
      }

      // Razor Vertical/Diagonal Katana-Tear Flash on Open (0..openDur) & Snap-Shut (closeDur)!
      const flashMag = Math.max(openFlash, closeFlash);
      if (flashMag > 0.03) {
        const ext = lerp(1.05, 1.32, flashMag);
        const cutSeg = clipSeg(cam, ci, ptSlit(0, -halfH * ext), ptSlit(0, halfH * ext));
        if (cutSeg) {
          glowF.strokeStyle = rgba(cyan, alpha * flashMag * 0.65);
          glowF.lineWidth = clamp((2.4 + flashMag * 3.8) * sc, 1.5, 8.5);
          glowF.beginPath();
          glowF.moveTo(cutSeg[0].x, cutSeg[0].y);
          glowF.lineTo(cutSeg[1].x, cutSeg[1].y);
          glowF.stroke();

          glowF.strokeStyle = rgba(coreRgb, alpha * flashMag * 0.95);
          glowF.lineWidth = clamp((1.0 + flashMag * 1.6) * sc, 0.8, 3.6);
          glowF.beginPath();
          glowF.moveTo(cutSeg[0].x, cutSeg[0].y);
          glowF.lineTo(cutSeg[1].x, cutSeg[1].y);
          glowF.stroke();
        }

        // Compact crisp horizontal cross-glint right at slit center on snap open / shut
        const hArm = clamp((0.36 + flashMag * 0.55) * cp.scale, 12, 95);
        const hW = Math.max(1.2, hArm * 0.055);
        glowF.fillStyle = rgba(coreRgb, alpha * flashMag * 0.84);
        glowF.beginPath();
        glowF.moveTo(cp.x - hArm, cp.y);
        glowF.lineTo(cp.x, cp.y - hW);
        glowF.lineTo(cp.x + hArm, cp.y);
        glowF.lineTo(cp.x, cp.y + hW);
        glowF.closePath();
        glowF.fill();
      }

      glowF.restore();
    }
  }

  // ==========================================================================
  //  7. VFX3D.commandTether(C, cam, from3, to3, t, t0, dur, opts)
  //     Thin, Razor-Sharp Jagged Electric Cyan Arcs (Codex stays 100% crisp!)
  // ==========================================================================
  function commandTether(C, cam, from3, to3, t, t0, dur, opts) {
    const d = dur ?? 0.55;
    const dt = t - t0;
    if (dt < 0 || dt > d) return;

    const o = opts || {};
    const fadeIn = smooth(0, 0.06, dt);
    const fadeOut = smooth(d, Math.max(0.06, d - 0.16), dt);
    const alpha = fadeIn * fadeOut * (o.alpha ?? 1.0);
    if (alpha <= 0.01) return;

    const A = toArr(from3);
    const B = toArr(to3);
    const diff = sub3(B, A);
    const dist = len3(diff);
    if (dist < 0.05) return;

    const ci = getCamInfo(cam);
    const dir = mul3(diff, 1 / dist);
    const { U, V } = planeBasis(dir);
    const segs = o.segments ?? 16;
    const jitter = (o.jitter ?? 0.32) * clamp(dist * 0.11, 0.42, 1.85);
    const widthMul = clamp(o.width ?? 1.0, 0.6, 1.35);
    const seed = o.seed ?? 1;
    const cyan = parseColor(o.color || '#28e0ff', [40, 224, 255]);
    const coreRgb = parseColor(o.coreColor || '#e4fbff', [228, 251, 255]);

    const tick = Math.floor(t * 24);
    const archY = clamp(dist * 0.08, 0.22, 1.5);

    // Build crisp sharp-kinked primary & secondary 3D lightning arcs
    const bolt1 = new Array(segs + 1);
    const bolt2 = new Array(segs + 1);
    for (let i = 0; i <= segs; i++) {
      const frac = i / segs;
      const env = Math.sin(frac * Math.PI);
      const baseP = lerp3(A, B, frac);
      baseP[1] += env * archY;

      const s1 = seed * 37.3 + i * 11.7 + tick * 5.9;
      const jU1 = sHash(s1) * jitter * env;
      const jV1 = sHash(s1 + 3.7) * jitter * env;
      bolt1[i] = add3(baseP, add3(mul3(U, jU1), mul3(V, jV1)));

      const s2 = seed * 83.1 + i * 19.3 + tick * 9.3;
      const jU2 = sHash(s2) * jitter * 1.35 * env;
      const jV2 = sHash(s2 + 5.1) * jitter * 1.35 * env;
      bolt2[i] = add3(baseP, add3(mul3(U, jU2), mul3(V, jV2)));
    }

    const midDepth = Math.max(1.5, camDepth(ci, lerp3(A, B, 0.5)));
    const sc = clamp((ci.focal / midDepth) / 65, 0.5, 2.0);

    // Hairline dark ink backing on C.fg for crisp silhouette bite
    if (C.fg) {
      C.fg.save();
      C.fg.lineCap = 'round';
      C.fg.lineJoin = 'miter';
      stroke3DPolyline(C.fg, cam, ci, bolt1, clamp(2.0 * widthMul * sc, 1.1, 3.2), `rgba(5, 10, 22, ${(alpha * 0.44).toFixed(4)})`, false);
      C.fg.restore();
    }

    if (C.glowF) {
      const g = C.glowF;
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.lineCap = 'round';
      g.lineJoin = 'miter';

      // Subtle tight cyan halo (NO thick foggy cloud over Codex!)
      stroke3DPolyline(g, cam, ci, bolt1, clamp(4.2 * widthMul * sc, 2.2, 6.2), rgba(cyan, alpha * 0.40), false);
      // Fine crackling secondary filament
      stroke3DPolyline(g, cam, ci, bolt2, clamp(1.4 * widthMul * sc, 0.9, 2.2), rgba(cyan, alpha * 0.46), false);
      // Razor-sharp 2–3.5px white-cyan core
      stroke3DPolyline(g, cam, ci, bolt1, clamp(2.1 * widthMul * sc, 1.4, 3.5), rgba(coreRgb, alpha * 0.86), false);

      // Compact razor travelling pulse spark racing from Codex -> Spirit Warrior
      const pFrac = clamp((dt * (o.pulseSpeed ?? 2.4)) % 1.0, 0, 1);
      const idxF = pFrac * segs;
      const idx0 = Math.min(segs - 1, Math.floor(idxF));
      const pOrb = lerp3(bolt1[idx0], bolt1[idx0 + 1], idxF - idx0);
      if (camDepth(ci, pOrb) > Z_NEAR) {
        const op = projW(cam, pOrb);
        const or = clamp(0.16 * widthMul * op.scale, 4, 28);
        const og = g.createRadialGradient(op.x, op.y, 0.5, op.x, op.y, or);
        og.addColorStop(0.0, rgba(coreRgb, alpha * 0.78));
        og.addColorStop(0.38, rgba(cyan, alpha * 0.48));
        og.addColorStop(1.0, rgba(cyan, 0));
        g.fillStyle = og;
        g.beginPath();
        g.arc(op.x, op.y, or, 0, TAU);
        g.fill();
      }

      // Tight pinpoint fingertip & target lock-on sparks (4 stacked stay crisp & never wash out Codex!)
      const ends = [A, B];
      for (let ei = 0; ei < 2; ei++) {
        if (camDepth(ci, ends[ei]) <= Z_NEAR) continue;
        const ep = projW(cam, ends[ei]);
        const er = clamp((ei === 0 ? 0.11 : 0.20) * widthMul * ep.scale, 3.5, ei === 0 ? 22 : 36);
        const endA = ei === 0 ? alpha * 0.28 : alpha * 0.45;
        const eg = g.createRadialGradient(ep.x, ep.y, 0.5, ep.x, ep.y, er);
        eg.addColorStop(0.0, rgba(coreRgb, endA * 1.15));
        eg.addColorStop(0.42, rgba(cyan, endA * 0.65));
        eg.addColorStop(1.0, rgba(cyan, 0));
        g.fillStyle = eg;
        g.beginPath();
        g.arc(ep.x, ep.y, er, 0, TAU);
        g.fill();
      }

      g.restore();
    }
  }

  // ==========================================================================
  //  8. VFX3D.skyBeam(C, cam, base3, top3, t, t0, dur, opts)
  //     Focused Cobalt-Cyan Energy Pillar + Dual Spiraling Dark-Ink Helices!
  //     Body layered on C.glowB so diving Claude & 8 clones stay 100% razor-clear!
  // ==========================================================================
  function skyBeam(C, cam, base3, top3, t, t0, dur, opts) {
    const d = dur ?? 2.6;
    const dt = t - t0;
    if (dt < 0 || dt > d) return;

    const o = opts || {};
    const chargeDur = o.chargeDur ?? 0.35;
    const fadeOutDur = o.fadeOut ?? 0.32;
    const grow = dt < chargeDur ? outExpo(dt / chargeDur) : 1.0;
    const fadeOut = dt > d - fadeOutDur ? clamp((d - dt) / fadeOutDur, 0, 1) : 1.0;
    const pulse = 1.0 + 0.06 * Math.sin(dt * 38) + 0.03 * Math.cos(dt * 63);
    const alpha = clamp(fadeOut * (o.alpha ?? 1.0), 0, 1);
    if (alpha <= 0.01) return;

    const B = toArr(base3);
    const T = toArr(top3);
    const axis = sub3(T, B);
    const H = len3(axis);
    if (H < 0.1) return;
    const dir = mul3(axis, 1 / H);
    const ci = getCamInfo(cam);
    const R = (o.radius ?? 2.2) * Math.max(0.08, grow) * pulse;
    const cyan = parseColor(o.color || '#28e0ff', [40, 224, 255]);
    const cobalt = parseColor(o.outerColor || '#1858f0', [24, 88, 240]);
    const coreRgb = parseColor(o.coreColor || '#d8f8ff', [216, 248, 255]);
    const seed = o.seed ?? 1;

    // Camera-facing perpendicular ribbon axis so cylinder looks full from any angle
    const midPt = lerp3(B, T, 0.35);
    const toCam = norm3(sub3(ci.pos, midPt));
    let side = cross3(dir, toCam);
    const lookingDownBeam = len3(side) < 0.22;
    side = lookingDownBeam ? ci.right : norm3(side);
    const { U, V } = planeBasis(dir);

    const glowB = C.glowB;
    const glowF = C.glowF;
    const fg = C.fg;

    // 1. Focused Cobalt-Cyan Energy Column (drawn on C.glowB so foreground fighters stay razor-crisp!)
    // Smoothly feathers & tapers over its top 20% so it NEVER exhibits a hard flat horizontal box edge!
    const segs = 18;
    function drawBeamRibbon(ctx, radScale, col, a) {
      if (!ctx) return;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < segs; i++) {
        const f0 = i / segs;
        const f1 = (i + 1) / segs;
        const fMid = (f0 + f1) * 0.5;
        const tipFade = fMid > 0.80 ? Math.pow(clamp((1.0 - fMid) / 0.20, 0, 1), 1.45) : 1.0;
        const segA = a * tipFade;
        if (segA <= 0.004) continue;

        const p0 = lerp3(B, T, f0);
        const p1 = lerp3(B, T, f1);
        const fl0 = (1 + Math.exp(-f0 * 9) * 0.32) * (f0 > 0.82 ? lerp(1.0, 0.55, (f0 - 0.82) / 0.18) : 1.0);
        const fl1 = (1 + Math.exp(-f1 * 9) * 0.32) * (f1 > 0.82 ? lerp(1.0, 0.55, (f1 - 0.82) / 0.18) : 1.0);
        const r0 = R * radScale * fl0;
        const r1 = R * radScale * fl1;
        const poly = clipPoly(cam, ci, [
          add3(p0, mul3(side, -r0)),
          add3(p0, mul3(side,  r0)),
          add3(p1, mul3(side,  r1)),
          add3(p1, mul3(side, -r1)),
        ]);
        if (!poly) continue;
        ctx.fillStyle = rgba(col, segA);
        ctx.beginPath();
        ctx.moveTo(poly[0].x, poly[0].y);
        for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k].x, poly[k].y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Rich deep cobalt outer aura + focused electric cyan pillar + tight ice-white core on C.glowB
    drawBeamRibbon(glowB, 1.48, cobalt, alpha * 0.28);
    drawBeamRibbon(glowB, 0.88, cyan,   alpha * 0.42);
    drawBeamRibbon(glowB, 0.36, coreRgb, alpha * 0.56);
    // Razor-thin focused center filament on C.glowF (non-washing-out!)
    if (!lookingDownBeam) {
      drawBeamRibbon(glowF, 0.20, coreRgb, alpha * 0.30);
    }

    // 90° Top-Down Bird's-Eye POV Vortex Eye (S13 f1464/f1506) — drawn on C.glowB BEHIND diving clones!
    if (lookingDownBeam && glowB && camDepth(ci, B) > Z_NEAR) {
      const bp = projW(cam, B);
      const discR = clamp(R * 1.45 * bp.scale, 24, 260);
      glowB.save();
      glowB.globalCompositeOperation = 'lighter';
      const dg = glowB.createRadialGradient(bp.x, bp.y, discR * 0.06, bp.x, bp.y, discR);
      dg.addColorStop(0.00, rgba(coreRgb, alpha * 0.52));
      dg.addColorStop(0.28, rgba(cyan, alpha * 0.44));
      dg.addColorStop(0.68, rgba(cobalt, alpha * 0.24));
      dg.addColorStop(1.00, rgba(cobalt, 0));
      glowB.fillStyle = dg;
      glowB.beginPath();
      glowB.arc(bp.x, bp.y, discR, 0, TAU);
      glowB.fill();
      glowB.restore();
    }

    // 2. Dual Counter-Spiraling 3D Dark-Ink Helices (C.fg) + Crisp Thin Cyan Lightning Veins (C.glowF)
    const hSteps = 32;
    const tick = Math.floor(t * 20);
    for (let hi = 0; hi < 2; hi++) {
      const pts = new Array(hSteps + 1);
      const dirSign = hi === 0 ? 1 : -1;
      for (let i = 0; i <= hSteps; i++) {
        const f = i / hSteps;
        const ang = dirSign * (f * TAU * 3.2 - dt * 11.5) + hi * Math.PI + seed;
        const jit = 1 + 0.14 * sHash(seed * 29 + i * 7.3 + tick * 4.1 + hi * 17);
        const hR = R * (1.06 + 0.30 * Math.exp(-f * 5)) * jit;
        const baseP = lerp3(B, T, f);
        pts[i] = add3(baseP, add3(mul3(U, Math.cos(ang) * hR), mul3(V, Math.sin(ang) * hR)));
      }

      const dMid = Math.max(2, camDepth(ci, midPt));
      const sc = clamp((ci.focal / dMid) / 62, 0.45, 2.4);

      // Both counter-spiraling dark-ink calligraphy helices on C.fg for unmistakable anime graphic edge!
      if (fg) {
        fg.save();
        fg.lineCap = 'round';
        fg.lineJoin = 'round';
        const inkW = hi === 0 ? Math.max(1.8, 5.2 * sc) : Math.max(1.3, 3.4 * sc);
        stroke3DPolyline(fg, cam, ci, pts, inkW, `rgba(6, 10, 22, ${(alpha * (hi === 0 ? 0.86 : 0.72)).toFixed(4)})`, false);
        fg.restore();
      }
      if (glowF) {
        glowF.save();
        glowF.globalCompositeOperation = 'lighter';
        glowF.lineCap = 'round';
        stroke3DPolyline(glowF, cam, ci, pts, Math.max(1.2, 2.8 * sc), rgba(cyan, alpha * 0.46), false);
        stroke3DPolyline(glowF, cam, ci, pts, Math.max(0.7, 1.1 * sc), rgba(coreRgb, alpha * 0.56), false);
        glowF.restore();
      }
    }

    // 3. Focused Ground Shock Rings & Compact Cobalt Base Corona (on C.glowB so fighters remain crisp!)
    for (let ri = 0; ri < 2; ri++) {
      const cycle = ((dt * 2.1 + ri * 0.5) % 1.0);
      const ringT0 = t - cycle * 0.48;
      shockRing(C, cam, add3(B, mul3(dir, 0.08 + cycle * 1.4)), dir, t, ringT0, {
        dur: 0.48,
        r0: R * 0.85,
        r1: R * 2.9,
        color: o.color || '#28e0ff',
        layer: 'glowB',
        ink: ri === 0,
        doubleRing: false,
        alpha: alpha * 0.54,
        seed: seed + ri * 13,
      });
    }

    if (glowB && camDepth(ci, B) > Z_NEAR) {
      const bp = projW(cam, B);
      const br = clamp(R * 1.65 * bp.scale, 18, 250);
      glowB.save();
      glowB.globalCompositeOperation = 'lighter';
      const bgG = glowB.createRadialGradient(bp.x, bp.y, 2, bp.x, bp.y, br);
      bgG.addColorStop(0.0, rgba(coreRgb, alpha * 0.52));
      bgG.addColorStop(0.32, rgba(cyan, alpha * 0.42));
      bgG.addColorStop(0.70, rgba(cobalt, alpha * 0.18));
      bgG.addColorStop(1.0, rgba(cobalt, 0));
      glowB.fillStyle = bgG;
      glowB.beginPath();
      glowB.ellipse(bp.x, bp.y, br, Math.max(10, br * 0.45), 0, 0, TAU);
      glowB.fill();
      glowB.restore();
    }
  }

  // ==========================================================================
  //  8b. VFX3D.railBeam(C, cam, from3, to3, t, t0, dur, opts)
  //      #4 Lancer's Supersonic Mach-10 Piercing Cyan Rail-Lance Shot!
  //      Perspective 3D Needle Beam + Dark-Ink Outer Framing Lines + Tight
  //      Jagged Cyan Helix + 4 Expanding Tilted 3D Sonic Shock-Rings!
  // ==========================================================================
  function railBeam(C, cam, from3, to3, t, t0, dur, opts) {
    const d = Math.max(0.06, dur ?? 0.45);
    const dt = t - t0;
    if (dt < 0 || dt > d) return;

    const o = opts || {};
    const widthMul = clamp(o.width ?? 1.0, 0.35, 3.0);
    const alpha = clamp(o.alpha ?? 1.0, 0, 1);
    if (alpha <= 0.01) return;

    const A = toArr(from3);
    const BFull = toArr(to3);
    const axis = sub3(BFull, A);
    const dist = len3(axis);
    if (dist < 0.05) return;

    const dir = mul3(axis, 1 / dist);
    const { U, V } = planeBasis(dir);
    const ci = getCamInfo(cam);

    const cyan = parseColor(o.color || '#28e0ff', [40, 224, 255]);
    const cobalt = parseColor(o.outerColor || '#1462ff', [20, 98, 255]);
    const coreRgb = parseColor(o.coreColor || '#f2ffff', [242, 255, 255]);
    const seed = o.seed ?? 1;

    const u = dt / d;
    // Dynamic Mach-10 piercing extension over the first 0.07s (~2 frames!)
    const extU = dt < 0.07 ? clamp(0.18 + 0.82 * outExpo(dt / 0.07), 0.18, 1.0) : 1.0;
    const B = lerp3(A, BFull, extU);
    const curLen = dist * extU;

    // Instant punch-in (0..0.05s) -> rapid shrink down to sizzling cyan filament!
    const punchTime = Math.min(0.05, d * 0.25);
    let thicknessEnv;
    if (dt < punchTime) {
      thicknessEnv = lerp(0.82, 1.18, outExpo(dt / Math.max(1e-4, punchTime)));
    } else {
      const shrinkU = clamp((dt - punchTime) / Math.max(1e-4, d - punchTime), 0, 1);
      thicknessEnv = lerp(1.18, 0.06, Math.pow(shrinkU, 0.82));
    }

    // Bright piercing intensity holding past mid-life, then sizzling out cleanly
    const beamA = alpha * Math.pow(clamp(1 - Math.max(0, (u - 0.38) / 0.62), 0, 1), 1.18);
    if (beamA <= 0.01) return;

    const R = 0.20 * widthMul * thicknessEnv;
    const glowB = C.glowB;
    const fg = C.fg;
    const glowF = C.glowF;

    // Precompute perspective-segmented beam strip vertices (camera-facing ribbon per segment!)
    const SEGS = 10;
    const centers = new Array(SEGS + 1);
    const sides = new Array(SEGS + 1);
    const radProfile = new Array(SEGS + 1);
    for (let i = 0; i <= SEGS; i++) {
      const f = i / SEGS;
      const p = lerp3(A, B, f);
      centers[i] = p;
      const toCam = norm3(sub3(ci.pos, p));
      const sRaw = cross3(dir, toCam);
      sides[i] = len3(sRaw) < 0.12 ? ci.right : norm3(sRaw);
      // Slight muzzle pinch + lethal spearhead needle taper at the advancing supersonic nose!
      const muzzleTaper = 0.78 + 0.22 * smooth(0.0, 0.08, f);
      const noseTaper = extU < 0.995 ? (1.0 - Math.pow(smooth(0.76, 1.0, f), 1.6) * 0.85) : (1.0 - Math.pow(smooth(0.88, 1.0, f), 1.8) * 0.38);
      radProfile[i] = R * muzzleTaper * noseTaper;
    }

    function drawStrip(ctx, radMul, col, a, additive) {
      if (!ctx || a <= 0.008) return;
      ctx.save();
      if (additive) ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = rgba(col, a);
      for (let i = 0; i < SEGS; i++) {
        const r0 = radProfile[i] * radMul;
        const r1 = radProfile[i + 1] * radMul;
        const poly = clipPoly(cam, ci, [
          add3(centers[i],     mul3(sides[i],     -r0)),
          add3(centers[i],     mul3(sides[i],      r0)),
          add3(centers[i + 1], mul3(sides[i + 1],  r1)),
          add3(centers[i + 1], mul3(sides[i + 1], -r1)),
        ]);
        if (!poly) continue;
        ctx.beginPath();
        ctx.moveTo(poly[0].x, poly[0].y);
        for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k].x, poly[k].y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 1. Focused Cobalt-Cyan Outer Energy Sheath on C.glowB (clean optical glow behind ink rails!)
    drawStrip(glowB, 2.25, cobalt, beamA * 0.30, true);
    drawStrip(glowB, 1.32, cyan,   beamA * 0.44, true);

    // 2. Sharp Combat Gods Dark-Ink Outer Framing Lines hugging the beam shaft on C.fg
    if (fg) {
      fg.save();
      fg.lineCap = 'round';
      fg.lineJoin = 'round';
      const topRail = new Array(SEGS + 1);
      const botRail = new Array(SEGS + 1);
      for (let i = 0; i <= SEGS; i++) {
        const off = Math.max(0.025 * widthMul, radProfile[i] * 1.18);
        topRail[i] = add3(centers[i], mul3(sides[i],  off));
        botRail[i] = add3(centers[i], mul3(sides[i], -off));
      }
      const midD = Math.max(1.5, camDepth(ci, lerp3(A, B, 0.5)));
      const scMid = clamp((ci.focal / midD) / 62, 0.45, 2.4);
      const inkW = clamp((1.2 + thicknessEnv * 2.1) * widthMul * scMid, 1.0, 5.2);
      const inkCol = `rgba(5, 9, 18, ${(beamA * 0.92).toFixed(4)})`;
      stroke3DPolyline(fg, cam, ci, topRail, inkW, inkCol, false);
      stroke3DPolyline(fg, cam, ci, botRail, inkW, inkCol, false);

      // Brief supersonic ink shear barbs whipping off the beam sheath on early frames (u < 0.45)
      if (u < 0.45) {
        const barbA = (1 - u / 0.45) * beamA * 0.78;
        const tickB = Math.floor(t * 24);
        fg.strokeStyle = `rgba(6, 10, 20, ${barbA.toFixed(4)})`;
        fg.lineWidth = clamp(1.4 * widthMul * scMid, 0.9, 3.0);
        for (let bi = 0; bi < 6; bi++) {
          const s0 = seed * 61.3 + bi * 13.7 + tickB * 5.1;
          const bf = lerp(0.10, 0.85, hash1(s0 + 1));
          const sideSign = bi % 2 === 0 ? 1 : -1;
          const p0 = add3(lerp3(A, B, bf), mul3(sides[Math.min(SEGS, Math.floor(bf * SEGS))], sideSign * R * 1.15));
          const p1 = add3(
            add3(p0, mul3(dir, -lerp(0.35, 0.95, hash1(s0 + 2)))),
            mul3(sides[Math.min(SEGS, Math.floor(bf * SEGS))], sideSign * lerp(0.14, 0.36, hash1(s0 + 3)))
          );
          const seg = clipSeg(cam, ci, p0, p1);
          if (!seg) continue;
          fg.beginPath();
          fg.moveTo(seg[0].x, seg[0].y);
          fg.lineTo(seg[1].x, seg[1].y);
          fg.stroke();
        }
      }
      fg.restore();
    }

    // 3. Blazing Icy-White Inner Core + Tightly Coiled Jagged Cyan Lightning Helix on C.glowF
    if (glowF) {
      // Razor-bright icy-white piercing inner core strip
      drawStrip(glowF, 0.56, coreRgb, beamA * 0.90, true);

      glowF.save();
      glowF.globalCompositeOperation = 'lighter';
      glowF.lineCap = 'round';
      glowF.lineJoin = 'miter';

      const midD = Math.max(1.5, camDepth(ci, lerp3(A, B, 0.5)));
      const scMid = clamp((ci.focal / midD) / 62, 0.45, 2.4);

      // Sizzling razor centerline filament (persists crisply all the way into final fade-out!)
      const coreSeg = clipSeg(cam, ci, A, B);
      if (coreSeg) {
        glowF.strokeStyle = rgba(cyan, beamA * 0.62);
        glowF.lineWidth = clamp((1.6 + thicknessEnv * 2.8) * widthMul * scMid, 1.1, 6.2);
        glowF.beginPath();
        glowF.moveTo(coreSeg[0].x, coreSeg[0].y);
        glowF.lineTo(coreSeg[1].x, coreSeg[1].y);
        glowF.stroke();

        glowF.strokeStyle = rgba(coreRgb, beamA * 0.96);
        glowF.lineWidth = clamp((0.8 + thicknessEnv * 1.35) * widthMul * scMid, 0.7, 3.0);
        glowF.beginPath();
        glowF.moveTo(coreSeg[0].x, coreSeg[0].y);
        glowF.lineTo(coreSeg[1].x, coreSeg[1].y);
        glowF.stroke();
      }

      // Thin jagged cyan lightning helix coiling tightly around the supersonic shaft!
      const hSteps = 26;
      const tick = Math.floor(t * 24);
      const helixPts = new Array(hSteps + 1);
      const turns = clamp(curLen * 0.28, 2.2, 5.5);
      for (let i = 0; i <= hSteps; i++) {
        const f = i / hSteps;
        const env = Math.sin(f * Math.PI); // Locks tightly onto muzzle & tip
        const ang = f * TAU * turns - dt * 26.0 + seed * 3.1;
        const jit = 1.0 + 0.34 * sHash(seed * 37.9 + i * 11.3 + tick * 7.1);
        const hR = (0.14 + R * 1.95) * widthMul * (0.35 + 0.65 * env) * jit;
        const baseP = lerp3(A, B, f);
        helixPts[i] = add3(baseP, add3(mul3(U, Math.cos(ang) * hR), mul3(V, Math.sin(ang) * hR)));
      }
      stroke3DPolyline(glowF, cam, ci, helixPts, clamp(2.1 * widthMul * scMid, 1.0, 4.0), rgba(cyan, beamA * 0.68), false);
      stroke3DPolyline(glowF, cam, ci, helixPts, clamp(0.95 * widthMul * scMid, 0.6, 1.8), rgba(coreRgb, beamA * 0.86), false);

      // Sharp Muzzle Ignition Cross-Flare at from3 (dt < 0.14)
      if (dt < 0.14 && camDepth(ci, A) > Z_NEAR) {
        const ap = projW(cam, A);
        if (ap.z > 0.5) {
          const fu = 1 - dt / 0.14;
          const mRad = clamp((0.55 + (1 - fu) * 0.75) * widthMul * ap.scale, 14, 130);
          const mg = glowF.createRadialGradient(ap.x, ap.y, 1, ap.x, ap.y, mRad);
          mg.addColorStop(0.0, rgba(coreRgb, alpha * fu * 0.86));
          mg.addColorStop(0.35, rgba(cyan, alpha * fu * 0.52));
          mg.addColorStop(1.0, rgba(cyan, 0));
          glowF.fillStyle = mg;
          glowF.beginPath();
          glowF.arc(ap.x, ap.y, mRad, 0, TAU);
          glowF.fill();

          const arm = mRad * 1.5;
          const cw = Math.max(1.4, mRad * 0.055);
          glowF.fillStyle = rgba(coreRgb, alpha * fu * 0.90);
          glowF.beginPath();
          glowF.moveTo(ap.x - arm, ap.y); glowF.lineTo(ap.x, ap.y - cw);
          glowF.lineTo(ap.x + arm, ap.y); glowF.lineTo(ap.x, ap.y + cw);
          glowF.closePath();
          glowF.fill();
          glowF.beginPath();
          glowF.moveTo(ap.x, ap.y - arm * 0.75); glowF.lineTo(ap.x + cw, ap.y);
          glowF.lineTo(ap.x, ap.y + arm * 0.75); glowF.lineTo(ap.x - cw, ap.y);
          glowF.closePath();
          glowF.fill();
        }
      }

      // Piercing supersonic spearhead glint at advancing tip B
      if (camDepth(ci, B) > Z_NEAR && u < 0.55) {
        const bp = projW(cam, B);
        if (bp.z > 0.5) {
          const tf = (1 - u / 0.55) * alpha;
          const tr = clamp(0.42 * widthMul * bp.scale, 10, 90);
          const tg = glowF.createRadialGradient(bp.x, bp.y, 1, bp.x, bp.y, tr);
          tg.addColorStop(0.0, rgba(coreRgb, tf * 0.85));
          tg.addColorStop(0.40, rgba(cyan, tf * 0.45));
          tg.addColorStop(1.0, rgba(cyan, 0));
          glowF.fillStyle = tg;
          glowF.beginPath();
          glowF.arc(bp.x, bp.y, tr, 0, TAU);
          glowF.fill();
        }
      }

      glowF.restore();
    }

    // 4. Four Expanding Tilted 3D Sonic Shock-Rings spaced along the beam axis (Muzzle + Mach Cones!)
    const ringFracs = [0.04, 0.28, 0.56, 0.84];
    for (let ri = 0; ri < ringFracs.length; ri++) {
      const rf = ringFracs[ri];
      const ringT0 = t0 + rf * 0.055; // Fires sequentially as Mach-10 bolt pierces past!
      if (t < ringT0) continue;
      const isMuzzle = ri === 0;
      const rPos = lerp3(A, BFull, rf);
      shockRing(C, cam, rPos, dir, t, ringT0, {
        dur: Math.max(0.18, d * (isMuzzle ? 0.72 : 0.58)),
        r0: (isMuzzle ? 0.16 : 0.12) * widthMul,
        r1: (isMuzzle ? 1.55 : lerp(1.32, 0.96, rf)) * widthMul,
        width: isMuzzle ? 7.5 : 5.2,
        thickness: isMuzzle ? 0.18 * widthMul : 0.11 * widthMul,
        color: o.color || '#28e0ff',
        coreColor: o.coreColor || '#f2ffff',
        ink: isMuzzle || ri === 2,
        doubleRing: false,
        alpha: alpha * (isMuzzle ? 0.82 : 0.64),
        seed: seed + ri * 17,
      });
    }
  }

  // ==========================================================================
  //  9. VFX3D.recallRibbon(C, cam, from3, to3, t, t0, dur, opts)
  //     Graceful 3D Helical Black-Ink & Luminous Cyan Recall Ribbon!
  // ==========================================================================
  function recallRibbon(C, cam, from3, to3, t, t0, dur, opts) {
    const d = dur ?? 0.85;
    const dt = t - t0;
    if (dt < 0 || dt > d) return;

    const o = opts || {};
    const u = dt / d;
    const A = toArr(from3);
    const B = toArr(to3);
    const diff = sub3(B, A);
    const dist = len3(diff);
    if (dist < 0.05) return;

    const dir = mul3(diff, 1 / dist);
    const { U, V } = planeBasis(dir);
    const ci = getCamInfo(cam);
    const turns = o.turns ?? 2.3;
    const amp = o.amp ?? 1.15;
    const widthMul = o.width ?? 1.0;
    const seed = o.seed ?? 1;
    const cyan = parseColor(o.color || '#28e0ff', [40, 224, 255]);
    const alpha = clamp(o.alpha ?? 1.0, 0, 1);

    // Ribbon gliding window along the 3D helix [uTail .. uHead] -> smoothly sucks into portal!
    const uHead = clamp(outCubic(Math.min(1, u * 1.45)), 0, 1);
    const uTail = clamp(Math.pow(Math.max(0, (u - 0.18) / 0.82), 1.35), 0, 1);
    if (uHead - uTail < 0.02) return;

    const steps = 26;
    const pts = [];
    const fracs = [];
    for (let i = 0; i <= steps; i++) {
      const f = lerp(uTail, uHead, i / steps);
      // Graceful helical inward funnel tapering cleanly to 0 right at the portal mouth (f = 1)
      const env = Math.sin(f * Math.PI) * (1 - f * 0.45);
      const ang = f * TAU * turns + seed * 2.1 - dt * 3.8;
      const baseP = lerp3(A, B, f);
      // Slight elegant upward arch before plunging down into the portal
      baseP[1] += Math.sin(f * Math.PI) * 1.1;
      const offset = add3(mul3(U, Math.cos(ang) * amp * env), mul3(V, Math.sin(ang) * amp * env));
      pts.push(add3(baseP, offset));
      fracs.push(i / steps);
    }

    const fg = C.fg;
    const glowF = C.glowF;

    if (fg) { fg.save(); fg.lineCap = 'round'; fg.lineJoin = 'round'; }
    if (glowF) { glowF.save(); glowF.globalCompositeOperation = 'lighter'; glowF.lineCap = 'round'; glowF.lineJoin = 'round'; }

    for (let i = 0; i < pts.length - 1; i++) {
      const seg = clipSeg(cam, ci, pts[i], pts[i + 1]);
      if (!seg) continue;
      const lf = (fracs[i] + fracs[i + 1]) * 0.5;
      // Swell cleanly in center, taper to needle points at head & tail
      const profile = Math.sin(lf * Math.PI);
      const sc = clamp((seg[0].scale + seg[1].scale) * 0.5 / 62, 0.45, 2.8);
      const w = Math.max(1.2, profile * 11.5 * widthMul * sc);

      // Calligraphic pitch-black ink ribbon core on C.fg
      if (fg) {
        fg.strokeStyle = `rgba(6, 10, 18, ${(alpha * 0.92 * Math.min(1, profile * 1.8)).toFixed(4)})`;
        fg.lineWidth = w;
        fg.beginPath();
        fg.moveTo(seg[0].x, seg[0].y);
        fg.lineTo(seg[1].x, seg[1].y);
        fg.stroke();
      }

      // Luminous cyan edge & inner energy vein on C.glowF
      if (glowF) {
        glowF.strokeStyle = rgba(cyan, alpha * 0.78 * profile);
        glowF.lineWidth = w * 1.45;
        glowF.beginPath();
        glowF.moveTo(seg[0].x, seg[0].y);
        glowF.lineTo(seg[1].x, seg[1].y);
        glowF.stroke();

        glowF.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.9 * profile).toFixed(4)})`;
        glowF.lineWidth = Math.max(0.8, w * 0.28);
        glowF.beginPath();
        glowF.moveTo(seg[0].x, seg[0].y);
        glowF.lineTo(seg[1].x, seg[1].y);
        glowF.stroke();
      }
    }

    // Trailing luminescent spirit motes swirling along the recall path
    if (glowF) {
      for (let m = 0; m < 10; m++) {
        const mf = lerp(uTail, uHead, hash1(seed * 41 + m * 13.7));
        const ang = mf * TAU * turns + seed * 2.1 - dt * 4.5 + m * 1.2;
        const env = Math.sin(mf * Math.PI) * (1 - mf * 0.35);
        const bp = lerp3(A, B, mf);
        bp[1] += Math.sin(mf * Math.PI) * 1.1;
        const mp = add3(bp, add3(mul3(U, Math.cos(ang) * amp * env * 1.35), mul3(V, Math.sin(ang) * amp * env * 1.35)));
        if (camDepth(ci, mp) < Z_NEAR) continue;
        const sp = projW(cam, mp);
        const r = clamp(0.09 * widthMul * sp.scale, 1.8, 12);
        glowF.fillStyle = rgba(cyan, alpha * 0.85 * env);
        glowF.beginPath();
        glowF.arc(sp.x, sp.y, r, 0, TAU);
        glowF.fill();
      }
    }

    if (fg) fg.restore();
    if (glowF) glowF.restore();
  }

  // ==========================================================================
  //  10. VFX3D.impactGraphic(C, cam, screenPt, style, progress, seed)
  //      True Combat Gods Screen-Space Impact Frame Overlay on C.ui!
  // ==========================================================================
  function impactGraphic(C, cam, screenPt, style, progress, seed) {
    const ui = C.ui;
    if (!ui) return;
    const W = C.W || 1920;
    const H = C.H || 1080;
    const p = clamp(progress ?? 0.5, 0, 1);
    const sd = (seed ?? 1) + Math.floor(p * 6) * 19.7; // Frame-stepped sakuga crackle!

    let cx = W * 0.5, cy = H * 0.5;
    if (screenPt) {
      if (Array.isArray(screenPt)) { cx = screenPt[0]; cy = screenPt[1]; }
      else if (typeof screenPt.x === 'number') { cx = screenPt.x; cy = screenPt.y; }
    }

    const st = style || 'bw_red';
    const isRed = st === 'bw_red' || st === 'red' || st === 'vermilion';
    const isCyan = st === 'bw_cyan' || st === 'cyan';
    const isNuclear = st === 'nuclear';
    const isFlash = st === 'flash';

    const accent1 = isCyan ? '#1ce4ff' : '#ff3010';
    const accent2 = isNuclear ? '#1ce4ff' : accent1;

    ui.save();

    // 1. Stark outer black-ink framing spikes erupting around viewport perimeter
    const edgeSpikes = isNuclear ? 42 : 30;
    const diag = Math.hypot(W, H);
    for (let i = 0; i < edgeSpikes; i++) {
      const ang = (i / edgeSpikes) * TAU + sHash(sd + i * 7.3) * 0.08;
      const baseW = lerp(0.014, 0.055, hash1(sd + i * 13.1));
      const rIn = lerp(isNuclear ? 180 : 300, 680, hash1(sd + i * 19.7));
      const rOut = diag * 0.85;

      const isWhiteSpike = (i % 4 === 0) && !isFlash;
      const isAccentSpike = (i % 7 === 0) && !isFlash;
      if (isAccentSpike) ui.fillStyle = (i % 14 === 0) ? accent2 : accent1;
      else ui.fillStyle = isWhiteSpike ? '#ffffff' : '#050609';

      ui.beginPath();
      ui.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
      ui.lineTo(cx + Math.cos(ang - baseW) * rOut, cy + Math.sin(ang - baseW) * rOut);
      ui.lineTo(cx + Math.cos(ang + baseW) * rOut, cy + Math.sin(ang + baseW) * rOut);
      ui.closePath();
      ui.fill();
    }

    // 2. Razor-sharp Central Impact Starburst Rays at screenPt
    const rays = isNuclear ? 22 : 16;
    const starScale = (isNuclear ? 1.35 : 1.0) * (1.15 - p * 0.35);

    // Dark ink jagged starburst backing
    ui.fillStyle = '#050609';
    ui.beginPath();
    for (let i = 0; i < rays * 2; i++) {
      const ang = (i / (rays * 2)) * TAU + sHash(sd * 3 + i * 5.1) * 0.05;
      const isTip = i % 2 === 0;
      const r = isTip
        ? lerp(220, 640, hash1(sd + i * 29.3)) * starScale
        : lerp(36, 95, hash1(sd + i * 17.9)) * starScale;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (i === 0) ui.moveTo(px, py);
      else ui.lineTo(px, py);
    }
    ui.closePath();
    ui.fill();

    // Accent starburst core (vermilion / cyan / dual nuclear)
    if (!isFlash) {
      ui.fillStyle = accent1;
      ui.beginPath();
      for (let i = 0; i < rays * 2; i++) {
        const ang = (i / (rays * 2)) * TAU + 0.06;
        const isTip = i % 2 === 0;
        const r = isTip
          ? lerp(150, 440, hash1(sd + 101 + i * 23.1)) * starScale
          : lerp(24, 62, hash1(sd + 101 + i * 11.7)) * starScale;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (i === 0) ui.moveTo(px, py);
        else ui.lineTo(px, py);
      }
      ui.closePath();
      ui.fill();
    }

    // Incandescent pure white inner core flash
    ui.fillStyle = '#ffffff';
    ui.beginPath();
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * TAU + p * 0.4;
      const r = (i % 2 === 0 ? 190 : 34) * starScale;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (i === 0) ui.moveTo(px, py);
      else ui.lineTo(px, py);
    }
    ui.closePath();
    ui.fill();

    // 3. Diagonal Shatter Fracture Lines slicing through screenPt
    const fractures = isNuclear ? 8 : 5;
    for (let i = 0; i < fractures; i++) {
      const ang = hash1(sd * 11 + i * 31.7) * TAU;
      const dx = Math.cos(ang), dy = Math.sin(ang);
      const nx = -dy, ny = dx;
      const len = diag * 0.8;
      const w = lerp(3, 12, hash1(sd + i * 43.1)) * (isNuclear ? 1.4 : 1.0);

      ui.fillStyle = (i % 2 === 0) ? '#ffffff' : (isNuclear && i % 3 === 1 ? accent2 : '#050609');
      ui.beginPath();
      ui.moveTo(cx - dx * len, cy - dy * len);
      ui.lineTo(cx + nx * w, cy + ny * w);
      ui.lineTo(cx + dx * len, cy + dy * len);
      ui.lineTo(cx - nx * w, cy - ny * w);
      ui.closePath();
      ui.fill();
    }

    ui.restore();
  }

  // ==========================================================================
  //  11. VFX3D.speedLines(C, screenCenter, opts)
  // ==========================================================================
  function speedLines(C, screenCenter, opts) {
    const o = opts || {};
    const targetCtx = C[o.layer || 'ui'] || C.ui;
    if (!targetCtx) return;
    const W = C.W || 1920, H = C.H || 1080;

    let cx = W * 0.5, cy = H * 0.5;
    if (screenCenter) {
      if (Array.isArray(screenCenter)) { cx = screenCenter[0]; cy = screenCenter[1]; }
      else if (typeof screenCenter.x === 'number') { cx = screenCenter.x; cy = screenCenter.y; }
    }

    const count = o.count ?? 48;
    const innerR = o.innerR ?? 280;
    const outerR = o.outerR ?? 1380;
    const alpha = clamp(o.alpha ?? 0.62, 0, 1);
    const thick = o.thickness ?? 1.0;
    const seed = (o.seed ?? 1) + Math.floor((o.t ?? 0) * 24) * 13.7;
    const col = o.color || '#0a0d14';

    targetCtx.save();
    targetCtx.fillStyle = col;
    targetCtx.globalAlpha = alpha;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * TAU + sHash(seed + i * 7.1) * (TAU / count * 0.45);
      const r0 = innerR * lerp(0.75, 1.55, hash1(seed + i * 19.3));
      const r1 = outerR;
      const halfW = lerp(0.0022, 0.0085, hash1(seed + i * 31.7)) * thick;

      targetCtx.beginPath();
      targetCtx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      targetCtx.lineTo(cx + Math.cos(ang - halfW) * r1, cy + Math.sin(ang - halfW) * r1);
      targetCtx.lineTo(cx + Math.cos(ang + halfW) * r1, cy + Math.sin(ang + halfW) * r1);
      targetCtx.closePath();
      targetCtx.fill();
    }
    targetCtx.restore();

    // Optional blazing colored kinetic accent lines on C.glowF
    if (o.glowColor && C.glowF) {
      const g = C.glowF;
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = o.glowColor;
      g.globalAlpha = alpha * 0.72;
      const gCount = Math.max(8, Math.floor(count * 0.35));
      for (let i = 0; i < gCount; i++) {
        const ang = (i / gCount) * TAU + sHash(seed * 3 + i * 11.3) * 0.14;
        const r0 = innerR * lerp(0.9, 1.65, hash1(seed * 2 + i * 23.1));
        const halfW = lerp(0.002, 0.006, hash1(seed * 5 + i * 17.9)) * thick;
        g.beginPath();
        g.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
        g.lineTo(cx + Math.cos(ang - halfW) * outerR, cy + Math.sin(ang - halfW) * outerR);
        g.lineTo(cx + Math.cos(ang + halfW) * outerR, cy + Math.sin(ang + halfW) * outerR);
        g.closePath();
        g.fill();
      }
      g.restore();
    }
  }

  // ==========================================================================
  //  12. VFX3D.focusLines(C, screenCenter, opts)
  // ==========================================================================
  function focusLines(C, screenCenter, opts) {
    const o = opts || {};
    const targetCtx = C[o.layer || 'ui'] || C.ui;
    if (!targetCtx) return;
    const W = C.W || 1920, H = C.H || 1080;

    let cx = W * 0.5, cy = H * 0.5;
    if (screenCenter) {
      if (Array.isArray(screenCenter)) { cx = screenCenter[0]; cy = screenCenter[1]; }
      else if (typeof screenCenter.x === 'number') { cx = screenCenter.x; cy = screenCenter.y; }
    }

    const count = o.count ?? 76;
    const innerR = o.innerR ?? 360;
    const outerR = o.outerR ?? 1360;
    const alpha = clamp(o.alpha ?? 0.72, 0, 1);
    const seed = (o.seed ?? 1) + Math.floor((o.t ?? 0) * 18) * 9.3;

    targetCtx.save();
    targetCtx.globalAlpha = alpha;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * TAU + sHash(seed + i * 5.7) * 0.025;
      const isBold = (i % 5 === 0);
      const r0 = innerR * lerp(isBold ? 0.72 : 0.92, 1.38, hash1(seed + i * 17.3));
      const halfW = isBold ? lerp(0.0055, 0.011, hash1(seed + i * 29.1)) : lerp(0.0014, 0.0038, hash1(seed + i * 23.7));

      targetCtx.fillStyle = (o.accentColor && i % 9 === 0) ? o.accentColor : (o.color || '#080b12');
      targetCtx.beginPath();
      targetCtx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      targetCtx.lineTo(cx + Math.cos(ang - halfW) * outerR, cy + Math.sin(ang - halfW) * outerR);
      targetCtx.lineTo(cx + Math.cos(ang + halfW) * outerR, cy + Math.sin(ang + halfW) * outerR);
      targetCtx.closePath();
      targetCtx.fill();
    }
    targetCtx.restore();
  }

  // ==========================================================================
  //  13. VFX3D.splitSlashDivider(C, progress, opts)
  //      S02 Diagonal Black-Ink & Glowing Vermilion/Cyan Clash Seam!
  // ==========================================================================
  function splitSlashDivider(C, progress, opts) {
    const p = clamp(progress ?? 1.0, 0, 1);
    if (p <= 0.001) return;
    const o = opts || {};
    const W = C.W || 1920, H = C.H || 1080;
    const cx = o.x ?? W * 0.5;
    const cy = o.y ?? H * 0.5;
    // Steep heroic diagonal slash angle
    const ang = o.angle ?? -1.24;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const nx = -dy, ny = dx; // Points right-ish toward Codex side
    const maxLen = Math.hypot(W, H) * 0.75;
    const curLen = maxLen * outExpo(p);
    const w = (o.width ?? 18) * (0.7 + 0.3 * Math.sin(p * Math.PI * 0.5));
    const tick = Math.floor((o.t ?? p * 2) * 24);

    // 1. Glowing dual-color rim energy on C.glowF (Vermilion left, Electric Cyan right!)
    if (C.glowF) {
      const g = C.glowF;
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.lineCap = 'round';

      // Left Claude vermilion blaze
      g.strokeStyle = 'rgba(255, 66, 20, 0.92)';
      g.lineWidth = w * 1.15;
      g.beginPath();
      g.moveTo(cx - dx * curLen - nx * (w * 0.55), cy - dy * curLen - ny * (w * 0.55));
      g.lineTo(cx + dx * curLen - nx * (w * 0.55), cy + dy * curLen - ny * (w * 0.55));
      g.stroke();

      // Right Codex cyan blaze
      g.strokeStyle = 'rgba(38, 224, 255, 0.92)';
      g.lineWidth = w * 1.15;
      g.beginPath();
      g.moveTo(cx - dx * curLen + nx * (w * 0.55), cy - dy * curLen + ny * (w * 0.55));
      g.lineTo(cx + dx * curLen + nx * (w * 0.55), cy + dy * curLen + ny * (w * 0.55));
      g.stroke();

      // Blazing white center seam crack
      g.strokeStyle = 'rgba(255, 255, 255, 0.96)';
      g.lineWidth = Math.max(2.5, w * 0.24);
      g.beginPath();
      g.moveTo(cx - dx * curLen, cy - dy * curLen);
      g.lineTo(cx + dx * curLen, cy + dy * curLen);
      g.stroke();
      g.restore();
    }

    // 2. Jagged calligraphic black-ink tear seam on C.ui
    if (C.ui) {
      const ui = C.ui;
      ui.save();
      const segs = 18;
      const leftPts = [];
      const rightPts = [];
      for (let i = 0; i <= segs; i++) {
        const f = (i / segs) * 2 - 1; // -1..+1
        const px = cx + dx * curLen * f;
        const py = cy + dy * curLen * f;
        const jL = w * (0.65 + 0.45 * hash1(i * 17.3 + tick * 3.1));
        const jR = w * (0.65 + 0.45 * hash1(i * 29.7 + tick * 5.3));
        leftPts.push([px - nx * jL, py - ny * jL]);
        rightPts.push([px + nx * jR, py + ny * jR]);
      }

      ui.fillStyle = '#06080e';
      ui.beginPath();
      ui.moveTo(leftPts[0][0], leftPts[0][1]);
      for (let i = 1; i <= segs; i++) ui.lineTo(leftPts[i][0], leftPts[i][1]);
      for (let i = segs; i >= 0; i--) ui.lineTo(rightPts[i][0], rightPts[i][1]);
      ui.closePath();
      ui.fill();

      // Razor white-hot fracture line slicing down center of black ink tear
      ui.strokeStyle = '#ffffff';
      ui.lineWidth = Math.max(2, w * 0.16);
      ui.beginPath();
      for (let i = 0; i <= segs; i++) {
        const f = (i / segs) * 2 - 1;
        const jit = sHash(i * 13.1 + tick * 7.7) * (w * 0.18);
        const px = cx + dx * curLen * f + nx * jit;
        const py = cy + dy * curLen * f + ny * jit;
        if (i === 0) ui.moveTo(px, py);
        else ui.lineTo(px, py);
      }
      ui.stroke();
      ui.restore();
    }
  }

  // ==========================================================================
  //  14. VFX3D.titleSmash(C, t, opts)
  //      S16 (57.8–60.0s): Ultra-Clean Badass Kinetic Slash Title
  //      「Claude Code」  VS  「Codex」 — 100% Opaque Obsidian Cinema Backdrop!
  // ==========================================================================
  function titleSmash(C, t, opts) {
    const o = opts || {};
    const t0 = o.t0 ?? 57.80;
    const dt = t - t0;
    if (dt < 0) return;

    const W = C.W || 1920;
    const H = C.H || 1080;
    const fg = C.fg || C.ui;
    const ui = C.ui;
    const glowF = C.glowF;
    const glowB = C.glowB;
    if (!ui) return;

    // 1. Sleek obsidian ink slash wipe -> 100% opaque pitch-obsidian cinema backdrop (done by t = 58.00 / 58.05!)
    const wipeU = clamp(dt / 0.20, 0, 1);
    const wipeE = outExpo(wipeU);
    const wipeDone = wipeU >= 0.999 || t >= t0 + 0.22;
    const slamU = clamp((dt - 0.15) / 0.22, 0, 1);
    const slamE = outExpo(slamU);
    const vsPop = dt > 0.19 ? outBack(clamp((dt - 0.19) / 0.18, 0, 1)) : 0;

    // Brief 3-frame micro-impact punch jitter right on title slam (dt = 0.22..0.36)
    let jx = 0, jy = 0;
    if (dt > 0.21 && dt < 0.36) {
      const jf = 1 - (dt - 0.21) / 0.15;
      const tick = Math.floor(dt * 30);
      jx = sHash(tick * 19.3 + 1) * 14 * jf;
      jy = sHash(tick * 29.7 + 2) * 9 * jf;
    }

    const cutX = lerp(-280, W + 380, wipeE);
    const traceWipePath = (ctx) => {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(cutX + 180, 0);
      ctx.lineTo(cutX - 180, H);
      ctx.lineTo(0, H);
      ctx.closePath();
    };

    // CRITICAL: Erase any pre-drawn 3D actor glows from C.glowF & C.glowB behind the wipe
    // so ZERO faint ghost silhouettes/eye-flares EVER bleed through behind "Claude Code VS Codex"!
    if (wipeDone) {
      if (glowF) {
        glowF.save();
        glowF.setTransform(1, 0, 0, 1, 0, 0);
        glowF.clearRect(0, 0, W, H);
        glowF.restore();
      }
      if (glowB) {
        glowB.save();
        glowB.setTransform(1, 0, 0, 1, 0, 0);
        glowB.clearRect(0, 0, W, H);
        glowB.restore();
      }
    } else {
      for (const glCtx of [glowF, glowB]) {
        if (!glCtx) continue;
        glCtx.save();
        traceWipePath(glCtx);
        glCtx.clip();
        glCtx.globalCompositeOperation = 'destination-out';
        glCtx.fillStyle = '#000000';
        glCtx.fillRect(0, 0, W, H);
        glCtx.restore();
      }
    }

    // Paint the 100% OPAQUE rich obsidian-ink dramatic cinema backdrop onto C.fg
    fg.save();
    fg.globalAlpha = 1.0;
    fg.globalCompositeOperation = 'source-over';
    if (!wipeDone) {
      traceWipePath(fg);
      fg.clip();
    }

    const bgG = fg.createRadialGradient(W * 0.5, H * 0.5, 40, W * 0.5, H * 0.5, W * 0.64);
    bgG.addColorStop(0.0, '#0f121b');
    bgG.addColorStop(0.52, '#070910');
    bgG.addColorStop(1.0, '#020306');
    fg.fillStyle = bgG;
    fg.fillRect(0, 0, W, H);

    // Rich opposing atmospheric radial color washes (vermilion left vs electric cyan right)
    const washA = smooth(0.16, 0.48, dt);
    if (washA > 0.01) {
      const lg = fg.createRadialGradient(W * 0.24, H * 0.50, 12, W * 0.24, H * 0.50, 620);
      lg.addColorStop(0.0, `rgba(255, 52, 16, ${(0.22 * washA).toFixed(4)})`);
      lg.addColorStop(0.55, `rgba(140, 22, 10, ${(0.08 * washA).toFixed(4)})`);
      lg.addColorStop(1.0, 'rgba(255, 52, 16, 0)');
      fg.fillStyle = lg;
      fg.fillRect(0, 0, W, H);

      const rg = fg.createRadialGradient(W * 0.76, H * 0.50, 12, W * 0.76, H * 0.50, 620);
      rg.addColorStop(0.0, `rgba(30, 214, 255, ${(0.22 * washA).toFixed(4)})`);
      rg.addColorStop(0.55, `rgba(14, 72, 145, ${(0.08 * washA).toFixed(4)})`);
      rg.addColorStop(1.0, 'rgba(30, 214, 255, 0)');
      fg.fillStyle = rg;
      fg.fillRect(0, 0, W, H);

      // Crisp dramatic diagonal vermilion-vs-cyan slash streaks slicing across the obsidian backdrop
      const streakE = outExpo(clamp((dt - 0.16) / 0.30, 0, 1));
      const drawDiagStreak = (ctx, x0, y0, x1, y1, w, col) => {
        const mx = lerp(x0, x1, 0.5), my = lerp(y0, y1, 0.5);
        const dx = x1 - x0, dy = y1 - y0;
        const l = Math.hypot(dx, dy) || 1;
        const nx = -dy / l, ny = dx / l;
        const sx0 = lerp(mx, x0, streakE), sy0 = lerp(my, y0, streakE);
        const sx1 = lerp(mx, x1, streakE), sy1 = lerp(my, y1, streakE);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(sx0, sy0);
        ctx.lineTo(mx + nx * w, my + ny * w);
        ctx.lineTo(sx1, sy1);
        ctx.lineTo(mx - nx * w * 0.75, my - ny * w * 0.75);
        ctx.closePath();
        ctx.fill();
      };

      // Vermilion diagonal kinetic blade cuts (left-to-center upper/lower)
      drawDiagStreak(fg, W * 0.04, H * 0.92, W * 0.46, H * 0.08, 7.5, `rgba(255, 56, 18, ${(0.55 * washA).toFixed(4)})`);
      drawDiagStreak(fg, W * 0.14, H * 0.98, W * 0.54, H * 0.16, 3.2, `rgba(255, 118, 62, ${(0.40 * washA).toFixed(4)})`);
      // Electric cyan counter-diagonal blade cuts (right-to-center)
      drawDiagStreak(fg, W * 0.96, H * 0.08, W * 0.54, H * 0.92, 7.5, `rgba(32, 220, 255, ${(0.55 * washA).toFixed(4)})`);
      drawDiagStreak(fg, W * 0.86, H * 0.02, W * 0.46, H * 0.84, 3.2, `rgba(145, 240, 255, ${(0.40 * washA).toFixed(4)})`);
    }
    fg.restore();

    ui.save();

    // 2. Leading Katana/Halberd Twin-Energy Wipe Slash across screen (dt = 0..0.28s)
    if (dt < 0.30 && glowF) {
      const slashFade = 1 - smooth(0.16, 0.30, dt);
      glowF.save();
      glowF.globalCompositeOperation = 'lighter';
      glowF.strokeStyle = `rgba(255, 68, 22, ${(slashFade * 0.82).toFixed(4)})`;
      glowF.lineWidth = 20;
      glowF.beginPath();
      glowF.moveTo(cutX + 180 - 12, -40);
      glowF.lineTo(cutX - 180 - 12, H + 40);
      glowF.stroke();

      glowF.strokeStyle = `rgba(40, 224, 255, ${(slashFade * 0.82).toFixed(4)})`;
      glowF.lineWidth = 20;
      glowF.beginPath();
      glowF.moveTo(cutX + 180 + 12, -40);
      glowF.lineTo(cutX - 180 + 12, H + 40);
      glowF.stroke();

      glowF.strokeStyle = `rgba(255, 255, 255, ${(slashFade * 0.92).toFixed(4)})`;
      glowF.lineWidth = 6;
      glowF.beginPath();
      glowF.moveTo(cutX + 180, -40);
      glowF.lineTo(cutX - 180, H + 40);
      glowF.stroke();
      glowF.restore();
    }

    // 3. Clean Iconic Horizontal Clash Slash Underline & Dynamic Typography
    if (dt >= 0.14) {
      ui.save();
      ui.translate(jx, jy);

      const cy = o.teaser !== false ? H * 0.41 : H * 0.51;
      const lineSpan = 740 * slamE;

      // Twin razor-tapered horizontal energy slash accents framing the title
      ui.fillStyle = '#ff4016';
      ui.beginPath();
      ui.moveTo(W * 0.5 - 88, cy + 72);
      ui.lineTo(W * 0.5 - 88 - lineSpan, cy + 77);
      ui.lineTo(W * 0.5 - 88 - lineSpan * 0.88, cy + 82);
      ui.lineTo(W * 0.5 - 96, cy + 80);
      ui.closePath();
      ui.fill();

      ui.fillStyle = '#24deff';
      ui.beginPath();
      ui.moveTo(W * 0.5 + 88, cy + 72);
      ui.lineTo(W * 0.5 + 88 + lineSpan, cy + 77);
      ui.lineTo(W * 0.5 + 88 + lineSpan * 0.88, cy + 82);
      ui.lineTo(W * 0.5 + 96, cy + 80);
      ui.closePath();
      ui.fill();

      // Explosive diagonal clash slash behind "VS"
      if (vsPop > 0.01) {
        const sLen = 225 * vsPop;
        ui.save();
        ui.translate(W * 0.5, cy - 8);
        ui.fillStyle = '#ff3812';
        ui.beginPath();
        ui.moveTo(-sLen * 0.55, sLen * 0.95);
        ui.lineTo(-8, -12);
        ui.lineTo(sLen * 0.55, -sLen * 0.95);
        ui.lineTo(14, 14);
        ui.closePath();
        ui.fill();

        ui.fillStyle = '#20deff';
        ui.beginPath();
        ui.moveTo(-sLen * 0.42, -sLen * 0.82);
        ui.lineTo(10, -8);
        ui.lineTo(sLen * 0.48, sLen * 0.88);
        ui.lineTo(-10, 12);
        ui.closePath();
        ui.fill();

        ui.fillStyle = '#ffffff';
        ui.beginPath();
        ui.moveTo(-sLen * 0.48, sLen * 0.85);
        ui.lineTo(-2, -3);
        ui.lineTo(sLen * 0.48, -sLen * 0.85);
        ui.lineTo(4, 5);
        ui.closePath();
        ui.fill();
        ui.restore();
      }

      // Typography setup (ultra-clean modern display font — sleek, authoritative, zero clutter!)
      const titleFont = '900 108px "Avenir Next", "Helvetica Neue", "Arial Black", sans-serif';
      const vsFont = 'italic 900 94px "Avenir Next", "Helvetica Neue", "Arial Black", sans-serif';

      const leftX = W * 0.5 - 122 - (1 - slamE) * 420;
      const rightX = W * 0.5 + 122 + (1 - slamE) * 420;
      const textA = smooth(0.15, 0.25, dt);

      ui.globalAlpha = textA;
      ui.textBaseline = 'middle';

      // --- "Claude Code" (left-aligned toward center, vermilion accent glow) ---
      ui.font = titleFont;
      ui.textAlign = 'right';
      ui.fillStyle = '#040508';
      ui.fillText('Claude Code', leftX + 6, cy + 7);
      ui.strokeStyle = 'rgba(255, 62, 18, 0.92)';
      ui.lineWidth = 4.5;
      ui.lineJoin = 'round';
      ui.strokeText('Claude Code', leftX, cy);
      const cgL = ui.createLinearGradient(0, cy - 55, 0, cy + 52);
      cgL.addColorStop(0.0, '#ffffff');
      cgL.addColorStop(0.68, '#f6e7e2');
      cgL.addColorStop(1.0, '#ff8966');
      ui.fillStyle = cgL;
      ui.fillText('Claude Code', leftX, cy);

      // --- "Codex" (right-aligned from center, icy cyan accent glow) ---
      ui.textAlign = 'left';
      ui.fillStyle = '#040508';
      ui.fillText('Codex', rightX + 6, cy + 7);
      ui.strokeStyle = 'rgba(36, 222, 255, 0.92)';
      ui.lineWidth = 4.5;
      ui.strokeText('Codex', rightX, cy);
      const cgR = ui.createLinearGradient(0, cy - 55, 0, cy + 52);
      cgR.addColorStop(0.0, '#ffffff');
      cgR.addColorStop(0.68, '#dff7ff');
      cgR.addColorStop(1.0, '#5be6ff');
      ui.fillStyle = cgR;
      ui.fillText('Codex', rightX, cy);

      // --- "VS" (dead center explosive clash emblem) ---
      if (vsPop > 0.01) {
        ui.save();
        ui.translate(W * 0.5, cy - 4);
        ui.scale(vsPop, vsPop);
        ui.font = vsFont;
        ui.textAlign = 'center';
        ui.fillStyle = '#040508';
        ui.fillText('VS', 5, 6);
        ui.strokeStyle = '#090b12';
        ui.lineWidth = 10;
        ui.strokeText('VS', 0, 0);
        ui.fillStyle = '#ffffff';
        ui.fillText('VS', 0, 0);
        ui.restore();
      }

      ui.restore();

      // 4. Optical Bloom Glow Layer on C.glowF (crisp diagonal slash glow + text halation + drifting embers!)
      if (glowF) {
        glowF.save();
        glowF.globalCompositeOperation = 'lighter';
        glowF.translate(jx, jy);

        // Glowing diagonal vermilion-vs-cyan slash streaks matching the obsidian backdrop cuts
        const streakE = outExpo(clamp((dt - 0.16) / 0.30, 0, 1));
        glowF.lineCap = 'round';
        glowF.strokeStyle = `rgba(255, 58, 18, ${(0.42 * textA * streakE).toFixed(4)})`;
        glowF.lineWidth = 4.5;
        glowF.beginPath();
        glowF.moveTo(W * 0.04, H * 0.92);
        glowF.lineTo(lerp(W * 0.04, W * 0.46, streakE), lerp(H * 0.92, H * 0.08, streakE));
        glowF.stroke();

        glowF.strokeStyle = `rgba(34, 222, 255, ${(0.42 * textA * streakE).toFixed(4)})`;
        glowF.lineWidth = 4.5;
        glowF.beginPath();
        glowF.moveTo(W * 0.96, H * 0.08);
        glowF.lineTo(lerp(W * 0.96, W * 0.54, streakE), lerp(H * 0.08, H * 0.92, streakE));
        glowF.stroke();

        // Subtle text energy halation
        glowF.globalAlpha = textA * 0.40;
        glowF.font = titleFont;
        glowF.textBaseline = 'middle';
        glowF.textAlign = 'right';
        glowF.fillStyle = '#ff4416';
        glowF.fillText('Claude Code', leftX, cy);

        glowF.textAlign = 'left';
        glowF.fillStyle = '#24deff';
        glowF.fillText('Codex', rightX, cy);

        // Explosive center flare right when VS slams in (dt = 0.20..0.60)
        if (dt > 0.19 && dt < 0.62) {
          const fu = 1 - (dt - 0.19) / 0.43;
          const fr = lerp(65, 340, 1 - fu);
          const fgG = glowF.createRadialGradient(W * 0.5, cy - 4, 2, W * 0.5, cy - 4, fr);
          fgG.addColorStop(0.0, `rgba(255,255,255,${(fu * 0.78).toFixed(4)})`);
          fgG.addColorStop(0.32, `rgba(255,88,36,${(fu * 0.42).toFixed(4)})`);
          fgG.addColorStop(0.68, `rgba(36,216,255,${(fu * 0.26).toFixed(4)})`);
          fgG.addColorStop(1.0, 'rgba(36,216,255,0)');
          glowF.globalAlpha = 1;
          glowF.fillStyle = fgG;
          glowF.beginPath();
          glowF.arc(W * 0.5, cy - 4, fr, 0, TAU);
          glowF.fill();
        }

        // Subtle floating glowing vermilion (left) & electric cyan (right) embers drifting across obsidian backdrop
        glowF.globalAlpha = textA * 0.88;
        for (let i = 0; i < 36; i++) {
          const isLeft = i < 18;
          const s0 = i * 37.1 + 11;
          const age = (dt * lerp(0.45, 1.15, hash1(s0)) + hash1(s0 + 1)) % 1.8;
          const vx = (isLeft ? -1 : 1) * lerp(18, 62, hash1(s0 + 3));
          const vy = -lerp(16, 52, hash1(s0 + 5));
          const ex = (isLeft
            ? lerp(W * 0.47, W * 0.06, hash1(s0 + 2))
            : lerp(W * 0.53, W * 0.94, hash1(s0 + 2))) + age * vx;
          const ey = cy + sHash(s0 + 4) * 320 + age * vy;
          const er = lerp(1.5, 4.0, hash1(s0 + 6));
          const ea = Math.sin(clamp(age / 1.8, 0, 1) * Math.PI);

          if (i % 3 === 0) {
            // Sleek tiny drifting spark streak
            glowF.strokeStyle = isLeft
              ? `rgba(255, 86, 30, ${(ea * 0.85).toFixed(4)})`
              : `rgba(42, 224, 255, ${(ea * 0.85).toFixed(4)})`;
            glowF.lineWidth = Math.max(1.2, er * 0.65);
            glowF.beginPath();
            glowF.moveTo(ex, ey);
            glowF.lineTo(ex - vx * 0.18, ey - vy * 0.18);
            glowF.stroke();
          } else {
            glowF.fillStyle = isLeft
              ? `rgba(255, 76, 26, ${(ea * 0.85).toFixed(4)})`
              : `rgba(40, 224, 255, ${(ea * 0.85).toFixed(4)})`;
            glowF.beginPath();
            glowF.arc(ex, ey, er, 0, TAU);
            glowF.fill();
          }
        }
        glowF.restore();
      }
    }

    // 5. Sleek Animated "Style 3" Next-Episode Teaser & Open-Source Repo Credit (v9!)
    if (o.teaser !== false && dt >= 0.38) {
      const SANS = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", sans-serif';
      const MONO = '"SF Mono", "JetBrains Mono", "Menlo", monospace';
      const tU = outCubic(clamp((dt - 0.38) / 0.38, 0, 1));
      const fU = outCubic(clamp((dt - 0.60) / 0.38, 0, 1));
      const repoName = o.repoName || 'stickman-claude-vs-codex';

      const yTeaser = 708 + lerp(18, 0, tU);
      const ySub = yTeaser + 72;
      const yFoot = 918 + lerp(12, 0, fU);

      ui.save();
      // Seamless elliptical dark wash so diagonal streaks stay soft behind crisp typography
      ui.save();
      ui.translate(W * 0.5, 815);
      ui.scale(1.0, 0.34);
      const wash = ui.createRadialGradient(0, 0, 110, 0, 0, 780);
      wash.addColorStop(0.0, `rgba(3, 5, 10, ${(0.84 * tU).toFixed(4)})`);
      wash.addColorStop(0.62, `rgba(3, 5, 10, ${(0.45 * tU).toFixed(4)})`);
      wash.addColorStop(1.0, 'rgba(3, 5, 10, 0)');
      ui.fillStyle = wash;
      ui.beginPath();
      ui.arc(0, 0, 780, 0, TAU);
      ui.fill();
      ui.restore();

      ui.textAlign = 'center';
      ui.textBaseline = 'middle';
      ui.lineJoin = 'round';

      // Line 1: 48px Bold Mobile-Readable Next-Episode Headline
      ui.globalAlpha = tU;
      const line1 = '下期预告 · Sub-Agent 底层原理深度解析';
      ui.font = `700 48px ${SANS}`;
      ui.strokeStyle = '#03050a';
      ui.lineWidth = 9;
      ui.strokeText(line1, W * 0.5, yTeaser);
      const hg = ui.createLinearGradient(0, yTeaser - 26, 0, yTeaser + 26);
      hg.addColorStop(0.0, '#ffffff');
      hg.addColorStop(1.0, '#e2eef8');
      ui.fillStyle = hg;
      ui.fillText(line1, W * 0.5, yTeaser);

      if (glowF) {
        glowF.save();
        glowF.globalAlpha = 0.22 * tU;
        glowF.font = `700 48px ${SANS}`;
        glowF.textAlign = 'center';
        glowF.textBaseline = 'middle';
        glowF.fillStyle = '#a8e0ff';
        glowF.fillText(line1, W * 0.5, yTeaser);
        glowF.restore();
      }

      // Line 2: 29px Vivid Vermilion × Cyan Mechanism Callback
      ui.font = `700 29px ${MONO}, ${SANS}`;
      const p1 = 'Claude Code › Agent()';
      const p2 = '   ×   ';
      const p3 = 'Codex [ spawn_agent / close_agent ]';
      const w1 = ui.measureText(p1).width;
      const w2 = ui.measureText(p2).width;
      const w3 = ui.measureText(p3).width;
      let sx = W * 0.5 - (w1 + w2 + w3) * 0.5;
      ui.textAlign = 'left';
      ui.strokeStyle = '#03050a';
      ui.lineWidth = 6.5;
      ui.strokeText(p1, sx, ySub); ui.fillStyle = '#ff8856'; ui.fillText(p1, sx, ySub); sx += w1;
      ui.strokeText(p2, sx, ySub); ui.fillStyle = 'rgba(205, 218, 232, 0.65)'; ui.fillText(p2, sx, ySub); sx += w2;
      ui.strokeText(p3, sx, ySub); ui.fillStyle = '#5eeeff'; ui.fillText(p3, sx, ySub);

      // Line 3: Safe-Margin Open-Source Credit + Clean Project Name (zero platform-sensitive URLs!)
      if (fU > 0.01) {
        ui.globalAlpha = fU;
        const ruleHalf = 380 * fU;
        const dg = ui.createLinearGradient(W * 0.5 - 380, yFoot - 46, W * 0.5 + 380, yFoot - 46);
        dg.addColorStop(0.0, 'rgba(255, 76, 30, 0)');
        dg.addColorStop(0.32, 'rgba(255, 96, 48, 0.38)');
        dg.addColorStop(0.50, 'rgba(220, 235, 248, 0.42)');
        dg.addColorStop(0.68, 'rgba(48, 224, 255, 0.38)');
        dg.addColorStop(1.0, 'rgba(48, 224, 255, 0)');
        ui.strokeStyle = dg;
        ui.lineWidth = 1.4;
        ui.beginPath();
        ui.moveTo(W * 0.5 - ruleHalf, yFoot - 46);
        ui.lineTo(W * 0.5 + ruleHalf, yFoot - 46);
        ui.stroke();

        const fp1 = '100% 纯代码渲染  ·  动画源码已开源  ·  ';
        ui.font = `600 27px ${SANS}`;
        const fw1 = ui.measureText(fp1).width;
        ui.font = `700 29px ${MONO}`;
        const fw2 = ui.measureText(repoName).width;
        let fx0 = W * 0.5 - (fw1 + fw2) * 0.5;

        ui.textAlign = 'left';
        ui.lineWidth = 6;
        ui.strokeStyle = '#03050a';
        ui.font = `600 27px ${SANS}`;
        ui.strokeText(fp1, fx0, yFoot);
        ui.fillStyle = 'rgba(210, 222, 236, 0.84)';
        ui.fillText(fp1, fx0, yFoot);
        fx0 += fw1;

        ui.font = `700 29px ${MONO}`;
        ui.strokeText(repoName, fx0, yFoot);
        ui.fillStyle = '#ffffff';
        ui.fillText(repoName, fx0, yFoot);

        if (glowF) {
          glowF.save();
          glowF.globalAlpha = 0.25 * fU;
          glowF.font = `700 29px ${MONO}`;
          glowF.textAlign = 'left';
          glowF.textBaseline = 'middle';
          glowF.fillStyle = '#88e4ff';
          glowF.fillText(repoName, fx0, yFoot);
          glowF.restore();
        }
      }
      ui.restore();
    }

    ui.restore();
  }

  // ==========================================================================
  //  15. VFX3D.skillCallout(C, cam, worldPos, t, t0, opts)
  //      Diegetic 3D World-Space Skill Invocation Glyphs:
  //      - Claude ('claude'): Italic ink-blade slash + 'Agent()' dissolving in embers
  //      - Codex  ('codex') : Geometric spatial-rift corner brackets + 'spawn_agent()'
  //                           / 'close_agent()' (+ 4 closing diamond pips on recall!)
  // ==========================================================================
  function skillCallout(C, cam, worldPos, t, t0, opts) {
    const o = opts || {};
    const dur = o.dur ?? 0.90;
    const dt = t - t0;
    if (dt < 0 || dt > dur) return;

    const fg = C.fg || C.ui;
    const glowF = C.glowF;
    if (!fg) return;

    const style = o.style === 'claude' ? 'claude' : 'codex';
    const label = o.label || (style === 'claude' ? 'Agent' : 'spawn_agent');
    const suffix = o.suffix !== undefined ? o.suffix : '()';
    const seed = o.seed ?? Math.round(t0 * 100);
    const W = C.W || 1920;
    const H = C.H || 1080;

    // 1. Project 3D world position (with gentle organic drift) -> screen space
    const uLife = clamp(dt / dur, 0, 1);
    let sx, sy, depthScale = 1.0;
    if (o.screenPos) {
      sx = o.screenPos[0] + (o.drift ? o.drift[0] * dt * 60 : 0);
      sy = o.screenPos[1] + (o.drift ? o.drift[1] * dt * 60 : 0);
      depthScale = 1.0;
    } else if (cam && worldPos) {
      const wp = toArr(worldPos);
      const dr = o.drift ? toArr(o.drift) : [0, style === 'claude' ? 0.22 : 0.10, 0];
      const p3 = [wp[0] + dr[0] * dt, wp[1] + dr[1] * dt, wp[2] + dr[2] * dt];
      const sp = projW(cam, p3);
      if (!sp || !Number.isFinite(sp.x) || !Number.isFinite(sp.y) || sp.z <= 0.6) return;
      sx = sp.x;
      sy = sp.y;
      depthScale = clamp(12.5 / Math.max(4.5, sp.z), 0.84, 1.16);
    } else {
      return;
    }

    // Keep comfortably inside cinema safe margins regardless of camera shake
    sx = clamp(sx, 180, W - 180);
    sy = clamp(sy, 96, H - 96);

    // Optional subtle screen-space anchor from spatial slit / portal / casting hand
    let ax = null, ay = null;
    if (o.anchor3 && cam) {
      const ap = projW(cam, toArr(o.anchor3));
      if (ap && Number.isFinite(ap.x) && Number.isFinite(ap.y) && ap.z > 0.6) {
        ax = ap.x;
        ay = ap.y;
      }
    }

    // 2. Envelope timing: crisp 0.10s snap-in, clean hold, faction-native exit
    const inDur = o.inDur ?? 0.11;
    const outDur = o.outDur ?? (style === 'claude' ? 0.24 : 0.18);
    const uIn = clamp(dt / inDur, 0, 1);
    const eIn = outExpo(uIn);
    const uOut = clamp((dur - dt) / outDur, 0, 1);
    const eOut = outCubic(uOut);
    const env = Math.min(eIn, eOut);
    if (env <= 0.005) return;

    const baseSize = o.size ?? (style === 'claude' ? 34 : 31);
    const fontSize = Math.round(clamp(baseSize * depthScale, 25, 40));
    const fontSpec = style === 'claude'
      ? `italic 700 ${fontSize}px "SF Mono", "JetBrains Mono", "Menlo", "Consolas", monospace`
      : `700 ${fontSize}px "SF Mono", "JetBrains Mono", "Menlo", "Consolas", monospace`;

    // Measure text accurately
    fg.save();
    fg.font = fontSpec;
    const mainW = fg.measureText(label).width;
    const sufW = suffix ? fg.measureText(suffix).width : 0;
    const chevW = style === 'claude' ? fg.measureText('› ').width : 0;
    const totalW = chevW + mainW + sufW;
    fg.restore();

    const halfW = totalW * 0.5;
    const padX = style === 'claude' ? 14 : 18;
    const padY = Math.round(fontSize * 0.52);

    // 3. Faction colors
    const colAccent = style === 'claude' ? '#ff5422' : '#32e6ff';
    const colBright = style === 'claude' ? '#ff854f' : '#7cf4ff';
    const colCore = style === 'claude' ? '#fff8f0' : '#eefeff';
    const colInk = style === 'claude' ? '#07050a' : '#040914';

    // Ephemeral exit drift for Claude vs crisp snap-shut for Codex
    const exitFrac = 1 - uOut;
    const offX = style === 'claude'
      ? lerp(-18, 0, eIn) + exitFrac * 14
      : (dt < 0.065 ? sHash(seed + Math.floor(dt * 90) * 13) * 2.5 * (1 - dt / 0.065) : 0);
    const offY = style === 'claude'
      ? -exitFrac * 10
      : 0;
    const cx = sx + offX;
    const cy = sy + offY;

    // 4. Optional subtle connecting energy hairline to slit/portal (Codex spatial discipline)
    if (ax !== null && ay !== null) {
      const dist = Math.hypot(cx - ax, cy - ay);
      if (dist > 36 && dist < 520) {
        const edgeX = cx + (ax < cx ? -(halfW + padX) : (halfW + padX)) * 0.55;
        const edgeY = cy + (ay > cy ? padY + 3 : -(padY + 3));
        const tipX = lerp(ax, edgeX, clamp(eIn * 1.25, 0, 1));
        const tipY = lerp(ay, edgeY, clamp(eIn * 1.25, 0, 1));
        const startX = lerp(ax, edgeX, 0.22);
        const startY = lerp(ay, edgeY, 0.22);

        const drawLink = (ctx, lw, alphaMul) => {
          const lg = ctx.createLinearGradient(startX, startY, tipX, tipY);
          if (style === 'claude') {
            lg.addColorStop(0.0, 'rgba(255, 76, 28, 0)');
            lg.addColorStop(0.55, `rgba(255, 84, 34, ${(0.34 * env * alphaMul).toFixed(4)})`);
            lg.addColorStop(1.0, `rgba(255, 130, 74, ${(0.56 * env * alphaMul).toFixed(4)})`);
          } else {
            lg.addColorStop(0.0, 'rgba(42, 224, 255, 0)');
            lg.addColorStop(0.55, `rgba(42, 224, 255, ${(0.36 * env * alphaMul).toFixed(4)})`);
            lg.addColorStop(1.0, `rgba(124, 244, 255, ${(0.62 * env * alphaMul).toFixed(4)})`);
          }
          ctx.save();
          ctx.strokeStyle = lg;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(tipX, tipY);
          ctx.stroke();
          // Tiny geometric anchor diamond at callout joint
          if (eIn > 0.55) {
            ctx.fillStyle = style === 'claude'
              ? `rgba(255, 102, 46, ${(0.72 * env * alphaMul).toFixed(4)})`
              : `rgba(88, 240, 255, ${(0.78 * env * alphaMul).toFixed(4)})`;
            const dr = 3.2;
            ctx.beginPath();
            ctx.moveTo(tipX, tipY - dr);
            ctx.lineTo(tipX + dr, tipY);
            ctx.lineTo(tipX, tipY + dr);
            ctx.lineTo(tipX - dr, tipY);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        };
        drawLink(fg, 1.35, 1.0);
        if (glowF) drawLink(glowF, 2.6, 0.55);
      }
    }

    // 5. Feather-soft atmospheric ink halo behind glyphs (NO solid box — ensures high contrast on overcast sky!)
    fg.save();
    fg.translate(cx, cy);
    const haloRx = halfW + padX + 28;
    const haloRy = padY + 20;
    fg.scale(1.0, haloRy / Math.max(1, haloRx));
    const hg = fg.createRadialGradient(0, 0, haloRx * 0.14, 0, 0, haloRx);
    hg.addColorStop(0.0, `rgba(5, 8, 15, ${(0.36 * env).toFixed(4)})`);
    hg.addColorStop(0.58, `rgba(5, 8, 15, ${(0.16 * env).toFixed(4)})`);
    hg.addColorStop(1.0, 'rgba(5, 8, 15, 0)');
    fg.fillStyle = hg;
    fg.beginPath();
    fg.arc(0, 0, haloRx, 0, TAU);
    fg.fill();
    fg.restore();

    // 6. Faction-specific diegetic framing accent
    if (style === 'claude') {
      // Tapered diagonal vermilion ink-blade underline zipping left-to-right!
      const slashProg = clamp(dt / 0.14, 0, 1);
      const slashE = outExpo(slashProg);
      const xL = cx - halfW - 10;
      const xR = lerp(xL, cx + halfW + 14, slashE);
      const yBase = cy + padY + 3;
      const slant = -2.2;

      const drawBladeLine = (ctx, thickness, col, alpha) => {
        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(xL, yBase + slant - thickness * 0.65);
        ctx.lineTo(xR, yBase - slant);
        ctx.lineTo(xL + 8, yBase + slant + thickness * 0.85);
        ctx.lineTo(xL - 5, yBase + slant + thickness * 0.15);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      drawBladeLine(fg, 4.6, colInk, env * 0.92);
      drawBladeLine(fg, 2.7, colAccent, env * 0.98);
      if (glowF) drawBladeLine(glowF, 5.0, colAccent, env * 0.62);

      // Drifting vermilion embers sparking off the blade underline & on ephemeral dissolve!
      if (glowF) {
        glowF.save();
        const nEmbers = 6;
        for (let i = 0; i < nEmbers; i++) {
          const s0 = seed * 17 + i * 31;
          const spawnDelay = i < 3 ? 0.02 + i * 0.04 : dur - outDur - 0.04 + (i - 3) * 0.04;
          const age = dt - spawnDelay;
          if (age < 0 || age > 0.42) continue;
          const eu = age / 0.42;
          const ea = Math.sin(eu * Math.PI) * (i >= 3 ? 0.95 : 0.72);
          const ex = lerp(xL + 10, cx + halfW + 6, hash1(s0 + 1)) + age * (48 + hash1(s0 + 2) * 58);
          const ey = (i < 3 ? yBase : cy + sHash(s0 + 3) * padY * 0.8) - age * (26 + hash1(s0 + 4) * 34);
          const er = lerp(1.6, 3.2, hash1(s0 + 5)) * (1 - eu * 0.4);
          glowF.fillStyle = `rgba(255, 92, 36, ${ea.toFixed(4)})`;
          glowF.beginPath();
          glowF.arc(ex, ey, er, 0, TAU);
          glowF.fill();
        }
        glowF.restore();
      }
    } else {
      // Codex: Geometric spatial-rift brackets snapping open horizontally from center slit!
      const openScale = Math.min(outExpo(clamp(dt / 0.11, 0, 1)), outExpo(clamp((dur - dt) / 0.14, 0, 1)));
      const bx = (halfW + padX) * openScale;
      const by = padY + 3;
      const arm = Math.min(13, bx * 0.35);

      const drawBrackets = (ctx, lw, col, alpha) => {
        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.lineCap = 'square';
        ctx.lineJoin = 'miter';
        ctx.beginPath();
        // Top-left & bottom-left L-bracket corners
        ctx.moveTo(cx - bx + arm, cy - by);
        ctx.lineTo(cx - bx, cy - by);
        ctx.lineTo(cx - bx, cy + by);
        ctx.lineTo(cx - bx + arm, cy + by);
        // Top-right & bottom-right L-bracket corners
        ctx.moveTo(cx + bx - arm, cy - by);
        ctx.lineTo(cx + bx, cy - by);
        ctx.lineTo(cx + bx, cy + by);
        ctx.lineTo(cx + bx - arm, cy + by);
        ctx.stroke();
        ctx.restore();
      };

      drawBrackets(fg, 4.4, colInk, env * 0.88);
      drawBrackets(fg, 1.9, colBright, env * 0.96);
      if (glowF) drawBrackets(glowF, 3.8, colAccent, env * 0.62);

      // Brief crisp vertical spatial-slit flash on exact open (dt < 0.08) and exact close (last 0.08s)
      const slitFlash = dt < 0.08 ? (1 - dt / 0.08) : (dur - dt < 0.08 ? (1 - (dur - dt) / 0.08) : 0);
      if (slitFlash > 0.02 && glowF) {
        glowF.save();
        glowF.strokeStyle = `rgba(180, 250, 255, ${(slitFlash * 0.90).toFixed(4)})`;
        glowF.lineWidth = 2.5 * slitFlash + 1.0;
        glowF.beginPath();
        glowF.moveTo(cx, cy - by - 12);
        glowF.lineTo(cx, cy + by + 12);
        glowF.stroke();
        glowF.restore();
      }
    }

    // 7. Crisp Diegetic Monospace Glyphs (thick obsidian cel-outline + white-hot core + tinted parens + bloom)
    const textScaleX = style === 'codex'
      ? clamp(lerp(0.62, 1.0, outExpo(clamp(dt / 0.10, 0, 1))) * lerp(0.55, 1.0, outCubic(clamp((dur - dt) / 0.13, 0, 1))), 0.05, 1.0)
      : lerp(1.09, 1.0, eIn);
    const textScaleY = style === 'claude' ? lerp(0.92, 1.0, eIn) : 1.0;

    const drawTextPass = (ctx, isGlow) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(textScaleX, textScaleY);
      ctx.font = fontSpec;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      const xStart = -halfW;

      if (isGlow) {
        ctx.globalAlpha = clamp(env * 0.46, 0, 1);
        ctx.lineJoin = 'round';
        ctx.strokeStyle = colAccent;
        ctx.lineWidth = fontSize * 0.18;
        if (style === 'claude') {
          ctx.strokeText('› ', xStart, 0);
        }
        ctx.strokeText(label, xStart + chevW, 0);
        if (suffix) ctx.strokeText(suffix, xStart + chevW + mainW, 0);
      } else {
        ctx.globalAlpha = clamp(env, 0, 1);
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        ctx.strokeStyle = colInk;
        ctx.lineWidth = Math.max(4.6, fontSize * 0.17);
        // Dark cel-ink outline pass
        if (style === 'claude') ctx.strokeText('› ', xStart, 0);
        ctx.strokeText(label, xStart + chevW, 0);
        if (suffix) ctx.strokeText(suffix, xStart + chevW + mainW, 0);
        // Crisp foreground fill pass
        if (style === 'claude') {
          ctx.fillStyle = colBright;
          ctx.fillText('› ', xStart, 0);
        }
        ctx.fillStyle = colCore;
        ctx.fillText(label, xStart + chevW, 0);
        if (suffix) {
          ctx.fillStyle = colBright;
          ctx.fillText(suffix, xStart + chevW + mainW, 0);
        }
      }
      ctx.restore();
    };

    if (glowF) drawTextPass(glowF, true);
    drawTextPass(fg, false);

    // 8. Optional Lifecycle Diamond Pips (for Codex close_agent() reclaiming all 4 persistent agents!)
    if (Array.isArray(o.pipTimes) && o.pipTimes.length > 0) {
      const n = o.pipTimes.length;
      const gap = 24;
      const py = cy + padY + 21;
      const x0 = cx - (n - 1) * gap * 0.5;
      const rPip = 5.4;

      for (let i = 0; i < n; i++) {
        const px = x0 + i * gap;
        const pt = o.pipTimes[i];
        const closed = t >= pt;
        const sinceClose = t - pt;

        fg.save();
        fg.globalAlpha = clamp(env, 0, 1);
        fg.beginPath();
        fg.moveTo(px, py - rPip);
        fg.lineTo(px + rPip, py);
        fg.lineTo(px, py + rPip);
        fg.lineTo(px - rPip, py);
        fg.closePath();

        if (!closed) {
          fg.strokeStyle = colInk;
          fg.lineWidth = 3.6;
          fg.stroke();
          fg.fillStyle = '#56f2ff';
          fg.fill();
          if (glowF) {
            glowF.save();
            glowF.globalAlpha = clamp(env * 0.72, 0, 1);
            glowF.fillStyle = '#28e0ff';
            glowF.beginPath();
            glowF.arc(px, py, rPip * 1.35, 0, TAU);
            glowF.fill();
            glowF.restore();
          }
        } else {
          // Clean hollow diamond showing this sub-agent has been explicitly closed!
          fg.strokeStyle = colInk;
          fg.lineWidth = 3.2;
          fg.stroke();
          fg.strokeStyle = 'rgba(84, 232, 255, 0.46)';
          fg.lineWidth = 1.5;
          fg.stroke();

          // Crisp 0.28s cyan micro-ripple right on exact recall tick!
          if (sinceClose >= 0 && sinceClose < 0.28) {
            const ru = sinceClose / 0.28;
            const rr = lerp(rPip, rPip * 3.1, outCubic(ru));
            const ra = (1 - ru) * env;
            const drawRip = (ctx, lw, alphaMul) => {
              ctx.save();
              ctx.strokeStyle = `rgba(140, 250, 255, ${(ra * alphaMul).toFixed(4)})`;
              ctx.lineWidth = lw;
              ctx.beginPath();
              ctx.moveTo(px, py - rr);
              ctx.lineTo(px + rr, py);
              ctx.lineTo(px, py + rr);
              ctx.lineTo(px - rr, py);
              ctx.closePath();
              ctx.stroke();
              ctx.restore();
            };
            drawRip(fg, 1.8, 0.95);
            if (glowF) drawRip(glowF, 3.2, 0.75);
          }
        }
        fg.restore();
      }
    }
  }

  // ==========================================================================
  //  16. VFX3D.fighterNameplates(C, t, dur)
  //      Opening Hook Diegetic Faction Identity:
  //      Left: CLAUDE CODE / › Agent()  |  VS  |  Right: [ CODEX ] / [ spawn_agent() ]
  // ==========================================================================
  function fighterNameplates(C, t, dur) {
    const fg = C.fg;
    const glowF = C.glowF;
    if (!fg || t < 0 || t > dur) return;

    const uIn = outExpo(clamp(t / 0.12, 0, 1));
    const uOut = outCubic(clamp((dur - t) / 0.09, 0, 1));
    const env = Math.min(uIn, uOut);
    if (env <= 0.01) return;

    const topY = 228;
    const lx = 395 + lerp(-52, 0, uIn);
    const rx = 1525 + lerp(52, 0, uIn);

    // LEFT: CLAUDE CODE + › Agent()
    fg.save();
    fg.translate(lx, topY + 8);
    fg.scale(1, 0.36);
    const hl = fg.createRadialGradient(0, 0, 22, 0, 0, 260);
    hl.addColorStop(0, `rgba(6, 7, 12, ${(0.34 * env).toFixed(4)})`);
    hl.addColorStop(1, 'rgba(6, 7, 12, 0)');
    fg.fillStyle = hl;
    fg.beginPath();
    fg.arc(0, 0, 260, 0, TAU);
    fg.fill();
    fg.restore();

    const drawClaude = (ctx, isGlow) => {
      ctx.save();
      ctx.globalAlpha = isGlow ? env * 0.50 : env;
      ctx.font = 'italic 900 56px "Impact", "Arial Black", "Helvetica Neue", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      if (isGlow) {
        ctx.strokeStyle = '#ff3814';
        ctx.lineWidth = 10;
        ctx.strokeText('CLAUDE CODE', lx, topY);
      } else {
        ctx.strokeStyle = '#07050a';
        ctx.lineWidth = 9.5;
        ctx.strokeText('CLAUDE CODE', lx, topY);
        const g = ctx.createLinearGradient(lx, topY - 26, lx, topY + 26);
        g.addColorStop(0.0, '#ffffff');
        g.addColorStop(0.65, '#ffe4d4');
        g.addColorStop(1.0, '#ff8652');
        ctx.fillStyle = g;
        ctx.fillText('CLAUDE CODE', lx, topY);
      }
      ctx.restore();
    };
    if (glowF) drawClaude(glowF, true);
    drawClaude(fg, false);

    const slashW = lerp(0, 210, uIn);
    const drawSlash = (ctx, th, col, a) => {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(lx - 185, topY + 34 - th * 0.5);
      ctx.lineTo(lx - 185 + slashW * 1.85, topY + 29);
      ctx.lineTo(lx - 175, topY + 34 + th * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawSlash(fg, 5.2, '#07050a', env * 0.9);
    drawSlash(fg, 3.0, '#ff4818', env * 0.98);
    if (glowF) drawSlash(glowF, 5.5, '#ff3814', env * 0.65);

    fg.save();
    fg.globalAlpha = env * 0.92;
    fg.font = 'italic 700 21px "SF Mono", "JetBrains Mono", "Menlo", monospace';
    fg.textAlign = 'center';
    fg.textBaseline = 'middle';
    fg.lineJoin = 'round';
    fg.strokeStyle = '#06050a';
    fg.lineWidth = 4.6;
    fg.strokeText('› Agent()', lx - 6, topY + 56);
    fg.fillStyle = '#ff9868';
    fg.fillText('› Agent()', lx - 6, topY + 56);
    fg.restore();

    // RIGHT: [ CODEX ] + [ spawn_agent() ]
    fg.save();
    fg.translate(rx, topY + 8);
    fg.scale(1, 0.36);
    const hr = fg.createRadialGradient(0, 0, 22, 0, 0, 230);
    hr.addColorStop(0, `rgba(4, 10, 20, ${(0.34 * env).toFixed(4)})`);
    hr.addColorStop(1, 'rgba(4, 10, 20, 0)');
    fg.fillStyle = hr;
    fg.beginPath();
    fg.arc(0, 0, 230, 0, TAU);
    fg.fill();
    fg.restore();

    const bx = 132 * uIn;
    const by = 34;
    const arm = 16;
    const drawBr = (ctx, lw, col, a) => {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(rx - bx + arm, topY - by);
      ctx.lineTo(rx - bx, topY - by);
      ctx.lineTo(rx - bx, topY + by);
      ctx.lineTo(rx - bx + arm, topY + by);
      ctx.moveTo(rx + bx - arm, topY - by);
      ctx.lineTo(rx + bx, topY - by);
      ctx.lineTo(rx + bx, topY + by);
      ctx.lineTo(rx + bx - arm, topY + by);
      ctx.stroke();
      ctx.restore();
    };
    drawBr(fg, 5.2, '#040914', env * 0.88);
    drawBr(fg, 2.2, '#5cf0ff', env * 0.96);
    if (glowF) drawBr(glowF, 4.6, '#28e0ff', env * 0.65);

    const drawCodex = (ctx, isGlow) => {
      ctx.save();
      ctx.globalAlpha = isGlow ? env * 0.50 : env;
      ctx.font = '900 56px "Impact", "Arial Black", "Helvetica Neue", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      if (isGlow) {
        ctx.strokeStyle = '#28e0ff';
        ctx.lineWidth = 10;
        ctx.strokeText('CODEX', rx, topY);
      } else {
        ctx.strokeStyle = '#040914';
        ctx.lineWidth = 9.5;
        ctx.strokeText('CODEX', rx, topY);
        const g = ctx.createLinearGradient(rx, topY - 26, rx, topY + 26);
        g.addColorStop(0.0, '#ffffff');
        g.addColorStop(0.65, '#dafbff');
        g.addColorStop(1.0, '#4beaff');
        ctx.fillStyle = g;
        ctx.fillText('CODEX', rx, topY);
      }
      ctx.restore();
    };
    if (glowF) drawCodex(glowF, true);
    drawCodex(fg, false);

    fg.save();
    fg.globalAlpha = env * 0.92;
    fg.font = '700 21px "SF Mono", "JetBrains Mono", "Menlo", monospace';
    fg.textAlign = 'center';
    fg.textBaseline = 'middle';
    fg.lineJoin = 'round';
    fg.strokeStyle = '#040914';
    fg.lineWidth = 4.6;
    fg.strokeText('[ spawn_agent() ]', rx, topY + 56);
    fg.fillStyle = '#74f2ff';
    fg.fillText('[ spawn_agent() ]', rx, topY + 56);
    fg.restore();

    // CENTER VS
    const vPop = outExpo(clamp((t - 0.04) / 0.13, 0, 1));
    if (vPop > 0.02) {
      const drawVS = (ctx, isGlow) => {
        ctx.save();
        ctx.translate(960, topY);
        ctx.scale(lerp(1.4, 1.0, vPop), lerp(1.4, 1.0, vPop));
        ctx.globalAlpha = isGlow ? env * 0.55 : env;
        ctx.font = 'italic 900 42px "Impact", "Arial Black", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        if (isGlow) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 8;
          ctx.strokeText('VS', 0, 0);
        } else {
          ctx.strokeStyle = '#05070e';
          ctx.lineWidth = 9;
          ctx.strokeText('VS', 0, 0);
          ctx.fillStyle = '#ffffff';
          ctx.fillText('VS', 0, 0);
        }
        ctx.restore();
      };
      if (glowF) drawVS(glowF, true);
      drawVS(fg, false);
    }
  }

  return {
    slashRibbon,
    shockRing,
    burstSparks,
    starburstSigil,
    clonePoof,
    spatialPortal,
    spatialSlit,
    commandTether,
    skyBeam,
    railBeam,
    recallRibbon,
    impactGraphic,
    speedLines,
    focusLines,
    splitSlashDivider,
    titleSmash,
    skillCallout,
    fighterNameplates,
  };
})();
if (typeof globalThis !== 'undefined') globalThis.VFX3D = VFX3D;
