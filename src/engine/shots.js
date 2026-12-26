// shots.js — choreography, cameras, effects timing and overlays for every shot.
// Every frame is a pure function of time t (seconds). Characters live on a shared
// "action clock" AT(t) that freezes during hit-stops and slows during the climax.
'use strict';
const SHOTS = (() => {
  const { clamp, lerp, smooth, inv, E, track, pulse, win, TAU, rng, noise1, DEG } = U;
  const { PAL, rgba } = B;
  const W = CUES.W, H = CUES.H;
  const ev = (type, n = 0) => CUES.events.filter((e) => e.type === type)[n].t;

  // ------------------------------------------------------------------ clock
  // climax: 0.5 s of slow motion after the ultimate hit-stop, then real-time aftermath until the cut at 19.0
  const SLOW0 = 17.7, SLOW1 = 18.2, SLOWK = 0.35, CUT = 19.0;
  function AT(t) {
    for (const h of CUES.hitstops) if (t >= h.t && t < h.t + h.dur) return h.t;
    if (t >= SLOW0 && t < SLOW1) return 17.5 + (t - SLOW0) * SLOWK;
    if (t >= SLOW1 && t < CUT) return 17.5 + (SLOW1 - SLOW0) * SLOWK + (t - SLOW1);
    return t;
  }

  // ------------------------------------------------------------------ actors
  const A = RIG.actor;
  const PORTAL = { x: 790, y: -250 };
  const FORM = [330, 430, 690, 800]; // soldier formation x

  const claude = A({ kind: 'claude', dir: 1, scale: 1 }, [
    { t: 0, p: 'stand', x: -560 },
    { t: 3.6, p: 'stand', x: -560 },
    { t: 3.72, p: 'readyLow', x: -575, e: 'outQuad' },
    { t: 3.82, p: 'dash', x: -470, e: 'inQuad' },
    { t: 3.96, p: 'dashFwd', x: -150, e: 'linear' },
    { t: 4.0, p: 'slash', x: -70, e: 'outQuad' },
    { t: 4.13, p: 'slash', x: -70 },
    { t: 4.4, p: 'slide', x: -260, e: 'outQuart' },
    { t: 4.85, p: 'ready', x: -280, e: 'inOutQuad' },
    { t: 5.0, p: 'ready', x: -280 },
    { t: 5.16, p: 'seal', x: -285, e: 'outBack' },
    { t: 7.3, p: 'seal', o: { head: -10 }, x: -288 },
    { t: 7.5, p: 'ready', o: { torso: 22 }, x: -300 },
    { t: 7.62, p: 'readyLow', x: -320, e: 'outQuad' },
    { t: 7.78, p: 'dash', x: -180, e: 'inQuad' },
    { t: 7.9, p: 'windup', o: { ry: -50 }, x: 40, e: 'linear' },
    { t: 8.0, p: 'slash', o: { ry: -10 }, x: 150, e: 'outQuad' },
    { t: 8.1, p: 'slash', o: { ry: -10 }, x: 150 },
    { t: 8.32, p: 'land', x: 185, e: 'outQuad' },
    { t: 9.0, p: 'crouch', x: 175 },
    { t: 9.12, p: 'leap', o: { ry: -110, rot: -200 }, x: 40, e: 'outQuad' },
    { t: 9.3, p: 'leap', o: { ry: -60, rot: -340 }, x: -60, e: 'linear' },
    { t: 9.42, p: 'land', o: { rot: -360 }, x: -120, e: 'inQuad' },
    { t: 9.9, p: 'ready', o: { rot: -360 }, x: -130 },
    { t: 12.55, p: 'ready', o: { rot: -360 }, x: -130 },
    { t: 12.72, p: 'block', o: { rot: -360 }, x: -135, e: 'outQuad' },
    { t: 12.85, p: 'ready', o: { rot: -360 }, x: -140 },
    { t: 12.97, p: 'block', o: { rot: -360, torso: -14 }, x: -150, e: 'outQuad' },
    { t: 13.12, p: 'ready', o: { rot: -360 }, x: -150 },
    { t: 13.24, p: 'slashUp', o: { rot: -360 }, x: -155, e: 'outQuad' },
    { t: 13.38, p: 'block', o: { rot: -360 }, x: -160 },
    { t: 13.5, p: 'hurt', o: { rot: -360 }, x: -175, e: 'outQuad' },
    { t: 13.58, p: 'hurt', o: { rot: -360 }, x: -180 },
    { t: 13.95, p: 'slide', o: { rot: -360 }, x: -430, e: 'outQuart' },
    { t: 14.5, p: 'ready', o: { rot: -360 }, x: -440 },
    { t: 15.5, p: 'ready', o: { rot: -360 }, x: -440 },
    { t: 15.6, p: 'crouch', o: { rot: -360 }, x: -440, e: 'outQuad' },
    { t: 15.85, p: 'leap', o: { rot: -360, ry: 0, lock: 0 }, x: -300, y: -560, e: 'outCubic' },
    { t: 16.1, p: 'seal', o: { rot: -360, ry: 0, lock: 0 }, x: -260, y: -650, e: 'outQuad' },
    { t: 16.75, p: 'windup', o: { rot: -360, ry: 0, lock: 0 }, x: -270, y: -670, e: 'inOutQuad' },
    { t: 17.2, p: 'dive', o: { rot: -335, ry: 0, lock: 0 }, x: 20, y: -420, e: 'inQuad' },
    { t: 17.5, p: 'slash', o: { rot: -350, ry: 0, lock: 0 }, x: 240, y: -230, e: 'outQuad' },
    { t: 17.8, p: 'hurt', o: { rot: -380, ry: 0, lock: 0 }, x: 60, y: -150, e: 'outQuad' },
    { t: 18.05, p: 'land', o: { rot: -360 }, x: -80, y: 0, e: 'inQuad' },
    { t: 18.5, p: 'ready', o: { rot: -360 }, x: -85 },
    { t: 20.95, p: 'ready', o: { rot: -360 }, x: -90 },
    { t: 21.0, p: 'stand', o: { rot: -360 }, x: -520, e: 'snap' },
  ]);

  const codex = A({ kind: 'codex', dir: -1, scale: 1.04 }, [
    { t: 0, p: 'stand', x: 560 },
    { t: 3.6, p: 'stand', x: 560 },
    { t: 3.72, p: 'readyLow', o: { sw: 80 }, x: 575, e: 'outQuad' },
    { t: 3.82, p: 'dash', o: { sw: -95 }, x: 470, e: 'inQuad' },
    { t: 3.96, p: 'dashFwd', x: 150, e: 'linear' },
    { t: 4.0, p: 'spearBlock', x: 70, e: 'outQuad' },
    { t: 4.13, p: 'spearBlock', x: 70 },
    { t: 4.4, p: 'slide', x: 270, e: 'outQuart' },
    { t: 4.85, p: 'spearGuard', x: 290 },
    { t: 5.85, p: 'spearGuard', x: 290 },
    { t: 5.96, p: 'spearBlock', x: 292, e: 'outQuad' },
    { t: 6.2, p: 'spearGuard', x: 300 },
    { t: 6.44, p: 'spearHigh', x: 305, e: 'outQuad' },
    { t: 6.7, p: 'spearGuard', x: 310 },
    { t: 6.95, p: 'spearBlock', x: 315, e: 'outQuad' },
    { t: 7.1, p: 'spearGuard', x: 318 },
    { t: 7.2, p: 'spearHigh', x: 322, e: 'outQuad' },
    { t: 7.33, p: 'spearGuard', x: 325 },
    { t: 7.46, p: 'spearHigh', o: { torso: -14 }, x: 330, e: 'outQuad' },
    { t: 7.65, p: 'spearGuard', x: 330 },
    { t: 7.95, p: 'spearBlock', x: 335, e: 'outQuad' },
    { t: 8.1, p: 'spearBlock', x: 335 },
    { t: 8.2, p: 'hurt', x: 380, e: 'outQuad' },
    { t: 8.55, p: 'slide', x: 560, e: 'outQuart' },
    { t: 9.0, p: 'spearGuard', x: 565 },
    { t: 9.25, p: 'cast', x: 565, e: 'outBack' },
    { t: 9.5, p: 'slam', x: 560, e: 'inQuad' },
    { t: 9.95, p: 'slam', x: 560 },
    { t: 10.35, p: 'cast', o: { uaF: 140, faF: 160 }, x: 565, e: 'outCubic' },
    { t: 12.3, p: 'cast', o: { uaF: 130, faF: 150 }, x: 565 },
    { t: 12.5, p: 'point', x: 560, e: 'outBack' },
    { t: 13.4, p: 'point', x: 560 },
    { t: 13.8, p: 'spearGuard', x: 565 },
    { t: 14.75, p: 'spearGuard', x: 565 },
    { t: 14.85, p: 'point', o: { uaF: 120, faF: 125 }, x: 560, e: 'outBack' },
    { t: 15.3, p: 'spearGuard', x: 565 },
    { t: 15.9, p: 'spearHigh', x: 565, e: 'outBack' },
    { t: 16.9, p: 'spearHigh', x: 565 },
    { t: 17.15, p: 'readyLow', o: { sw: 130 }, x: 545, e: 'inOutQuad' },
    { t: 17.5, p: 'spearThrust', o: { sw: 125, torso: 20 }, x: 470, e: 'outQuad' },
    { t: 17.8, p: 'slide', x: 600, e: 'outQuad' },
    { t: 18.2, p: 'spearGuard', x: 565 },
    { t: 19.12, p: 'spearGuard', x: 565 },
    { t: 19.3, p: 'seal', x: 565, e: 'outBack' },
    { t: 20.4, p: 'seal', x: 565 },
    { t: 20.8, p: 'stand', x: 565 },
    { t: 20.95, p: 'stand', x: 565 },
    { t: 21.0, p: 'stand', x: 520, e: 'snap' },
  ]);

  // ---- Claude shadow clones (影分身) — S4: spawned just-in-time from the body, strike once, puff out in place ----
  const CL4 = [
    { T: 6.0, Ts: 5.42, air: false, pose: 'slash' },
    { T: 6.5, Ts: 6.1, air: true, pose: 'slash' },
    { T: 7.0, Ts: 6.62, air: false, pose: 'thrust' },
    { T: 7.25, Ts: 6.9, air: true, pose: 'slash' },
    { T: 7.5, Ts: 7.15, air: false, pose: 'slash', o: { torso: 60, sw: 10 } },
  ];
  const SPAWN4 = ev('clone_split', 0);
  const clones4 = CL4.map((c, i) => {
    const cxT = codex(c.T).x, sxs = -285;
    const hx = cxT - (c.air ? 125 : 150) - (c.pose === 'thrust' ? 25 : 0);
    const keys = c.air ? [
      { t: c.Ts, p: 'seal', x: sxs, y: 0 },
      { t: c.Ts + 0.14, p: 'leap', o: { lock: 0, ry: 0, rot: -10 }, x: lerp(sxs, hx, 0.35), y: -250, e: 'outCubic' },
      { t: c.T - 0.1, p: 'windup', o: { lock: 0, ry: 0, rot: 15 }, x: hx - 70, y: -235, e: 'inOutQuad' },
      { t: c.T, p: c.pose, o: Object.assign({ lock: 0, ry: 0, rot: 12 }, c.o || {}), x: hx, y: -150, e: 'outQuad' },
      { t: c.T + 0.18, p: c.pose, o: { lock: 0, ry: 0, rot: 30, torso: 60 }, x: hx + 18, y: -110, e: 'outQuad' },
    ] : [
      { t: c.Ts, p: 'seal', x: sxs, y: 0 },
      { t: c.Ts + 0.12, p: 'readyLow', x: sxs + 40, e: 'outCubic' },
      { t: c.T - 0.1, p: 'dash', x: lerp(sxs, hx, 0.6), e: 'inQuad' },
      { t: c.T, p: c.pose, o: c.o || {}, x: hx, e: 'outQuad' },
      { t: c.T + 0.18, p: c.pose, o: Object.assign({}, c.o || {}, { torso: 58 }), x: hx + 20, e: 'outQuad' },
    ];
    return { fn: A({ kind: 'clone', dir: 1, scale: 1, id: i }, keys), T: c.T, Ts: c.Ts, i };
  });

  // ---- S6: eight clones in a starburst ring around airborne Claude ----
  const SPAWN6 = ev('clone_split', 1);
  const clones6 = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU - Math.PI / 2 + 0.2 + (i % 2) * 0.12, R0 = i % 2 ? 330 : 235;
    const P6 = ['windup', 'leap', 'slashUp', 'windup', 'leap', 'slashUp', 'windup', 'leap'][i];
    const cx = -260, cy = -650;
    const sx = cx + Math.cos(a) * R0, sy = cy + Math.sin(a) * R0 * 0.8;
    const tx = 250 + Math.cos(a) * 70, ty = -160 + Math.sin(a) * 60;
    const delay = (i % 4) * 0.03;
    const keys = [
      { t: SPAWN6 + i * 0.035, p: 'seal', o: { lock: 0, ry: 0 }, x: cx, y: cy },
      { t: SPAWN6 + 0.3 + i * 0.035, p: P6, o: { lock: 0, ry: 0, rot: (i - 4) * 6 }, x: sx, y: sy, e: 'outCubic' },
      { t: 16.75 + delay, p: 'windup', o: { lock: 0, ry: 0, rot: 10 }, x: sx - 10, y: sy - 20 },
      { t: 17.2 + delay, p: 'dive', o: { lock: 0, ry: 0, rot: 25 }, x: lerp(sx, tx, 0.55), y: lerp(sy, ty, 0.55), e: 'inQuad' },
      { t: 17.5, p: 'slash', o: { lock: 0, ry: 0, rot: 15 }, x: tx - 60, y: ty + 40, e: 'outQuad' },
      { t: 17.8, p: 'hurt', o: { lock: 0, ry: 0, rot: -20 }, x: tx - 140 + Math.cos(a) * 80, y: ty - 40 + Math.sin(a) * 60, e: 'outQuad' },
    ];
    const base = A({ kind: 'clone', dir: 1, scale: 0.92, id: 10 + i }, keys);
    // slow orbit + hover while the starburst formation holds (returns to 0 before the dive)
    const fn = (tt) => { const st = base(tt); const u = clamp((tt - SPAWN6) / (16.75 - SPAWN6)); if (u <= 0 || u >= 1) return st; const ang = 0.55 * Math.sin(Math.PI * u), dx = st.x - cx, dy = st.y - cy; return { ...st, x: cx + dx * Math.cos(ang) - dy * Math.sin(ang), y: cy + dx * Math.sin(ang) + dy * Math.cos(ang) + Math.sin(tt * 5 + i) * 6 * Math.sin(Math.PI * u) }; };
    return { fn, i, a };
  });

  // ---- Codex resident soldiers (灵将 / persistent sub-agent threads) ----
  const SUM = CUES.events.filter((e) => e.type === 'summon').map((e) => e.t);
  const REC = CUES.events.filter((e) => e.type === 'recall').map((e) => e.t);
  const WPN = ['spear', 'halberd', 'spear', 'halberd'];
  const soldiers = FORM.map((fx, i) => {
    const te = SUM[i];
    const k = [
      { t: te, p: 'leap', o: { lock: 0, rot: 10 }, x: PORTAL.x, y: PORTAL.y + 60 },
      { t: te + 0.32, p: 'crouch', x: fx, y: 0, e: 'outCubic' },
      { t: te + 0.6, p: 'spearGuard', x: fx, y: 0 },
    ];
    if (i === 0) k.push({ t: 12.55, p: 'readyLow', x: fx + 10 }, { t: 12.75, p: 'spearThrust', x: 70, e: 'inQuad' }, { t: 12.95, p: 'spearGuard', x: 110 }, { t: 13.32, p: 'readyLow', x: 120 }, { t: 13.5, p: 'spearThrust', x: 20, e: 'inQuad' }, { t: 13.58, p: 'spearThrust', x: 20 });
    if (i === 1) k.push({ t: 12.7, p: 'spearGuard', x: fx }, { t: 12.86, p: 'spearHigh', x: 200, e: 'inQuad' }, { t: 13.0, p: 'slash', o: { sw: 30 }, x: 30, e: 'outQuad' }, { t: 13.2, p: 'spearGuard', x: 120 }, { t: 13.58, p: 'spearGuard', x: 150 });
    if (i === 2) k.push({ t: 12.9, p: 'spearGuard', x: fx }, { t: 13.02, p: 'crouch', x: fx - 20 }, { t: 13.16, p: 'leap', o: { ry: -200, rot: 20 }, x: 300 }, { t: 13.25, p: 'dive', o: { ry: -80, sw: 140 }, x: 20, e: 'inQuad' }, { t: 13.42, p: 'crouch', x: 60 }, { t: 13.58, p: 'spearGuard', x: 80 });
    if (i === 3) k.push({ t: 13.1, p: 'spearGuard', x: fx }, { t: 13.3, p: 'dash', x: 320 }, { t: 13.5, p: 'spearThrust', o: { sw: 100 }, x: 60, e: 'inQuad' }, { t: 13.58, p: 'spearThrust', o: { sw: 100 }, x: 60 });
    k.push({ t: 13.75, p: 'leap', o: { ry: -90 }, x: lerp(100, fx, 0.6), e: 'outQuad' }, { t: 13.9, p: 'crouch', x: fx, e: 'inQuad' }, { t: 14.2, p: 'spearGuard', x: fx });
    k.push({ t: 14.84 + i * 0.03, p: 'spearGuard', x: fx }, { t: 14.98 + i * 0.03, p: 'spearHigh', x: fx, e: 'outBack' }, { t: 15.5, p: 'spearHigh', x: fx }, { t: 15.8, p: 'spearGuard', x: fx });
    const mx = [300, 370, 420, 480][i], my = [-120, -230, -60, -180][i];
    k.push({ t: 16.95, p: 'crouch', x: fx }, { t: 17.25, p: 'leap', o: { lock: 0, rot: -15 }, x: lerp(fx, mx, 0.6), y: lerp(0, my, 0.7) - 60, e: 'outQuad' },
      { t: 17.5, p: 'spearThrust', o: { lock: 0, sw: 120, rot: -20 }, x: mx + 40, y: my + 60, e: 'outQuad' },
      { t: 17.8, p: 'hurt', o: { lock: 0, rot: 15 }, x: mx + 160, y: my + 40, e: 'outQuad' },
      { t: 18.02, p: 'crouch', x: fx, y: 0, e: 'inQuad' }, { t: 18.3, p: 'spearGuard', x: fx, y: 0 }, { t: 19.3, p: 'spearGuard', x: fx, y: 0 }, { t: REC[i], p: 'salute', x: fx, y: 0 });
    return { fn: A({ kind: 'soldier', dir: -1, scale: 1.02, id: i + 1 }, k), te, tr: REC[i], wpn: WPN[i], fx };
  });

  // ------------------------------------------------------------------ impacts
  const tipOf = (fn, wpn = 'sword') => (t) => RIG.weaponLine(RIG.solve(fn(t)), wpn).tip;
  const IMP = [
    { t: 4.0, at: () => ({ x: 0, y: -112 }), size: 1.0, inv: 2, flash: 1, shake: 1.0 },
    ...CL4.map((c, i) => ({ t: c.T, at: () => tipOf(clones4[i].fn)(c.T), size: 0.45, inv: 0, flash: 0, shake: 0.35, col: PAL.verGlow })),
    { t: 8.0, at: () => tipOf(claude)(8.0), size: 0.8, inv: 1, flash: 1, shake: 0.85 },
    { t: 12.75, at: () => ({ x: -95, y: -120 }), size: 0.45, inv: 0, shake: 0.35, col: PAL.azuGlow },
    { t: 13.0, at: () => ({ x: -110, y: -175 }), size: 0.5, inv: 0, shake: 0.4, col: PAL.azuGlow },
    { t: 13.25, at: () => ({ x: -110, y: -200 }), size: 0.5, inv: 0, shake: 0.4, col: PAL.azuGlow },
    { t: 13.5, at: () => ({ x: -130, y: -120 }), size: 0.75, inv: 1, flash: 0, shake: 0.8, col: PAL.azuGlow },
    { t: 17.5, at: () => ({ x: 330, y: -165 }), size: 1.8, inv: 3, flash: 1, shake: 1.6 },
  ];
  IMP.forEach((m, i) => { m.seed = 100 + i * 7; });
  const impPos = new Map();
  const posOf = (m) => { if (!impPos.has(m)) impPos.set(m, m.at()); return impPos.get(m); };

  function trauma(t) { let s = 0; for (const m of IMP) { const d = t - m.t; if (d >= 0 && d < 1.2) s += m.shake * Math.exp(-d / 0.22); } s += 0.5 * pulse(t, ev('palm_slam'), 0.01, 0.35) + 0.25 * pulse(t, 9.6, 0.4, 0.6) + 0.5 * pulse(t, ev('seal_stamp', 0), 0.01, 0.2); return Math.min(1.8, s); }
  function shakeCam(cam, t) {
    const tr = trauma(t); if (tr <= 0.001) return cam; const f = Math.floor(t * 30);
    return { ...cam, x: cam.x + (U.hash(f * 3 + 1) - 0.5) * 34 * tr / cam.zoom, y: cam.y + (U.hash(f * 3 + 2) - 0.5) * 28 * tr / cam.zoom, rot: cam.rot + (U.hash(f * 3 + 3) - 0.5) * 0.025 * tr };
  }
  function impactFx(t) {
    const fx = { invert: 0, flash: 0, chroma: 0 };
    for (const m of IMP) {
      const d = t - m.t; if (d < 0) continue;
      const fr = Math.floor(d * 30 + 1e-4);
      if (m.flash && fr < m.flash) fx.flash = 1;
      else if (fr >= (m.flash || 0) && fr < (m.flash || 0) + m.inv) fx.invert = 1;
      fx.chroma = Math.max(fx.chroma, m.size * 0.005 * Math.exp(-d / 0.1));
    }
    return fx;
  }

  // ------------------------------------------------------------------ world drawing
  function figure(C, fn, at, o = {}) { return RIG.drawFigure(C.tFg, fn, at, o); }

  function drawImpacts(C, t, at) {
    const fg = C.tFg, gf = C.tGlowF;
    for (const m of IMP) {
      const d = t - m.t; if (d < -0.01 || d > 1.6) continue;
      const p = posOf(m), sz = m.size;
      FX.star(gf, fg, t, m.t, p.x, p.y, { size: 170 * sz, seed: m.seed, dur: 0.16 + 0.1 * sz, inkSpikes: sz > 0.9, col: [255, 248, 235] });
      FX.sparks(gf, t, m.t, p.x, p.y, { n: Math.round(16 + 30 * sz), speed: 1200 + 900 * sz, seed: m.seed + 1, col: m.col ? B.mixc(m.col, [255, 240, 200], 0.5) : [255, 215, 150] });
      FX.ring(fg, gf, t, m.t, p.x, p.y, { r1: 230 * sz, w: 14 * sz + 4, dur: 0.32 + 0.2 * sz, squash: 0.9, seed: m.seed + 2, glowCol: m.col, glowA: 0.4, alpha: 0.6 });
      if (sz > 0.6) FX.ring(fg, null, t, m.t + 0.04, p.x, p.y + 4, { r1: 520 * sz, w: 14 * sz, dur: 0.6, squash: 0.28, seed: m.seed + 3, alpha: 0.6 });
      FX.burst(fg, t, m.t, p.x, p.y, { n: Math.round(40 + 80 * sz), speed: 750 + 800 * sz, size: 1.6 + 2.6 * sz, seed: m.seed + 4, life: 0.7 + 0.4 * sz, streak: 0.07, floor: 14, glowCtx: m.col ? gf : null, glowCol: m.col, glowFrac: 0.25 });
    }
  }

  // diegetic slot marks: an ink talisman ring with the soldier's numeral, painted on the ground at its post
  const NUM = ['壹', '贰', '叁', '肆'];
  function groundMark(C, x, i, alpha, burn) {
    if (alpha <= 0) return;
    const fg = C.tFg; fg.save(); fg.globalAlpha = alpha;
    fg.translate(x, 6); fg.scale(1, 0.26);
    B.dryBrush(fg, B.arcPts(0, 0, 58, -2.6, -2.6 + TAU * 0.93, 40), 7, [14, 24, 40], 0.9, 70 + i, { dryness: 0.1, bristles: 7 });
    fg.restore();
    fg.save(); fg.globalAlpha = alpha * (1 - burn); fg.font = '34px MaShanZheng'; fg.textAlign = 'center'; fg.textBaseline = 'middle';
    fg.translate(x, 7); fg.scale(1, 0.5); fg.fillStyle = rgba([196, 220, 238], 1); fg.fillText(NUM[i], 0, 0); fg.restore();
  }

  // command pulses: a brush flick travels from Codex's hand to each soldier (send_input)
  function threads(C, t, cS, sols, pulseT) {
    const fg = C.tFg;
    for (const pt of pulseT) {
      const u = clamp((t - pt) / 0.32); if (u <= 0 || u >= 1) continue;
      for (const s of sols) {
        if (!s.S || s.alpha <= 0.05) continue;
        const a = cS.handF, b = s.S.head;
        const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 50 - Math.abs(a.x - b.x) * 0.15;
        const q0 = Math.max(0, u - 0.35), pts = [];
        for (let j = 0; j <= 10; j++) { const q = lerp(q0, u, j / 10), w1 = (1 - q) * (1 - q), w2 = 2 * (1 - q) * q, w3 = q * q; pts.push({ x: w1 * a.x + w2 * mx + w3 * b.x, y: w1 * a.y + w2 * my + w3 * b.y }); }
        fg.save(); fg.globalAlpha = 0.9 * (1 - u * 0.5); fg.fillStyle = rgba([200, 226, 244], 1); fg.beginPath(); B.fillStroke(fg, pts, (q) => q * 3.2 + 0.4); fg.fill(); fg.restore();
      }
    }
  }

  // the "pool": an ink vortex gate behind Codex (brush rings, no neon)
  function portal(C, t, open) {
    if (open <= 0) return;
    const fg = C.tFg, gb = C.tGlowB;
    const { x, y } = PORTAL, rx = 165 * open, ry = 205 * open;
    fg.save();
    fg.beginPath(); fg.save(); fg.translate(x, y); fg.scale(rx / ry, 1); B.blotPath(fg, 0, 0, ry, 909, 0.08, 40); fg.restore();
    const g = fg.createRadialGradient(x, y, 10, x, y, ry); g.addColorStop(0, 'rgba(8,12,22,0.97)'); g.addColorStop(0.75, 'rgba(18,30,50,0.95)'); g.addColorStop(1, 'rgba(40,62,92,0.9)');
    fg.fillStyle = g; fg.fill(); fg.clip();
    for (let k = 0; k < 9; k++) { const pts = B.arcPts(x, y, 0, t * 1.6 + k * 0.7, t * 1.6 + k * 0.7 + 2.6, 30, (u) => (0.1 + u * 0.85) * ry); for (const p of pts) p.x = x + (p.x - x) * rx / ry; B.dryBrush(fg, pts, 9, k % 2 ? [150, 190, 222] : [60, 92, 130], k % 2 ? 0.55 : 0.8, k + 3, { bristles: 6, dryness: 0.3 }); }
    fg.restore();
    // ragged brush rim in dark ink + a thin pale mineral edge
    const rimPts = B.arcPts(x, y, ry, -1.7, -1.7 + TAU * 0.97 * clamp(open * 1.2), 70); for (const p of rimPts) p.x = x + (p.x - x) * rx / ry;
    B.dryBrush(fg, rimPts, 16 * open, [10, 16, 28], 0.95, 919, { dryness: 0.05, taper: (u) => Math.min(1, u * 10) * (1 - u * 0.5) + 0.2, bristles: 12 });
    gb.save(); gb.setTransform(fg.getTransform()); gb.strokeStyle = rgba([150, 205, 240], 0.18 * open); gb.lineWidth = 10; gb.beginPath(); gb.ellipse(x, y, rx * 0.96, ry * 0.96, 0, 0, TAU); gb.stroke(); gb.restore();
    FX.sigilCodex(fg, null, x, y, ry * 0.55, open, t, { ticks: false, glowA: 0, squash: rx / ry, spin: 0.35, ink: [175, 208, 232] });
  }

  // ------------------------------------------------------------------ shot cameras
  const camTracks = {
    S1_open: track([{ t: 0, v: { x: 0, y: -420, zoom: 1.2, rot: 0 } }, { t: 0.8, v: { x: 0, y: -380, zoom: 1.1, rot: 0 }, e: 'inOutQuad' }, { t: 1.7, v: { x: 0, y: -250, zoom: 1.0, rot: 0 }, e: 'inOutCubic' }, { t: 2.4, v: { x: 0, y: -240, zoom: 1.12, rot: 0 }, e: 'inOutQuad' }]),
    S3_clash: track([{ t: 3.6, v: { x: 0, y: -140, zoom: 1.12, rot: 0 } }, { t: 3.94, v: { x: 0, y: -125, zoom: 1.4, rot: 0 }, e: 'inCubic' }, { t: 4.0, v: { x: 0, y: -115, zoom: 2.05, rot: -0.04 }, e: 'outExpo' }, { t: 4.14, v: { x: 0, y: -115, zoom: 2.15, rot: -0.04 } }, { t: 4.55, v: { x: 0, y: -125, zoom: 1.45, rot: 0 }, e: 'outCubic' }, { t: 5.0, v: { x: -60, y: -130, zoom: 1.55, rot: 0 }, e: 'inOutQuad' }]),
    S4_clones: track([{ t: 5.0, v: { x: -250, y: -110, zoom: 2.2, rot: 0 } }, { t: 5.38, v: { x: -265, y: -115, zoom: 2.45, rot: 0.015 }, e: 'inOutCubic' }, { t: 5.7, v: { x: -20, y: -150, zoom: 1.3, rot: 0 }, e: 'outExpo' }, { t: 6.4, v: { x: 10, y: -150, zoom: 1.38, rot: -0.01 }, e: 'inOutQuad' }, { t: 7.1, v: { x: 30, y: -150, zoom: 1.45, rot: 0.01 }, e: 'inOutQuad' }, { t: 7.6, v: { x: 20, y: -140, zoom: 1.4, rot: 0 } }, { t: 8.0, v: { x: 210, y: -115, zoom: 1.9, rot: 0.025 }, e: 'outExpo' }, { t: 8.6, v: { x: 260, y: -150, zoom: 1.2, rot: 0 }, e: 'outCubic' }, { t: 9.5, v: { x: 250, y: -160, zoom: 1.08, rot: 0 }, e: 'inOutQuad' }]),
    S5_summon: track([{ t: 9.5, v: { x: 540, y: -75, zoom: 2.3, rot: 0.02 } }, { t: 9.62, v: { x: 545, y: -85, zoom: 2.1, rot: 0.0 }, e: 'outQuad' }, { t: 10.6, v: { x: 640, y: -220, zoom: 1.02, rot: 0 }, e: 'inOutCubic' }, { t: 12.2, v: { x: 600, y: -185, zoom: 1.15, rot: 0 }, e: 'inOutQuad' }, { t: 12.6, v: { x: 120, y: -150, zoom: 1.4, rot: 0 }, e: 'inOutCubic' }, { t: 13.5, v: { x: 0, y: -140, zoom: 1.55, rot: -0.012 }, e: 'inOutQuad' }, { t: 14.1, v: { x: 230, y: -200, zoom: 0.98, rot: 0 }, e: 'inOutCubic' }, { t: 15.5, v: { x: 260, y: -190, zoom: 1.06, rot: 0 }, e: 'inOutQuad' }]),
    S6_climax: track([{ t: 15.5, v: { x: -400, y: -110, zoom: 1.7, rot: 0 } }, { t: 15.95, v: { x: -260, y: -600, zoom: 1.12, rot: 0 }, e: 'inOutCubic' }, { t: 16.7, v: { x: -230, y: -620, zoom: 1.2, rot: -0.02 }, e: 'inOutQuad' }, { t: 17.25, v: { x: 160, y: -300, zoom: 1.15, rot: 0.01 }, e: 'inOutQuad' }, { t: 17.48, v: { x: 310, y: -180, zoom: 1.5, rot: 0.03 }, e: 'inQuad' }, { t: 17.7, v: { x: 330, y: -170, zoom: 1.85, rot: 0.035 } }, { t: 18.35, v: { x: 330, y: -200, zoom: 1.02, rot: 0 }, e: 'inOutCubic' }, { t: 19.0, v: { x: 340, y: -200, zoom: 1.06, rot: 0 }, e: 'linear' }]),
    S7_recall: track([{ t: 19.0, v: { x: 620, y: -170, zoom: 1.3, rot: 0 } }, { t: 19.9, v: { x: 680, y: -200, zoom: 1.45, rot: 0 }, e: 'inOutQuad' }, { t: 20.4, v: { x: 760, y: -230, zoom: 1.75, rot: 0 }, e: 'inQuad' }, { t: 21.0, v: { x: 420, y: -180, zoom: 1.05, rot: 0 }, e: 'outCubic' }]),
    S8_title: track([{ t: 21.0, v: { x: 0, y: -320, zoom: 0.95, rot: 0 } }, { t: 25.0, v: { x: 0, y: -300, zoom: 1.12, rot: 0 }, e: 'inOutQuad' }]),
  };
  // zoom punch on every impact
  function punch(cam, t) { let k = 0; for (const m of IMP) k += m.size * 0.07 * pulse(t, m.t, 0.01, 0.12); return k ? { ...cam, zoom: cam.zoom * (1 + k) } : cam; }

  function domain(t) {
    const t0 = ev('portal_open'), t1 = 20.0;
    if (t < t0) return null;
    const grow = E.outExpo(clamp((t - t0) / 1.0)), shrink = 1 - E.inCubic(clamp((t - t1) / 0.45));
    const r = 3400 * grow * shrink;
    if (r <= 1) return null;
    return { amt: 1, cx: PORTAL.x, cy: PORTAL.y, r, rim: Math.max(clamp(1 - (t - t0) / 1.0), t > t1 ? clamp((t - t1) / 0.2) : 0) };
  }
  function portalOpen(t) { const o = E.outBack(clamp((t - 9.62) / 0.55)); const c = 1 - E.inBack(clamp((t - 19.95) / 0.4)); return Math.max(0, o * c); }

  const CLONE_STYLE = (C, a) => ({ ink: [150, 44, 24], inkBack: [196, 100, 70], accent: [232, 120, 70], inkCloth: [170, 60, 34], alpha: 0.88 * a, rimCtx: C.tGlowB, rim: [255, 120, 70], rimA: 0.16, rimW: 3, sepCol: [245, 215, 195], sep: 0.8 });

  // ------------------------------------------------------------------ world scene
  function world(t, C, cam) {
    const at = AT(t);
    const dom = domain(t), domAmt = dom ? smooth(0, 900, dom.r) : 0;
    cam = shakeCam(cam, t);
    BG.draw(C.tBg, cam, t);
    if (dom) BG.drawDomain(C.tBg, C.tGlowB, cam, t, dom);
    const fg = C.tFg; BG.camT(fg, cam, 1);
    for (const k of ['tGlowB', 'tGlowF']) BG.camT(C[k], cam, 1);

    const gs = clamp((t - ev('palm_slam')) / 0.4) * (1 - clamp((t - 20.0) / 0.4));
    if (gs > 0 && t < 21) FX.sigilCodex(fg, null, codex(at).x, 4, 430 * E.outExpo(gs), gs, t, { glowA: 0, ticks: false, ink: [12, 22, 38], squash: 0.2, spin: 0.2, text: ' spawn_agent · send_input · wait · close_agent ·' });
    if (t >= 9.6 && t < 21) portal(C, t, portalOpen(t));

    const sg1 = win(t, 5.05, 7.4, 0.25, 0.3) * (0.55 + 0.45 * Math.max(...CL4.map((c) => pulse(t, c.Ts, 0.02, 0.25)), pulse(t, 5.1, 0.2, 0.4))), cS0 = RIG.solve(claude(at));
    if (sg1 > 0) FX.sigilClaude(fg, C.tGlowB, cS0.chest.x - 10, cS0.chest.y - 10, 135, sg1, t, { rot: t * 0.6, rayW: 0.045, inner: 0.35, alpha: 0.75, glowA: 0.5 });
    const sg2 = win(t, 15.8, 16.9, 0.25, 0.3);
    if (sg2 > 0) FX.sigilClaude(fg, C.tGlowB, cS0.chest.x, cS0.chest.y, 360, sg2, t, { rot: t * 0.4, rayW: 0.03, inner: 0.22, alpha: 0.7, glowA: 0.22, text: ' Task() ×8 · parallel · auto-cleanup ·', textSize: 0.05 });

    const rim = domAmt > 0;
    // ---- soldiers (resident sub-agents) ----
    const sols = soldiers.map((s, i) => {
      if (t < s.te) return { alpha: 0 };
      let alpha = clamp((t - s.te) / 0.12), shrink = 1;
      if (t >= s.tr) { const u = clamp((t - s.tr) / 0.22); alpha *= 1 - E.inQuad(u); shrink = 1 - u * 0.5; }
      if (alpha <= 0.01) return { alpha: 0 };
      let fn = s.fn;
      if (t >= s.tr) { const u = E.inCubic(clamp((t - s.tr) / 0.32)); fn = (tt) => { const st = s.fn(tt); return { ...st, x: lerp(st.x, PORTAL.x, u), y: lerp(st.y, PORTAL.y + 80, u), scale: st.scale * shrink }; }; }
      const r = figure(C, fn, at, { weapon: s.wpn, ink: [14, 24, 40], inkBack: [44, 62, 86], accent: [176, 210, 236], alpha: 0.96 * alpha, rimCtx: C.tGlowB, rim: [200, 225, 245], rimA: 0.16 * domAmt, rimW: 3, numeral: NUM[i], sepCol: [150, 180, 210] });
      if (t < s.te + 0.4) { const u = clamp((t - s.te) / 0.32); fg.save(); fg.globalAlpha = 0.8 * (1 - u); fg.fillStyle = rgba([14, 24, 40], 1); fg.beginPath(); B.fillStroke(fg, [{ x: PORTAL.x, y: PORTAL.y + 40 }, { x: lerp(PORTAL.x, r.S.hip.x, 0.6), y: lerp(PORTAL.y, r.S.hip.y, 0.6) - 40 }, r.S.hip], (q) => q * 14 * (1 - u) + 1); fg.fill(); fg.restore(); }
      FX.burst(fg, t, s.te + 0.32, s.fx, -4, { n: 24, speed: 420, dir: -Math.PI / 2, spread: 2.6, size: 3, color: [14, 24, 40], life: 0.5, seed: 300 + i, floor: 10 });
      if (t >= s.tr && t < s.tr + 0.6) { // recall: body unravels into azure ink ribbons spiralling into the pool
        const u = clamp((t - s.tr) / 0.45), fg2 = C.tFg, gf = C.tGlowF;
        FX.dissolve(fg2, null, r.S, t, s.tr, { color: [20, 36, 60], life: 0.5, n: 60, seed: 500 + i, dir: Math.atan2(PORTAL.y - r.S.chest.y, PORTAL.x - r.S.chest.x), speed: 2.2 });
        for (let k = 0; k < 4; k++) {
          const a0 = r.S.chest, pts = [];
          for (let j = 0; j <= 14; j++) { const q = j / 14 * (0.25 + 0.75 * E.outCubic(u)); const sw = Math.sin(q * Math.PI) * (40 + k * 18) * (k % 2 ? 1 : -1); pts.push({ x: lerp(a0.x, PORTAL.x, q) + sw * 0.3, y: lerp(a0.y + (k - 1.5) * 18, PORTAL.y, q) + sw }); }
          fg2.save(); fg2.globalAlpha = (1 - u) * 0.85; fg2.fillStyle = rgba([14, 24, 40], 1); fg2.beginPath(); B.fillStroke(fg2, pts, (q) => (1 - q) * 9 + 1); fg2.fill(); fg2.restore();
          fg2.save(); fg2.globalAlpha = (1 - u) * 0.7; fg2.fillStyle = rgba([180, 212, 236], 1); fg2.beginPath(); B.fillStroke(fg2, pts, (q) => (1 - q) * 1.6 + 0.3); fg2.fill(); fg2.restore();
        }
      }
      FX.slashTrail(fg, null, s.fn, at, { wpn: 'spear', color: [16, 28, 46], minSpeed: 1400, width: 14, seed: 40 + i });
      return { S: r.S, alpha, i };
    });

    const cSx = RIG.solve(codex(at));
    threads(C, t, cSx, sols.filter((s) => s.S), [12.42, 14.78, 15.88]);
    soldiers.forEach((s, i) => { const land = s.te + 0.3; if (t < land || t > 20.6) return; const burn = clamp((t - s.tr) / 0.3); groundMark(C, s.fx, i, clamp((t - land) / 0.15) * (1 - clamp((t - s.tr - 0.2) / 0.3)), burn); });

    // ---- Codex ----
    figure(C, codex, at, { rimCtx: C.tGlowB, rim: [215, 230, 245], rimA: rim ? 0.22 : 0.0, rimW: 3 });
    FX.slashTrail(fg, C.tGlowF, codex, at, { wpn: 'spear', color: PAL.ink, glowCol: PAL.azuGlow, minSpeed: 1300, width: 14, seed: 77 });

    // ---- clones S4 (spawn from the body → strike → puff out on the spot) ----
    for (const c of clones4) {
      if (t < c.Ts || t > c.T + 0.95) continue;
      const appear = clamp((t - c.Ts) / 0.07), vanish = 1 - smooth(c.T + 0.05, c.T + 0.2, t);
      const a = appear * vanish;
      if (t < c.Ts + 0.25) FX.burst(fg, t, c.Ts, cS0.chest.x, cS0.chest.y, { n: 18, speed: 420, dir: -0.3, spread: 1.6, size: 2.5, color: [190, 70, 40], life: 0.35, seed: 70 + c.i, grav: 200 });
      if (a > 0.01) {
        figure(C, c.fn, at, CLONE_STYLE(C, a));
        FX.slashTrail(fg, C.tGlowF, c.fn, at, { color: [150, 40, 20], glowCol: PAL.verGlow, width: 18, seed: 50 + c.i, alpha: a, minSpeed: 1500 });
      }
      const S = RIG.solve(c.fn(at));
      FX.dissolve(fg, C.tGlowF, S, at, c.T + 0.05, { color: [196, 74, 42], life: 0.7, n: 90, seed: 60 + c.i, dir: -Math.PI / 2 - 0.6, speed: 0.8 });
    }
    // ---- clones S6 ----
    for (const c of clones6) {
      if (t < SPAWN6 + c.i * 0.035 || at > 18.1) continue;
      const appear = clamp((t - SPAWN6 - c.i * 0.035) / 0.1), vanish = 1 - smooth(17.52, 17.7, at);
      const a = appear * vanish;
      const link = win(t, SPAWN6 + 0.1, 16.9, 0.2, 0.25);
      const S = RIG.solve(c.fn(at));
      if (link > 0) { fg.save(); fg.globalAlpha = 0.6 * link; fg.fillStyle = rgba([190, 66, 36], 1); fg.beginPath(); B.fillStroke(fg, [{ x: lerp(cS0.chest.x, S.chest.x, 0.25), y: lerp(cS0.chest.y, S.chest.y, 0.25) }, S.chest], (q) => (1 - q) * 3 + 0.5); fg.fill(); fg.restore(); }
      if (a > 0.01) {
        figure(C, c.fn, at, CLONE_STYLE(C, a));
        FX.slashTrail(fg, C.tGlowF, c.fn, at, { color: [150, 40, 20], glowCol: PAL.verGlow, width: 18, seed: 80 + c.i, alpha: a });
      }
      FX.dissolve(fg, C.tGlowF, S, at, 17.52, { color: [190, 70, 40], life: 0.42, n: 70, seed: 90 + c.i, speed: 0.6 });
    }

    // ---- Claude ----
    figure(C, claude, at, { rimCtx: C.tGlowB, rim: [240, 220, 200], rimA: rim ? 0.22 : 0.0, rimW: 3 });
    FX.slashTrail(fg, C.tGlowF, claude, at, { color: PAL.ink, glowCol: PAL.verGlow, width: 22, seed: 7 });

    // ---- afterimages for dashes ----
    const dashWins = [[3.78, 4.0], [7.72, 8.0], [16.8, 17.5]];
    for (const [a0, a1] of dashWins) {
      if (at < a0 || at > a1 + 0.05) continue;
      for (let k = 1; k <= 3; k++) {
        for (const fn of a0 > 16 ? [claude] : [claude, codex]) figure(C, (q) => fn(q - k * 0.035), at, { alpha: 0.22 / k, ink: fn === claude ? [150, 50, 30] : [30, 60, 100], inkBack: fn === claude ? [180, 90, 70] : [70, 100, 140] });
      }
    }

    // ---- ground dust / skid ----
    FX.dust(fg, at, 4.13, -90, 0, 1, { n: 30, speed: 520, seed: 11 }); FX.dust(fg, at, 4.13, 90, 0, -1, { n: 30, speed: 520, seed: 12 });
    FX.dust(fg, at, 8.1, 360, 0, -1, { n: 40, speed: 600, seed: 13 });
    FX.dust(fg, at, 13.58, -190, 0, 1, { n: 40, speed: 600, seed: 14 });
    FX.dust(fg, at, 9.42, -120, 0, 1, { n: 20, speed: 300, seed: 15 });
    const ps = ev('palm_slam');
    FX.burst(fg, t, ps, 520, -2, { n: 70, speed: 900, dir: -Math.PI / 2, spread: 2.2, size: 7, color: PAL.ink, seed: 21, floor: 14, life: 0.9, glowCtx: C.tGlowF, glowCol: PAL.azuGlow, glowFrac: 0.3 });
    FX.ring(fg, C.tGlowF, t, ps, 520, 0, { r1: 700, w: 30, dur: 0.6, squash: 0.18, glowCol: PAL.azuGlow, seed: 22 });

    drawImpacts(C, t, at);

    const ut = ev('impact_ultimate');
    if (t >= ut && t < 19.0) {
      const u = clamp((at - 17.5) / 0.45);
      fg.save(); fg.globalAlpha = 0.7 * (1 - u);
      B.splash(fg, 330, -165, 70 + 120 * E.outCubic(u), 777, PAL.ink, 1);
      fg.restore();
      FX.burst(fg, at, 17.5, 330, -165, { n: 120, speed: 1500, size: 4, seed: 31, floor: 14, life: 1.2, streak: 0.06, drag: 2.2, grav: 300, glowCtx: C.tGlowF, glowCol: PAL.verGlow, glowFrac: 0.2 });
      FX.burst(fg, at, 17.5, 330, -165, { n: 70, speed: 1100, size: 3, seed: 32, floor: 14, life: 1.2, color: [40, 90, 140], drag: 2.2, grav: 300, glowCtx: C.tGlowF, glowCol: PAL.azuGlow, glowFrac: 0.3 });
    }

    const st = ev('seal_stamp', 0);
    if (t >= st && t < 21.0) { const sx2 = W / 2 + (PORTAL.x - cam.x) * cam.zoom, sy2 = H / 2 + (PORTAL.y - cam.y) * cam.zoom; C.tUi.save(); C.tUi.setTransform(1, 0, 0, 1, 0, 0); sealStamp(C.tUi, clamp(sx2, 200, W - 200), clamp(sy2, 200, H - 200), 150, clamp((t - st) / 0.07), '收', 1 - clamp((t - 20.75) / 0.25), [176, 40, 30]); C.tUi.restore(); }

    // foreground framing + ambient motes
    BG.drawMotes(fg, cam, t, domAmt > 0.5 ? [150, 200, 235] : PAL.ink, 1);

    return { at, cam };
  }

  function sealStamp(ctx, x, y, s, k, txt, alpha, col) {
    if (alpha <= 0 || k <= 0) return;
    const sc = lerp(1.6, 1, E.outCubic(k));
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.06); ctx.scale(sc, sc); ctx.globalAlpha = alpha * k;
    const c = document.createElement('canvas'); // stamp rendered on scratch so knock-out text works on any layer
    const S2 = Math.ceil(s * 1.2); c.width = c.height = S2 * 2; const x2 = c.getContext('2d'); x2.translate(S2, S2);
    x2.fillStyle = rgba(col, 0.92); x2.beginPath(); x2.roundRect(-s / 2, -s / 2, s, s, s * 0.08); x2.fill();
    x2.globalCompositeOperation = 'destination-out';
    x2.textAlign = 'center'; x2.textBaseline = 'middle';
    if ([...txt].length === 4) { const ch = [...txt]; x2.font = `${s * 0.42}px MaShanZheng`; x2.fillText(ch[0], s * 0.2, -s * 0.2); x2.fillText(ch[1], s * 0.2, s * 0.22); x2.fillText(ch[2], -s * 0.2, -s * 0.2); x2.fillText(ch[3], -s * 0.2, s * 0.22); }
    else if ([...txt].length === 2) { const ch = [...txt]; x2.font = `${s * 0.46}px MaShanZheng`; x2.fillText(ch[0], 0, -s * 0.2); x2.fillText(ch[1], 0, s * 0.24); }
    else { x2.font = `${s * 0.7}px MaShanZheng`; x2.fillText(txt, 0, s * 0.04); }
    const R = rng(txt.charCodeAt(0)); for (let i = 0; i < 50; i++) { x2.beginPath(); const e = R() < 0.5; x2.arc(e ? R.range(-s / 2, s / 2) : R.sign() * s / 2 * R.range(0.92, 1.02), e ? R.sign() * s / 2 * R.range(0.92, 1.02) : R.range(-s / 2, s / 2), R.range(0.5, 2.4) * s / 70, 0, TAU); x2.fill(); }
    ctx.drawImage(c, -S2, -S2);
    ctx.restore();
  }

  // ------------------------------------------------------------------ overlays (UI canvas)
  function brushText(ctx, text, x, y, font, color, k, o = {}) {
    if (k <= 0) return 0;
    ctx.save();
    ctx.font = font; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'alphabetic';
    const m = ctx.measureText(text), w = m.width;
    const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    const asc = m.actualBoundingBoxAscent || 100, desc = m.actualBoundingBoxDescent || 20;
    const edge = x0 - 20 + (w + 60) * E.outCubic(k);
    ctx.beginPath(); ctx.moveTo(x0 - 40, y - asc - 40);
    for (let i = 0; i <= 20; i++) { const yy = y - asc - 40 + (asc + desc + 80) * (i / 20); ctx.lineTo(edge + noise1(i * 0.7, 5) * 26, yy); }
    ctx.lineTo(x0 - 40, y + desc + 40); ctx.closePath(); ctx.clip();
    if (o.shadow) { ctx.fillStyle = o.shadow; ctx.fillText(text, x + 3, y + 3); }
    if (o.outline) { ctx.strokeStyle = o.outline; ctx.lineWidth = o.outlineW || 6; ctx.lineJoin = 'round'; ctx.strokeText(text, x, y); }
    ctx.fillStyle = color; ctx.fillText(text, x, y);
    ctx.restore();
    return w;
  }

  function caption(C, t, t0, t1, side, big, line1, line2, col) {
    const a = win(t, t0, t1, 0.12, 0.3); if (a <= 0) return;
    const ui = C.tUi; ui.save(); ui.setTransform(1, 0, 0, 1, 0, 0); ui.globalAlpha = a;
    const k = clamp((t - t0) / 0.4), L = side === 'L';
    const x = L ? 110 : W - 110, al = L ? 'left' : 'right';
    // torn xuan-paper card that unrolls sideways
    const cw = 860 * E.outCubic(k), cx0 = L ? 60 : W - 60 - cw, cy0 = 92, ch = 290;
    const P = []; const n = 40;
    for (let i = 0; i <= n; i++) P.push({ x: cx0 + cw * (i / n), y: cy0 + noise1(i * 0.9, 11) * 6 });
    for (let i = 0; i <= 12; i++) P.push({ x: cx0 + cw + noise1(i * 1.1, 12) * 8, y: cy0 + ch * (i / 12) });
    for (let i = n; i >= 0; i--) P.push({ x: cx0 + cw * (i / n), y: cy0 + ch + noise1(i * 0.8, 13) * 7 });
    for (let i = 12; i >= 0; i--) P.push({ x: cx0 + noise1(i * 1.3, 14) * 8, y: cy0 + ch * (i / 12) });
    ui.save(); ui.shadowColor = 'rgba(0,0,0,0.28)'; ui.shadowBlur = 18; ui.shadowOffsetY = 6;
    ui.fillStyle = 'rgba(241,233,216,0.97)'; ui.beginPath(); ui.moveTo(P[0].x, P[0].y); for (const p of P) ui.lineTo(p.x, p.y); ui.closePath(); ui.fill(); ui.restore();
    ui.save(); ui.clip();
    // a single dry stroke along the edge in the side colour
    const ep = []; for (let i = 0; i <= 16; i++) ep.push({ x: L ? cx0 + 18 : cx0 + cw - 18, y: cy0 + 20 + (ch - 40) * (i / 16) });
    B.dryBrush(ui, ep, 14, col, 0.9, 5, { dryness: 0.15 });
    const w = brushText(ui, big, x + (L ? 30 : -30), 215, '128px MaShanZheng', rgba(PAL.ink, 1), k, { align: al });
    sealStamp(ui, L ? x + 30 + w + 52 : x - 30 - w - 52, 168, 60, clamp((t - t0 - 0.25) / 0.08), L ? '分身' : '召唤', 1, PAL.ver);
    brushText(ui, line1, x + (L ? 34 : -34), 284, '600 30px Menlo, monospace', rgba(col, 1), clamp((t - t0 - 0.12) / 0.4), { align: al });
    brushText(ui, line2, x + (L ? 34 : -34), 336, '38px MaShanZheng', rgba(PAL.ink, 0.92), clamp((t - t0 - 0.2) / 0.45), { align: al });
    ui.restore();
    ui.restore();
  }

  // ------------------------------------------------------------------ S2: VS split close-ups
  function vsPanels(t, C) {
    const fg = C.tFg, gf = C.tGlowF, ui = C.tUi, bg = C.tBg;
    const t0 = 2.4, tB = 3.0;
    const kA = 1, kB = E.outExpo(clamp((t - tB) / 0.16));
    const seam = (y, k) => lerp(W * 1.25, W * 0.5, k) + (H / 2 - y) * 0.32;
    const panel = (ctx, left, k) => { ctx.beginPath(); if (left) { const o = (1 - k) * 1400; ctx.moveTo(-50 - o, -10); ctx.lineTo(seam(-10, kB) - o, -10); ctx.lineTo(seam(H + 10, kB) - o, H + 10); ctx.lineTo(-50 - o, H + 10); } else { const o = (1 - k) * 1400; ctx.moveTo(W + 50 + o, -10); ctx.lineTo(seam(-10, 1) + 14 + o, -10); ctx.lineTo(seam(H + 10, 1) + 14 + o, H + 10); ctx.lineTo(W + 50 + o, H + 10); } ctx.closePath(); };
    bg.setTransform(1, 0, 0, 1, 0, 0);
    bg.save(); panel(bg, true, kA); bg.clip(); bg.fillStyle = rgba(PAL.ver, 0.92); bg.fillRect(0, 0, W, H);
    FX.speedLines(bg, t, { n: 36, color: [120, 30, 16], alpha: 0.6, angle: -0.12, len: 1.4, w: 1.6, seed: 3 });
    bg.restore();
    if (kB > 0) { bg.save(); panel(bg, false, kB); bg.clip(); bg.fillStyle = rgba(PAL.azu, 0.95); bg.fillRect(0, 0, W, H); FX.speedLines(bg, t, { n: 36, color: [10, 30, 60], alpha: 0.6, angle: Math.PI + 0.12, len: 1.4, w: 1.6, seed: 4 }); bg.restore(); }

    {
      const push = (t - t0) * 0.06;
      fg.save(); fg.setTransform(1, 0, 0, 1, 0, 0); panel(fg, true, kA); fg.clip();
      fg.translate(W * 0.27 - (1 - kA) * 1400, H * 0.2); fg.scale(4.6 + push, 4.6 + push);
      for (const k of ['tGlowF', 'tGlowB']) { C[k].setTransform(fg.getTransform()); }
      const fn = (tt) => ({ kind: 'claude', dir: 1, scale: 1, x: 0, y: 160, pose: RIG.pose('ready', { torso: 12 + Math.sin(tt * 2) * 1.5, head: -6, uaF: 60 + (tt - t0) * 18, faF: 110 + (tt - t0) * 40, sw: 120 + (tt - t0) * 30, ry: 0, rot: 0, lock: 1 }) });
      const r = RIG.drawFigure(fg, fn, t, { accentGlowCtx: gf, accentGlowA: 0.08 });
      const gl = clamp((t - 2.45) / 0.35);
      if (gl > 0 && gl < 1) { const L = RIG.weaponLine(r.S, 'sword'); const p = { x: lerp(L.base.x, L.tip.x, gl), y: lerp(L.base.y, L.tip.y, gl) }; FX.star(gf, null, 0.05, 0, p.x, p.y, { size: 34, n: 8, dur: 0.12, seed: 5 }); gf.save(); gf.fillStyle = 'rgba(255,250,235,0.9)'; gf.beginPath(); gf.arc(p.x, p.y, 3, 0, TAU); gf.fill(); gf.restore(); }
      const S = r.S, eg = pulse(t, 2.62, 0.03, 0.25);
      gf.save(); gf.fillStyle = rgba([255, 170, 120], Math.min(1, 0.95 * eg + 0.35)); gf.beginPath(); B.fillStroke(gf, [{ x: S.head.x + 1, y: S.head.y + 1 }, { x: S.head.x + 9, y: S.head.y }], (u) => 1.2 * (1 - Math.abs(u - 0.5) * 1.4)); gf.fill(); gf.restore();
      fg.restore();
    }
    if (kB > 0) {
      const push = (t - tB) * 0.08;
      fg.save(); fg.setTransform(1, 0, 0, 1, 0, 0); panel(fg, false, kB); fg.clip();
      fg.translate(W * 0.76 + (1 - kB) * 1400, H * 0.2); fg.scale(4.5 + push, 4.5 + push);
      for (const k of ['tGlowF', 'tGlowB']) { C[k].setTransform(fg.getTransform()); }
      FX.sigilCodex(fg, null, 0, 62, 92, clamp((t - tB) / 0.4), t, { spin: 0.6, ink: [120, 175, 220] });
      const fn = (tt) => ({ kind: 'codex', dir: -1, scale: 1, x: 0, y: 160, pose: RIG.pose('seal', { torso: 4 + Math.sin(tt * 2) * 1.5, head: -4, rot: 0, lock: 1 }) });
      const r = RIG.drawFigure(fg, fn, t, { accentGlowCtx: gf, accentGlowA: 0.12, accent: [150, 210, 250] });
      const S = r.S, eg = pulse(t, 3.15, 0.03, 0.3);
      gf.save(); gf.fillStyle = rgba([150, 225, 255], Math.min(1, 0.95 * eg + 0.4)); gf.beginPath(); B.fillStroke(gf, [{ x: S.head.x - 1, y: S.head.y }, { x: S.head.x - 9, y: S.head.y - 1 }], (u) => 1.3 * (1 - Math.abs(u - 0.5) * 1.4)); gf.fill(); gf.restore();
      gf.save(); gf.fillStyle = rgba(PAL.azuGlow, 0.7 * clamp((t - tB) / 0.2)); gf.beginPath(); gf.arc(S.handF.x, S.handF.y, 7, 0, TAU); gf.fill(); gf.restore();
      fg.restore();
    }
    fg.setTransform(1, 0, 0, 1, 0, 0);
    const sk = kB > 0 ? kB : 0;
    const spts = []; for (let i = 0; i <= 24; i++) { const y = -40 + (H + 80) * (i / 24); spts.push({ x: seam(y, sk) + 7 - (1 - kA) * 1400, y }); }
    B.dryBrush(fg, spts, 46, PAL.ink, 1, 9, { dryness: -0.05, taper: (u) => 0.6 + 0.4 * Math.sin(u * 3) });
    ui.setTransform(1, 0, 0, 1, 0, 0);
    brushText(ui, 'Claude Code', 90 - (1 - kA) * 400, H - 110, '108px MaShanZheng', rgba(PAL.paper, 1), clamp((t - 2.5) / 0.35), { shadow: 'rgba(20,10,5,0.55)' });
    brushText(ui, '主 Agent · 剑客', 96 - (1 - kA) * 400, H - 52, '40px MaShanZheng', rgba([255, 225, 200], 0.95), clamp((t - 2.6) / 0.35));
    if (kB > 0) {
      brushText(ui, 'Codex', W - 90 + (1 - kB) * 400, 170, '120px MaShanZheng', rgba(PAL.paper, 1), clamp((t - 3.05) / 0.3), { align: 'right', shadow: 'rgba(5,10,25,0.55)' });
      brushText(ui, '主 Agent · 枪将', W - 96 + (1 - kB) * 400, 230, '40px MaShanZheng', rgba([210, 235, 255], 0.95), clamp((t - 3.12) / 0.3), { align: 'right' });
    }
    return { rblur: [0.5, 0.5, 0.03 * pulse(t, tB, 0.01, 0.15) + 0.03 * pulse(t, t0, 0.01, 0.15)], chroma: 0.006 * pulse(t, tB, 0.01, 0.1), paperDark: 0.2 };
  }

  // ------------------------------------------------------------------ title
  function titleCard(t, C) {
    const ui = C.tUi; ui.setTransform(1, 0, 0, 1, 0, 0);
    const th = ev('title_hit');
    if (t < th - 0.05) return;
    // slow drift-in of the whole title block
    const push = 1 + 0.035 * E.inOutQuad(clamp((t - th) / 3.8));
    ui.save(); ui.translate(W / 2, 420); ui.scale(push, push); ui.translate(-W / 2, -420);
    // measure the three parts so nothing collides: [Claude Code]  大战  [Codex]
    ui.font = '300px ZhiMangXing'; const wD = ui.measureText('大战').width;
    ui.font = '92px MaShanZheng'; const wC = ui.measureText('Claude Code').width;
    ui.font = '104px MaShanZheng'; const wX = ui.measureText('Codex').width;
    const gap = 46, total = wC + gap + wD + gap + wX, x0 = W / 2 - total / 2;
    const xC = x0 + wC, xD = x0 + wC + gap + wD / 2, xX = xD + wD / 2 + gap;
    const k = E.outExpo(clamp((t - th + 0.04) / 0.3));
    const sx0 = x0 - 110, sx1 = Math.min(W - 40, xX + wX + 330);
    const sw = []; for (let i = 0; i <= 40; i++) { const u = (i / 40) * k; sw.push({ x: lerp(sx0, sx1, u), y: 392 + Math.sin(u * 2.6 + 0.4) * 22 - u * 22 }); }
    if (sw.length > 2) B.bigStroke(ui, sw, 220, PAL.ink, 0.95, 21);
    FX.burst(ui, t, th, sx0 + 60, 395, { n: 46, speed: 1100, size: 8, seed: 9, life: 0.9, grav: 600, alpha: 0.95, dir: Math.PI, spread: 2.2 });
    FX.burst(ui, t, th + 0.2, sx1 - 40, 370, { n: 30, speed: 800, size: 6, seed: 10, life: 0.8, grav: 600, alpha: 0.9, dir: 0, spread: 1.6 });
    brushText(ui, 'Claude Code', xC, 425, '92px MaShanZheng', rgba([246, 226, 206], 1), clamp((t - th - 0.08) / 0.4), { align: 'right' });
    brushText(ui, 'Codex', xX, 428, '104px MaShanZheng', rgba([160, 210, 242], 1), clamp((t - th - 0.18) / 0.4), { align: 'left' });
    const s2 = lerp(1.25, 1, E.outCubic(clamp((t - th) / 0.18)));
    ui.save(); ui.translate(xD, 420); ui.scale(s2, s2);
    brushText(ui, '大战', 0, 95, '300px ZhiMangXing', rgba([200, 48, 26], 1), clamp((t - th) / 0.22), { align: 'center', outline: 'rgba(241,233,216,0.95)', outlineW: 8 });
    ui.restore();
    sealStamp(ui, Math.min(W - 90, sx1 + 10), 545, 96, clamp((t - ev('seal_stamp', 1)) / 0.08), '机制对决', 1, PAL.ver);
    ui.restore();
    const sub = clamp((t - 22.3) / 0.6);
    if (sub > 0) {
      brushText(ui, '多 Agent / Sub-agent 底层机制对比', W / 2, 660, '54px MaShanZheng', rgba(PAL.ink, 1), sub, { align: 'center' });
      brushText(ui, '影分身 · 即用即散    对    空间召唤 · 常驻待命', W / 2, 724, '38px MaShanZheng', rgba([70, 60, 50], 1), clamp((t - 22.6) / 0.6), { align: 'center' });
    }
  }

  // ------------------------------------------------------------------ opening ink drop
  function opening(t, C) {
    const fg = C.tUi;
    const td = ev('ink_drop');
    fg.save(); fg.setTransform(1, 0, 0, 1, 0, 0);
    const dropX = W * 0.5, dropY = H * 0.36;
    if (t < td) { const u = t / td; const y = lerp(-80, dropY, E.inQuad(u)); fg.fillStyle = rgba(PAL.ink, 1); fg.beginPath(); fg.ellipse(dropX, y, 8, 12 + u * 10, 0, 0, TAU); fg.fill(); }
    else { FX.burst(fg, t, td, dropX, dropY, { n: 46, speed: 560, size: 4, seed: 4, life: 0.7, grav: 0, drag: 6, streak: 0.06 }); const u = clamp((t - td) / 0.45); fg.globalAlpha = (1 - u) * 0.85; fg.fillStyle = rgba(PAL.ink, 1); fg.beginPath(); B.blotPath(fg, dropX, dropY, 22 + 70 * E.outCubic(u), 3, 0.3, 30); fg.fill(); }
    fg.restore();
    const rr = t < td ? 0 : 2600 * E.inOutCubic(clamp((t - td) / 1.9)) + 60 * clamp((t - td) / 0.1);
    return [dropX, dropY, rr, 1];
  }

  // ------------------------------------------------------------------ main render
  function render(t, C) {
    let fx = { grain: 0.018 };
    const s = CUES.shots.find((s) => t >= s.t0 && t < s.t1) || CUES.shots[CUES.shots.length - 1];
    if (s.id === 'S2_close') {
      fx = Object.assign(fx, vsPanels(t, C));
    } else {
      let cam = punch(camTracks[s.id](t), t);
      // tighter framing + lower horizon for the action shots (less empty floor)
      if (/S3|S4|S5|S7/.test(s.id)) { cam = { ...cam, zoom: cam.zoom * 1.12 }; cam.y = Math.min(cam.y, -(0.3 * H) / cam.zoom); }
      else if (s.id === 'S6_climax' && t > 17.6) cam.y = Math.min(cam.y, -(0.28 * H) / cam.zoom);
      world(t, C, cam);
      fx = Object.assign(fx, impactFx(t));
      if (s.id === 'S1_open') {
        fx.reveal = opening(t, C);
        // names brushed in beside each figure on the brush_stroke cues
        const ui = C.tUi; ui.save(); ui.setTransform(1, 0, 0, 1, 0, 0);
        const sp = (x, y) => ({ x: W / 2 + (x - cam.x) * cam.zoom, y: H / 2 + (y - cam.y) * cam.zoom });
        const p1 = sp(-560, -230), p2 = sp(560, -230), b1 = ev('brush_stroke', 0), b2 = ev('brush_stroke', 1);
        brushText(ui, 'Claude Code', p1.x, p1.y, '64px MaShanZheng', rgba(PAL.ink, 0.92), clamp((t - b1) / 0.35), { align: 'center' });
        sealStamp(ui, p1.x + 190, p1.y - 22, 40, clamp((t - b1 - 0.3) / 0.06), '剑', 1, PAL.ver);
        brushText(ui, 'Codex', p2.x, p2.y, '70px MaShanZheng', rgba([24, 40, 64], 0.92), clamp((t - b2) / 0.35), { align: 'center' });
        sealStamp(ui, p2.x + 120, p2.y - 24, 40, clamp((t - b2 - 0.3) / 0.06), '枪', 1, [40, 86, 130]);
        ui.restore();
      }
      const dash = Math.max(win(t, 3.74, 4.0, 0.05, 0.02), win(t, 7.7, 8.0, 0.05, 0.02), win(t, 16.8, 17.5, 0.1, 0.02));
      if (dash > 0) FX.speedLines(C.tFg, t, { n: 30, alpha: 0.35 * dash, angle: s.id === 'S6_climax' ? 0.5 : 0, len: 1.5 });
      const foc = Math.max(win(t, 4.0, 4.16, 0.01, 0.05), win(t, 17.5, 17.75, 0.01, 0.1), win(t, 9.5, 9.7, 0.01, 0.1) * 0.7, win(t, 8.0, 8.12, 0.01, 0.05) * 0.8);
      if (foc > 0) { const m = t < 5 ? IMP[0] : t < 9 ? IMP[6] : t < 10 ? null : IMP[IMP.length - 1]; const p = m ? posOf(m) : { x: 520, y: -40 }; const cm = shakeCam(cam, t); const sx = W / 2 + (p.x - cm.x) * cm.zoom, sy = H / 2 + (p.y - cm.y) * cm.zoom; FX.focusLines(C.tFg, t, sx, sy, { n: 90, alpha: 0.85 * foc, r0: 260 }); }
      const rbAmt = 0.05 * dash + 0.06 * Math.max(...IMP.map((m) => m.size * pulse(t, m.t, 0.005, 0.1)));
      fx.rblur = [0.5, 0.45, rbAmt];
      const dom = domain(t); const dA = dom ? smooth(0, 1200, dom.r) : 0;
      fx.tint = [lerp(1, 0.92, dA), lerp(1, 0.98, dA), lerp(1, 1.08, dA)];
      fx.paperDark = 0.35 + 0.3 * dA;
      fx.glowGain = lerp(1, 0.75, dA);
      caption(C, t, 8.45, 9.45, 'L', '影分身', 'Claude Code · Sub-agent', '即用即散 —— 任务一完成，框架自动回收', PAL.ver);
      caption(C, t, 14.35, 15.45, 'R', '空间召唤', 'Codex · Sub-agent', '常驻待命 —— 打完仍在场，主线程显式回收', PAL.azu);
      if (s.id === 'S8_title') titleCard(t, C);
      if (t > 17.5 && t < 19) { fx.contrast = 1.12; fx.sat = 0.85; }
    }
    fx.fade = smooth(24.3, 25.0, t);
    return fx;
  }

  function init() {}
  return { render, init, AT, claude, codex, soldiers, clones4, clones6 };
})();
