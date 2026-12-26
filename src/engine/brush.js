// brush.js — ink-brush drawing primitives for Canvas2D
'use strict';
const B = (() => {
  const { clamp, lerp, noise1, noise2, hash, rng, TAU } = U;

  const PAL = {
    ink: [21, 18, 15],
    inkSoft: [62, 56, 50],
    paper: [239, 230, 212],
    ver: [206, 72, 40],       // 朱砂 vermilion (Claude)
    verGlow: [255, 120, 62],
    azu: [36, 98, 150],       // 石青 azurite (Codex)
    azuGlow: [88, 200, 255],
    indigo: [14, 24, 44],
    gold: [232, 190, 110],
  };
  const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

  // tapered capsule between a(ra) and b(rb) — appended to current path
  function capsulePath(ctx, a, b, ra, rb) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d < Math.abs(ra - rb) + 1e-3) { const r = Math.max(ra, rb), p = ra > rb ? a : b; ctx.moveTo(p.x + r, p.y); ctx.arc(p.x, p.y, r, 0, TAU); return; }
    const th = Math.atan2(dy, dx), ph = Math.acos(clamp((ra - rb) / d, -1, 1));
    ctx.moveTo(a.x + Math.cos(th + ph) * ra, a.y + Math.sin(th + ph) * ra);
    ctx.arc(a.x, a.y, ra, th + ph, th + TAU - ph);
    ctx.arc(b.x, b.y, rb, th - ph, th + ph);
    ctx.closePath();
  }

  // variable-width stroke along polyline pts[{x,y}], w(i/(n-1)) -> half width
  function strokePoly(pts, wf) {
    const n = pts.length; const L = [], R = [];
    for (let i = 0; i < n; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(n - 1, i + 1)];
      let tx = p1.x - p0.x, ty = p1.y - p0.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const w = wf(n > 1 ? i / (n - 1) : 0);
      L.push({ x: pts[i].x - ty * w, y: pts[i].y + tx * w });
      R.push({ x: pts[i].x + ty * w, y: pts[i].y - tx * w });
    }
    return { L, R };
  }
  function fillStroke(ctx, pts, wf, roundCaps = true) {
    if (pts.length < 2) return;
    const { L, R } = strokePoly(pts, wf);
    ctx.moveTo(L[0].x, L[0].y);
    smoothThrough(ctx, L);
    const e = pts.length - 1;
    if (roundCaps) { const we = wf(1); if (we > 0.3) { const a = Math.atan2(R[e].y - L[e].y, R[e].x - L[e].x); ctx.arc(pts[e].x, pts[e].y, we, a + Math.PI, a, true); } else ctx.lineTo(R[e].x, R[e].y); }
    else ctx.lineTo(R[e].x, R[e].y);
    smoothThrough(ctx, R.slice().reverse(), true);
    if (roundCaps) { const w0 = wf(0); if (w0 > 0.3) { const a = Math.atan2(L[0].y - R[0].y, L[0].x - R[0].x); ctx.arc(pts[0].x, pts[0].y, w0, a + Math.PI, a, true); } }
    ctx.closePath();
  }
  // quadratic smoothing through points (assumes ctx is at pts[0] or will lineTo it)
  function smoothThrough(ctx, P, lineFirst) {
    if (lineFirst) ctx.lineTo(P[0].x, P[0].y);
    if (P.length < 3) { for (let i = 1; i < P.length; i++) ctx.lineTo(P[i].x, P[i].y); return; }
    for (let i = 1; i < P.length - 1; i++) { const mx = (P[i].x + P[i + 1].x) / 2, my = (P[i].y + P[i + 1].y) / 2; ctx.quadraticCurveTo(P[i].x, P[i].y, mx, my); }
    const l = P[P.length - 1]; ctx.lineTo(l.x, l.y);
  }

  // smooth closed blob through points
  function closedBlob(ctx, P) {
    const n = P.length;
    const m = (i) => ({ x: (P[i % n].x + P[(i + 1) % n].x) / 2, y: (P[i % n].y + P[(i + 1) % n].y) / 2 });
    const s = m(n - 1); ctx.moveTo(s.x, s.y);
    for (let i = 0; i < n; i++) { const e = m(i); ctx.quadraticCurveTo(P[i].x, P[i].y, e.x, e.y); }
    ctx.closePath();
  }

  // ink blot with noisy rim
  function blotPath(ctx, x, y, r, seed, rough = 0.35, n = 22) {
    const P = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; const k = 1 + rough * noise1(i * 0.9 + seed * 3.1, seed) + rough * 0.5 * (hash(seed * 97 + i) - 0.5); P.push({ x: x + Math.cos(a) * r * k, y: y + Math.sin(a) * r * k }); }
    closedBlob(ctx, P);
  }

  // dry brush (飞白): bristle streaks along a polyline. alpha in [0,1]
  function dryBrush(ctx, pts, width, color, alpha, seed, opts = {}) {
    const n = pts.length; if (n < 2) return;
    const bristles = opts.bristles || Math.max(5, Math.min(26, Math.round(width / 1.6)));
    const r = rng(seed * 7 + 3);
    const taper = opts.taper || ((u) => Math.sin(Math.PI * clamp(u * 1.1)) ** 0.6);
    // precompute tangents/normals
    const N = []; for (let i = 0; i < n; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(n - 1, i + 1)]; let tx = p1.x - p0.x, ty = p1.y - p0.y; const l = Math.hypot(tx, ty) || 1; N.push({ x: -ty / l, y: tx / l }); }
    ctx.lineCap = 'round';
    for (let b = 0; b < bristles; b++) {
      const off = (b / (bristles - 1) - 0.5) * 2; // -1..1
      const lw = width / bristles * r.range(0.8, 2.2);
      const gapSeed = r() * 100;
      const startU = Math.abs(off) * r.range(0, 0.25), endU = 1 - Math.abs(off) * r.range(0.05, 0.45) - r.range(0, 0.1);
      ctx.strokeStyle = rgba(color, alpha * r.range(0.55, 1));
      ctx.lineWidth = lw;
      ctx.beginPath(); let pen = false;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const dry = noise1(u * (opts.gapFreq || 9) + gapSeed, b) > (opts.dryness ?? 0.25) + Math.abs(off) * 0.15 - u * 0.3; // more breaks near tail
        const vis = u >= startU && u <= endU && !dry;
        const w = width * 0.5 * taper(u) * off;
        const x = pts[i].x + N[i].x * w, y = pts[i].y + N[i].y * w;
        if (vis) { if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y); } else pen = false;
      }
      ctx.stroke();
    }
  }

  // arc polyline helper
  function arcPts(cx, cy, r, a0, a1, n = 24, rFn) {
    const P = []; for (let i = 0; i <= n; i++) { const u = i / n, a = lerp(a0, a1, u), rr = rFn ? rFn(u) : r; P.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr }); } return P;
  }

  // ink splash: central blot + satellite droplets + streaks, directional
  function splash(ctx, x, y, r, seed, color, alpha, dir = null, spread = TAU) {
    const R = rng(seed);
    ctx.fillStyle = rgba(color, alpha);
    ctx.beginPath(); blotPath(ctx, x, y, r * 0.55, seed, 0.45); ctx.fill();
    const count = 18 + (r / 6 | 0);
    for (let i = 0; i < count; i++) {
      const a = dir === null ? R() * TAU : dir + (R() - 0.5) * spread;
      const d = r * (0.5 + Math.pow(R(), 0.7) * 1.6), s = r * 0.12 * Math.pow(R(), 1.5) + 0.6;
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      ctx.beginPath();
      if (R() < 0.45) { // streak toward the drop
        const q = { x: x + Math.cos(a) * d * 0.55, y: y + Math.sin(a) * d * 0.55 };
        fillStroke(ctx, [q, { x: px, y: py }], (u) => lerp(s * 0.3, s, u));
      } else blotPath(ctx, px, py, s, seed * 13 + i, 0.3, 10);
      ctx.fill();
    }
  }

  // big calligraphic stroke: heavy wet head, thinning body, tail bursting into flying-white bristles
  function bigStroke(ctx, pts, width, color, alpha, seed) {
    const R = rng(seed), n = pts.length;
    const prof = (u) => width * 0.5 * (u < 0.08 ? 0.75 + 0.5 * Math.sin(u / 0.08 * Math.PI / 2) : lerp(1.25, 0.7, (u - 0.08) / 0.92)) * (0.88 + 0.12 * noise1(u * 9, seed));
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = rgba(color, 1);
    const core = pts.slice(0, Math.max(2, Math.round(n * 0.84)));
    ctx.beginPath(); fillStroke(ctx, core, (u) => prof(u * 0.84) * (u > 0.8 ? 1 - (u - 0.8) * 2.5 : 1)); ctx.fill();
    // heavy head blot
    ctx.beginPath(); blotPath(ctx, pts[0].x + width * 0.2, pts[0].y, width * 0.5, seed, 0.3, 26); ctx.fill();
    ctx.restore();
    // bristle layer over the whole length, drier toward the tail
    const N = []; for (let i = 0; i < n; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(n - 1, i + 1)]; let tx = p1.x - p0.x, ty = p1.y - p0.y; const l = Math.hypot(tx, ty) || 1; N.push({ x: -ty / l, y: tx / l }); }
    ctx.save(); ctx.lineCap = 'round';
    for (let b = 0; b < 46; b++) {
      const off = R.range(-1, 1), lw = R.range(1.5, 6) * width / 200, gs = R() * 100, endU = R.range(0.75, 1.0);
      ctx.strokeStyle = rgba(color, alpha * R.range(0.6, 1)); ctx.lineWidth = lw; ctx.beginPath(); let pen = false;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1); if (u > endU) break;
        const dry = u > 0.6 && noise1(u * 14 + gs, b) > 0.55 - (u - 0.6) * 1.2;
        const w = prof(u) * off * (u > 0.7 ? 1 + (u - 0.7) * 0.6 : 1);
        const x = pts[i].x + N[i].x * w, y = pts[i].y + N[i].y * w;
        if (!dry) { if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y); } else pen = false;
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = rgba(color, 1);
    for (let i = 0; i < 18; i++) { const p = pts[Math.floor(R() * Math.min(5, n))]; ctx.beginPath(); blotPath(ctx, p.x - R.range(0, 1.2) * width, p.y + R.range(-1, 1) * width * 0.6, R.range(1, 7) * width / 90, seed * 5 + i, 0.4, 8); ctx.fill(); }
    ctx.restore();
  }

  return { PAL, rgba, mixc, capsulePath, strokePoly, fillStroke, smoothThrough, closedBlob, blotPath, dryBrush, arcPts, splash, bigStroke };
})();
