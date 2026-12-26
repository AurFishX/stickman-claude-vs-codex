// ============================================================================
//  stickman_v2/engine/arena3d.js — 3D Battle Plateau, 360° Misty Ink Mountains,
//  Dynamic Persistent Impact Craters, Faceted 3D Boulders & Contact Shadows
//  Global: ARENA3D
// ============================================================================
'use strict';

const ARENA3D = (() => {
  const TAU = Math.PI * 2;
  const Z_NEAR = 0.55;

  // --- Defensive 3D vector & math utilities (compatible with [x,y,z] OR {x,y,z}) ---
  function vx(v) { return Array.isArray(v) ? v[0] : v.x; }
  function vy(v) { return Array.isArray(v) ? v[1] : v.y; }
  function vz(v) { return Array.isArray(v) ? v[2] : v.z; }
  function toArr(v) { return Array.isArray(v) ? [v[0], v[1], v[2]] : [v.x, v.y, v.z]; }
  function mkV3(x, y, z) { return (typeof M3 !== 'undefined' && M3.v3) ? M3.v3(x, y, z) : [x, y, z]; }

  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, x) { const u = clamp((x - a) / (b - a || 1e-6), 0, 1); return u * u * (3 - 2 * u); }
  function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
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

  function hash1(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function lerpRGB(c0, c1, t) {
    const u = clamp(t, 0, 1);
    return [
      Math.round(c0[0] + (c1[0] - c0[0]) * u),
      Math.round(c0[1] + (c1[1] - c0[1]) * u),
      Math.round(c0[2] + (c1[2] - c0[2]) * u),
    ];
  }
  function rgbStr(c, a) {
    return a === undefined
      ? `rgb(${c[0]},${c[1]},${c[2]})`
      : `rgba(${c[0]},${c[1]},${c[2]},${clamp(a, 0, 1).toFixed(4)})`;
  }

  // Extract camera basis safely from CAM3D object
  function getCamInfo(cam) {
    const pos = toArr(cam.pos || [0, 4, 18]);
    let fwd;
    if (cam.fwd) fwd = norm3(toArr(cam.fwd));
    else if (cam.target) fwd = norm3(sub3(toArr(cam.target), pos));
    else fwd = [0, 0, -1];
    let right = cam.right ? norm3(toArr(cam.right)) : norm3(cross3(fwd, [0, 1, 0]));
    if (Math.hypot(right[0], right[1], right[2]) < 1e-4) right = [1, 0, 0];
    const up = cam.up ? norm3(toArr(cam.up)) : norm3(cross3(right, fwd));
    return {
      pos, fwd, right, up,
      focal: cam.focal || 1050,
      W: cam.W || 1920,
      H: cam.H || 1080,
    };
  }

  function camDepth(ci, p) {
    return (p[0] - ci.pos[0]) * ci.fwd[0] +
           (p[1] - ci.pos[1]) * ci.fwd[1] +
           (p[2] - ci.pos[2]) * ci.fwd[2];
  }

  function projWorld(cam, p) {
    return CAM3D.project(cam, mkV3(p[0], p[1], p[2]));
  }

  // Sutherland-Hodgman 3D near-plane polygon clip (world space -> projected 2D points, strict z > 0.5)
  function clipAndProjectPoly(cam, ci, pts3, zNear = Z_NEAR) {
    const n = pts3.length;
    if (n < 3) return null;
    const zn = Math.max(Z_NEAR, zNear);
    const clipped = [];
    let prev = pts3[n - 1];
    let prevD = camDepth(ci, prev) - zn;
    for (let i = 0; i < n; i++) {
      const curr = pts3[i];
      const currD = camDepth(ci, curr) - zn;
      const currIn = currD >= 0;
      const prevIn = prevD >= 0;
      if (currIn !== prevIn) {
        const u = prevD / (prevD - currD);
        clipped.push([
          prev[0] + (curr[0] - prev[0]) * u,
          prev[1] + (curr[1] - prev[1]) * u,
          prev[2] + (curr[2] - prev[2]) * u,
        ]);
      }
      if (currIn) clipped.push(curr);
      prev = curr;
      prevD = currD;
    }
    if (clipped.length < 3) return null;
    const out = new Array(clipped.length);
    for (let i = 0; i < clipped.length; i++) {
      const p = projWorld(cam, clipped[i]);
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || p.z <= 0.5) return null;
      out[i] = p;
    }
    return out;
  }

  // Near-plane clip for a single 3D segment (strict z > 0.5 so NO behind-camera point ever wraps!)
  function clipAndProjectSeg(cam, ci, a, b, zNear = Z_NEAR) {
    const zn = Math.max(Z_NEAR, zNear);
    const da = camDepth(ci, a) - zn;
    const db = camDepth(ci, b) - zn;
    if (da < 0 && db < 0) return null;
    let pa = a, pb = b;
    if (da < 0) {
      const u = da / (da - db);
      pa = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
    } else if (db < 0) {
      const u = db / (db - da);
      pb = [b[0] + (a[0] - b[0]) * u, b[1] + (a[1] - b[1]) * u, b[2] + (a[2] - b[2]) * u];
    }
    const p0 = projWorld(cam, pa);
    const p1 = projWorld(cam, pb);
    if (!Number.isFinite(p0.x) || !Number.isFinite(p0.y) || !Number.isFinite(p1.x) || !Number.isFinite(p1.y)) return null;
    if (p0.z <= 0.5 || p1.z <= 0.5) return null;
    return [p0, p1];
  }

  // --- Precomputed deterministic world geometry ---
  // 1. 360° Seamless 3-layer Mountain Ridge Profiles (periodic trig fBm -> zero seam!)
  const MNT_N = 96;
  const MNT_LAYERS = [
    // Far towering jagged alpine silhouettes (stormy slate Fog Hill / Combat Gods palette)
    {
      radius: 360, baseY: -36, minH: 26, maxH: 92, seed: 11,
      dayTop: [140, 152, 168], dayBot: [188, 198, 210],
      domTop: [16, 38, 66],    domBot: [28, 74, 100],
      mistDay: [194, 204, 216], mistDom: [30, 84, 114], mistAlpha: 0.42,
    },
    // Mid-distance misty ridges
    {
      radius: 255, baseY: -34, minH: 14, maxH: 58, seed: 37,
      dayTop: [104, 118, 136], dayBot: [166, 176, 190],
      domTop: [11, 26, 50],    domBot: [22, 56, 82],
      mistDay: [184, 194, 208], mistDom: [24, 68, 96], mistAlpha: 0.46,
    },
    // Near brooding mountain crags framing the abyss
    {
      radius: 175, baseY: -32, minH: 4, maxH: 30, seed: 73,
      dayTop: [70, 82, 98],    dayBot: [134, 146, 162],
      domTop: [6, 15, 30],     domBot: [14, 40, 62],
      mistDay: [172, 184, 198], mistDom: [20, 58, 86], mistAlpha: 0.50,
    },
  ];

  function evalPeriodicRidge(theta, seed) {
    let h = 0;
    const freqs = [2, 3, 5, 7, 11, 15, 21, 29];
    const amps  = [0.34, 0.26, 0.19, 0.14, 0.095, 0.065, 0.042, 0.025];
    for (let i = 0; i < freqs.length; i++) {
      const ph = hash1(seed * 19 + i * 7.3) * TAU;
      const w = Math.sin(theta * freqs[i] + ph);
      // Ridged noise shaping gives dramatic mountain peaks + sweeping valleys
      h += (1 - Math.abs(w)) * amps[i];
    }
    return clamp((h - 0.25) / 0.85, 0, 1);
  }

  for (const layer of MNT_LAYERS) {
    layer.ptsTop = new Array(MNT_N);
    layer.ptsBot = new Array(MNT_N);
    for (let i = 0; i < MNT_N; i++) {
      const th = (i / MNT_N) * TAU;
      const ridge = evalPeriodicRidge(th, layer.seed);
      // Sharp peak accent on select summits
      const peak = Math.pow(ridge, 1.35);
      const y = lerp(layer.minH, layer.maxH, peak);
      const cx = Math.cos(th) * layer.radius;
      const cz = Math.sin(th) * layer.radius;
      layer.ptsTop[i] = [cx, y, cz];
      layer.ptsBot[i] = [cx, layer.baseY, cz];
    }
  }

  // 2. Panoramic 3D Cloud Bands (uncluttered high-altitude washes)
  const CLOUDS = [];
  for (let i = 0; i < 22; i++) {
    const th = (i / 22) * TAU + (hash1(i * 13.7 + 5) - 0.5) * 0.22;
    const elev = lerp(0.14, 0.62, hash1(i * 29.1 + 3));
    CLOUDS.push({
      th,
      elev,
      radius: lerp(290, 390, hash1(i * 7.1 + 19)),
      w: lerp(52, 130, hash1(i * 41.3 + 2)),
      h: lerp(8, 22, hash1(i * 17.9 + 11)),
      speed: lerp(0.004, 0.011, hash1(i * 23.4 + 7)) * (i % 2 === 0 ? 1 : -0.6),
      alpha: lerp(0.16, 0.34, hash1(i * 53.2 + 1)),
    });
  }

  // 3. Stone Plateau Polygon & Ancient Weathering Geometry
  const PLATEAU_R = 54;
  const PLATEAU_SEG = 52;
  const PLATEAU_RIM = [];
  const PLATEAU_SKIRT_BOT = [];
  for (let i = 0; i < PLATEAU_SEG; i++) {
    const th = (i / PLATEAU_SEG) * TAU;
    const jag = 1 + 0.032 * Math.sin(th * 5 + 0.8) + 0.018 * Math.cos(th * 11 - 0.4) + (hash1(i * 9.7 + 2) - 0.5) * 0.025;
    const r = PLATEAU_R * jag;
    const x = Math.cos(th) * r;
    const z = Math.sin(th) * r;
    PLATEAU_RIM.push([x, 0, z]);
    const rBot = r * (0.93 + 0.03 * Math.sin(th * 7 + 1.2));
    PLATEAU_SKIRT_BOT.push([Math.cos(th) * rBot, -22, Math.sin(th) * rBot]);
  }

  // Subtle ambient weathered stone cracks scattered across the ancient plateau
  const AMBIENT_CRACKS = [];
  for (let i = 0; i < 18; i++) {
    const ang = hash1(i * 17.3 + 4) * TAU;
    const dist = lerp(7, 42, Math.sqrt(hash1(i * 31.1 + 9)));
    const sx = Math.cos(ang) * dist;
    const sz = Math.sin(ang) * dist;
    const dir = hash1(i * 43.7 + 1) * TAU;
    const segs = 4 + Math.floor(hash1(i * 11.3) * 4);
    const pts = [[sx, 0.012, sz]];
    let cx = sx, cz = sz, ca = dir;
    for (let s = 0; s < segs; s++) {
      ca += (hash1(i * 101 + s * 13.7) - 0.5) * 0.85;
      const step = lerp(0.9, 2.4, hash1(i * 71 + s * 29.3));
      cx += Math.cos(ca) * step;
      cz += Math.sin(ca) * step;
      if (Math.hypot(cx, cz) > PLATEAU_R - 2.5) break;
      pts.push([cx, 0.012, cz]);
    }
    AMBIENT_CRACKS.push({ pts, alpha: lerp(0.08, 0.18, hash1(i * 59.3)) });
  }

  // Low swirling mist sheets around outer plateau edge
  const MIST_SHEETS = [];
  for (let i = 0; i < 16; i++) {
    MIST_SHEETS.push({
      th: (i / 16) * TAU + hash1(i * 19.1) * 0.3,
      r: lerp(28, 56, hash1(i * 37.3 + 4)),
      y: lerp(0.35, 1.85, hash1(i * 53.7 + 1)),
      rx: lerp(7.5, 16.5, hash1(i * 11.9 + 8)),
      ry: lerp(1.1, 2.5, hash1(i * 23.7 + 6)),
      speed: lerp(0.025, 0.06, hash1(i * 47.1 + 3)),
      alpha: lerp(0.11, 0.24, hash1(i * 61.3 + 2)),
    });
  }

  // 4. Faceted 3D Rock Polyhedron Template (icosahedron-inspired sharp 12-vert, 20-face rock)
  const PHI = (1 + Math.sqrt(5)) * 0.5;
  const BASE_ICO_V = [
    [-1,  PHI, 0], [ 1,  PHI, 0], [-1, -PHI, 0], [ 1, -PHI, 0],
    [ 0, -1,  PHI], [ 0,  1,  PHI], [ 0, -1, -PHI], [ 0,  1, -PHI],
    [ PHI, 0, -1], [ PHI, 0,  1], [-PHI, 0, -1], [-PHI, 0,  1],
  ].map(norm3);

  const BASE_ICO_F = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];

  // Ensure outward-facing winding on icosahedron faces
  for (let i = 0; i < BASE_ICO_F.length; i++) {
    const f = BASE_ICO_F[i];
    const a = BASE_ICO_V[f[0]], b = BASE_ICO_V[f[1]], c = BASE_ICO_V[f[2]];
    const n = cross3(sub3(b, a), sub3(c, a));
    const mid = [a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]];
    if (dot3(n, mid) < 0) { const tmp = f[1]; f[1] = f[2]; f[2] = tmp; }
  }

  // Precompute all 30 unique mesh edges with their 2 adjacent face indices
  // Used to stroke ONLY true outer silhouette edges (1 front + 1 back face) -> ZERO wireframe D20 grid!
  const BASE_ICO_EDGES = [];
  {
    const edgeMap = new Map();
    for (let fi = 0; fi < BASE_ICO_F.length; fi++) {
      const f = BASE_ICO_F[fi];
      for (let e = 0; e < 3; e++) {
        const u = f[e], v = f[(e + 1) % 3];
        const a = u < v ? u : v;
        const b = u < v ? v : u;
        const key = `${a}_${b}`;
        const existing = edgeMap.get(key);
        if (existing) {
          existing.f1 = fi;
        } else {
          const rec = { v0: a, v1: b, f0: fi, f1: -1 };
          edgeMap.set(key, rec);
          BASE_ICO_EDGES.push(rec);
        }
      }
    }
  }

  function rotEuler(v, rx, ry, rz) {
    let x = v[0], y = v[1], z = v[2];
    if (rx) {
      const c = Math.cos(rx), s = Math.sin(rx);
      const ny = y * c - z * s, nz = y * s + z * c;
      y = ny; z = nz;
    }
    if (ry) {
      const c = Math.cos(ry), s = Math.sin(ry);
      const nx = x * c + z * s, nz = -x * s + z * c;
      x = nx; z = nz;
    }
    if (rz) {
      const c = Math.cos(rz), s = Math.sin(rz);
      const nx = x * c - y * s, ny = x * s + y * c;
      x = nx; y = ny;
    }
    return [x, y, z];
  }

  // ==========================================================================
  //  1. ARENA3D.drawSkyAndMountains(C, cam, t, env)
  // ==========================================================================
  function drawSkyAndMountains(C, cam, t, env) {
    const ctx = C.bg;
    const glowB = C.glowB;
    const ci = getCamInfo(cam);
    const W = ci.W, H = ci.H;
    const e = env || {};
    const dm = clamp(e.domainMix ?? 0, 0, 1);
    const storm = clamp(e.storm ?? 0, 0, 1);
    const flashAmt = clamp(e.flashAmt ?? 0, 0, 1);

    // --- A. 3D-oriented Atmospheric Sky Gradient (stormy slate #9aa4b2 -> #c8d0da in daylight!) ---
    const dayZenith  = lerpRGB([86, 98, 116],   [52, 64, 82],   storm);
    const dayMid     = lerpRGB([154, 164, 178], [108, 120, 138], storm);
    const dayHoriz   = lerpRGB([200, 208, 218], [164, 174, 188], storm);
    const dayAbyss   = lerpRGB([96, 108, 124],  [58, 70, 86],   storm);

    const domZenith  = [5, 9, 22];
    const domMid     = [13, 26, 54];
    const domHoriz   = [42, 104, 132];
    const domAbyss   = [6, 14, 28];

    let cZenith = lerpRGB(dayZenith, domZenith, dm);
    let cMid    = lerpRGB(dayMid, domMid, dm);
    let cHoriz  = lerpRGB(dayHoriz, domHoriz, dm);
    let cAbyss  = lerpRGB(dayAbyss, domAbyss, dm);

    if (flashAmt > 0.001) {
      const fCol = lerpRGB([250, 252, 255], [140, 232, 255], dm);
      cZenith = lerpRGB(cZenith, fCol, flashAmt * 0.45);
      cMid    = lerpRGB(cMid, fCol, flashAmt * 0.55);
      cHoriz  = lerpRGB(cHoriz, fCol, flashAmt * 0.65);
    }

    ctx.save();
    const lookingVert = Math.abs(ci.fwd[1]) > 0.94;
    if (lookingVert) {
      // 90° vertical dive POV (e.g., S13) -> atmospheric abyssal gradient beneath plateau
      const g = ctx.createRadialGradient(W * 0.5, H * 0.5, 40, W * 0.5, H * 0.5, Math.hypot(W, H) * 0.6);
      if (ci.fwd[1] < 0) {
        g.addColorStop(0.0, rgbStr(lerpRGB(cHoriz, cMid, 0.35)));
        g.addColorStop(0.55, rgbStr(lerpRGB(cMid, cAbyss, 0.6)));
        g.addColorStop(1.0, rgbStr(cAbyss));
      } else {
        g.addColorStop(0.0, rgbStr(cZenith));
        g.addColorStop(0.65, rgbStr(cMid));
        g.addColorStop(1.0, rgbStr(cHoriz));
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    } else {
      // Compute true projected horizon point and screen-space "world up" vector (honors roll & pitch!)
      const horizDir = norm3([ci.fwd[0], 0, ci.fwd[2]]);
      const hWorld = [
        ci.pos[0] + horizDir[0] * 1000,
        ci.pos[1],
        ci.pos[2] + horizDir[2] * 1000,
      ];
      const hScr = projWorld(cam, hWorld);
      const upScreenX = dot3([0, 1, 0], ci.right);
      const upScreenY = -dot3([0, 1, 0], ci.up);
      const uLen = Math.hypot(upScreenX, upScreenY) || 1;
      const ux = upScreenX / uLen;
      const uy = upScreenY / uLen;
      const span = ci.focal * 1.15;

      const x0 = hScr.x + ux * span;
      const y0 = hScr.y + uy * span;
      const x1 = hScr.x - ux * span * 0.55;
      const y1 = hScr.y - uy * span * 0.55;

      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0.00, rgbStr(cZenith));
      g.addColorStop(0.38, rgbStr(cMid));
      g.addColorStop(0.64, rgbStr(cHoriz));
      g.addColorStop(0.76, rgbStr(lerpRGB(cHoriz, cAbyss, 0.45)));
      g.addColorStop(1.00, rgbStr(cAbyss));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // Subtle glowing cyan atmospheric horizon band in Spatial Domain
      if (dm > 0.02 && glowB) {
        glowB.save();
        const gg = glowB.createLinearGradient(
          hScr.x + ux * span * 0.25, hScr.y + uy * span * 0.25,
          hScr.x - ux * span * 0.20, hScr.y - uy * span * 0.20
        );
        gg.addColorStop(0.0, 'rgba(30, 175, 225, 0)');
        gg.addColorStop(0.52, `rgba(38, 190, 238, ${(0.15 * dm).toFixed(4)})`);
        gg.addColorStop(1.0, 'rgba(18, 90, 150, 0)');
        glowB.fillStyle = gg;
        glowB.fillRect(0, 0, W, H);
        glowB.restore();
      }
    }
    ctx.restore();

    // --- B. Restrained Veiled Celestial Halo (daylight atmospheric depth) ---
    if (dm < 0.85) {
      const sunDir = norm3([-0.42, 0.34, -0.84]);
      const sunPt = [
        ci.pos[0] + sunDir[0] * 380,
        ci.pos[1] + sunDir[1] * 380,
        ci.pos[2] + sunDir[2] * 380,
      ];
      if (camDepth(ci, sunPt) > 10) {
        const sp = projWorld(cam, sunPt);
        const sAlpha = (1 - dm) * (1 - storm * 0.55) * 0.42;
        if (sp.x > -450 && sp.x < W + 450 && sp.y > -450 && sp.y < H + 450 && sAlpha > 0.01) {
          const r = 195 * (ci.focal / 1050);
          ctx.save();
          const sg = ctx.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, r);
          sg.addColorStop(0.0, `rgba(244,247,252,${(sAlpha * 0.90).toFixed(4)})`);
          sg.addColorStop(0.28, `rgba(218,226,238,${(sAlpha * 0.42).toFixed(4)})`);
          sg.addColorStop(1.0, 'rgba(196,208,224,0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, r, 0, TAU);
          ctx.fill();
          ctx.restore();

          if (glowB) {
            glowB.save();
            const bgG = glowB.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, r * 0.65);
            bgG.addColorStop(0.0, `rgba(245,244,240,${(sAlpha * 0.22).toFixed(4)})`);
            bgG.addColorStop(1.0, 'rgba(245,244,240,0)');
            glowB.fillStyle = bgG;
            glowB.beginPath();
            glowB.arc(sp.x, sp.y, r * 0.65, 0, TAU);
            glowB.fill();
            glowB.restore();
          }
        }
      }
    }

    // --- C. Panoramic 3D Soft Sky Clouds ---
    ctx.save();
    for (let i = 0; i < CLOUDS.length; i++) {
      const cl = CLOUDS[i];
      const th = cl.th + t * cl.speed;
      const cosE = Math.cos(cl.elev), sinE = Math.sin(cl.elev);
      const p3 = [
        Math.cos(th) * cosE * cl.radius,
        sinE * cl.radius,
        Math.sin(th) * cosE * cl.radius,
      ];
      if (camDepth(ci, p3) < 25) continue;
      const sp = projWorld(cam, p3);
      const rx = cl.w * sp.scale;
      const ry = cl.h * sp.scale;
      if (sp.x + rx < -100 || sp.x - rx > W + 100 || sp.y + ry < -100 || sp.y - ry > H + 100) continue;

      const cTop = lerpRGB(lerpRGB([218, 224, 232], [164, 176, 190], storm), [22, 48, 78], dm);
      const cBot = lerpRGB(lerpRGB([152, 164, 180], [112, 124, 142], storm), [9, 20, 42], dm);
      const a = cl.alpha * lerp(0.92, 0.72, dm);

      const cg = ctx.createLinearGradient(sp.x, sp.y - ry, sp.x, sp.y + ry);
      cg.addColorStop(0.0, rgbStr(cTop, a));
      cg.addColorStop(0.65, rgbStr(cBot, a * 0.55));
      cg.addColorStop(1.0, rgbStr(cBot, 0));
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, Math.max(4, rx), Math.max(2, ry), 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // --- D. Spatial Domain Overhead Swirling Ink & Cyan Sky Vortex (dm > 0.02) ---
    if (dm > 0.02) {
      drawDomainVortex(ctx, glowB, cam, ci, t, dm);
    }

    // --- E. 3-Layer 360° Lineless Misty Ink Mountains ---
    // Skip mountain drawing only if looking almost straight down where mountains are far off-screen
    if (ci.fwd[1] > -0.92) {
      for (let li = 0; li < MNT_LAYERS.length; li++) {
        drawMountainRing(ctx, glowB, cam, ci, MNT_LAYERS[li], dm, storm, t);
      }
    }
  }

  function drawDomainVortex(ctx, glowB, cam, ci, t, dm) {
    // Lineless, atmospheric midnight-indigo swirling storm clouds & soft cyan aurora washes
    // (ZERO hard stroke curves that could ever dip across the top border of the sky!)
    const dmPow = dm * dm;
    if (dmPow < 0.015) return;

    const W = ci.W, H = ci.H;
    const VORTEX_Z_NEAR = 18.0; // Strictly far in front of camera (> 0.5) so nothing ever wraps!

    ctx.save();
    if (glowB) glowB.save();

    // Panoramic 360° high-altitude swirling dark-indigo domain cloud bands + delicate cyan aurora mist
    const puffs = 28;
    for (let i = 0; i < puffs; i++) {
      const th = (i / puffs) * TAU + t * 0.038 + hash1(i * 17.3 + 4) * 0.16;
      const rad = lerp(240, 340, hash1(i * 31.7 + 2));
      const y = lerp(62, 138, hash1(i * 43.1 + 9)) + Math.sin(t * 0.8 + i) * 3.5;
      const p3 = [Math.cos(th) * rad, y, Math.sin(th) * rad];
      if (camDepth(ci, p3) < VORTEX_Z_NEAR) continue;

      const sp = projWorld(cam, p3);
      if (!Number.isFinite(sp.x) || !Number.isFinite(sp.y) || sp.z <= 0.5) continue;

      const rx = clamp(lerp(42, 92, hash1(i * 23.9 + 5)) * sp.scale, 18, 420);
      const ry = clamp(lerp(9, 22, hash1(i * 59.3 + 7)) * sp.scale, 6, 120);
      if (sp.x + rx < -80 || sp.x - rx > W + 80 || sp.y + ry < -80 || sp.y - ry > H + 80) continue;

      // Soft brooding dark-indigo swirling storm billow (pure lineless radial wash!)
      const cA = lerp(0.16, 0.30, hash1(i * 11.7 + 3)) * dmPow;
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.scale(1, Math.max(0.14, ry / Math.max(rx, 1)));
      const cg = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
      cg.addColorStop(0.00, `rgba(4, 9, 24, ${cA.toFixed(4)})`);
      cg.addColorStop(0.55, `rgba(9, 20, 48, ${(cA * 0.52).toFixed(4)})`);
      cg.addColorStop(1.00, 'rgba(9, 20, 48, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, TAU);
      ctx.fill();
      ctx.restore();

      // Subtle ethereal cyan-cobalt aurora ribbon wash on alternating high domain clouds
      if (glowB && i % 3 === 0) {
        const gA = 0.095 * dmPow;
        glowB.save();
        glowB.translate(sp.x, sp.y + ry * 0.35);
        glowB.scale(1, Math.max(0.10, (ry * 0.65) / Math.max(rx * 0.85, 1)));
        const gg = glowB.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx * 0.85);
        gg.addColorStop(0.00, `rgba(34, 182, 238, ${gA.toFixed(4)})`);
        gg.addColorStop(0.55, `rgba(22, 92, 184, ${(gA * 0.42).toFixed(4)})`);
        gg.addColorStop(1.00, 'rgba(22, 92, 184, 0)');
        glowB.fillStyle = gg;
        glowB.beginPath();
        glowB.arc(0, 0, rx * 0.85, 0, TAU);
        glowB.fill();
        glowB.restore();
      }
    }

    // Soft glowing zenith eye ONLY when camera tilts up enough to frame it cleanly
    const center = [0, 96, -24];
    if (ci.fwd[1] > 0.22 && camDepth(ci, center) > 12) {
      const cp = projWorld(cam, center);
      if (cp.z > 0.5 && cp.x > -320 && cp.x < W + 320 && cp.y > -240 && cp.y < H + 240 && glowB) {
        const rad = clamp(24 * cp.scale, 36, 280);
        const vg = glowB.createRadialGradient(cp.x, cp.y, rad * 0.18, cp.x, cp.y, rad * 1.35);
        vg.addColorStop(0.0, 'rgba(4, 10, 24, 0)');
        vg.addColorStop(0.45, `rgba(26, 158, 232, ${(0.16 * dmPow).toFixed(4)})`);
        vg.addColorStop(1.0, 'rgba(12, 48, 120, 0)');
        glowB.fillStyle = vg;
        glowB.beginPath();
        glowB.arc(cp.x, cp.y, rad * 1.35, 0, TAU);
        glowB.fill();
      }
    }

    ctx.restore();
    if (glowB) glowB.restore();
  }

  function drawMountainRing(ctx, glowB, cam, ci, layer, dm, storm, t) {
    const W = ci.W, H = ci.H;
    const cTop = lerpRGB(lerpRGB(layer.dayTop, [72, 86, 104], storm * 0.45), layer.domTop, dm);
    const cBot = lerpRGB(lerpRGB(layer.dayBot, [145, 158, 174], storm * 0.35), layer.domBot, dm);
    const cMist = lerpRGB(layer.mistDay, layer.mistDom, dm);

    ctx.save();
    // Draw each visible quad slice along the 360° mountain ring (seamless + near-plane clipped!)
    for (let i = 0; i < MNT_N; i++) {
      const ni = (i + 1) % MNT_N;
      const t0 = layer.ptsTop[i], t1 = layer.ptsTop[ni];
      const b1 = layer.ptsBot[ni], b0 = layer.ptsBot[i];

      // Quick frustum depth cull
      if (camDepth(ci, t0) < Z_NEAR && camDepth(ci, t1) < Z_NEAR &&
          camDepth(ci, b0) < Z_NEAR && camDepth(ci, b1) < Z_NEAR) continue;

      const poly = clipAndProjectPoly(cam, ci, [t0, t1, b1, b0], 1.5);
      if (!poly) continue;

      // Bounding-box viewport cull
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (let k = 0; k < poly.length; k++) {
        const px = poly[k].x, py = poly[k].y;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      if (maxX < -60 || minX > W + 60 || maxY < -60 || minY > H + 60) continue;

      const g = ctx.createLinearGradient(0, minY, 0, maxY);
      g.addColorStop(0.0, rgbStr(cTop));
      g.addColorStop(0.58, rgbStr(lerpRGB(cTop, cBot, 0.55)));
      g.addColorStop(1.0, rgbStr(cBot));

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(poly[0].x, poly[0].y);
      for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k].x, poly[k].y);
      ctx.closePath();
      ctx.fill();
    }

    // Soft lineless atmospheric valley mist ribbon separating mountain layers
    const mistY = layer.minH * 0.4 + 2;
    const mistDrift = t * 0.012;
    for (let i = 0; i < 24; i++) {
      const th = (i / 24) * TAU + mistDrift;
      const p3 = [Math.cos(th) * (layer.radius - 12), mistY, Math.sin(th) * (layer.radius - 12)];
      if (camDepth(ci, p3) < 12) continue;
      const sp = projWorld(cam, p3);
      const rx = 58 * sp.scale;
      const ry = 14 * sp.scale;
      if (sp.x + rx < -40 || sp.x - rx > W + 40 || sp.y + ry < -40 || sp.y - ry > H + 40) continue;

      const mg = ctx.createRadialGradient(sp.x, sp.y, ry * 0.1, sp.x, sp.y, Math.max(rx, 4));
      mg.addColorStop(0.0, rgbStr(cMist, layer.mistAlpha * 0.65));
      mg.addColorStop(0.55, rgbStr(cMist, layer.mistAlpha * 0.28));
      mg.addColorStop(1.0, rgbStr(cMist, 0));
      ctx.fillStyle = mg;
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.scale(1, Math.max(0.15, ry / Math.max(rx, 1)));
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(rx, 4), 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // ==========================================================================
  //  2. ARENA3D.drawPlateau(C, cam, t, env, craters)
  // ==========================================================================
  function drawPlateau(C, cam, t, env, craters) {
    const ctx = C.bg;
    const glowB = C.glowB;
    const ci = getCamInfo(cam);
    const W = ci.W, H = ci.H;
    const e = env || {};
    const dm = clamp(e.domainMix ?? 0, 0, 1);

    ctx.save();

    // --- A. Cliff Drop-Off Skirt (visible when camera isn't looking straight up) ---
    const lightDir = norm3([-0.55, 0.45, 0.7]);
    for (let i = 0; i < PLATEAU_SEG; i++) {
      const ni = (i + 1) % PLATEAU_SEG;
      const a = PLATEAU_RIM[i], b = PLATEAU_RIM[ni];
      const c = PLATEAU_SKIRT_BOT[ni], d = PLATEAU_SKIRT_BOT[i];

      // Outward face normal
      const mid = [(a[0] + b[0]) * 0.5, -5, (a[2] + b[2]) * 0.5];
      const nrm = norm3([mid[0], 0.12, mid[2]]);
      const viewDir = sub3(ci.pos, mid);
      if (dot3(nrm, viewDir) <= 0) continue; // Back-face cull far side of cliff

      const poly = clipAndProjectPoly(cam, ci, [a, b, c, d], Z_NEAR);
      if (!poly) continue;

      const lit = clamp(dot3(nrm, lightDir) * 0.5 + 0.5, 0, 1);
      const dayCliff = lerpRGB([74, 86, 102], [134, 146, 162], lit);
      const domCliff = lerpRGB([7, 13, 26], [24, 44, 70], lit);
      const colTop = lerpRGB(dayCliff, domCliff, dm);
      const colBot = lerpRGB([112, 128, 148], [6, 14, 28], dm);

      let minY = Infinity, maxY = -Infinity;
      for (let k = 0; k < poly.length; k++) {
        if (poly[k].y < minY) minY = poly[k].y;
        if (poly[k].y > maxY) maxY = poly[k].y;
      }
      const cg = ctx.createLinearGradient(0, minY, 0, Math.max(minY + 4, maxY));
      cg.addColorStop(0.0, rgbStr(colTop));
      cg.addColorStop(1.0, rgbStr(colBot));

      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(poly[0].x, poly[0].y);
      for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k].x, poly[k].y);
      ctx.closePath();
      ctx.fill();
    }

    // --- B. Stone Plateau Top Surface (y = 0) ---
    const topPoly = clipAndProjectPoly(cam, ci, PLATEAU_RIM, Z_NEAR);
    if (topPoly) {
      const centerP = camDepth(ci, [0, 0, 0]) > Z_NEAR ? projWorld(cam, [0, 0, 0]) : { x: W * 0.5, y: H * 0.65, scale: 60 };
      const radPx = clamp(PLATEAU_R * Math.max(12, centerP.scale), 240, 2600);

      // Stormy weathered atmospheric slate stone in daylight; deep midnight stone in domain
      const dayCtr = [188, 196, 206];
      const dayRim = [132, 142, 156];
      const domCtr = [28, 46, 70];
      const domRim = [10, 19, 34];

      const cCenter = lerpRGB(dayCtr, domCtr, dm);
      const cRim = lerpRGB(dayRim, domRim, dm);

      const pg = ctx.createRadialGradient(centerP.x, centerP.y, radPx * 0.04, centerP.x, centerP.y, radPx);
      pg.addColorStop(0.0, rgbStr(cCenter));
      pg.addColorStop(0.62, rgbStr(lerpRGB(cCenter, cRim, 0.52)));
      pg.addColorStop(1.0, rgbStr(cRim));

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(topPoly[0].x, topPoly[0].y);
      for (let k = 1; k < topPoly.length; k++) ctx.lineTo(topPoly[k].x, topPoly[k].y);
      ctx.closePath();
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.clip(); // Keep slab seams & cracks cleanly inside stone edge

      // --- C. Crisper Chiseled Fractured Stone Slabs (dual-edge stone relief + 3D perspective!) ---
      const seamDark = lerpRGB([48, 56, 68], [5, 11, 22], dm);
      const seamLit  = lerpRGB([224, 232, 240], [56, 152, 198], dm);
      const seamDarkAlpha = lerp(0.28, 0.42, dm);
      const seamLitAlpha  = lerp(0.24, 0.22, dm);

      // Concentric fractured stone rings with beveled chipped highlight edge
      const rings = [10, 21, 34, 46];
      for (let ri = 0; ri < rings.length; ri++) {
        const rr = rings[ri];
        const segs = 44;
        for (let s = 0; s < segs; s++) {
          if ((s + ri * 7) % 11 === 0) continue;
          const a0 = (s / segs) * TAU;
          const a1 = ((s + 1) / segs) * TAU;
          const j0 = (hash1(ri * 31 + s * 7.1) - 0.5) * 0.14;
          const j1 = (hash1(ri * 31 + ((s + 1) % segs) * 7.1) - 0.5) * 0.14;
          const pA = [Math.cos(a0) * (rr + j0), 0.008, Math.sin(a0) * (rr + j0)];
          const pB = [Math.cos(a1) * (rr + j1), 0.008, Math.sin(a1) * (rr + j1)];
          const seg = clipAndProjectSeg(cam, ci, pA, pB, Z_NEAR);
          if (!seg) continue;
          const sw = clamp((seg[0].scale + seg[1].scale) * 0.5 / 60, 0.65, 2.2);

          // Sunlit chipped slab bevel highlight
          ctx.strokeStyle = rgbStr(seamLit, seamLitAlpha);
          ctx.lineWidth = Math.max(0.9, 1.15 * sw);
          ctx.beginPath();
          ctx.moveTo(seg[0].x + 1.0, seg[0].y + 1.1);
          ctx.lineTo(seg[1].x + 1.0, seg[1].y + 1.1);
          ctx.stroke();

          // Crisp recessed stone seam
          ctx.strokeStyle = rgbStr(seamDark, seamDarkAlpha);
          ctx.lineWidth = Math.max(1.0, 1.55 * sw);
          ctx.beginPath();
          ctx.moveTo(seg[0].x, seg[0].y);
          ctx.lineTo(seg[1].x, seg[1].y);
          ctx.stroke();
        }
      }

      // Radial stone slab joints with chiseled bevel
      const spokes = 16;
      for (let si = 0; si < spokes; si++) {
        const ang = (si / spokes) * TAU + 0.11;
        const rStart = (si % 2 === 0) ? 10 : 21;
        const steps = 5;
        for (let k = 0; k < steps; k++) {
          const r0 = lerp(rStart, PLATEAU_R - 1, k / steps);
          const r1 = lerp(rStart, PLATEAU_R - 1, (k + 1) / steps);
          const seg = clipAndProjectSeg(cam, ci, [Math.cos(ang) * r0, 0.008, Math.sin(ang) * r0], [Math.cos(ang) * r1, 0.008, Math.sin(ang) * r1], Z_NEAR);
          if (!seg) continue;
          const sw = clamp((seg[0].scale + seg[1].scale) * 0.5 / 60, 0.65, 2.2);

          ctx.strokeStyle = rgbStr(seamLit, seamLitAlpha * 0.85);
          ctx.lineWidth = Math.max(0.8, 1.05 * sw);
          ctx.beginPath();
          ctx.moveTo(seg[0].x + 1.1, seg[0].y + 0.8);
          ctx.lineTo(seg[1].x + 1.1, seg[1].y + 0.8);
          ctx.stroke();

          ctx.strokeStyle = rgbStr(seamDark, seamDarkAlpha);
          ctx.lineWidth = Math.max(1.0, 1.5 * sw);
          ctx.beginPath();
          ctx.moveTo(seg[0].x, seg[0].y);
          ctx.lineTo(seg[1].x, seg[1].y);
          ctx.stroke();
        }
      }

      // Crisp ancient hairline weathering fractures + raised chipped lip
      const crackInk = lerpRGB([34, 42, 54], [4, 9, 18], dm);
      const crackLip = lerpRGB([226, 234, 244], [62, 168, 214], dm);
      for (let i = 0; i < AMBIENT_CRACKS.length; i++) {
        const ac = AMBIENT_CRACKS[i];
        for (let s = 0; s < ac.pts.length - 1; s++) {
          const seg = clipAndProjectSeg(cam, ci, ac.pts[s], ac.pts[s + 1], Z_NEAR);
          if (!seg) continue;
          ctx.strokeStyle = rgbStr(crackLip, ac.alpha * 0.85);
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(seg[0].x + 1.0, seg[0].y + 1.0);
          ctx.lineTo(seg[1].x + 1.0, seg[1].y + 1.0);
          ctx.stroke();

          ctx.strokeStyle = rgbStr(crackInk, ac.alpha * lerp(1.55, 1.85, dm));
          ctx.lineWidth = 1.45;
          ctx.beginPath();
          ctx.moveTo(seg[0].x, seg[0].y);
          ctx.lineTo(seg[1].x, seg[1].y);
          ctx.stroke();
        }
      }

      // --- D. Persistent Dynamic Impact Craters (stay cracked for rest of battle!) ---
      if (Array.isArray(craters) && craters.length > 0) {
        for (let i = 0; i < craters.length; i++) {
          const cr = craters[i];
          if (!cr || t < (cr.t0 ?? 0)) continue;
          drawCrater(ctx, glowB, cam, ci, cr, t, dm);
        }
      }

      ctx.restore();

      // Subtle rim highlight tracing ONLY genuine plateau cliff segments (never synthetic near-plane clip edge!)
      const rimCol = lerpRGB([218, 226, 236], [56, 186, 232], dm);
      ctx.strokeStyle = rgbStr(rimCol, lerp(0.42, 0.36, dm));
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (let i = 0; i < PLATEAU_SEG; i++) {
        const seg = clipAndProjectSeg(cam, ci, PLATEAU_RIM[i], PLATEAU_RIM[(i + 1) % PLATEAU_SEG], Z_NEAR);
        if (!seg) continue;
        ctx.moveTo(seg[0].x, seg[0].y);
        ctx.lineTo(seg[1].x, seg[1].y);
      }
      ctx.stroke();
    }

    // --- E. Swirling Low 3D Mist Sheets around outer rim ---
    const mistCol = lerpRGB([206, 214, 224], [32, 146, 192], dm);
    for (let i = 0; i < MIST_SHEETS.length; i++) {
      const ms = MIST_SHEETS[i];
      const th = ms.th + t * ms.speed;
      const p3 = [Math.cos(th) * ms.r, ms.y, Math.sin(th) * ms.r];
      if (camDepth(ci, p3) < 3) continue;
      const sp = projWorld(cam, p3);
      const rx = ms.rx * sp.scale;
      const ry = ms.ry * sp.scale;
      if (sp.x + rx < -60 || sp.x - rx > W + 60 || sp.y + ry < -60 || sp.y - ry > H + 60) continue;

      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.scale(1, Math.max(0.14, ry / Math.max(rx, 1)));
      const mg = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, Math.max(rx, 4));
      mg.addColorStop(0.0, rgbStr(mistCol, ms.alpha * lerp(0.95, 0.72, dm)));
      mg.addColorStop(0.55, rgbStr(mistCol, ms.alpha * 0.35));
      mg.addColorStop(1.0, rgbStr(mistCol, 0));
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(rx, 4), 0, TAU);
      ctx.fill();
      ctx.restore();

      if (dm > 0.15 && glowB && i % 3 === 0) {
        glowB.save();
        glowB.translate(sp.x, sp.y);
        glowB.scale(1, Math.max(0.14, ry / Math.max(rx, 1)));
        const gg = glowB.createRadialGradient(0, 0, 2, 0, 0, Math.max(rx * 0.8, 4));
        gg.addColorStop(0.0, `rgba(38, 196, 245, ${(0.12 * dm).toFixed(4)})`);
        gg.addColorStop(1.0, 'rgba(38, 196, 245, 0)');
        glowB.fillStyle = gg;
        glowB.beginPath();
        glowB.arc(0, 0, Math.max(rx * 0.8, 4), 0, TAU);
        glowB.fill();
        glowB.restore();
      }
    }

    ctx.restore();
  }

  function drawCrater(ctx, glowB, cam, ci, cr, t, dm) {
    const dt = Math.max(0, t - (cr.t0 ?? 0));
    const grow = smooth(0, 0.11, dt);
    const r = (cr.r || 3.0) * grow;
    if (r < 0.08) return;
    const cx = cr.x || 0;
    const cz = cr.z || 0;
    const seed = cr.seed ?? 1;

    const rimLitCol  = lerpRGB([224, 232, 240], [72, 168, 212], dm);
    const rimMidCol  = lerpRGB([134, 144, 158], [26, 46, 72], dm);
    const rimDarkCol = lerpRGB([54, 62, 74],    [8, 16, 30], dm);
    const pitDeepCol = lerpRGB([22, 27, 36],    [3, 6, 14], dm);
    const crackInk   = dm > 0.5 ? 'rgba(2, 5, 12, 0.96)' : 'rgba(12, 16, 24, 0.92)';
    const chipHiCol  = dm > 0.5 ? 'rgba(88, 192, 236, 0.52)' : 'rgba(236, 242, 248, 0.72)';

    // 1. Shattered Angular Rim Stone Plates (tilted chipped plates around crater — NOT a flat dark puddle!)
    const segs = 16;
    const rimOut = new Array(segs);
    const rimMid = new Array(segs);
    const rimIn  = new Array(segs);
    for (let i = 0; i < segs; i++) {
      const th = (i / segs) * TAU + (hash1(seed * 23 + i * 5.7) - 0.5) * 0.16;
      const jag = 0.78 + 0.42 * hash1(seed * 31 + i * 7.1);
      const rOuter = r * jag;
      const rLedge = rOuter * lerp(0.58, 0.74, hash1(seed * 47 + i * 11.3));
      const rCore  = rOuter * lerp(0.28, 0.44, hash1(seed * 61 + i * 13.7));
      // Subtle lifted lip along outer rim edge for 3D anime fractured relief
      const lift = r * 0.055 * (0.6 + 0.8 * hash1(seed * 19 + i * 9.3));
      rimOut[i] = [cx + Math.cos(th) * rOuter, 0.014, cz + Math.sin(th) * rOuter];
      rimMid[i] = [cx + Math.cos(th) * rLedge, 0.015 + lift, cz + Math.sin(th) * rLedge];
      rimIn[i]  = [cx + Math.cos(th) * rCore,  0.016, cz + Math.sin(th) * rCore];
    }

    ctx.save();
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'round';

    // Draw individual jagged radial fractured stone wedges with directional cel-shading!
    for (let i = 0; i < segs; i++) {
      const ni = (i + 1) % segs;
      const midAng = ((i + 0.5) / segs) * TAU;
      // Directional light from upper-left (-0.6, -0.8) so rim facets catch crisp chipped highlights
      const litDot = Math.cos(midAng) * -0.6 + Math.sin(midAng) * -0.8;

      const outerWedge = clipAndProjectPoly(cam, ci, [rimOut[i], rimOut[ni], rimMid[ni], rimMid[i]], Z_NEAR);
      if (outerWedge) {
        const wCol = litDot > 0.22 ? rimLitCol : (litDot > -0.35 ? rimMidCol : rimDarkCol);
        ctx.fillStyle = rgbStr(wCol, lerp(0.76, 0.84, dm));
        ctx.beginPath();
        ctx.moveTo(outerWedge[0].x, outerWedge[0].y);
        for (let k = 1; k < outerWedge.length; k++) ctx.lineTo(outerWedge[k].x, outerWedge[k].y);
        ctx.closePath();
        ctx.fill();

        // Crisp raised chipped highlight ridge along the uplifted middle ledge
        const ridgeSeg = clipAndProjectSeg(cam, ci, rimMid[i], rimMid[ni], Z_NEAR);
        if (ridgeSeg) {
          const sw = clamp((ridgeSeg[0].scale + ridgeSeg[1].scale) * 0.5 / 58, 0.55, 2.4);
          ctx.strokeStyle = litDot > -0.15 ? chipHiCol : crackInk;
          ctx.lineWidth = Math.max(1.0, 2.1 * sw);
          ctx.beginPath();
          ctx.moveTo(ridgeSeg[0].x, ridgeSeg[0].y);
          ctx.lineTo(ridgeSeg[1].x, ridgeSeg[1].y);
          ctx.stroke();
        }
      }

      // Inner depressed bevel descending into the broken pit
      const innerWedge = clipAndProjectPoly(cam, ci, [rimMid[i], rimMid[ni], rimIn[ni], rimIn[i]], Z_NEAR);
      if (innerWedge) {
        // Inner wall flips lighting relative to outer rim (sunken cavity!)
        const inCol = litDot < -0.15 ? rimMidCol : rimDarkCol;
        ctx.fillStyle = rgbStr(inCol, lerp(0.84, 0.90, dm));
        ctx.beginPath();
        ctx.moveTo(innerWedge[0].x, innerWedge[0].y);
        for (let k = 1; k < innerWedge.length; k++) ctx.lineTo(innerWedge[k].x, innerWedge[k].y);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 2. Jagged Sunken Impact Core Pit
    const corePoly = clipAndProjectPoly(cam, ci, rimIn, Z_NEAR);
    if (corePoly) {
      ctx.fillStyle = rgbStr(pitDeepCol, lerp(0.84, 0.92, dm));
      ctx.beginPath();
      ctx.moveTo(corePoly[0].x, corePoly[0].y);
      for (let i = 1; i < corePoly.length; i++) ctx.lineTo(corePoly[i].x, corePoly[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = crackInk;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // 3. Razor-Sharp Jagged Anime Fracture Cracks + Raised Chipped Highlight Edges + Cross-Spiderwebs!
    const rays = 13 + Math.floor(hash1(seed * 13.7) * 5);
    const glowHeat = Math.max(0, 1 - dt / 2.2);
    const isCyan = cr.color === 'cyan' || cr.color === 'blue' || (!cr.color && dm > 0.45);
    const emberCol = isCyan ? 'rgba(38, 220, 255,' : 'rgba(255, 68, 22,';
    const ringNodes1 = new Array(rays);
    const ringNodes2 = new Array(rays);

    for (let i = 0; i < rays; i++) {
      let ang = (i / rays) * TAU + (hash1(seed * 53 + i * 19.3) - 0.5) * 0.28;
      const maxLen = r * lerp(1.32, 2.35, hash1(seed * 71 + i * 11.7));
      const steps = 5;
      let px = cx + Math.cos(ang) * (r * 0.16);
      let pz = cz + Math.sin(ang) * (r * 0.16);

      for (let s = 0; s < steps; s++) {
        const frac = (s + 1) / steps;
        ang += (hash1(seed * 97 + i * 31 + s * 7.3) - 0.5) * 0.68;
        const stepLen = (maxLen - r * 0.16) / steps;
        const nx = px + Math.cos(ang) * stepLen;
        const nz = pz + Math.sin(ang) * stepLen;

        if (s === 0) ringNodes1[i] = [nx, 0.019, nz];
        if (s === 2) ringNodes2[i] = [nx, 0.019, nz];

        const seg = clipAndProjectSeg(cam, ci, [px, 0.019, pz], [nx, 0.019, nz], Z_NEAR);
        if (seg) {
          const scaleW = clamp((seg[0].scale + seg[1].scale) * 0.5 / 55, 0.5, 3.0);
          const baseW = Math.max(0.9, (1.25 - frac * 0.85) * 3.4 * scaleW);

          // Crisp raised chipped stone highlight edge hugging the fracture lip
          ctx.strokeStyle = chipHiCol;
          ctx.lineWidth = Math.max(0.7, baseW * 0.65);
          ctx.beginPath();
          ctx.moveTo(seg[0].x + 1.4, seg[0].y + 1.2);
          ctx.lineTo(seg[1].x + 1.4, seg[1].y + 1.2);
          ctx.stroke();

          // Sharp razor-tapered obsidian fracture fissure
          ctx.strokeStyle = crackInk;
          ctx.lineWidth = baseW;
          ctx.beginPath();
          ctx.moveTo(seg[0].x, seg[0].y);
          ctx.lineTo(seg[1].x, seg[1].y);
          ctx.stroke();

          // Hot recessed fissure glow vein right after slam
          if (glowHeat > 0.03 && glowB && s < 3) {
            glowB.save();
            glowB.globalCompositeOperation = 'lighter';
            glowB.strokeStyle = `${emberCol}${(glowHeat * (1 - frac * 0.62) * 0.58).toFixed(4)})`;
            glowB.lineWidth = Math.max(1.0, (1.0 - frac * 0.6) * 2.8 * scaleW);
            glowB.lineCap = 'round';
            glowB.beginPath();
            glowB.moveTo(seg[0].x, seg[0].y);
            glowB.lineTo(seg[1].x, seg[1].y);
            glowB.stroke();
            glowB.restore();
          }
        }

        // Sharp forked splinter cracks off mid-segments
        if ((s === 1 || s === 2) && hash1(seed * 41 + i * 17 + s * 9) > 0.30) {
          const bAng = ang + (hash1(seed * 29 + i * 13 + s * 5) > 0.5 ? 0.58 : -0.58);
          const bx = nx + Math.cos(bAng) * stepLen * 0.88;
          const bz = nz + Math.sin(bAng) * stepLen * 0.88;
          const bSeg = clipAndProjectSeg(cam, ci, [nx, 0.019, nz], [bx, 0.019, bz], Z_NEAR);
          if (bSeg) {
            const bScale = clamp(bSeg[0].scale / 55, 0.45, 2.2);
            ctx.strokeStyle = chipHiCol;
            ctx.lineWidth = Math.max(0.6, 0.95 * bScale);
            ctx.beginPath();
            ctx.moveTo(bSeg[0].x + 1.0, bSeg[0].y + 1.0);
            ctx.lineTo(bSeg[1].x + 1.0, bSeg[1].y + 1.0);
            ctx.stroke();

            ctx.strokeStyle = crackInk;
            ctx.lineWidth = Math.max(0.7, 1.55 * bScale);
            ctx.beginPath();
            ctx.moveTo(bSeg[0].x, bSeg[0].y);
            ctx.lineTo(bSeg[1].x, bSeg[1].y);
            ctx.stroke();
          }
        }
        px = nx; pz = nz;
      }
    }

    // Concentric spiderweb cross-fractures linking adjacent radial cracks
    for (let i = 0; i < rays; i++) {
      const ni = (i + 1) % rays;
      if (ringNodes1[i] && ringNodes1[ni] && hash1(seed * 113 + i * 7) > 0.25) {
        const s1 = clipAndProjectSeg(cam, ci, ringNodes1[i], ringNodes1[ni], Z_NEAR);
        if (s1) {
          const sc1 = clamp(s1[0].scale / 55, 0.45, 2.2);
          ctx.strokeStyle = chipHiCol;
          ctx.lineWidth = Math.max(0.6, 1.0 * sc1);
          ctx.beginPath();
          ctx.moveTo(s1[0].x + 1.1, s1[0].y + 1.0);
          ctx.lineTo(s1[1].x + 1.1, s1[1].y + 1.0);
          ctx.stroke();
          ctx.strokeStyle = crackInk;
          ctx.lineWidth = Math.max(0.8, 1.7 * sc1);
          ctx.beginPath();
          ctx.moveTo(s1[0].x, s1[0].y);
          ctx.lineTo(s1[1].x, s1[1].y);
          ctx.stroke();
        }
      }
      if (ringNodes2[i] && ringNodes2[ni] && hash1(seed * 137 + i * 11) > 0.48) {
        const s2 = clipAndProjectSeg(cam, ci, ringNodes2[i], ringNodes2[ni], Z_NEAR);
        if (s2) {
          ctx.strokeStyle = crackInk;
          ctx.lineWidth = Math.max(0.65, 1.15 * clamp(s2[0].scale / 55, 0.45, 2.0));
          ctx.beginPath();
          ctx.moveTo(s2[0].x, s2[0].y);
          ctx.lineTo(s2[1].x, s2[1].y);
          ctx.stroke();
        }
      }
    }

    // 4. Uplifted Jagged Rim Stone Shards & Chipped Debris (2-tone anime cel-shaded!)
    const chips = 12;
    for (let i = 0; i < chips; i++) {
      const ang = (i / chips) * TAU + hash1(seed * 83 + i * 23.1) * 0.45;
      const isUplifted = i < 7;
      const dist = r * (isUplifted ? lerp(0.68, 1.02, hash1(seed * 67 + i * 17.9)) : lerp(1.08, 1.62, hash1(seed * 67 + i * 17.9)));
      const p3 = [cx + Math.cos(ang) * dist, isUplifted ? 0.06 : 0.03, cz + Math.sin(ang) * dist];
      if (camDepth(ci, p3) < Z_NEAR) continue;
      const sp = projWorld(cam, p3);
      if (sp.z <= 0.5) continue;
      const sz = clamp(lerp(isUplifted ? 0.16 : 0.08, isUplifted ? 0.34 : 0.20, hash1(seed * 19 + i * 37)) * sp.scale, 1.8, 22);

      // Dark underside shadow + bright sunlit chipped top facet
      ctx.fillStyle = dm > 0.5 ? '#182840' : '#586474';
      ctx.strokeStyle = '#090d14';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(sp.x - sz, sp.y + sz * 0.32);
      ctx.lineTo(sp.x - sz * 0.25, sp.y - sz * 0.72);
      ctx.lineTo(sp.x + sz * 0.95, sp.y - sz * 0.16);
      ctx.lineTo(sp.x + sz * 0.42, sp.y + sz * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sunlit top highlight strip on each uplifted stone shard
      ctx.fillStyle = dm > 0.5 ? '#489ec8' : '#d2dae4';
      ctx.beginPath();
      ctx.moveTo(sp.x - sz * 0.85, sp.y + sz * 0.18);
      ctx.lineTo(sp.x - sz * 0.24, sp.y - sz * 0.65);
      ctx.lineTo(sp.x + sz * 0.78, sp.y - sz * 0.15);
      ctx.lineTo(sp.x - sz * 0.05, sp.y - sz * 0.08);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 5. Restrained Residual Core Glow on C.glowB (no blurry neon puddle!)
    if (glowHeat > 0.02 && glowB && camDepth(ci, [cx, 0.05, cz]) > Z_NEAR) {
      const cp = projWorld(cam, [cx, 0.05, cz]);
      if (cp.z > 0.5) {
        const gr = clamp(r * 0.72 * cp.scale, 14, 260);
        glowB.save();
        glowB.globalCompositeOperation = 'lighter';
        const gg = glowB.createRadialGradient(cp.x, cp.y, 2, cp.x, cp.y, gr);
        gg.addColorStop(0.0, `${emberCol}${(glowHeat * 0.28).toFixed(4)})`);
        gg.addColorStop(0.48, `${emberCol}${(glowHeat * 0.10).toFixed(4)})`);
        gg.addColorStop(1.0, `${emberCol}0)`);
        glowB.fillStyle = gg;
        glowB.beginPath();
        glowB.ellipse(cp.x, cp.y, gr, Math.max(5, gr * 0.40), 0, 0, TAU);
        glowB.fill();
        glowB.restore();
      }
    }
  }

  // ==========================================================================
  //  3. ARENA3D.drawBoulders(C, cam, t, boulders, opts)
  // ==========================================================================
  function drawBoulders(C, cam, t, boulders, opts) {
    if (!Array.isArray(boulders) || boulders.length === 0) return [];
    const ci = getCamInfo(cam);
    const o = opts || {};
    const dm = clamp(o.domainMix ?? 0, 0, 1);
    const deferred = !!o.deferred;
    const items = [];

    for (let i = 0; i < boulders.length; i++) {
      const b = boulders[i];
      if (!b) continue;
      const alpha = b.alpha ?? 1;
      if (alpha <= 0.01) continue;
      const pos = toArr(b.pos || [0, 1, 0]);
      const depth = camDepth(ci, pos);
      if (depth < Z_NEAR) continue;
      const screen = projWorld(cam, pos);
      const seed = b.seed ?? (i + 1) * 17.3;

      const drawFn = () => renderSingleBoulder(C, cam, ci, b, pos, alpha, seed, dm);
      items.push({ depth, screen, boulder: b, draw: drawFn });
    }

    // Sort back-to-front (largest depth drawn first)
    items.sort((a, b) => b.depth - a.depth);
    if (!deferred) {
      for (let i = 0; i < items.length; i++) items[i].draw();
    }
    return items;
  }

  function renderSingleBoulder(C, cam, ci, b, pos, alpha, seed, dm) {
    const ctx = C.fg;
    const glowF = C.glowF;

    // Parse size (scalar or [sx, sy, sz]) & rotation (scalar or [rx, ry, rz] or {x,y,z})
    let sx, sy, sz;
    if (Array.isArray(b.size)) { sx = b.size[0]; sy = b.size[1]; sz = b.size[2]; }
    else if (b.size && typeof b.size === 'object') { sx = b.size.x; sy = b.size.y; sz = b.size.z; }
    else { sx = sy = sz = (b.size ?? 0.8); }

    let rx = 0, ry = 0, rz = 0;
    if (Array.isArray(b.rot)) { rx = b.rot[0] || 0; ry = b.rot[1] || 0; rz = b.rot[2] || 0; }
    else if (b.rot && typeof b.rot === 'object') { rx = b.rot.x || 0; ry = b.rot.y || 0; rz = b.rot.z || 0; }
    else if (typeof b.rot === 'number') { ry = b.rot; rx = b.rot * 0.65; }

    // Ground contact shadow beneath floating boulders
    if (pos[1] > 0.08 && pos[1] < 16 && C.bg) {
      const hFade = clamp(1 - pos[1] / 16, 0, 1);
      const avgR = (sx + sz) * 0.55 * (1 + pos[1] * 0.06);
      drawContactShadow(C, cam, pos[0], pos[2], avgR, alpha * hFade * 0.42);
    }

    // Generate perturbed world-space vertices (anisotropic fractured-stone shaping, not D20!)
    const worldV = new Array(BASE_ICO_V.length);
    const projV = new Array(BASE_ICO_V.length);
    // Subtle per-seed fracture plane flattening makes rocks read like hand-drawn angular stone chunks
    const flatX = lerp(0.88, 1.22, hash1(seed * 7.3 + 1));
    const flatY = lerp(0.76, 1.12, hash1(seed * 13.1 + 2));
    const flatZ = lerp(0.86, 1.20, hash1(seed * 19.7 + 3));
    for (let i = 0; i < BASE_ICO_V.length; i++) {
      const bv = BASE_ICO_V[i];
      const jitter = 0.74 + 0.48 * hash1(seed * 29.7 + i * 11.3);
      const local = [bv[0] * sx * flatX * jitter, bv[1] * sy * flatY * jitter, bv[2] * sz * flatZ * jitter];
      const r = rotEuler(local, rx, ry, rz);
      const wp = [pos[0] + r[0], pos[1] + r[1], pos[2] + r[2]];
      if (camDepth(ci, wp) <= Z_NEAR) return; // Clean near-plane cull so no rock vertex wraps
      worldV[i] = wp;
      projV[i] = projWorld(cam, wp);
    }

    const lightDir = norm3([-0.45, 0.78, 0.42]);
    const dayLit = [174, 182, 194], dayMid = [104, 114, 128], dayShad = [40, 48, 60];
    const domLit = [62, 106, 142],  domMid = [26, 44, 68],    domShad = [9, 16, 30];

    const cLit  = lerpRGB(dayLit, domLit, dm);
    const cMid  = lerpRGB(dayMid, domMid, dm);
    const cShad = lerpRGB(dayShad, domShad, dm);

    // Evaluate front/back facing & cel-tone bucket for ALL 20 faces (needed for exact silhouette edges!)
    const isFront = new Array(BASE_ICO_F.length);
    const faceTone = new Array(BASE_ICO_F.length);
    const faceNdl = new Array(BASE_ICO_F.length);
    const faces = [];

    for (let i = 0; i < BASE_ICO_F.length; i++) {
      const f = BASE_ICO_F[i];
      const a = worldV[f[0]], bv = worldV[f[1]], c = worldV[f[2]];
      const nrm = norm3(cross3(sub3(bv, a), sub3(c, a)));
      const cent = [(a[0] + bv[0] + c[0]) / 3, (a[1] + bv[1] + c[1]) / 3, (a[2] + bv[2] + c[2]) / 3];
      const view = sub3(ci.pos, cent);
      const front = dot3(nrm, view) > 0;
      isFront[i] = front;
      const ndl = dot3(nrm, lightDir);
      faceNdl[i] = ndl;
      const tone = ndl > 0.28 ? 2 : (ndl > -0.18 ? 1 : 0);
      faceTone[i] = tone;

      if (!front) continue;
      const d = camDepth(ci, cent);
      if (d < Z_NEAR) continue;
      faces.push({ idx: i, f, d, ndl, tone });
    }
    if (faces.length === 0) return;
    faces.sort((a, b) => b.d - a.d);

    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const scalePx = clamp(projWorld(cam, pos).scale / 65, 0.55, 2.5);

    // Pass 1: Bold dark-ink outer silhouette backing ONLY along true silhouette edges (1 front + 1 back face!)
    // Plus a subtle silhouette pad behind all front faces so outer corners stay 100% seamless
    const silW = Math.max(2.4, 4.4 * scalePx);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = silW;
    ctx.beginPath();
    for (let e = 0; e < BASE_ICO_EDGES.length; e++) {
      const ed = BASE_ICO_EDGES[e];
      if (ed.f1 < 0) continue;
      if (isFront[ed.f0] !== isFront[ed.f1]) {
        const p0 = projV[ed.v0], p1 = projV[ed.v1];
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
      }
    }
    ctx.stroke();

    // Pass 2: Matte 3-tone anime cel-shaded faces — ZERO black internal triangle wireframe strokes!
    for (let i = 0; i < faces.length; i++) {
      const fc = faces[i];
      const p0 = projV[fc.f[0]], p1 = projV[fc.f[1]], p2 = projV[fc.f[2]];
      const col = fc.tone === 2 ? cLit : (fc.tone === 1 ? cMid : cShad);
      const fillCol = rgbStr(col);

      ctx.fillStyle = fillCol;
      // Micro same-color stroke seals sub-pixel anti-aliasing gaps between adjacent triangles cleanly!
      ctx.strokeStyle = fillCol;
      ctx.lineWidth = 0.9;

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Pass 3: Subtle hand-drawn stone ridge crease ONLY where light jumps strongly (cLit <-> cShad),
    // plus crisp dark outer silhouette ink outline & anime sky-rim highlight along lit outer edges!
    const chiselW = Math.max(0.9, 1.35 * scalePx);
    const outerW  = Math.max(1.6, 2.5 * scalePx);
    const rimCol  = b.rimCol || (dm > 0.5 ? 'rgba(64,220,255,0.62)' : 'rgba(236,244,252,0.62)');

    for (let e = 0; e < BASE_ICO_EDGES.length; e++) {
      const ed = BASE_ICO_EDGES[e];
      if (ed.f1 < 0) continue;
      const f0Front = isFront[ed.f0];
      const f1Front = isFront[ed.f1];
      const p0 = projV[ed.v0], p1 = projV[ed.v1];

      if (f0Front !== f1Front) {
        // True outer silhouette boundary: crisp anime ink contour
        ctx.strokeStyle = '#090d14';
        ctx.lineWidth = outerW;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        // Crisp rim highlight along sunlit upper outer boundary
        const frontFace = f0Front ? ed.f0 : ed.f1;
        if (faceNdl[frontFace] > 0.38) {
          ctx.strokeStyle = rimCol;
          ctx.lineWidth = Math.max(0.85, 1.25 * scalePx);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      } else if (f0Front && f1Front && Math.abs(faceTone[ed.f0] - faceTone[ed.f1]) >= 2) {
        // Sharp fractured stone step crease (ONLY between lit & deep shadow planes, NEVER full wireframe!)
        ctx.strokeStyle = dm > 0.5 ? 'rgba(5, 10, 22, 0.42)' : 'rgba(18, 24, 34, 0.34)';
        ctx.lineWidth = chiselW;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // ==========================================================================
  //  4. ARENA3D.drawContactShadow(C, cam, x, z, radius, alpha)
  // ==========================================================================
  function drawContactShadow(C, cam, x, z, radius, alpha) {
    const ctx = C.bg;
    if (!ctx) return;

    // Support both (C, cam, x, z, radius, alpha) AND (C, cam, pos3, radius, alpha)
    let sx, sz, rad, a, heightY = 0;
    if (x !== null && typeof x === 'object') {
      sx = vx(x); heightY = Math.max(0, vy(x)); sz = vz(x);
      rad = z ?? 0.9;
      a = radius ?? 0.55;
    } else {
      sx = x; sz = z;
      rad = radius ?? 0.9;
      a = alpha ?? 0.55;
    }

    const hAtten = clamp(1 - heightY / 14, 0.12, 1);
    const finalAlpha = clamp(a * hAtten, 0, 0.9);
    if (finalAlpha <= 0.01 || rad <= 0.02) return;

    const ci = getCamInfo(cam);
    const segs = 22;
    const outerPts = new Array(segs);
    const innerPts = new Array(segs);
    const rOut = rad * (1 + heightY * 0.08);
    const rIn = rOut * 0.58;

    for (let i = 0; i < segs; i++) {
      const th = (i / segs) * TAU;
      const ct = Math.cos(th), st = Math.sin(th);
      outerPts[i] = [sx + ct * rOut, 0.015, sz + st * rOut];
      innerPts[i] = [sx + ct * rIn, 0.016, sz + st * rIn];
    }

    const pOut = clipAndProjectPoly(cam, ci, outerPts, Z_NEAR);
    if (!pOut) return;

    ctx.save();
    // Soft outer penumbra
    ctx.fillStyle = `rgba(7, 10, 18, ${(finalAlpha * 0.36).toFixed(4)})`;
    ctx.beginPath();
    ctx.moveTo(pOut[0].x, pOut[0].y);
    for (let i = 1; i < pOut.length; i++) ctx.lineTo(pOut[i].x, pOut[i].y);
    ctx.closePath();
    ctx.fill();

    // Crisp grounded inner umbra
    const pIn = clipAndProjectPoly(cam, ci, innerPts, Z_NEAR);
    if (pIn) {
      ctx.fillStyle = `rgba(5, 8, 14, ${(finalAlpha * 0.62).toFixed(4)})`;
      ctx.beginPath();
      ctx.moveTo(pIn[0].x, pIn[0].y);
      for (let i = 1; i < pIn.length; i++) ctx.lineTo(pIn[i].x, pIn[i].y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  return {
    drawSkyAndMountains,
    drawPlateau,
    drawBoulders,
    drawContactShadow,
    PLATEAU_RADIUS: PLATEAU_R,
  };
})();
if (typeof globalThis !== 'undefined') globalThis.ARENA3D = ARENA3D;
