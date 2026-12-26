// background.js — procedural ink-wash landscape (山水), mist, ground, foreground framing,
// ambient motes and the Codex "pool domain" (靛青墨域).
'use strict';
const BG = (() => {
  const { clamp, lerp, smooth, noise1, noise2, fbm1, fbm2, hash, rng, TAU, E } = U;
  const { PAL, rgba } = B;
  const LW = 4400, LH = 1500, LY0 = 1150; // layer canvas size; layer y=0 at canvas row LY0
  const layers = [];
  let mistTex = null, cloudTex = null, groundStrokes = [], weapons = [], tufts = [], rocks = [], motes = [];

  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // ---- one ink-wash mountain layer: overlapping peaks, each with its own dark ridge + fading wash ----
  function mountainLayer(opt) {
    const c = makeCanvas(LW, LH), ctx = c.getContext('2d');
    const img = ctx.createImageData(LW, LH), d = img.data;
    const A = new Float32Array(LW * LH);
    const R = rng(opt.seed);
    const peaks = [];
    for (const cl of opt.clusters) {
      const n = cl.n || 4;
      for (let i = 0; i < n; i++) {
        const main = i === 0;
        peaks.push({ x: cl.x + (main ? 0 : R.range(-1, 1) * cl.spread), h: cl.h * (main ? 1 : R.range(0.45, 0.85)), w: cl.w * (main ? 1 : R.range(0.45, 0.9)), kl: R.range(opt.kMin || 0.8, opt.kMax || 1.9), kr: R.range(opt.kMin || 0.8, opt.kMax || 1.9), seed: R() * 1000, z: main ? 1 : R() });
      }
    }
    // back-to-front: smaller/lower first so the tall spire's ridge reads on top
    peaks.sort((a, b) => a.h - b.h);
    const col = opt.color;
    for (const pk of peaks) {
      const x0 = Math.max(0, Math.floor(pk.x - pk.w + LW / 2)), x1 = Math.min(LW - 1, Math.ceil(pk.x + pk.w + LW / 2));
      const depth = opt.depth * (0.8 + 0.4 * hash(pk.seed | 0));
      for (let px = x0; px <= x1; px++) {
        const x = px - LW / 2, u = (x - pk.x) / pk.w, au = Math.abs(u);
        if (au >= 1) continue;
        const k = u < 0 ? pk.kl : pk.kr;
        let h = pk.h * Math.pow(1 - au, k);
        h += (fbm1(x * 0.006, 3, pk.seed + 9) * 1.6 + fbm1(x * 0.02, 4, pk.seed) * 0.7 + Math.abs(fbm1(x * 0.07, 2, pk.seed + 3)) * 0.4) * opt.rough * Math.sqrt(1 - au) * (0.4 + h / pk.h);
        const r = -h;
        const slope = (pk.h * (Math.pow(1 - Math.min(0.999, Math.abs((x + 2 - pk.x) / pk.w)), k) - Math.pow(1 - Math.min(0.999, Math.abs((x - 2 - pk.x) / pk.w)), k))) / 4;
        const py0 = Math.max(0, Math.floor(r + LY0 - 2));
        for (let py = py0; py < LH; py++) {
          const y = py - LY0, dd = y - r;
          const edgeAA = clamp(dd + 1.2);
          let body = Math.exp(-dd / depth);
          const tex = 0.55 + 0.45 * fbm2(x * 0.007, y * 0.01, 4, opt.seed + 3);
          const cun = 0.7 + 0.3 * noise2(x * 0.11 + slope * dd * 0.06, y * 0.006, opt.seed + 7); // 皴 striation along the slope
          const edge = Math.exp(-dd / opt.edgeW) * opt.edge * (0.75 + 0.5 * noise1(x * 0.05, pk.seed | 0));
          const side = (u > 0 ? 0.3 : 0.0) * clamp(dd / 30); // right faces lighter (light from left)
          let a = (body * tex * cun * (1 - side) + edge) * opt.alpha;
          a *= 1 - smooth(opt.fadeY0, opt.fadeY1, y + noise1(x * 0.004, 2) * 40);
          a = clamp(a) * edgeAA;
          if (a <= 0.003) { if (dd > depth * 3) break; continue; }
          const i = py * LW + px;
          A[i] = a + A[i] * (1 - a);
        }
      }
    }
    for (let i = 0; i < LW * LH; i++) { const a = A[i]; if (a <= 0.003) continue; const j = i * 4; d[j] = col[0]; d[j + 1] = col[1]; d[j + 2] = col[2]; d[j + 3] = a * 255; }
    ctx.putImageData(img, 0, 0);
    if (opt.pines) { ctx.save(); ctx.translate(LW / 2, LY0); for (const pn of opt.pines) pine(ctx, pn.x, pn.y, pn.s || 1, opt.seed + pn.x, col, opt.alpha); ctx.restore(); }
    return { canvas: c, p: opt.p, y: opt.y || 0 };
  }

  function pine(ctx, x, y, s, seed, col, alpha) {
    const R = rng(seed | 0);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = rgba(col, alpha);
    const lean = R.range(-0.5, 0.5); const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push({ x: Math.sin(u * 2.4 + lean) * 10 + lean * 34 * u, y: -u * 80 }); }
    ctx.beginPath(); B.fillStroke(ctx, pts, (u) => lerp(3.6, 1.2, u)); ctx.fill();
    for (let k = 0; k < 6; k++) {
      const u = 0.3 + k * 0.13, tp = pts[Math.min(10, Math.round(u * 10))]; const dir = k % 2 ? 1 : -1;
      const cx = tp.x + dir * R.range(6, 24), cy = tp.y - R.range(0, 5), w = R.range(16, 28) * (1.2 - u * 0.5);
      ctx.beginPath(); ctx.ellipse(cx, cy, w, w * 0.26, R.range(-0.15, 0.15), 0, TAU); ctx.fill();
      ctx.beginPath(); for (let j = 0; j < 16; j++) { const a = R.range(-Math.PI, 0), rr = w * R(); ctx.rect(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.4 - 1, 1.2, 4); } ctx.fill();
    }
    ctx.restore();
  }

  function noiseTex(w, h, fn) { const c = makeCanvas(w, h), ctx = c.getContext('2d'), img = ctx.createImageData(w, h), d = img.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, b, a] = fn(x, y); const i = (y * w + x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a; } ctx.putImageData(img, 0, 0); return c; }

  function init() {
    layers.length = 0;
    layers.push(mountainLayer({ seed: 11, p: 0.1, y: -40, color: [100, 112, 126], alpha: 0.3, depth: 170, edge: 0.22, edgeW: 4, rough: 40, fadeY0: -240, fadeY1: -30, kMin: 0.7, kMax: 1.3,
      clusters: [{ x: -1700, h: 300, w: 700, n: 2, spread: 400 }, { x: -500, h: 420, w: 560, n: 2, spread: 300 }, { x: 700, h: 360, w: 760, n: 3, spread: 450 }, { x: 1800, h: 330, w: 600, n: 2, spread: 350 }] }));
    layers.push(mountainLayer({ seed: 23, p: 0.24, y: 20, color: [58, 60, 64], alpha: 0.6, depth: 130, edge: 0.4, edgeW: 3.5, rough: 40, fadeY0: -210, fadeY1: 10, kMin: 0.9, kMax: 1.7,
      clusters: [{ x: -1500, h: 520, w: 330, n: 3, spread: 260 }, { x: 380, h: 700, w: 300, n: 3, spread: 250 }, { x: 1650, h: 480, w: 360, n: 2, spread: 260 }] }));
    layers.push(mountainLayer({ seed: 37, p: 0.46, y: 120, color: [30, 28, 26], alpha: 0.86, depth: 100, edge: 0.6, edgeW: 3, rough: 34, fadeY0: -160, fadeY1: 50, kMin: 1.0, kMax: 1.9,
      clusters: [{ x: -1350, h: 560, w: 220, n: 3, spread: 170 }, { x: 1450, h: 600, w: 230, n: 3, spread: 180 }, { x: 60, h: 150, w: 520, n: 2, spread: 300 }],
      pines: [{ x: -1352, y: -548, s: 1.2 }, { x: 1440, y: -590, s: 1.1 }] }));
    mistTex = noiseTex(1024, 256, (x, y) => { const v = 0.5 + 0.5 * fbm2(x * 0.006, y * 0.02, 4, 4); const band = Math.exp(-Math.pow((y - 128) / 64, 2)); const ex = Math.min(1, x / 160, (1024 - x) / 160); const a = clamp(band * (v * 1.5 - 0.2)) * clamp(ex); return [PAL.paper[0], PAL.paper[1], PAL.paper[2], a * 255]; });
    cloudTex = noiseTex(1024, 1024, (x, y) => { const v = fbm2(x * 0.004, y * 0.004, 5, 17), w = fbm2(x * 0.004 + v * 2.2, y * 0.004 - v * 2.2, 5, 19); const a = clamp(w * 1.6 + 0.25); return [8, 14, 26, a * 255]; });
    const R = rng(77); groundStrokes = [];
    for (let i = 0; i < 120; i++) { const y = Math.pow(R(), 1.8) * 360 + 10, x = R.range(-2800, 2800), len = R.range(60, 260) * (1 + y / 200), pts = []; for (let s = 0; s <= 10; s++) { const u = s / 10; pts.push({ x: x + u * len, y: y + Math.sin(u * 3 + i) * 3 }); } groundStrokes.push({ pts, w: R.range(2, 7) * (1 + y / 120), a: R.range(0.2, 0.5) * (1 - y / 500), seed: i }); }
    tufts = []; for (let i = 0; i < 90; i++) tufts.push({ x: R.range(-2600, 2600), s: R.range(0.6, 1.4), seed: i * 7 + 1 });
    rocks = []; for (let i = 0; i < 26; i++) rocks.push({ x: R.range(-2600, 2600), y: R.range(4, 30), s: R.range(3, 9), seed: i * 13 + 5 });
    motes = []; for (let i = 0; i < 70; i++) motes.push({ x: R(), y: R(), z: R.range(0.3, 1.6), s: R.range(1, 4), ph: R() * TAU, sp: R.range(0.3, 1) });
    const W2 = rng(91); weapons = [];
    for (let i = 0; i < 70; i++) weapons.push({ x: W2.range(-2200, 2400), y: 0, z: Math.pow(W2(), 1.6) * 0.75 + 0.2, a: Math.PI / 2 + W2.range(-0.3, 0.3), kind: W2() < 0.5 ? 'sword' : W2() < 0.6 ? 'spear' : 'halberd', len: W2.range(110, 200), ph: W2() * TAU });
  }

  // ---------------------------------------------------------------- drawing
  function camT(ctx, cam, p) {
    const s = p >= 1 ? cam.zoom * Math.pow(cam.zoom, (p - 1) * 0.6) : Math.pow(cam.zoom, p);
    const W = CUES.W, H = CUES.H;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(W / 2, H / 2); ctx.rotate(cam.rot * Math.min(1, p)); ctx.scale(s, s); ctx.translate(-cam.x * p, -cam.y * p);
  }

  function groundTop(x) { return fbm1(x * 0.003, 3, 5) * 6 * smooth(500, 1400, Math.abs(x)); }

  function tuft(ctx, x, y, s, seed) {
    const R = rng(seed); ctx.beginPath();
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + R.range(-0.9, 0.9), l = R.range(8, 22) * s, bend = R.range(-0.5, 0.5); const p0 = { x: x + R.range(-6, 6) * s, y }, p1 = { x: p0.x + Math.cos(a) * l * 0.5 + bend * 4, y: y + Math.sin(a) * l * 0.5 }, p2 = { x: p0.x + Math.cos(a + bend) * l, y: y + Math.sin(a + bend) * l }; B.fillStroke(ctx, [p0, p1, p2], (u) => (1 - u) * 1.6 * s + 0.2, false); }
    ctx.fill();
  }

  function drawGround(ctx, cam, t, o = {}) {
    camT(ctx, cam, 1);
    const top = new Path2D(); top.moveTo(-3400, 1200);
    for (let x = -3400; x <= 3400; x += 40) top.lineTo(x, groundTop(x));
    top.lineTo(3400, 1200); top.closePath();
    // opaque base hides distant layers, then wash
    ctx.fillStyle = 'rgb(228,218,198)'; ctx.fill(top);
    const g = ctx.createLinearGradient(0, -2, 0, 260);
    g.addColorStop(0, rgba(PAL.ink, 0.7)); g.addColorStop(0.08, rgba(PAL.ink, 0.32)); g.addColorStop(0.35, rgba(PAL.inkSoft, 0.12)); g.addColorStop(1, rgba(PAL.inkSoft, 0.04));
    ctx.fillStyle = g; ctx.fill(top);
    const rim = []; for (let x = -3200; x <= 3200; x += 30) rim.push({ x, y: groundTop(x) + 2 });
    B.dryBrush(ctx, rim, 12, PAL.ink, 0.9, 5, { dryness: -0.2, bristles: 14, taper: () => 1 });
    for (const s of groundStrokes) B.dryBrush(ctx, s.pts, s.w, PAL.ink, s.a * 0.5, s.seed, { dryness: 0.25, bristles: 6 });
    ctx.fillStyle = rgba(PAL.ink, 0.85);
    for (const r of rocks) { ctx.beginPath(); B.blotPath(ctx, r.x, r.y, r.s, r.seed, 0.35, 10); ctx.fill(); }
    ctx.fillStyle = rgba(PAL.ink, 0.9);
    for (const tf of tufts) tuft(ctx, tf.x, groundTop(tf.x) + 1, tf.s, tf.seed);
  }

  function drawMist(ctx, cam, t, p, y, alpha, speed, seed, h = 320) {
    camT(ctx, cam, p);
    ctx.globalAlpha = alpha;
    const w = 2800, off = ((t * speed + seed * 700) % w + w) % w;
    for (let k = -2; k <= 2; k++) ctx.drawImage(mistTex, -w * 1.5 + off + k * w, y - h / 2, w, h);
    ctx.globalAlpha = 1;
  }

  function draw(ctx, cam, t, st = {}) {
    const W = CUES.W, H = CUES.H;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    // pale vermilion sun, low and soft
    camT(ctx, cam, 0.04);
    const sg = ctx.createRadialGradient(380, -470, 10, 380, -470, 110); sg.addColorStop(0, 'rgba(196,92,56,0.22)'); sg.addColorStop(0.8, 'rgba(196,92,56,0.16)'); sg.addColorStop(1, 'rgba(196,92,56,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(380, -470, 110, 0, TAU); ctx.fill();
    for (let i = 0; i < layers.length; i++) {
      const L = layers[i];
      camT(ctx, cam, L.p);
      ctx.drawImage(L.canvas, -LW / 2, -LY0 + L.y);
      drawMist(ctx, cam, t, L.p + 0.03, L.y - 60 + i * 20, 0.95, 5 + i * 5, i, 360);
    }
    drawMist(ctx, cam, t, 0.7, -30, 0.8, 14, 9, 260);
    drawGround(ctx, cam, t);
  }

  // foreground framing: blurred dark rocks/grass close to camera (drawn on top of the fg layer)
  function drawForeground(ctx, cam, t, amt = 1) {
    if (amt <= 0) return;
    camT(ctx, cam, 1.45);
    ctx.save(); ctx.globalAlpha = 0.6 * amt; ctx.filter = `blur(${Math.round(3 + cam.zoom * 2)}px)`;
    ctx.fillStyle = rgba(PAL.ink, 1);
    const R = rng(5);
    ctx.beginPath();
    for (const side of [-1, 1]) {
      for (let k = 0; k < 26; k++) {
        const x = side * (820 + R.range(0, 900)), y = 120 + R.range(0, 60), l = R.range(120, 320), bend = side * R.range(0.1, 0.5) + Math.sin(t * 1.3 + k) * 0.05;
        const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push({ x: x + Math.sin(u * bend * 2.2) * l * 0.5 * side * -1, y: y - u * l }); }
        B.fillStroke(ctx, pts, (u) => (1 - u) * 6 + 0.5, false);
      }
    }
    ctx.fill();
    ctx.restore();
  }

  // ambient drifting ink motes (screen-space with depth)
  function drawMotes(ctx, cam, t, col = PAL.ink, amt = 1) {
    if (amt <= 0) return;
    const W = CUES.W, H = CUES.H;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const m of motes) {
      const px = ((m.x * W * 1.3 - t * 60 * m.sp * m.z - cam.x * 0.4 * m.z) % (W * 1.3) + W * 1.3) % (W * 1.3) - W * 0.15;
      const py = ((m.y * H + Math.sin(t * m.sp + m.ph) * 30 - cam.y * 0.3 * m.z) % H + H) % H;
      ctx.globalAlpha = (0.25 + 0.35 * m.z / 1.6) * amt; ctx.fillStyle = rgba(col, 1);
      ctx.beginPath(); ctx.arc(px, py, m.s * m.z, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // Codex domain: indigo ink wash spreading from a centre (world coords) — drawn over landscape
  function drawDomain(ctx, gctx, cam, t, dom) {
    if (!dom || dom.amt <= 0) return;
    const W = CUES.W, H = CUES.H;
    camT(ctx, cam, 1);
    const r = dom.r;
    ctx.save();
    const path = new Path2D(); const n = 120;
    for (let i = 0; i <= n; i++) { const a = (i / n) * TAU; const k = 1 + 0.08 * noise1(i * 0.3 + t * 1.5, 3) + 0.04 * noise1(i * 1.3 - t * 4, 4); const x = dom.cx + Math.cos(a) * r * k, y = dom.cy + Math.sin(a) * r * k * 0.9; i ? path.lineTo(x, y) : path.moveTo(x, y); }
    path.closePath();
    ctx.clip(path);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // dyed-paper indigo wash, darker toward the edges
    const g = ctx.createRadialGradient(W * 0.6, H * 0.4, 80, W * 0.5, H * 0.5, W * 0.8);
    g.addColorStop(0, `rgba(104,128,156,${0.86 * dom.amt})`); g.addColorStop(0.6, `rgba(70,92,122,${0.9 * dom.amt})`); g.addColorStop(1, `rgba(40,54,78,${0.94 * dom.amt})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // dark ink clouds swirling (multiply-like: plain dark alpha)
    for (let k = 0; k < 2; k++) {
      ctx.save(); ctx.translate(W / 2 - cam.x * 0.12, H / 2 - cam.y * 0.12); ctx.rotate(t * (k ? -0.04 : 0.03) + k * 2); ctx.globalAlpha = (k ? 0.35 : 0.45) * dom.amt; const s = 2600 + k * 700; ctx.drawImage(cloudTex, -s / 2, -s / 2, s, s); ctx.restore();
    }
    // 无限剑制 homage: countless blades planted in the ground, receding into ink mist
    camT(ctx, cam, 1);
    for (const wp of weapons) {
      const z = wp.z, L = wp.len * (0.45 + z * 0.75), x = wp.x, ang = (wp.a - Math.PI / 2) * 0.8, ca = Math.sin(ang), sa = -Math.cos(ang);
      const butt = { x, y: 6 - z * 4 }, top = { x: x + ca * L, y: butt.y + sa * L }, pd = { x: -sa, y: ca };
      ctx.fillStyle = `rgba(${lerp(70, 14, z)},${lerp(90, 24, z)},${lerp(118, 40, z)},${(0.35 + 0.6 * z) * dom.amt})`;
      ctx.beginPath();
      if (wp.kind === 'sword') { const w = 3 + z * 4; const g = { x: lerp(butt.x, top.x, 0.72), y: lerp(butt.y, top.y, 0.72) }; ctx.moveTo(butt.x - pd.x * w * 0.3, butt.y - pd.y * w * 0.3); ctx.lineTo(butt.x + pd.x * w * 0.3, butt.y + pd.y * w * 0.3); ctx.lineTo(g.x + pd.x * w, g.y + pd.y * w); ctx.lineTo(g.x - pd.x * w, g.y - pd.y * w); ctx.closePath(); B.capsulePath(ctx, { x: g.x + pd.x * 13 * (0.6 + z), y: g.y + pd.y * 13 * (0.6 + z) }, { x: g.x - pd.x * 13 * (0.6 + z), y: g.y - pd.y * 13 * (0.6 + z) }, 2 + z, 2 + z); B.capsulePath(ctx, g, top, 2 + z, 2.6 + z); }
      else { B.capsulePath(ctx, butt, top, 1.4 + z, 1.4 + z); const h = { x: top.x + ca * 20 * (0.6 + z), y: top.y + sa * 20 * (0.6 + z) }; ctx.moveTo(h.x, h.y); ctx.lineTo(top.x + pd.x * 6, top.y + pd.y * 6); ctx.lineTo(top.x - pd.x * 6, top.y - pd.y * 6); ctx.closePath(); if (wp.kind === 'halberd') { ctx.moveTo(top.x, top.y); ctx.quadraticCurveTo(top.x + pd.x * 22, top.y + pd.y * 22, top.x + pd.x * 16 - ca * 16, top.y + pd.y * 16 - sa * 16); ctx.closePath(); } }
      ctx.fill();
    }
    // ground in the domain: deep indigo plane with a pale horizon line
    camT(ctx, cam, 1);
    const fg = ctx.createLinearGradient(0, -2, 0, 420); fg.addColorStop(0, `rgba(30,44,66,${0.95 * dom.amt})`); fg.addColorStop(0.3, `rgba(58,78,106,${0.9 * dom.amt})`); fg.addColorStop(1, `rgba(74,96,124,${0.85 * dom.amt})`);
    ctx.fillStyle = fg; ctx.fillRect(-5000, 0, 10000, 1400);
    const hz = []; for (let x = -3000; x <= 3000; x += 40) hz.push({ x, y: 2 }); B.dryBrush(ctx, hz, 8, [10, 16, 28], 0.8 * dom.amt, 3, { dryness: -0.1, bristles: 10, taper: () => 1 });
    ctx.restore();
    // ink front: dark ragged bleeding edge + faint azure light
    if (dom.rim > 0) {
      camT(ctx, cam, 1); ctx.save(); ctx.lineWidth = 26; ctx.strokeStyle = `rgba(14,20,34,${0.75 * dom.rim})`; ctx.stroke(path); ctx.lineWidth = 60; ctx.strokeStyle = `rgba(14,20,34,${0.25 * dom.rim})`; ctx.stroke(path); ctx.restore();
    }
  }

  return { init, draw, drawDomain, drawGround, drawForeground, drawMotes, camT, groundTop };
})();
