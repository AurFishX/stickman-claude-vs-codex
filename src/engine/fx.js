// fx.js — ink/glow effects: slash trails, ink bursts, shock rings, sparks, sigils, speed lines, dissolves, tags
'use strict';
const FX = (() => {
  const { clamp, lerp, smooth, noise1, hash, rng, TAU, E } = U;
  const { PAL, rgba } = B;

  // ---------- slash trail from weapon history ----------
  // fn: actor state fn ; t: action time ; opts: {len (s), color, glowCol, wpn, minSpeed, width, alpha}
  function slashTrail(ctx, gctx, fn, t, o = {}) {
    const N = o.n || 14, dt = (o.len || 0.13) / N;
    const tips = [], bases = [], rel = [];
    for (let k = 0; k <= N; k++) { const S = RIG.solve(fn(RIG.histT(fn, t, k * dt))); const L = RIG.weaponLine(S, o.wpn || 'sword', o); tips.push(L.tip); bases.push(L.base); rel.push({ x: L.tip.x - S.hip.x, y: L.tip.y - S.hip.y }); }
    // swing speed relative to the body (ignore pure translation such as dashes)
    let sp = 0; for (let k = 0; k < 3; k++) sp += Math.hypot(rel[k].x - rel[k + 1].x, rel[k].y - rel[k + 1].y); sp /= 3 * dt;
    const a = clamp((sp - (o.minSpeed || 900)) / 1400) * (o.alpha ?? 1);
    if (a <= 0.01) return 0;
    const inner = tips.map((p, k) => ({ x: lerp(bases[k].x, p.x, 0.35 + 0.5 * (k / N)), y: lerp(bases[k].y, p.y, 0.35 + 0.5 * (k / N)) }));
    ctx.save();
    const g = new Path2D();
    g.moveTo(tips[0].x, tips[0].y); for (let k = 1; k <= N; k++) g.lineTo(tips[k].x, tips[k].y);
    for (let k = N; k >= 0; k--) g.lineTo(inner[k].x, inner[k].y); g.closePath();
    ctx.globalAlpha = 0.5 * a; ctx.fillStyle = rgba(o.color || PAL.ink, 1); ctx.fill(g);
    ctx.globalAlpha = a;
    B.dryBrush(ctx, tips.slice(), (o.width || 16), o.color || PAL.ink, 0.95, o.seed || 3, { dryness: 0.05, taper: (u) => (1 - u) ** 0.7 * Math.min(1, u * 8 + 0.3), bristles: 14 });
    ctx.beginPath(); B.fillStroke(ctx, tips.slice(0, Math.ceil(N * 0.7)), (u) => (1 - u) * (o.width || 16) * 0.35); ctx.fill();
    ctx.restore();
    if (gctx) {
      gctx.save(); gctx.setTransform(ctx.getTransform()); gctx.globalAlpha = a;
      gctx.fillStyle = rgba(o.glowCol || PAL.verGlow, 0.9);
      gctx.beginPath(); B.fillStroke(gctx, tips, (u) => (1 - u) * (o.glowW || 5)); gctx.fill();
      gctx.restore();
    }
    return a;
  }

  // ---------- ink droplets burst (analytic particles) ----------
  function burst(ctx, t, t0, x, y, o = {}) {
    const age = t - t0; if (age < 0) return;
    const life = o.life || 0.9; if (age > life * 1.6) return;
    const R = rng(o.seed || 1), n = o.n || 40, drag = o.drag ?? 3.5, grav = o.grav ?? 900;
    const k = (1 - Math.exp(-drag * age)) / drag;
    for (let i = 0; i < n; i++) {
      const ang = (o.dir ?? 0) + (o.dir === undefined ? R() * TAU : (R() - 0.5) * (o.spread ?? TAU));
      const sp = (o.speed || 700) * (0.25 + Math.pow(R(), 0.6) * 0.95);
      const sz = (o.size || 6) * (0.3 + Math.pow(R(), 2.2) * 1.6);
      const l0 = life * R.range(0.5, 1.2);
      const gl = R();
      const vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp;
      const px = x + vx * k;
      let py = y + vy * k + 0.5 * grav * age * age * 0.6;
      let fade = 1 - smooth(l0 * 0.5, l0, age);
      if (o.floor !== undefined && py > o.floor) { fade *= 1 - smooth(o.floor, o.floor + 30, py); py = Math.min(py, o.floor + 30); }
      if (fade <= 0) continue;
      const cvx = vx * Math.exp(-drag * age), cvy = vy * Math.exp(-drag * age) + grav * age * 0.6;
      const v = Math.hypot(cvx, cvy);
      const s = sz * (0.6 + 0.4 * fade);
      ctx.globalAlpha = fade * (o.alpha ?? 1);
      ctx.fillStyle = rgba(o.color || PAL.ink, 1);
      ctx.beginPath();
      const st = (o.streak ?? 0.035) * v;
      if (st > s * 1.2) { const ux = cvx / v, uy = cvy / v; B.fillStroke(ctx, [{ x: px - ux * st, y: py - uy * st }, { x: px, y: py }], (u) => s * (0.25 + 0.75 * u)); }
      else B.blotPath(ctx, px, py, s, (o.seed || 1) * 31 + i, 0.35, 9);
      ctx.fill();
      if (o.glowCtx && gl < (o.glowFrac ?? 0.4)) { const gc = o.glowCtx; gc.setTransform(ctx.getTransform()); gc.globalAlpha = fade * 0.8; gc.fillStyle = rgba(o.glowCol || PAL.verGlow, 1); gc.beginPath(); gc.arc(px, py, s * 0.8, 0, TAU); gc.fill(); gc.globalAlpha = 1; }
    }
    ctx.globalAlpha = 1;
  }

  // ---------- expanding ink shock ring ----------
  function ring(ctx, gctx, t, t0, x, y, o = {}) {
    const age = t - t0, dur = o.dur || 0.45; if (age < 0 || age > dur) return;
    const u = age / dur, r = (o.r0 || 10) + (o.r1 || 300) * E.outExpo(u), sq = o.squash ?? 1;
    const pts = []; for (let i = 0; i <= 64; i++) { const a = (i / 64) * TAU + (o.rot || 0); const rr = r * (1 + 0.05 * noise1(i * 0.5, o.seed || 2)); pts.push({ x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr * sq }); }
    ctx.save(); ctx.globalAlpha = (1 - u) ** 1.2 * (o.alpha ?? 0.9);
    B.dryBrush(ctx, pts, (o.w || 24) * (1 - u * 0.7), o.color || PAL.ink, 1, o.seed || 2, { dryness: 0.1 + u * 0.4, taper: () => 1, gapFreq: 14 });
    ctx.restore();
    if (gctx && o.glowCol) { gctx.save(); gctx.setTransform(ctx.getTransform()); gctx.globalAlpha = (1 - u) ** 2 * (o.glowA ?? 0.8); gctx.strokeStyle = rgba(o.glowCol, 1); gctx.lineWidth = (o.gw || 6) * (1 - u); gctx.beginPath(); gctx.ellipse(x, y, r, r * sq, 0, 0, TAU); gctx.stroke(); gctx.restore(); }
  }

  // ---------- metal sparks (glow streaks) ----------
  function sparks(gctx, t, t0, x, y, o = {}) {
    const age = t - t0, life = o.life || 0.35; if (age < 0 || age > life) return;
    const R = rng(o.seed || 9), n = o.n || 26;
    gctx.save(); gctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = (o.dir ?? 0) + (o.dir === undefined ? R() * TAU : (R() - 0.5) * (o.spread || 2.5));
      const sp = (o.speed || 1400) * R.range(0.3, 1), l0 = life * R.range(0.4, 1);
      if (age > l0) continue;
      const d = sp * (1 - Math.exp(-5 * age)) / 5, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d + 300 * age * age;
      const len = sp * 0.025 * (1 - age / l0) + 4;
      gctx.strokeStyle = i % 3 ? rgba(o.col || [255, 220, 150], 1 - age / l0) : rgba([255, 255, 255], 1 - age / l0);
      gctx.lineWidth = (o.w || 2.6) * (1 - age / l0) + 0.6;
      gctx.beginPath(); gctx.moveTo(px, py); gctx.lineTo(px - Math.cos(a) * len, py - Math.sin(a) * len); gctx.stroke();
    }
    gctx.restore();
  }

  // ---------- spiky impact star (anime clash flash) ----------
  function star(gctx, ctx, t, t0, x, y, o = {}) {
    const age = t - t0, dur = o.dur || 0.18; if (age < 0 || age > dur) return;
    const u = age / dur, size = (o.size || 220) * (0.6 + 0.6 * E.outCubic(u)), n = o.n || 14;
    let R = rng(o.seed || 4);
    gctx.save(); gctx.globalAlpha = 1 - u;
    gctx.fillStyle = rgba(o.col || [255, 245, 225], 1);
    gctx.beginPath();
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + R() * 0.3 + (o.rot || 0); const l = size * R.range(0.35, 1.2) * (i % 2 ? 0.5 : 1), w = size * 0.035; gctx.moveTo(x + Math.cos(a + Math.PI / 2) * w, y + Math.sin(a + Math.PI / 2) * w); gctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); gctx.lineTo(x - Math.cos(a + Math.PI / 2) * w, y - Math.sin(a + Math.PI / 2) * w); }
    gctx.fill();
    gctx.beginPath(); gctx.arc(x, y, size * 0.12 * (1 - u), 0, TAU); gctx.fill();
    gctx.restore();
    if (ctx && o.inkSpikes) {
      R = rng((o.seed || 4) + 99);
      ctx.save(); ctx.globalAlpha = (1 - u) * 0.9; ctx.fillStyle = rgba(PAL.ink, 1); ctx.beginPath();
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.2 + R() * 0.3; const l = size * R.range(0.75, 1.25), w = size * 0.028; ctx.moveTo(x + Math.cos(a) * size * 0.5 + Math.cos(a + 1.57) * w, y + Math.sin(a) * size * 0.5 + Math.sin(a + 1.57) * w); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.lineTo(x + Math.cos(a) * size * 0.5 - Math.cos(a + 1.57) * w, y + Math.sin(a) * size * 0.5 - Math.sin(a + 1.57) * w); }
      ctx.fill(); ctx.restore();
    }
  }

  // ---------- screen-space speed / focus lines ----------
  function focusLines(ctx, t, cx, cy, o = {}) {
    const R = rng((o.seed || 5) + Math.floor(t * 15) * 7); // re-drawn on 2s
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = o.alpha ?? 0.8; ctx.fillStyle = rgba(o.color || PAL.ink, 1);
    const n = o.n || 70, r0 = o.r0 || 380;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, inner = r0 * R.range(0.8, 1.7), outer = 1600, w = R.range(1.5, 7) * (o.w || 1);
      const p1 = { x: cx + Math.cos(a) * inner, y: cy + Math.sin(a) * inner }, p2 = { x: cx + Math.cos(a) * outer, y: cy + Math.sin(a) * outer };
      B.fillStroke(ctx, [p1, p2], (u) => w * u, false);
    }
    ctx.fill();
    ctx.restore();
  }
  function speedLines(ctx, t, o = {}) {
    const W = CUES.W, H = CUES.H, R = rng((o.seed || 6) + Math.floor(t * 15) * 13);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = o.alpha ?? 0.5;
    const n = o.n || 40, ang = o.angle || 0, ca = Math.cos(ang), sa = Math.sin(ang);
    for (let i = 0; i < n; i++) {
      const x = R.range(-300, W + 100), y = R.range(o.y0 ?? 0, o.y1 ?? H), len = R.range(150, 700) * (o.len || 1), w = R.range(1, 5) * (o.w || 1);
      const pts = []; for (let s = 0; s <= 6; s++) { const u = s / 6; pts.push({ x: x + ca * len * u, y: y + sa * len * u }); }
      B.dryBrush(ctx, pts, w * 3, o.color || PAL.ink, 1, i + Math.floor(t * 15), { bristles: 4, dryness: 0.3 });
    }
    ctx.restore();
  }

  // ---------- Claude sigil: vermilion starburst (asterisk) inside an ensō ----------
  function sigilClaude(ctx, gctx, x, y, r, amt, t, o = {}) {
    if (amt <= 0) return;
    const R = rng(o.seed || 12), n = 12;
    const st = -1.9, en = st + TAU * 0.92 * E.outCubic(clamp(amt * 1.4));
    const pts = B.arcPts(x, y, r, st, en, 60, (u) => r * (1 + 0.03 * Math.sin(u * 9)));
    ctx.save(); ctx.globalAlpha = (o.alpha ?? 0.9) * clamp(amt * 2);
    B.dryBrush(ctx, pts, r * 0.13, PAL.ver, 1, 5, { dryness: 0.0, taper: (u) => Math.min(1, u * 6) * (1 - u * 0.6) });
    ctx.fillStyle = rgba(PAL.ver, 1); ctx.beginPath();
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (o.rot || 0) + R() * 0.1, l = r * R.range(0.55, 0.85) * E.outBack(clamp(amt * 1.3)), w = r * (o.rayW || 0.075), inr = o.inner || 0.08; const p0 = { x: x + Math.cos(a) * r * inr, y: y + Math.sin(a) * r * inr }, p1 = { x: x + Math.cos(a) * l, y: y + Math.sin(a) * l }; B.fillStroke(ctx, [p0, { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }, p1], (u) => w * (1 - u * 0.75)); }
    ctx.fill(); ctx.restore();
    if (gctx) {
      gctx.save(); gctx.setTransform(ctx.getTransform()); gctx.globalAlpha = (o.glowA ?? 0.35) * amt;
      gctx.fillStyle = rgba([255, 96, 50], 1); gctx.beginPath();
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (o.rot || 0), l = r * 0.75 * E.outBack(clamp(amt * 1.3)); B.fillStroke(gctx, [{ x, y }, { x: x + Math.cos(a) * l, y: y + Math.sin(a) * l }], (u) => r * 0.04 * (1 - u)); }
      gctx.fill(); gctx.restore();
    }
    if (o.text) ringText(ctx, x, y, r * 1.2, o.text, PAL.ver, 0.85 * amt, r * (o.textSize || 0.075), (o.rot || 0) * 0.3 + t * 0.2);
  }

  // ---------- Codex sigil: azure array (rings + hex knot + code glyph ring) ----------
  function sigilCodex(ctx, gctx, x, y, r, amt, t, o = {}) {
    if (amt <= 0) return;
    const sq = o.squash ?? 1, rot = (o.rot || 0) + t * (o.spin ?? 0.25);
    const grow = E.outCubic(clamp(amt * 1.3));
    const draw = (c, glow) => {
      c.save(); c.translate(x, y); c.scale(1, sq);
      c.strokeStyle = glow ? rgba(PAL.azuGlow, 0.9 * amt * (o.glowA ?? 1)) : rgba(o.ink || PAL.azu, 0.95 * amt);
      c.lineWidth = (glow ? 4 : 3) * r / 200;
      for (const k of [1, 0.86, 0.5]) {
        const a0 = rot * (k === 0.86 ? -1 : 1), a1 = a0 + TAU * clamp(amt * 1.5);
        if (glow) { c.beginPath(); c.arc(0, 0, r * k * grow, a0, a1); c.stroke(); }
        else B.dryBrush(c, B.arcPts(0, 0, r * k * grow, a0, a1, 48), (k === 1 ? 9 : 5) * r / 200, o.ink || PAL.azu, 0.95 * amt, 31 + k * 10, { dryness: 0.15, taper: (u) => Math.min(1, u * 12) * Math.min(1, (1 - u) * 12) + 0.2, bristles: 6 });
      }
      if (o.ticks !== false) { c.beginPath(); for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU - rot * 0.5; const l = i % 4 ? 0.04 : 0.09; c.moveTo(Math.cos(a) * r * 0.86 * grow, Math.sin(a) * r * 0.86 * grow); c.lineTo(Math.cos(a) * r * (0.86 + l) * grow, Math.sin(a) * r * (0.86 + l) * grow); } c.stroke(); }
      c.save(); c.rotate(-rot * 0.7);
      c.lineWidth = (glow ? 5 : 4) * r / 200;
      for (let i = 0; i < 6; i++) { c.save(); c.rotate((i / 6) * TAU); c.beginPath(); const w = r * 0.16 * grow, h = r * 0.42 * grow; c.roundRect(-w / 2 + r * 0.12 * grow, -h / 2, w, h, w / 2); c.stroke(); c.restore(); }
      c.restore();
      c.restore();
    };
    draw(ctx, false);
    if (gctx && (o.glowA ?? 1) > 0) { gctx.save(); gctx.setTransform(ctx.getTransform()); draw(gctx, true); gctx.restore(); }
    if (o.text) { ctx.save(); ctx.translate(x, y); ctx.scale(1, sq); ringText(ctx, 0, 0, r * 0.93, o.text, o.ink || PAL.azu, 0.9 * amt, r * 0.06, -rot * 0.5); ctx.restore();
      if (gctx && (o.glowA ?? 1) > 0) { gctx.save(); gctx.setTransform(ctx.getTransform()); gctx.translate(x, y); gctx.scale(1, sq); ringText(gctx, 0, 0, r * 0.93, o.text, PAL.azuGlow, 0.5 * amt * (o.glowA ?? 1), r * 0.06, -rot * 0.5); gctx.restore(); } }
  }

  function ringText(ctx, x, y, r, text, col, alpha, size, rot) {
    if (alpha <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.font = `600 ${size}px Menlo, monospace`; ctx.fillStyle = rgba(col, alpha); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const chars = [...text]; const step = TAU / chars.length;
    chars.forEach((ch, i) => { ctx.save(); ctx.rotate(i * step); ctx.translate(0, -r); ctx.fillText(ch, 0, 0); ctx.restore(); });
    ctx.restore();
  }

  // ---------- dissolve: figure breaks into drifting ink motes + wisps ----------
  const BONES = [['shF', 'elbF'], ['elbF', 'wrF'], ['shB', 'elbB'], ['elbB', 'wrB'], ['hipF', 'kneeF'], ['kneeF', 'ankF'], ['hipB', 'kneeB'], ['kneeB', 'ankB'], ['hip', 'chest'], ['chest', 'head'], ['hip', 'chest'], ['chest', 'head']];
  function dissolve(ctx, gctx, S, t, t0, o = {}) {
    const age = t - t0, life = o.life || 0.8; if (age < 0 || age > life) return;
    const R = rng(o.seed || 21);
    const n = o.n || 90, u = age / life;
    for (let i = 0; i < n; i++) {
      const b = BONES[i % BONES.length], k = R(); const a = S[b[0]], c = S[b[1]];
      const j1 = R.range(-9, 9), j2 = R.range(-9, 9);
      const px0 = lerp(a.x, c.x, k) + j1 * S.s, py0 = lerp(a.y, c.y, k) + j2 * S.s;
      const ang = (o.dir ?? -Math.PI / 2) + R.range(-1.5, 1.5), sp = R.range(60, 380) * (o.speed || 1);
      const sz = R.range(1.5, 6.5);
      const d = sp * (1 - Math.exp(-2.5 * age)) / 2.5;
      const sw = noise1(i * 1.3 + age * 3, 4) * 30 * u;
      const px = px0 + Math.cos(ang) * d + sw, py = py0 + Math.sin(ang) * d - 60 * age * age;
      const s = sz * S.s * (1 - u * 0.7), al = (1 - u) ** 1.3;
      ctx.globalAlpha = al; ctx.fillStyle = rgba(o.color || PAL.ver, 1);
      ctx.beginPath(); if (i % 3 === 0) { B.fillStroke(ctx, [{ x: px, y: py }, { x: px - Math.cos(ang) * s * 4 - sw * 0.2, y: py - Math.sin(ang) * s * 4 }], (q) => s * (1 - q * 0.8)); } else B.blotPath(ctx, px, py, s, i, 0.4, 8); ctx.fill();
      if (gctx && i % 4 === 0) { gctx.setTransform(ctx.getTransform()); gctx.globalAlpha = al * 0.9; gctx.fillStyle = rgba(o.glowCol || PAL.verGlow, 1); gctx.beginPath(); gctx.arc(px, py, s * 0.7, 0, TAU); gctx.fill(); }
    }
    ctx.globalAlpha = 1; if (gctx) gctx.globalAlpha = 1;
    ctx.save(); ctx.globalAlpha = (1 - u) * 0.6;
    for (let w = 0; w < 5; w++) { const st = S[['head', 'chest', 'hip', 'wrF', 'kneeF'][w]]; const pts = []; for (let k = 0; k <= 16; k++) { const q = k / 16; const ang = -Math.PI / 2 + Math.sin(q * 5 + w + age * 4) * 0.9; pts.push({ x: st.x + Math.cos(ang) * q * 90 * S.s * (0.4 + u) + w * 4, y: st.y - q * 120 * S.s * (0.3 + u) }); } B.dryBrush(ctx, pts, 5 * S.s, o.color || PAL.ver, 0.8, w + 7, { bristles: 5, dryness: 0.2 + u * 0.4 }); }
    ctx.restore();
  }

  // ---------- ground dust skid ----------
  function dust(ctx, t, t0, x, y, dir, o = {}) {
    burst(ctx, t, t0, x, y - 4, { n: o.n || 22, speed: o.speed || 420, dir: dir > 0 ? -Math.PI + 0.35 : -0.35, spread: 0.9, size: o.size || 5, color: o.color || PAL.inkSoft, life: o.life || 0.6, grav: 600, drag: 4, seed: o.seed || 3, streak: 0.02, alpha: 0.7 });
  }

  // ---------- small tech tag (code easter egg) ----------
  function tag(ctx, gctx, x, y, text, col, alpha, size = 15, o = {}) {
    if (alpha <= 0.01) return;
    const font = `${o.bold ? '600 ' : ''}${size}px Menlo, "SF Mono", monospace`;
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.font = font; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'middle';
    if (o.line) { ctx.strokeStyle = rgba(col, 0.8); ctx.lineWidth = 1.2 * (size / 15); ctx.beginPath(); ctx.moveTo(o.line.x, o.line.y); ctx.lineTo(x - (o.align === 'right' ? -6 : 6), y); ctx.stroke(); ctx.beginPath(); ctx.arc(o.line.x, o.line.y, 2.5 * (size / 15), 0, TAU); ctx.fillStyle = rgba(col, 1); ctx.fill(); }
    ctx.fillStyle = rgba(col, 1); ctx.fillText(text, x, y);
    ctx.restore();
    if (gctx && o.glow) { gctx.save(); gctx.setTransform(ctx.getTransform()); gctx.globalAlpha = alpha * o.glow; gctx.font = font; gctx.textAlign = o.align || 'left'; gctx.textBaseline = 'middle'; gctx.fillStyle = rgba(o.glowCol || col, 1); gctx.fillText(text, x, y); gctx.restore(); }
  }

  return { slashTrail, burst, ring, sparks, star, focusLines, speedLines, sigilClaude, sigilCodex, ringText, dissolve, dust, tag };
})();
