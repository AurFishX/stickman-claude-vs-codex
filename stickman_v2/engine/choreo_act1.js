// ============================================================================
//  stickman_v2/engine/choreo_act1.js — ACT I: Cold Tension & 270° Orbit Clash
//  Shots: S01_establish (0.0–3.0s), S02_eyes (3.0–5.0s), S03_orbit_clash (5.0–8.0s)
// ============================================================================
(function (root) {
  'use strict';

  const M3 = root.M3;
  const CAM3D = root.CAM3D;
  const ARENA3D = root.ARENA3D;
  const VFX3D = root.VFX3D;
  const POSES3D = root.POSES3D;

  // --------------------------------------------------------------------------
  // ACTORS (Act I: 0.00 – 8.00s)
  // --------------------------------------------------------------------------
  const claudeFn = POSES3D.makeActor(POSES3D.claudeBase({
    cuts: [3.00, 3.85, 4.50, 5.00],
  }), [
    // S01 Establish: poised at left plateau
    { t: 0.00, pos: [-7.0, 0,  0.5], pose: 'stand_calm', facing: 0.06, eyeFlare: 0.25 },
    { t: 2.10, pos: [-7.0, 0,  0.5], pose: 'stand_calm', facing: 0.06, eyeFlare: 0.35, e: 'inOutSine' },
    { t: 2.95, pos: [-6.9, 0,  0.5], pose: 'guard_claude', facing: 0.08, eyeFlare: 0.72, e: 'outCubic' },

    // S02 Cut 2A: Iaido draw + blazing eye flare (3.10 sword_draw, 3.18 eye_flare)
    { t: 3.00, pos: [-6.9, 0,  0.5], pose: 'draw_sheath', facing: 0.14, eyeFlare: 0.55, cut: true },
    { t: 3.12, pos: [-6.75, 0, 0.5], pose: 'guard_claude', facing: 0.10, eyeFlare: 1.00, e: 'whip',
      wpn: { hand: 'R', pitch: 0.16, yaw: 0.22, roll: 0.05, len: 1.82 } },
    { t: 3.84, pos: [-6.70, 0, 0.5], pose: 'guard_claude', facing: 0.10, eyeFlare: 0.92, e: 'outQuad' },

    // S02 Cut 2C: Split-screen deep anticipation coil (4.50 drum_fill)
    { t: 4.50, pos: [-6.70, 0, 0.5], pose: 'guard_claude', facing: 0.10, eyeFlare: 0.96,
      wpn: { hand: 'R', pitch: 0.36, yaw: 0.25, roll: 0.12, len: 1.82 }, cut: true },
    { t: 4.98, pos: [-6.85, 0, 0.4], pose: 'crouch_coil', facing: 0.06, eyeFlare: 1.00, squash: 0.78,
      wpn: { hand: 'R', pitch: 0.22, yaw: 0.20, roll: 0.10, len: 1.82 }, e: 'inCubic' },

    // S03 Supersonic dash into 5.80 first collision!
    { t: 5.00, pos: [-6.85, 0, 0.4], pose: 'crouch_coil', facing: 0.06, eyeFlare: 1.00, cut: true },
    { t: 5.22, pos: [-4.60, 0.18, 0.28], pose: 'dash_lean', facing: 0.05, eyeFlare: 1.00, e: 'outExpo' },
    { t: 5.52, pos: [-2.10, 0.10, 0.15], pose: 'windup_slash', facing: 0.04, eyeFlare: 1.00, e: 'inQuad' },
    { t: 5.80, pos: [-0.88, 0.0,  0.04], pose: 'clash_lock', facing: 0.02, eyeFlare: 1.00, e: 'snap',
      wpn: { hand: 'BOTH', pitch: 0.42, yaw: 0.18, roll: 0.12, len: 1.85 } },

    // 270° Ground-skimming 3D orbit flurry (beats: 6.20, 6.48, 6.74, 7.00, 7.25)
    { t: 6.02, pos: [-1.45, 0.0,  0.65], pose: 'windup_slash', facing: -0.35, eyeFlare: 0.95, e: 'outQuad' },
    { t: 6.20, pos: [-0.72, 0.0,  0.52], pose: 'slash_horiz',  facing: -0.45, eyeFlare: 1.00, e: 'whip' },

    { t: 6.34, pos: [-0.40, 0.85, 0.95], pose: 'air_leap',     facing: -0.82, eyeFlare: 0.95, arcY: 0.55, e: 'outQuad' },
    { t: 6.48, pos: [ 0.25, 0.12, 0.82], pose: 'slash_down',   facing: -1.35, eyeFlare: 1.00, e: 'snap' },

    { t: 6.62, pos: [ 0.78, 0.0,  0.42], pose: 'crouch_coil',  facing: -2.45, eyeFlare: 0.95, e: 'outQuad' },
    { t: 6.74, pos: [ 0.62, 0.10, 0.18], pose: 'slash_upper',  facing: -2.85, eyeFlare: 1.00, e: 'whip' },

    { t: 6.88, pos: [ 0.48, 0.0, -0.58], pose: 'dash_lean',    facing:  2.35, eyeFlare: 0.95, e: 'inQuad' },
    { t: 7.00, pos: [ 0.18, 0.0, -0.78], pose: 'guard_block',  facing:  1.88, eyeFlare: 1.00, e: 'snap' },

    { t: 7.13, pos: [-0.65, 0.12, -0.45], pose: 'windup_slash', facing: 0.52, eyeFlare: 1.00, e: 'outQuad' },
    { t: 7.25, pos: [-0.82, 0.0,  -0.12], pose: 'slash_horiz',  facing: 0.14, eyeFlare: 1.00, e: 'whip' },

    // 7.50 Rebound skid brake into Act II stance
    { t: 7.52, pos: [-2.85, 0.0,  0.32], pose: 'skid_brake',   facing: 0.08, eyeFlare: 0.85, e: 'outCubic' },
    { t: 7.82, pos: [-3.40, 0.0,  0.40], pose: 'guard_claude', facing: 0.08, eyeFlare: 0.80, e: 'outQuad' },
    { t: 8.00, pos: [-3.40, 0.0,  0.40], pose: 'guard_claude', facing: 0.08, eyeFlare: 0.85, e: 'linear' },
  ]);

  const codexFn = POSES3D.makeActor(POSES3D.codexBase({
    cuts: [3.00, 3.85, 4.50, 5.00],
  }), [
    // S01 Establish: regal on right plateau
    { t: 0.00, pos: [7.0, 0, -0.5], pose: 'stand_calm', facing: Math.PI + 0.06, eyeFlare: 0.25,
      wpn: { hand: 'R', pitch: 1.38, yaw: 0.0, roll: 0.06, len: 2.58 } },
    { t: 2.15, pos: [7.0, 0, -0.5], pose: 'stand_calm', facing: Math.PI + 0.06, eyeFlare: 0.35,
      wpn: { hand: 'R', pitch: 1.38, yaw: 0.0, roll: 0.06, len: 2.58 }, e: 'inOutSine' },
    { t: 2.95, pos: [6.9, 0, -0.5], pose: 'guard_codex', facing: Math.PI + 0.08, eyeFlare: 0.72, e: 'outCubic' },

    // S02 Cut 2B: Electric halberd activation + icy cyan eye flare (3.95 electric_seal, 4.00 eye_flare)
    { t: 3.85, pos: [6.9, 0, -0.5], pose: 'guard_codex', facing: Math.PI + 0.14, eyeFlare: 0.55, cut: true },
    { t: 3.98, pos: [6.75, 0, -0.5], pose: 'halberd_thrust', facing: Math.PI + 0.10, eyeFlare: 1.00, e: 'whip',
      wpn: { hand: 'BOTH', pitch: 0.28, yaw: 0.16, roll: -0.06, len: 2.60 } },
    { t: 4.49, pos: [6.72, 0, -0.5], pose: 'guard_codex', facing: Math.PI + 0.10, eyeFlare: 0.92, e: 'outQuad' },

    // S02 Cut 2C: Split-screen deep coil
    { t: 4.50, pos: [6.72, 0, -0.5], pose: 'guard_codex', facing: Math.PI + 0.10, eyeFlare: 0.95, cut: true },
    { t: 4.98, pos: [6.85, 0, -0.4], pose: 'crouch_coil', facing: Math.PI + 0.06, eyeFlare: 1.00, squash: 0.82,
      wpn: { hand: 'BOTH', pitch: 0.18, yaw: 0.15, roll: 0.0, len: 2.60 }, e: 'inCubic' },

    // S03 Supersonic dash into 5.80 first collision!
    { t: 5.00, pos: [6.85, 0, -0.4], pose: 'crouch_coil', facing: Math.PI + 0.06, eyeFlare: 1.00,
      wpn: { hand: 'BOTH', pitch: 0.18, yaw: 0.15, roll: 0.0, len: 2.60 }, cut: true },
    { t: 5.22, pos: [4.65, 0.16, -0.26], pose: 'dash_lean', facing: Math.PI + 0.05, eyeFlare: 1.00,
      wpn: { hand: 'BOTH', pitch: 0.06, yaw: 0.08, roll: 0.0, len: 2.62 }, e: 'outExpo' },
    { t: 5.52, pos: [2.15, 0.08, -0.14], pose: 'halberd_parry_high', facing: Math.PI + 0.04, eyeFlare: 1.00, e: 'inQuad' },
    { t: 5.80, pos: [0.92, 0.0,  -0.04], pose: 'clash_lock', facing: Math.PI + 0.02, eyeFlare: 1.00, e: 'snap',
      wpn: { hand: 'BOTH', pitch: 0.34, yaw: -0.22, roll: -0.10, len: 2.62 } },

    // 270° Orbit flurry counter-choreography
    { t: 6.02, pos: [1.15, 0.0, -0.35], pose: 'guard_codex',      facing: Math.PI - 0.32, eyeFlare: 0.92, e: 'outQuad' },
    { t: 6.20, pos: [0.68, 0.0, -0.28], pose: 'halberd_parry_low', facing: Math.PI - 0.42, eyeFlare: 1.00, e: 'snap' },

    { t: 6.35, pos: [0.42, 0.0, -0.48], pose: 'windup_slash',     facing: Math.PI - 1.10, eyeFlare: 0.95,
      wpn: { hand: 'BOTH', pitch: 0.12, yaw: -1.25, roll: 1.25, len: 2.62 }, e: 'outQuad' },
    { t: 6.48, pos: [0.18, 0.0, -0.58], pose: 'halberd_sweep',    facing: Math.PI - 1.35, eyeFlare: 1.00, e: 'whip' },

    { t: 6.62, pos: [-0.45, 0.0, -0.22], pose: 'guard_codex',     facing: 0.48, eyeFlare: 0.95, e: 'outQuad' },
    { t: 6.74, pos: [-0.58, 0.0, -0.16], pose: 'halberd_parry_high', facing: 0.25, eyeFlare: 1.00, e: 'snap' },

    { t: 6.88, pos: [-0.38, 0.0,  0.42], pose: 'crouch_coil',     facing: -1.10, eyeFlare: 0.95,
      wpn: { hand: 'BOTH', pitch: 0.04, yaw: 0.0, roll: 0.0, len: 2.62 }, e: 'inQuad' },
    { t: 7.00, pos: [-0.12, 0.0,  0.66], pose: 'halberd_thrust',  facing: -1.28, eyeFlare: 1.00, e: 'whip' },

    { t: 7.13, pos: [ 0.72, 0.0,  0.40], pose: 'halberd_parry_low', facing: Math.PI + 0.42, eyeFlare: 0.98, e: 'outQuad' },
    { t: 7.25, pos: [ 0.88, 0.0,  0.14], pose: 'halberd_sweep',   facing: Math.PI + 0.14, eyeFlare: 1.00, e: 'whip' },

    // 7.50 Rebound skid brake
    { t: 7.52, pos: [ 2.95, 0.0, -0.32], pose: 'skid_brake',      facing: Math.PI + 0.08, eyeFlare: 0.85,
      wpn: { hand: 'BOTH', pitch: 0.48, yaw: 0.22, roll: -0.10, len: 2.60 }, e: 'outCubic' },
    { t: 7.82, pos: [ 3.45, 0.0, -0.40], pose: 'guard_codex',     facing: Math.PI + 0.08, eyeFlare: 0.80, e: 'outQuad' },
    { t: 8.00, pos: [ 3.45, 0.0, -0.40], pose: 'guard_codex',     facing: Math.PI + 0.08, eyeFlare: 0.85, e: 'linear' },
  ]);

  // --------------------------------------------------------------------------
  // CAMERA CHOREOGRAPHY (True 3D Orbits, Low-Angle CU, Split-Screen, 270° Orbit)
  // --------------------------------------------------------------------------
  const s01CamTrack = [
    { t: 0.00, pos: [ -1.6, 10.6, 20.8], target: [ 0.0, 1.25,  0.0], fov: 48, roll: -0.04 },
    { t: 1.10, pos: [  1.2,  4.6, 15.2], target: [-0.2, 1.22,  0.0], fov: 45, roll:  0.02, e: 'inOutCubic' },
    { t: 2.00, pos: [ -5.2,  2.25, 11.8], target: [-1.5, 1.20,  0.0], fov: 47, roll: -0.02, e: 'inOutCubic' },
    { t: 3.00, pos: [ -7.8,  1.60,  9.8], target: [-2.0, 1.18,  0.0], fov: 47, roll:  0.03, e: 'outCubic' },
  ];

  function buildCamera(t, at, trauma) {
    let cam;
    if (t < 3.00) {
      cam = CAM3D.evalTrack(s01CamTrack, t);
    } else if (t < 3.85) {
      // S02 Cut 2A: Extreme low-angle close-up on Claude's draw & blazing crimson eye
      const u = M3.smooth(3.00, 3.85, t);
      cam = CAM3D.make({
        pos: M3.lerp3([-4.15, 1.65, 2.55], [-4.85, 1.78, 1.92], u),
        target: [-6.80, 1.66, 0.45],
        fov: M3.lerp(33, 27, u),
        roll: M3.lerp(-0.14, -0.08, u),
      });
    } else if (t < 4.50) {
      // S02 Cut 2B: Extreme low-angle close-up on Codex's cyan electricity & eye
      const u = M3.smooth(3.85, 4.50, t);
      cam = CAM3D.make({
        pos: M3.lerp3([4.15, 1.82, 2.55], [4.85, 1.94, 1.92], u),
        target: [6.80, 1.76, -0.45],
        fov: M3.lerp(32, 26, u),
        roll: M3.lerp(0.13, 0.08, u),
      });
    } else if (t < 5.00) {
      // Fallback camera for S02 Cut 2C (rendered via dual-camera split-screen)
      cam = CAM3D.make({ pos: [0, 1.8, 14], target: [0, 1.2, 0], fov: 40, roll: 0 });
    } else if (t < 5.80) {
      // S03 Dash tracking: skimming fast beside Claude then whipping into collision point!
      const u = M3.E.inOutCubic(M3.inv(5.00, 5.80, t));
      const pos = [
        M3.lerp(-5.6, -1.35, u),
        M3.lerp(1.25, 1.15, u) + Math.sin(u * Math.PI) * 0.45,
        M3.lerp(5.2, 6.2, u),
      ];
      const tgt = [
        M3.lerp(-3.2, 0.0, M3.E.outCubic(u)),
        1.15,
        0.0,
      ];
      cam = CAM3D.make({
        pos,
        target: tgt,
        fov: M3.lerp(48, 38, u),
        roll: M3.lerp(-0.16, 0.10, u),
      });
    } else if (t < 7.50) {
      // S03 WILD 270° GROUND-SKIMMING 3D ORBIT FLURRY!
      const u = M3.inv(5.80, 7.50, t);
      const ang = 0.22 + M3.E.inOutSine(u) * (Math.PI * 1.52); // Full 273° ground orbit!
      const rad = 6.1 + Math.sin(u * Math.PI * 3.0) * 0.95;
      const y = 1.25 + Math.sin(u * Math.PI * 2.0 + 0.4) * 0.52;
      const roll = Math.sin(u * Math.PI * 4.0) * 0.19;
      cam = CAM3D.make({
        pos: [Math.sin(ang) * rad, y, Math.cos(ang) * rad],
        target: [0.0, 1.18, 0.0],
        fov: 43 + Math.sin(u * Math.PI * 2.0) * 4,
        roll,
      });
    } else {
      // S03 Rebound settle (7.50 – 8.00s)
      const u = M3.E.outCubic(M3.inv(7.50, 8.00, t));
      const angEnd = 0.22 + Math.PI * 1.52;
      const p0 = [Math.sin(angEnd) * 6.1, 1.45, Math.cos(angEnd) * 6.1];
      const p1 = [-1.4, 2.0, 10.6];
      cam = CAM3D.make({
        pos: M3.lerp3(p0, p1, u),
        target: [0.0, 1.15, 0.0],
        fov: M3.lerp(44, 42, u),
        roll: M3.lerp(0.08, -0.02, u),
      });
    }
    return CAM3D.shake(cam, t, trauma, 11);
  }

  // --------------------------------------------------------------------------
  // DIAGONAL SPLIT-SCREEN RENDERER FOR S02 CUT 2C (4.50 – 5.00s)
  // --------------------------------------------------------------------------
  function renderSplitScreen(ctx) {
    const { t, at, C, craters, trauma } = ctx;
    const u = M3.inv(4.50, 5.00, t);
    const jitter = M3.noise1(t * 48, 7) * 14 * (0.4 + u * 0.8);
    const xTop = 1090 + jitter;
    const xBot = 830 + jitter;
    const env = { domainMix: 0, storm: 0.25 + u * 0.25, flashAmt: 0 };

    // Left half: Claude extreme CU coiling — framed squarely inside LEFT diagonal half (x ≈ 520)!
    const camL = CAM3D.shake(CAM3D.make({
      pos: M3.lerp3([-4.05, 1.44, 3.45], [-4.35, 1.18, 3.00], u),
      target: M3.lerp3([-5.80, 1.24, -0.22], [-5.96, 0.92, -0.18], u),
      fov: M3.lerp(40, 35, u),
      roll: -0.09,
    }), t, trauma + 0.16 * u, 21);

    // Right half: Codex extreme CU coiling — symmetric mirror squarely inside RIGHT diagonal half (x ≈ 1420)!
    const camR = CAM3D.shake(CAM3D.make({
      pos: M3.lerp3([4.05, 1.62, 2.45], [4.35, 1.32, 2.00], u),
      target: M3.lerp3([5.82, 1.48, -1.20], [5.98, 1.12, -1.14], u),
      fov: M3.lerp(40, 35, u),
      roll: 0.09,
    }), t, trauma + 0.16 * u, 22);

    const layers = [C.bg, C.glowB, C.fg, C.glowF];

    // Clip LEFT polygon
    for (let i = 0; i < layers.length; i++) {
      const g = layers[i];
      if (!g) continue;
      g.save();
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(xTop, 0);
      g.lineTo(xBot, 1080);
      g.lineTo(0, 1080);
      g.closePath();
      g.clip();
    }
    ARENA3D.drawSkyAndMountains(C, camL, at, env);
    ARENA3D.drawPlateau(C, camL, at, env, craters);
    POSES3D.renderSceneActors(C, camL, [{ id: 'claude', fn: claudeFn }], at);
    VFX3D.focusLines(C, { x: 460, y: 540 }, {
      color: '#ff4224', alpha: 0.45 + u * 0.35, count: 36, innerR: 220, seed: 31,
    });
    for (let i = 0; i < layers.length; i++) if (layers[i]) layers[i].restore();

    // Clip RIGHT polygon
    for (let i = 0; i < layers.length; i++) {
      const g = layers[i];
      if (!g) continue;
      g.save();
      g.beginPath();
      g.moveTo(xTop, 0);
      g.lineTo(1920, 0);
      g.lineTo(1920, 1080);
      g.lineTo(xBot, 1080);
      g.closePath();
      g.clip();
    }
    ARENA3D.drawSkyAndMountains(C, camR, at, { domainMix: 0.25, storm: 0.35 + u * 0.25, flashAmt: 0 });
    ARENA3D.drawPlateau(C, camR, at, env, craters);
    POSES3D.renderSceneActors(C, camR, [{ id: 'codex', fn: codexFn }], at);
    VFX3D.focusLines(C, { x: 1460, y: 540 }, {
      color: '#38e8ff', alpha: 0.45 + u * 0.35, count: 36, innerR: 220, seed: 32,
    });
    for (let i = 0; i < layers.length; i++) if (layers[i]) layers[i].restore();

    // Razor-sharp vibrating anime ink/energy slash divider via VFX3D.splitSlashDivider!
    if (VFX3D && VFX3D.splitSlashDivider) {
      VFX3D.splitSlashDivider(C, M3.inv(4.50, 4.76, t), {
        x: (xTop + xBot) * 0.5,
        y: 540,
        angle: Math.atan2(1080, xBot - xTop),
        width: 22,
        t,
      });
    }

    return { cam: camL, env, focusScreenPt: { x: 960, y: 540 } };
  }

  // --------------------------------------------------------------------------
  // CLASH TIMESTAMPS & POSITIONS FOR S03 ORBIT FLURRY
  // --------------------------------------------------------------------------
  const S03_CLASHES = [
    { t0: 5.80, pos: [ 0.02, 1.32,  0.00], big: true,  nrm: [ 0.0, 0.2, 1.0], seed: 101 },
    { t0: 6.20, pos: [-0.02, 1.12,  0.14], big: false, nrm: [ 0.3, 0.8, 0.4], seed: 102 },
    { t0: 6.48, pos: [ 0.22, 1.24,  0.12], big: false, nrm: [ 0.8, 0.4, 0.3], seed: 103 },
    { t0: 6.74, pos: [ 0.04, 1.72,  0.02], big: false, nrm: [-0.4, 0.8, 0.4], seed: 104 },
    { t0: 7.00, pos: [ 0.04, 1.28, -0.08], big: false, nrm: [ 0.2, 0.3, 0.9], seed: 105 },
    { t0: 7.25, pos: [ 0.04, 1.22,  0.02], big: true,  nrm: [ 0.0, 0.5, 0.85], seed: 106 },
  ];

  // --------------------------------------------------------------------------
  // ACT I RENDER DISPATCH
  // --------------------------------------------------------------------------
  function render(ctx) {
    const { t, at, C, craters, trauma, fx } = ctx;

    // Special Split-Screen Cut 2C (4.50 – 5.00s)
    if (t >= 4.50 && t < 5.00) {
      fx.contrast += 0.14;
      fx.glowGain += 0.25;
      return renderSplitScreen(ctx);
    }

    // S02 Macro Sakuga Eye Close-Up Flashes (Claude 3.35–3.85s, Codex 4.10–4.50s)!
    const RIG3D = root.RIG3D;
    if (RIG3D && RIG3D.drawCloseUpEye) {
      if (t >= 3.35 && t < 3.85) {
        const p = M3.inv(3.35, 3.85, t);
        RIG3D.drawCloseUpEye(C, 'claude', t, p);
        VFX3D.focusLines(C, { x: 960, y: 540 }, {
          color: '#ff3b1f', alpha: 0.45 * (1 - p * 0.3), count: 54, innerR: 260, t, seed: 335,
        });
        fx.contrast += 0.12;
        fx.glowGain += 0.30;
        return { cam: buildCamera(t, at, trauma), env: { domainMix: 0, storm: 0.3, flashAmt: 0 }, focusScreenPt: { x: 960, y: 540 } };
      }
      if (t >= 4.10 && t < 4.50) {
        const p = M3.inv(4.10, 4.50, t);
        RIG3D.drawCloseUpEye(C, 'codex', t, p);
        VFX3D.focusLines(C, { x: 960, y: 540 }, {
          color: '#38e8ff', alpha: 0.45 * (1 - p * 0.3), count: 54, innerR: 260, t, seed: 410,
        });
        fx.contrast += 0.12;
        fx.glowGain += 0.30;
        return { cam: buildCamera(t, at, trauma), env: { domainMix: 0.25, storm: 0.35, flashAmt: 0 }, focusScreenPt: { x: 960, y: 540 } };
      }
    }

    const storm = t < 3.0 ? 0.12 : (t < 5.0 ? 0.25 : 0.42);
    const env = { domainMix: 0, storm, flashAmt: 0 };
    const cam = buildCamera(t, at, trauma);

    // 1. Sky, Mountains, Stone Plateau & Persistent Craters
    ARENA3D.drawSkyAndMountains(C, cam, at, env);
    ARENA3D.drawPlateau(C, cam, at, env, craters);

    // 2. Depth-Sorted 3D Characters
    const actors = [
      { id: 'claude', fn: claudeFn },
      { id: 'codex',  fn: codexFn  },
    ];
    POSES3D.renderSceneActors(C, cam, actors, at);

    // 3. Shot-Specific Sakuga VFX
    let focusWorld = [0, 1.25, 0];

    // S02 Cut 2A: Blade draw glint + eye flare focus lines (3.10 / 3.18)
    if (t >= 3.00 && t < 3.85) {
      focusWorld = [-6.75, 1.62, 0.45];
      if (t >= 3.08 && t < 3.65) {
        VFX3D.burstSparks(C, cam, [-5.85, 1.32, 0.65], t, 3.10, {
          color: '#ff5228', coreColor: '#fff5e0', count: 22, speed: 6.5, dur: 0.45, seed: 301,
        });
      }
      if (t >= 3.16) {
        const sp = CAM3D.project(cam, [-6.72, 1.82, 0.48]);
        VFX3D.focusLines(C, sp, {
          color: '#ff3b1f', alpha: 0.48 * M3.pulse(t, 3.18, 0.04, 0.55), count: 44, innerR: 160, t, seed: 302,
        });
      }
    }

    // S02 Cut 2B: Halberd electric arc + cyan eye flare (3.95 / 4.00)
    if (t >= 3.85 && t < 4.50) {
      focusWorld = [6.75, 1.72, -0.45];
      if (t >= 3.92) {
        VFX3D.burstSparks(C, cam, [5.65, 1.62, -0.35], t, 3.95, {
          color: '#38e8ff', coreColor: '#e8ffff', count: 26, speed: 7.5, dur: 0.50, seed: 305,
        });
        VFX3D.shockRing(C, cam, [5.85, 1.58, -0.35], [1, 0, 0.3], t, 3.95, {
          color: '#38e8ff', r0: 0.2, r1: 2.1, dur: 0.45, width: 6,
        });
      }
      if (t >= 3.98) {
        const sp = CAM3D.project(cam, [6.72, 1.92, -0.48]);
        VFX3D.focusLines(C, sp, {
          color: '#38e8ff', alpha: 0.48 * M3.pulse(t, 4.00, 0.04, 0.48), count: 44, innerR: 160, t, seed: 306,
        });
      }
    }

    // S03 Supersonic Dash & 270° Orbit Flurry (5.00 – 8.00s)
    if (t >= 5.00) {
      // Launch ground sonic boom rings at 5.00
      if (t < 5.65) {
        VFX3D.shockRing(C, cam, [-6.6, 0.85, 0.4], [1, 0, 0], t, 5.00, {
          color: '#ff4224', r0: 0.3, r1: 3.4, dur: 0.50, width: 9,
        });
        VFX3D.shockRing(C, cam, [6.6, 0.85, -0.4], [-1, 0, 0], t, 5.00, {
          color: '#38e8ff', r0: 0.3, r1: 3.4, dur: 0.50, width: 9,
        });
        const sp = CAM3D.project(cam, [0, 1.2, 0]);
        VFX3D.speedLines(C, sp, {
          color: '#ffffff', alpha: 0.36 * M3.win(t, 5.00, 5.78, 0.08, 0.08), count: 52, t, seed: 501,
        });
        fx.rblur = Math.max(fx.rblur, 0.065 * M3.win(t, 5.00, 5.80, 0.08, 0.05));
      }

      // Blazing curved 3D weapon slash ribbons throughout S03!
      if (t >= 5.20 && t <= 7.55) {
        VFX3D.slashRibbon(C, cam, claudeFn, at, {
          color: '#ff3b1f', coreColor: '#fff6e8', dur: 0.14, samples: 12, widthScale: 1.10, alpha: 0.92,
        });
        VFX3D.slashRibbon(C, cam, codexFn, at, {
          color: '#38e8ff', coreColor: '#ecffff', dur: 0.14, samples: 12, widthScale: 1.15, alpha: 0.90,
        });
      }

      // Every clash beat explodes sparks & tilted 3D shockwaves!
      for (let i = 0; i < S03_CLASHES.length; i++) {
        const cl = S03_CLASHES[i];
        if (t >= cl.t0 && t < cl.t0 + 0.72) {
          focusWorld = cl.pos;
          VFX3D.burstSparks(C, cam, cl.pos, t, cl.t0, {
            color: i % 2 === 0 ? '#ff5228' : '#38e8ff',
            coreColor: '#ffffff',
            count: cl.big ? 54 : 28,
            speed: cl.big ? 14.5 : 10.5,
            dur: cl.big ? 0.65 : 0.45,
            seed: cl.seed,
          });
          VFX3D.burstSparks(C, cam, cl.pos, t, cl.t0, {
            color: i % 2 === 0 ? '#38e8ff' : '#ff5228',
            coreColor: '#ffffff',
            count: cl.big ? 32 : 16,
            speed: cl.big ? 12.0 : 8.5,
            dur: 0.48,
            seed: cl.seed + 50,
          });
          VFX3D.shockRing(C, cam, cl.pos, cl.nrm, t, cl.t0, {
            color: cl.big ? '#ff4224' : '#ffffff',
            r0: 0.25,
            r1: cl.big ? 6.2 : 3.1,
            dur: cl.big ? 0.55 : 0.34,
            width: cl.big ? 14 : 7,
          });
          if (cl.big) {
            VFX3D.shockRing(C, cam, [cl.pos[0], 0.08, cl.pos[2]], [0, 1, 0], t, cl.t0, {
              color: '#38e8ff', r0: 0.4, r1: 7.4, dur: 0.62, width: 10,
            });
          }
        }
      }

      // Rebound skid sparks at 7.50
      if (t >= 7.48 && t < 7.95) {
        VFX3D.burstSparks(C, cam, [-2.9, 0.12, 0.32], t, 7.50, {
          color: '#ff9044', coreColor: '#fff0d0', count: 18, speed: 6.5, dur: 0.42, seed: 750,
        });
        VFX3D.burstSparks(C, cam, [3.0, 0.12, -0.32], t, 7.50, {
          color: '#78e8ff', coreColor: '#ffffff', count: 18, speed: 6.5, dur: 0.42, seed: 751,
        });
      }
    }

    const focusScreenPt = CAM3D.project(cam, focusWorld);
    return { cam, env, focusScreenPt };
  }

  root.CHOREO_ACT1 = { render, claudeFn, codexFn };
})(typeof window !== 'undefined' ? window : globalThis);
