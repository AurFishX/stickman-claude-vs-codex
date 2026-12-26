// rig.js — 2D skeletal ink characters (Claude 剑客, Codex 枪将, 分身, 灵将) with
// stateless history-driven cloth: ribbons/scarves/robes trail along the bones' past
// trajectories, so every frame is a pure function of time (parallel-render friendly).
'use strict';
const RIG = (() => {
  const { clamp, lerp, noise1, hash, TAU, DEG } = U;
  const { PAL, rgba } = B;

  // ---- dimensions (scale 1 ≈ 175 units tall) ----
  const D = { torso: 50, neck: 7, headR: 9.6, ua: 30, fa: 27, th: 42, sh: 43, foot: 15 };

  // ---- pose library (facing right; limb angle 0 = down, + = forward; torso 0 = up, + lean fwd) ----
  // keys: torso head uaF faF uaB faB thF shF thB shB sw (weapon) ry (root lift) rx
  const P = {
    stand:   { torso: 4, head: 0, uaF: 12, faF: 28, uaB: -8, faB: 6, thF: 9, shF: -1, thB: -7, shB: -9, sw: 175, ry: 0, rx: 0 },
    ready:   { torso: 16, head: -10, uaF: 52, faF: 92, uaB: -55, faB: 140, thF: 38, shF: 4, thB: -38, shB: -46, sw: 96, ry: 0, rx: 0 },
    readyLow:{ torso: 30, head: -24, uaF: 70, faF: 104, uaB: -70, faB: -40, thF: 62, shF: 0, thB: -50, shB: -78, sw: 100, ry: 0, rx: 0 },
    dash:    { torso: 58, head: -40, uaF: -20, faF: -60, uaB: -64, faB: -95, thF: 82, shF: 18, thB: -55, shB: -110, sw: -100, ry: -8, rx: 0 },
    dashFwd: { torso: 52, head: -36, uaF: 70, faF: 96, uaB: -60, faB: -100, thF: 92, shF: 22, thB: -48, shB: -100, sw: 92, ry: -10, rx: 0 },
    windup:  { torso: -12, head: 6, uaF: 165, faF: 210, uaB: -40, faB: 40, thF: 40, shF: 8, thB: -40, shB: -50, sw: 245, ry: 0, rx: 0 },
    slash:   { torso: 44, head: -28, uaF: 78, faF: 62, uaB: -70, faB: -110, thF: 70, shF: 2, thB: -52, shB: -84, sw: 40, ry: 0, rx: 0 },
    slashUp: { torso: -6, head: -12, uaF: 140, faF: 165, uaB: -60, faB: -20, thF: 50, shF: 10, thB: -30, shB: -40, sw: 175, ry: 0, rx: 0 },
    thrust:  { torso: 40, head: -30, uaF: 88, faF: 90, uaB: -78, faB: -95, thF: 72, shF: 0, thB: -52, shB: -64, sw: 90, ry: 0, rx: 0 },
    block:   { torso: -6, head: 4, uaF: 58, faF: 150, uaB: 30, faB: 120, thF: 34, shF: 12, thB: -34, shB: -30, sw: 118, ry: 0, rx: 0 },
    hurt:    { torso: -24, head: 22, uaF: 74, faF: 120, uaB: 40, faB: 80, thF: 40, shF: 30, thB: -24, shB: -10, sw: 140, ry: 0, rx: 0 },
    slide:   { torso: -10, head: 4, uaF: 50, faF: 90, uaB: -90, faB: -70, thF: 55, shF: 10, thB: -62, shB: -95, sw: 100, ry: 0, rx: 0 },
    leap:    { torso: 18, head: -10, uaF: 120, faF: 170, uaB: -60, faB: -20, thF: 115, shF: -10, thB: 30, shB: -70, sw: 200, ry: -60, rx: 0 },
    dive:    { torso: 75, head: -60, uaF: 100, faF: 105, uaB: -70, faB: -110, thF: 30, shF: -40, thB: -20, shB: -80, sw: 105, ry: -40, rx: 0 },
    seal:    { torso: 2, head: -4, uaF: 28, faF: 168, uaB: 22, faB: 160, thF: 30, shF: -2, thB: -30, shB: 2, sw: 200, ry: 0, rx: 0 },
    cast:    { torso: -8, head: -10, uaF: 115, faF: 135, uaB: -60, faB: -10, thF: 36, shF: 4, thB: -36, shB: -20, sw: 190, ry: 0, rx: 0 },
    point:   { torso: 2, head: -4, uaF: 92, faF: 94, uaB: -20, faB: 10, thF: 30, shF: 2, thB: -30, shB: -12, sw: 200, ry: 0, rx: 0 },
    slam:    { torso: 66, head: -50, uaF: 62, faF: 6, uaB: -40, faB: 50, thF: 92, shF: -12, thB: -12, shB: -100, sw: 200, ry: 0, rx: 0 },
    crouch:  { torso: 34, head: -20, uaF: 40, faF: 90, uaB: -40, faB: -60, thF: 100, shF: -15, thB: -10, shB: -110, sw: 110, ry: 0, rx: 0 },
    land:    { torso: 46, head: -30, uaF: 80, faF: 60, uaB: -100, faB: -60, thF: 105, shF: -20, thB: -40, shB: -112, sw: 20, ry: 0, rx: 0 },
    // spear general specific
    spearGuard: { torso: 10, head: -6, uaF: 40, faF: 84, uaB: -20, faB: 80, thF: 36, shF: 4, thB: -36, shB: -40, sw: 78, ry: 0, rx: 0 },
    spearThrust:{ torso: 38, head: -26, uaF: 86, faF: 92, uaB: 50, faB: 88, thF: 76, shF: 2, thB: -50, shB: -66, sw: 90, ry: 0, rx: 0 },
    spearHigh:  { torso: -4, head: -4, uaF: 150, faF: 160, uaB: 50, faB: 120, thF: 32, shF: 4, thB: -32, shB: -26, sw: 170, ry: 0, rx: 0 },
    spearBlock: { torso: -8, head: 6, uaF: 70, faF: 140, uaB: 30, faB: 110, thF: 34, shF: 14, thB: -34, shB: -30, sw: 160, ry: 0, rx: 0 },
    salute:     { torso: 0, head: 0, uaF: 10, faF: 2, uaB: 0, faB: 0, thF: 6, shF: 0, thB: -6, shB: -2, sw: 180, ry: 0, rx: 0 },
  };
  const pose = (name, over) => Object.assign({}, P[name], over || {});

  // ---- keyframed actor: keys [{t, p:'name'|{...}, o:{over}, x, y, dir, e}] -> fn(t) ----
  function actor(base, keys) {
    const ks = keys.map((k) => ({ t: k.t, e: k.e || 'inOutCubic', v: Object.assign({ rot: 0, lock: 1 }, typeof k.p === 'string' ? P[k.p] : k.p, k.o || {}, { X: k.x, Y: k.y }) }));
    // carry X/Y forward when omitted
    for (let i = 0; i < ks.length; i++) { if (ks[i].v.X === undefined) ks[i].v.X = i ? ks[i - 1].v.X : 0; if (ks[i].v.Y === undefined) ks[i].v.Y = i ? ks[i - 1].v.Y : 0; }
    const tr = U.track(ks);
    const f = (t) => { const v = tr(t); return Object.assign({}, base, { pose: v, x: v.X, y: v.Y }); };
    f.cuts = ks.filter((k) => k.e === 'snap').map((k) => k.t);
    return f;
  }

  // ---- skeleton solve ----
  const ldir = (a, dir) => ({ x: Math.sin(a * DEG) * dir, y: Math.cos(a * DEG) });
  const tdir = (a, dir) => ({ x: Math.sin(a * DEG) * dir, y: -Math.cos(a * DEG) });
  const add = (p, d, l) => ({ x: p.x + d.x * l, y: p.y + d.y * l });

  function solve(st) {
    const p = st.pose, dir = st.dir || 1, s = st.scale || 1;
    const S = {};
    const O = { x: 0, y: 0 };
    // optional whole-body rotation (flips / dives), applied to every direction
    const rr = (p.rot || 0) * DEG * dir, cr = Math.cos(rr), sr = Math.sin(rr);
    const rot = (d) => ({ x: d.x * cr - d.y * sr, y: d.x * sr + d.y * cr });
    const LD = (a) => rot(ldir(a, dir)), TD = (a) => rot(tdir(a, dir));
    const up = TD(p.torso), fwd = rot({ x: dir, y: 0 });
    S.hip = O; S.chest = add(O, up, D.torso * s);
    const sh0 = add(O, up, D.torso * 0.9 * s);
    S.shF = add(sh0, fwd, 2.5 * s); S.shB = add(sh0, fwd, -2.5 * s);
    S.hipF = add(O, fwd, 3 * s); S.hipB = add(O, fwd, -3 * s);
    S.kneeF = add(S.hipF, LD(p.thF), D.th * s); S.ankF = add(S.kneeF, LD(p.shF), D.sh * s); S.toeF = add(S.ankF, LD(p.ftF ?? (p.shF + 90)), D.foot * s);
    S.kneeB = add(S.hipB, LD(p.thB), D.th * s); S.ankB = add(S.kneeB, LD(p.shB), D.sh * s); S.toeB = add(S.ankB, LD(p.ftB ?? (p.shB + 90)), D.foot * s);
    const hup = TD(p.torso + p.head);
    S.neck = add(S.chest, up, 2 * s); S.head = add(S.neck, hup, (D.neck + D.headR) * s);
    S.elbF = add(S.shF, LD(p.uaF), D.ua * s); S.wrF = add(S.elbF, LD(p.faF), D.fa * s); S.handF = add(S.wrF, LD(p.faF), 4 * s);
    S.elbB = add(S.shB, LD(p.uaB), D.ua * s); S.wrB = add(S.elbB, LD(p.faB), D.fa * s); S.handB = add(S.wrB, LD(p.faB), 4 * s);
    S.waist = add(O, up, 9 * s);
    // ground lock: lowest foot point touches ground, then lift by ry
    const low = Math.max(S.ankF.y + 3 * s, S.toeF.y + 2 * s, S.ankB.y + 3 * s, S.toeB.y + 2 * s);
    const ox = st.x + (p.rx || 0) * s, oy = (st.y || 0) - low * (p.lock ?? 1) + (p.ry || 0) * s;
    for (const k in S) S[k] = { x: S[k].x + ox, y: S[k].y + oy };
    S.hup = hup; S.up = up; S.fwd = fwd; S.swd = LD(p.sw); S.s = s; S.dir = dir;
    return S;
  }

  // ---- history samples (for cloth + trails) ----
  const HDT = 1 / 60, HN = 34;
  // history time clamped at the actor's last hard cut (teleport) so cloth/trails never smear across cuts
  function histT(fn, t, back) { let tt = t - back; if (fn.cuts) for (const c of fn.cuts) if (c <= t && tt < c) tt = c; return tt; }
  function samples(fn, t) { const out = []; for (let j = 0; j <= HN; j++) out.push(solve(fn(histT(fn, t, j * HDT)))); return out; }

  // ribbon following anchor trajectory; returns pts
  function ribbon(SS, anchor, o, t) {
    const n = o.n || 12, seg = o.seg * SS[0].s, lagS = o.lag || 1;
    const pts = [anchor(SS[0])];
    const rest = o.rest || { x: -SS[0].dir * 0.85, y: 0.45 };
    for (let k = 1; k <= n; k++) {
      const j = Math.min(HN, Math.round(k * lagS));
      const h = anchor(SS[j]);
      const fl = (o.amp ?? 0.5) * (k / n) * seg * Math.sin(k * (o.wave || 0.7) - t * (o.freq || 9) + (o.ph || 0)) + noise1(t * 3 + k * 0.4, o.seed || 1) * seg * 0.3 * (k / n);
      const prev = pts[k - 1];
      // target = where the anchor was (history) + rest bias (wind/gravity)
      const dx = (h.x - pts[0].x) + rest.x * seg * k, dy = (h.y - pts[0].y) + rest.y * seg * k;
      let tx = pts[0].x + dx - prev.x, ty = pts[0].y + dy - prev.y;
      let l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const px = -ty, py = tx;
      let nx = tx + px * fl / seg, ny = ty + py * fl / seg; const l2 = Math.hypot(nx, ny) || 1;
      pts.push({ x: prev.x + nx / l2 * seg, y: prev.y + ny / l2 * seg });
    }
    return pts;
  }

  // ---- shape helpers into Path2D ----
  function capsule(path, a, b, ra, rb) { B.capsulePath(path, a, b, ra, rb); }
  function strip(path, pts, wf) { B.fillStroke(path, pts, wf); }

  // piecewise-linear width profile helper
  const prof = (arr) => (u) => { const n = arr.length - 1, x = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(x); return lerp(arr[i], arr[i + 1], x - i); };
  const mid = (a, b, k = 0.5) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });

  // limbs as continuous tapered brush strokes (no capsule joints)
  function limbs(path, S, side, s, armScale = 1, legScale = 1, armPath = null) {
    const F = side === 'F';
    const sh = F ? S.shF : S.shB, elb = F ? S.elbF : S.elbB, wr = F ? S.wrF : S.wrB, hand = F ? S.handF : S.handB;
    const hp = F ? S.hipF : S.hipB, kn = F ? S.kneeF : S.kneeB, an = F ? S.ankF : S.ankB, toe = F ? S.toeF : S.toeB;
    const L = legScale * s;
    B.fillStroke(path, [hp, mid(hp, kn, 0.45), kn, mid(kn, an, 0.4), an], prof([9.8 * L, 9.2 * L, 6.4 * L, 6.2 * L, 3.7 * s]));
    B.fillStroke(path, [an, mid(an, toe, 0.5), toe], prof([3.9 * s, 3.2 * s, 1.4 * s]));
    path = armPath || path;
    const A2 = armScale * s;
    B.fillStroke(path, [sh, mid(sh, elb), elb, mid(elb, wr), wr], prof([6.4 * A2, 5.7 * A2, 4.6 * A2, 4.8 * A2, 3.8 * A2]));
    const d = { x: hand.x - wr.x, y: hand.y - wr.y };
    B.fillStroke(path, [wr, { x: hand.x + d.x * 0.6, y: hand.y + d.y * 0.6 }], prof([4.4 * s, 3.6 * s]));
  }

  function torsoShape(path, S, s, bulk = 1) {
    const up = S.up, side = { x: -up.y, y: up.x };
    // chest: wide shoulders, narrower waist (robe body)
    const c = S.chest, h = S.hip;
    const P1 = { x: h.x + side.x * 11 * s * bulk, y: h.y + side.y * 11 * s * bulk }, P2 = { x: h.x - side.x * 11 * s * bulk, y: h.y - side.y * 11 * s * bulk };
    const Q1 = { x: c.x + side.x * 13.5 * s * bulk - up.x * 4 * s, y: c.y + side.y * 13.5 * s * bulk - up.y * 4 * s }, Q2 = { x: c.x - side.x * 13.5 * s * bulk - up.x * 4 * s, y: c.y - side.y * 13.5 * s * bulk - up.y * 4 * s };
    path.moveTo(P1.x, P1.y); path.quadraticCurveTo((P1.x + Q1.x) / 2 + side.x * 3 * s, (P1.y + Q1.y) / 2 + side.y * 3 * s, Q1.x, Q1.y);
    path.quadraticCurveTo(c.x + up.x * 6 * s, c.y + up.y * 6 * s, Q2.x, Q2.y);
    path.quadraticCurveTo((P2.x + Q2.x) / 2 - side.x * 3 * s, (P2.y + Q2.y) / 2 - side.y * 3 * s, P2.x, P2.y); path.closePath();
    capsule(path, S.chest, S.neck, 6 * s, 4.6 * s);
    capsule(path, S.neck, S.head, 5.2 * s, 4 * s);
    const ha = Math.atan2(S.hup.y, S.hup.x); path.moveTo(S.head.x + Math.cos(ha) * D.headR * 1.1 * s, S.head.y + Math.sin(ha) * D.headR * 1.1 * s); path.ellipse(S.head.x - S.hup.x * 0.8 * s, S.head.y - S.hup.y * 0.8 * s, D.headR * 1.1 * s, D.headR * 0.95 * s, ha, 0, TAU);
    // jaw / chin toward the facing side
    path.moveTo(S.head.x, S.head.y); B.capsulePath(path, S.head, { x: S.head.x + S.fwd.x * 6 * s - S.hup.x * 5 * s, y: S.head.y + S.fwd.y * 6 * s - S.hup.y * 5 * s }, 6 * s, 3.5 * s);
  }

  // robe skirt between thighs with fluttering hem
  function skirt(path, S, s, t, len = 1.2, seed = 1, flare = 1) {
    const w = S.waist, up = S.up, side = { x: -up.y, y: up.x };
    const wF = { x: w.x + S.fwd.x * 10 * s, y: w.y }, wB = { x: w.x - S.fwd.x * 10 * s, y: w.y };
    const kF = { x: S.hip.x + (S.kneeF.x - S.hip.x) * len + S.fwd.x * 6 * s * flare, y: S.hip.y + (S.kneeF.y - S.hip.y) * len };
    const kB = { x: S.hip.x + (S.kneeB.x - S.hip.x) * len - S.fwd.x * 8 * s * flare, y: S.hip.y + (S.kneeB.y - S.hip.y) * len };
    const mid = { x: (kF.x + kB.x) / 2, y: Math.max(kF.y, kB.y) * 0.5 + (kF.y + kB.y) * 0.25 + 6 * s };
    const fl = (k) => noise1(t * 4 + k, seed) * 4 * s;
    path.moveTo(wB.x, wB.y); path.lineTo(wF.x, wF.y);
    path.quadraticCurveTo(S.kneeF.x + S.fwd.x * 6 * s, (S.hip.y + S.kneeF.y) / 2, kF.x + fl(1), kF.y + fl(2));
    path.quadraticCurveTo(mid.x + fl(3), mid.y + fl(4), kB.x + fl(5), kB.y + fl(6));
    path.quadraticCurveTo(S.kneeB.x - S.fwd.x * 8 * s, (S.hip.y + S.kneeB.y) / 2, wB.x, wB.y); path.closePath();
  }

  // ======================================================================
  // character renderers. ctx = target fg ctx (already in world transform)
  // st = actor state fn; t = action time; opt: {color, alpha, glowCtx, rim, ...}
  // ======================================================================
  function drawFigure(ctx, fn, t, o = {}) {
    const SS = samples(fn, t), S = SS[0], s = S.s, st = fn(t);
    const kind = st.kind;
    const inkMain = o.ink || PAL.ink, inkBack = o.inkBack || B.mixc(inkMain, PAL.paper, 0.32);
    const back = new Path2D(), body = new Path2D(), accent = new Path2D(), accent2 = new Path2D(), backCloth = new Path2D(), weapon = new Path2D();
    const accentCol = o.accent || (kind === 'codex' || kind === 'soldier' ? PAL.azu : PAL.ver);

    // ---- back limbs (lighter ink: depth) ----
    limbs(back, S, 'B', s, kind === 'soldier' ? 1.25 : 1, kind === 'soldier' ? 1.18 : 1);

    // ---- cloth behind ----
    if (kind === 'codex') {
      // long cape from shoulders
      const cape = ribbon(SS, (q) => ({ x: q.chest.x - q.fwd.x * 6 * q.s, y: q.chest.y + 2 * q.s }), { n: 11, seg: 11, lag: 1.6, amp: 0.6, freq: 7, seed: 3, rest: { x: -S.dir * 0.55, y: 0.85 } }, t);
      strip(backCloth, cape, (u) => lerp(13, 20, Math.sin(u * 2.6)) * s * (1 - u * 0.5));
      const hair = ribbon(SS, (q) => ({ x: q.head.x - q.fwd.x * 6 * q.s, y: q.head.y - 6 * q.s }), { n: 12, seg: 7.5, lag: 1.3, amp: 0.7, freq: 10, seed: 5, rest: { x: -S.dir * 0.8, y: 0.6 } }, t);
      strip(body, hair, (u) => lerp(5.5, 0.8, u) * s);
      const hb1 = ribbon(SS, (q) => ({ x: q.head.x - q.fwd.x * 8 * q.s, y: q.head.y - 2 * q.s }), { n: 13, seg: 7, lag: 1.1, amp: 0.9, freq: 12, seed: 7, rest: { x: -S.dir * 0.9, y: 0.25 } }, t);
      strip(accent, hb1, (u) => lerp(2.4, 1.4, u) * s);
      const hb2 = ribbon(SS, (q) => ({ x: q.head.x - q.fwd.x * 8 * q.s, y: q.head.y }), { n: 10, seg: 7, lag: 1.4, amp: 1.0, freq: 11, seed: 8, ph: 1.5, rest: { x: -S.dir * 0.8, y: 0.45 } }, t);
      strip(accent, hb2, (u) => lerp(2.2, 1.2, u) * s);
    }
    if (kind === 'claude' || kind === 'clone') {
      // two hat ribbons + sash tails (vermilion)
      for (let k = 0; k < 2; k++) {
        const r = ribbon(SS, (q) => ({ x: q.head.x - q.fwd.x * (12 + k * 4) * q.s, y: q.head.y - 4 * q.s }), { n: 14, seg: 8, lag: 1.2 + k * 0.4, amp: 0.9, freq: 11 + k, seed: 11 + k, ph: k * 2, rest: { x: -S.dir * 0.85, y: 0.35 + k * 0.2 } }, t);
        strip(accent, r, (u) => lerp(2.8, 1.3, u) * s);
      }
      for (let k = 0; k < 2; k++) {
        const r = ribbon(SS, (q) => ({ x: q.waist.x - q.fwd.x * 8 * q.s, y: q.waist.y }), { n: 10, seg: 8, lag: 1.3 + k * 0.5, amp: 0.8, freq: 9 + k, seed: 21 + k, ph: k * 1.7, rest: { x: -S.dir * 0.6, y: 0.75 } }, t);
        strip(k ? accent : backCloth, r, (u) => lerp(4.5, 2.2, u) * s);
      }
    }
    if (kind === 'soldier') {
      const plume = ribbon(SS, (q) => ({ x: q.head.x + q.hup.x * 13 * q.s, y: q.head.y + q.hup.y * 13 * q.s }), { n: 9, seg: 7, lag: 1.4, amp: 0.8, freq: 9, seed: 31 + (st.id || 0), rest: { x: -S.dir * 0.85, y: 0.35 } }, t);
      strip(accent, plume, (u) => lerp(4, 1, u) * s);
      const tail = ribbon(SS, (q) => ({ x: q.waist.x - q.fwd.x * 9 * q.s, y: q.waist.y }), { n: 8, seg: 9, lag: 1.4, amp: 0.6, freq: 8, seed: 41 + (st.id || 0), rest: { x: -S.dir * 0.4, y: 0.9 } }, t);
      strip(backCloth, tail, (u) => lerp(8, 4, u) * s);
    }

    // ---- main body ----
    torsoShape(body, S, s, kind === 'soldier' ? 1.32 : kind === 'codex' ? 1.05 : 1);
    skirt(body, S, s, t, kind === 'codex' ? 1.45 : kind === 'soldier' ? 1.05 : 1.2, kind === 'codex' ? 4 : 2, kind === 'codex' ? 1.4 : 1);
    const armF = new Path2D();
    limbs(body, S, 'F', s, kind === 'soldier' ? 1.25 : 1, kind === 'soldier' ? 1.18 : 1, armF);

    // wide sleeve on front forearm (flowing)
    const slv = ribbon(SS, (q) => ({ x: (q.elbF.x + q.wrF.x) / 2, y: (q.elbF.y + q.wrF.y) / 2 + 3 * q.s }), { n: 6, seg: 6, lag: 1.2, amp: 0.4, freq: 8, seed: 51, rest: { x: -S.dir * 0.3, y: 1 } }, t);
    if (kind !== 'soldier') strip(body, slv, (u) => lerp(6.5, 2.5, u) * s);
    const slvB = ribbon(SS, (q) => ({ x: (q.elbB.x + q.wrB.x) / 2, y: (q.elbB.y + q.wrB.y) / 2 + 3 * q.s }), { n: 6, seg: 6, lag: 1.2, amp: 0.4, freq: 8, seed: 52, rest: { x: -S.dir * 0.3, y: 1 } }, t);
    if (kind !== 'soldier') strip(back, slvB, (u) => lerp(6, 2.2, u) * s);

    // ---- headgear ----
    const hu = S.hup, hs = { x: -hu.y, y: hu.x };
    if (kind === 'claude' || kind === 'clone') {
      // 斗笠 conical straw hat
      const c = { x: S.head.x + hu.x * 3 * s, y: S.head.y + hu.y * 3 * s };
      const apex = { x: c.x + hu.x * 15 * s, y: c.y + hu.y * 15 * s };
      const bl = { x: c.x + hs.x * 30 * s - hu.x * 2 * s, y: c.y + hs.y * 30 * s - hu.y * 2 * s }, br = { x: c.x - hs.x * 30 * s - hu.x * 2 * s, y: c.y - hs.y * 30 * s - hu.y * 2 * s };
      body.moveTo(bl.x, bl.y); body.quadraticCurveTo(c.x + hs.x * 12 * s + hu.x * 10 * s, c.y + hs.y * 12 * s + hu.y * 10 * s, apex.x, apex.y);
      body.quadraticCurveTo(c.x - hs.x * 12 * s + hu.x * 10 * s, c.y - hs.y * 12 * s + hu.y * 10 * s, br.x, br.y);
      body.quadraticCurveTo(c.x - hu.x * 4 * s, c.y - hu.y * 4 * s, bl.x, bl.y); body.closePath();
      // vermilion hat band
      strip(accent, [{ x: c.x + hs.x * 14 * s + hu.x * 4.5 * s, y: c.y + hs.y * 14 * s + hu.y * 4.5 * s }, { x: c.x - hs.x * 14 * s + hu.x * 4.5 * s, y: c.y - hs.y * 14 * s + hu.y * 4.5 * s }], () => 1.8 * s);
    } else if (kind === 'codex') {
      // topknot + jade crown
      const k = { x: S.head.x + hu.x * 10 * s - S.fwd.x * 2 * s, y: S.head.y + hu.y * 10 * s };
      body.moveTo(k.x + 5 * s, k.y); body.arc(k.x, k.y, 5 * s, 0, TAU);
      strip(accent, [{ x: k.x - hs.x * 7 * s, y: k.y - hs.y * 7 * s }, { x: k.x + hs.x * 7 * s, y: k.y + hs.y * 7 * s }], () => 1.8 * s);
      // azure sash at waist
      strip(accent, [{ x: S.waist.x - S.fwd.x * 11 * s, y: S.waist.y }, { x: S.waist.x + S.fwd.x * 11 * s, y: S.waist.y }], () => 2.6 * s);
    } else if (kind === 'soldier') {
      // heavy helmet with tall crest, big pauldrons, lamellar skirt, shield on the off arm
      const c = { x: S.head.x + hu.x * 2 * s, y: S.head.y + hu.y * 2 * s };
      body.moveTo(c.x + 13 * s, c.y); body.ellipse(c.x, c.y, 13 * s, 12 * s, Math.atan2(hu.y, hu.x), 0, TAU);
      strip(body, [{ x: c.x + hs.x * 17 * s - hu.x * 4 * s, y: c.y + hs.y * 17 * s - hu.y * 4 * s }, { x: c.x - hs.x * 17 * s - hu.x * 4 * s, y: c.y - hs.y * 17 * s - hu.y * 4 * s }], () => 2.8 * s);
      strip(body, [{ x: c.x + hu.x * 10 * s, y: c.y + hu.y * 10 * s }, { x: c.x + hu.x * 22 * s - S.fwd.x * 6 * s, y: c.y + hu.y * 22 * s }, { x: c.x + hu.x * 30 * s - S.fwd.x * 16 * s, y: c.y + hu.y * 30 * s }], (u) => lerp(3.5, 0.8, u) * s);
      for (const sh of [S.shF, S.shB]) { const pa = sh === S.shF ? body : back; pa.moveTo(sh.x + 15 * s, sh.y); pa.ellipse(sh.x, sh.y + 3 * s, 15 * s, 9 * s, Math.atan2(S.up.y, S.up.x) + Math.PI / 2, 0, TAU); }
      for (let k = 0; k < 3; k++) { const y0 = 6 + k * 9; strip(accent2, [{ x: S.hip.x - S.fwd.x * 13 * s + S.up.x * -y0 * s, y: S.hip.y - S.up.y * -y0 * s + y0 * 0.0 * s }, { x: S.hip.x + S.fwd.x * 13 * s + S.up.x * -y0 * s, y: S.hip.y - S.up.y * -y0 * s }], () => 1.1 * s); }
      strip(accent2, [S.chest, S.waist], () => 1.4 * s);
      if (o.weapon !== 'halberd') { back.moveTo(S.handB.x + 17 * s, S.handB.y); back.ellipse(S.handB.x, S.handB.y, 17 * s, 21 * s, 0, 0, TAU); }
    }

    // ---- weapon ----
    const wpn = o.weapon || (kind === 'codex' || kind === 'soldier' ? 'spear' : 'sword');
    const h = S.handF, d = S.swd, pd = { x: -d.y, y: d.x };
    let tip, base;
    if (wpn === 'sword') {
      base = { x: h.x - d.x * 9 * s, y: h.y - d.y * 9 * s };
      tip = { x: h.x + d.x * 78 * s, y: h.y + d.y * 78 * s };
      const g = { x: h.x + d.x * 5 * s, y: h.y + d.y * 5 * s };
      strip(weapon, [{ x: g.x + d.x * 2 * s, y: g.y + d.y * 2 * s }, { x: (g.x + tip.x) / 2, y: (g.y + tip.y) / 2 }, tip], (u) => lerp(2.3, 1.6, u) * s * (u > 0.92 ? (1 - u) / 0.08 : 1));
      capsule(weapon, base, g, 2.2 * s, 2.2 * s);
      capsule(weapon, { x: g.x + pd.x * 7 * s, y: g.y + pd.y * 7 * s }, { x: g.x - pd.x * 7 * s, y: g.y - pd.y * 7 * s }, 2 * s, 2 * s);
      if (kind === 'claude' || kind === 'clone') { // pommel tassel
        const ts = ribbon(SS, (q) => { const dd = q.swd; return { x: q.handF.x - dd.x * 10 * q.s, y: q.handF.y - dd.y * 10 * q.s }; }, { n: 6, seg: 5, lag: 1, amp: 0.8, freq: 12, seed: 61, rest: { x: 0, y: 1 } }, t);
        strip(accent, ts, (u) => lerp(1.8, 1, u) * s);
      }
    } else if (wpn === 'spear' || wpn === 'halberd') {
      const fwdL = (o.spearLen || 115) * s, backL = 55 * s;
      base = { x: h.x - d.x * backL, y: h.y - d.y * backL }; tip = { x: h.x + d.x * fwdL, y: h.y + d.y * fwdL };
      capsule(weapon, base, tip, 2.1 * s, 1.7 * s);
      const hb = { x: tip.x + d.x * 22 * s, y: tip.y + d.y * 22 * s };
      weapon.moveTo(hb.x, hb.y); weapon.lineTo(tip.x + pd.x * 5 * s, tip.y + pd.y * 5 * s); weapon.lineTo(tip.x - d.x * 3 * s, tip.y - d.y * 3 * s); weapon.lineTo(tip.x - pd.x * 5 * s, tip.y - pd.y * 5 * s); weapon.closePath();
      if (wpn === 'halberd') { const c = { x: tip.x - d.x * 6 * s, y: tip.y - d.y * 6 * s }; weapon.moveTo(c.x, c.y); weapon.quadraticCurveTo(c.x + pd.x * 20 * s, c.y + pd.y * 20 * s, c.x + pd.x * 16 * s - d.x * 16 * s, c.y + pd.y * 16 * s - d.y * 16 * s); weapon.lineTo(c.x - d.x * 10 * s, c.y - d.y * 10 * s); weapon.closePath(); }
      // tassel below head
      const ts = ribbon(SS, (q) => { const dd = q.swd, L = (o.spearLen || 115) * q.s; return { x: q.handF.x + dd.x * (L - 2 * q.s), y: q.handF.y + dd.y * (L - 2 * q.s) }; }, { n: 6, seg: 5, lag: 1, amp: 0.9, freq: 12, seed: 62 + (st.id || 0), rest: { x: -S.dir * 0.4, y: 0.9 } }, t);
      strip(accent, ts, (u) => lerp(3.6, 1, u) * s);
      tip = hb;
    }

    // ---- paint ----
    const A = o.alpha ?? 1;
    if (o.rimCtx && o.rim) {
      const rc = o.rimCtx; rc.save(); rc.setTransform(ctx.getTransform());
      rc.fillStyle = rgba(o.rim, (o.rimA ?? 0.8) * A); rc.strokeStyle = rc.fillStyle; rc.lineWidth = (o.rimW || 5) * s; rc.lineJoin = 'round';
      for (const pth of [back, body, armF, backCloth, weapon]) { rc.fill(pth); rc.stroke(pth); }
      rc.restore();
    }
    // translucent figures are painted opaque on a scratch layer, then composited once (no overlap seams)
    let tc0 = ctx, scratch = null;
    if (A < 0.999) {
      scratch = getScratch(ctx.canvas); const sx = scratch.getContext('2d');
      sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, scratch.width, scratch.height); sx.setTransform(ctx.getTransform()); tc0 = sx;
    }
    const c2 = tc0;
    c2.save();
    c2.fillStyle = rgba(o.inkCloth || inkMain, 1); c2.fill(backCloth);
    c2.fillStyle = rgba(inkBack, 1); c2.fill(back);
    const sepC = rgba(o.sepCol || PAL.paper, o.sep ?? 0.9);
    // paper-white separation lines keep overlapping parts readable (剪影分离线)
    if (o.sep !== 0) { c2.strokeStyle = sepC; c2.lineWidth = 1.8 * s; c2.lineJoin = 'round'; c2.stroke(body); }
    c2.fillStyle = rgba(inkMain, 1); c2.fill(body);
    if (o.sep !== 0) { c2.lineWidth = 2.2 * s; c2.stroke(armF); }
    c2.fill(armF); c2.fill(weapon);
    if (o.texture !== false) {
      c2.save(); c2.clip(body);
      const tcol = B.mixc(inkMain, PAL.paper, 0.22), up = S.up;
      const strokes = [[S.chest, S.hip, 0.9], [S.hip, S.kneeF, 1.2], [S.hip, S.kneeB, 1.0], [S.shF, S.waist, 0.7]];
      strokes.forEach(([a, b, w], k) => { const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push({ x: lerp(a.x, b.x, u) + up.y * 6 * s * Math.sin(u * 3 + k), y: lerp(a.y, b.y, u) - up.x * 6 * s * Math.sin(u * 3 + k) }); } B.dryBrush(c2, pts, 12 * s * w, tcol, 0.35, 17 + k + (st.id || 0) * 5, { bristles: 7, dryness: 0.15 }); });
      c2.restore();
    }
    c2.fillStyle = rgba(o.accentInk || accentCol, 1); c2.fill(accent); if (kind === 'soldier') { c2.fillStyle = rgba(o.plateCol || [150, 190, 220], 0.9); c2.fill(accent2); }
    if (o.numeral) { c2.save(); c2.translate(lerp(S.chest.x, S.waist.x, 0.45), lerp(S.chest.y, S.waist.y, 0.45)); c2.rotate(Math.atan2(S.up.y, S.up.x) + Math.PI / 2); c2.font = `${15 * s}px MaShanZheng`; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillStyle = rgba(o.numeralCol || [225, 236, 245], 0.95); c2.fillText(o.numeral, 0, 0); c2.restore(); }
    c2.restore();
    if (scratch) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = A; ctx.drawImage(scratch, 0, 0); ctx.restore(); }
    if (o.accentGlowCtx) { const gc = o.accentGlowCtx; gc.save(); gc.setTransform(ctx.getTransform()); gc.globalAlpha = (o.accentGlowA ?? 0.5) * A; gc.fillStyle = rgba(o.accentGlow || accentCol, 1); gc.fill(accent); if (kind === 'soldier') gc.fill(accent2); gc.restore(); }
    return { S, SS, tip, base, weapon: wpn };
  }

  const scratches = new Map();
  function getScratch(cv) { let c = scratches.get(cv); if (!c) { c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; scratches.set(cv, c); } return c; }

  // weapon tip/base for an arbitrary skeleton (for slash trails)
  function weaponLine(S, wpn, o = {}) {
    const h = S.handF, d = S.swd, s = S.s;
    if (wpn === 'sword') return { base: { x: h.x + d.x * 8 * s, y: h.y + d.y * 8 * s }, tip: { x: h.x + d.x * 80 * s, y: h.y + d.y * 80 * s } };
    const L = (o.spearLen || 115) * s; return { base: { x: h.x + d.x * L * 0.45, y: h.y + d.y * L * 0.45 }, tip: { x: h.x + d.x * (L + 22 * s), y: h.y + d.y * (L + 22 * s) } };
  }

  return { P, pose, actor, solve, samples, histT, ribbon, drawFigure, weaponLine, D, HDT, HN };
})();
