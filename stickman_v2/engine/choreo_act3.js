// ============================================================================
//  stickman_v2/engine/choreo_act3.js — ACT III: Claude's Ephemeral Shadow Clones
//  Shots: S07_star_seal (20–22s), S08_clone_blitz (22–28.5s), S09_real_drop (28.5–33s)
//  SHOW-DON'T-TELL: Pop -> Blazing Multi-Angle Strike -> INSTANT Vermilion Shatter!
// ============================================================================
(function (root) {
  'use strict';

  const M3 = root.M3;
  const CAM3D = root.CAM3D;
  const ARENA3D = root.ARENA3D;
  const VFX3D = root.VFX3D;
  const POSES3D = root.POSES3D;

  // --------------------------------------------------------------------------
  // REAL CLAUDE (Act III: 20.00 – 33.00s)
  // --------------------------------------------------------------------------
  const claudeFn = POSES3D.makeActor(POSES3D.claudeBase({
    cuts: [20.00, 22.00, 28.50],
  }), [
    // S07 Star Seal (20.00 – 22.00s): Ignites spinning 8-point vermilion starburst!
    { t: 20.00, pos: [-8.40, 0.0, 0.0], pose: 'guard_claude', facing: 0.0, eyeFlare: 0.95 },
    { t: 20.14, pos: [-8.40, 0.0, 0.0], pose: 'seal_onehand', facing: 0.0, eyeFlare: 1.00, e: 'snap' },
    { t: 21.45, pos: [-8.40, 0.0, 0.0], pose: 'seal_onehand', facing: 0.0, eyeFlare: 1.00, e: 'linear' },
    { t: 21.95, pos: [-8.20, 0.0, 0.0], pose: 'crouch_coil',  facing: 0.0, eyeFlare: 1.00, squash: 0.78, e: 'inCubic' },

    // S08 Clone Blitz: Real Claude flanks wide & vaults high into storm blindspot!
    { t: 22.00, pos: [-8.20, 0.0,  0.0], pose: 'dash_lean',   facing: 0.08, eyeFlare: 1.00 },
    { t: 23.40, pos: [-5.80, 0.0, -3.6], pose: 'dash_lean',   facing: -0.25, eyeFlare: 0.95, e: 'outQuad' },
    { t: 25.10, pos: [-2.40, 0.0, -5.2], pose: 'crouch_coil', facing: -0.60, eyeFlare: 1.00, e: 'inOutCubic' },
    { t: 26.80, pos: [ 1.60, 4.8, -4.4], pose: 'air_leap',    facing: -0.85, eyeFlare: 1.00, arcY: 2.2, e: 'outCubic' },
    { t: 28.45, pos: [ 4.20, 14.4, -0.4], pose: 'star_dive_apex', facing: -0.20, eyeFlare: 1.00, e: 'inOutCubic' },

    // S09 REAL CLAUDE BLINDSPOT DROP & VERMILION CRATER FINISHER! (28.50 – 33.00s)
    { t: 28.50, pos: [ 4.20, 14.4, -0.35], pose: 'star_dive_apex', facing: 0.0, eyeFlare: 1.00, cut: true },
    { t: 29.10, pos: [ 4.20, 11.8, -0.25], pose: 'air_dive_slash', facing: 0.0, eyeFlare: 1.00, e: 'inQuad' },
    { t: 29.75, pos: [ 4.20,  5.2, -0.10], pose: 'air_dive_slash', facing: 0.0, eyeFlare: 1.00, e: 'inExpo' },
    // 30.20 COLOSSAL VERMILION CRATER FINISHER!
    { t: 30.20, pos: [ 4.10,  0.15, 0.00], pose: 'slash_down',     facing: 0.0, eyeFlare: 1.00, e: 'slam',
      wpn: { hand: 'R', pitch: -1.12, yaw: -0.20, roll: 0.20, len: 1.95 } },
    { t: 31.10, pos: [ 3.90,  0.00, 0.05], pose: 'slash_down',     facing: 0.0, eyeFlare: 1.00, e: 'outQuad' },
    // Graceful backflip out of crater dust — landing COMPLETELY ALONE!
    { t: 31.75, pos: [-0.80,  2.40, 0.15], pose: 'air_flip',       facing: 0.0, eyeFlare: 0.90, arcY: 1.4, e: 'outCubic' },
    { t: 32.35, pos: [-4.20,  0.00, 0.20], pose: 'skid_brake',     facing: 0.0, eyeFlare: 0.88, e: 'outQuart' },
    { t: 33.00, pos: [-4.20,  0.00, 0.20], pose: 'guard_claude',   facing: 0.0, eyeFlare: 0.85, e: 'outQuad' },
  ]);

  // --------------------------------------------------------------------------
  // CODEX (Act III: Furiously Spinning Halberd Defending 7 Clones -> Blasted Into Crater!)
  // --------------------------------------------------------------------------
  const codexFn = POSES3D.makeActor(POSES3D.codexBase({
    cuts: [20.00, 22.00, 28.50],
  }), [
    { t: 20.00, pos: [4.20, 0.0, 0.0], pose: 'guard_codex', facing: Math.PI, eyeFlare: 0.82 },
    { t: 22.35, pos: [4.20, 0.0, 0.0], pose: 'guard_codex', facing: Math.PI, eyeFlare: 0.90 },

    // Parry Clone 1 (22.85 low front blitz)
    { t: 22.85, pos: [4.25, 0.0, 0.10], pose: 'halberd_parry_low', facing: Math.PI - 0.15, eyeFlare: 1.00, e: 'snap' },
    { t: 23.45, pos: [4.15, 0.0, 0.05], pose: 'guard_codex',       facing: Math.PI - 0.45, eyeFlare: 0.95, e: 'outQuad' },

    // Slice Clone 2 (24.05 mid-air +Z right flank!)
    { t: 24.05, pos: [4.20, 0.10, 0.35], pose: 'halberd_sweep',    facing: -1.75, eyeFlare: 1.00, e: 'whip' },

    // Block Clone 3 (24.55 crushing overhead axe-kick -> driven low!)
    { t: 24.55, pos: [4.20, 0.00, 0.05], pose: 'halberd_parry_high', facing: Math.PI + 0.12, eyeFlare: 1.00,
      squash: 0.80, poseOverrides: { pelvisY: 0.62 }, e: 'snap' },
    { t: 25.05, pos: [4.20, 0.00, 0.00], pose: 'guard_codex',      facing: Math.PI, eyeFlare: 0.95, e: 'outCubic' },

    // Spin 180° to cleave Clone 4 (25.85 rear -Z blindspot!)
    { t: 25.85, pos: [4.35, 0.00, -0.25], pose: 'halberd_sweep',   facing: 0.72, eyeFlare: 1.00, e: 'whip' },

    // Staggered by Clone 5 flying punch (26.35 punch_crunch!)
    { t: 26.35, pos: [4.45, 0.00,  0.10], pose: 'recoil_hit',      facing: Math.PI - 0.18, eyeFlare: 0.72, e: 'snap',
      wpn: { hand: 'BOTH', pitch: 0.85, yaw: 0.45, roll: 0.12, len: 2.60 } },

    // Spin parry Clone 6 (26.90 left-back uppercut!)
    { t: 26.90, pos: [4.25, 0.00, -0.18], pose: 'halberd_parry_low', facing: Math.PI + 0.55, eyeFlare: 1.00, e: 'whip' },

    // Parry Clone 7 decoy smoke blast right in visor (27.55 clash!)
    { t: 27.55, pos: [4.20, 0.00,  0.12], pose: 'halberd_parry_high', facing: Math.PI - 0.32, eyeFlare: 1.00, e: 'snap' },
    { t: 28.45, pos: [4.20, 0.00,  0.00], pose: 'guard_codex',     facing: Math.PI, eyeFlare: 0.90, e: 'outQuad' },

    // S09 Looks straight up in shock -> tries to block Real Claude -> SLAMMED INTO CRATER!
    { t: 28.50, pos: [4.20, 0.00,  0.00], pose: 'guard_codex',     facing: Math.PI, eyeFlare: 0.95,
      poseOverrides: { headPitch: -0.68 }, cut: true },
    { t: 29.75, pos: [4.20, 0.00,  0.00], pose: 'halberd_parry_high', facing: Math.PI, eyeFlare: 1.00, e: 'snap' },
    // 30.20 Impact Heavy -> driven backward deep into crater!
    { t: 30.20, pos: [4.35, 0.00,  0.00], pose: 'halberd_parry_high', facing: Math.PI, eyeFlare: 1.00,
      squash: 0.74, poseOverrides: { pelvisY: 0.52 }, e: 'snap' },
    { t: 30.80, pos: [5.40, 0.15,  0.00], pose: 'knockback_tumble', facing: Math.PI, eyeFlare: 0.65, arcY: 0.55, e: 'outExpo' },
    { t: 31.85, pos: [5.15, 0.00,  0.00], pose: 'crouch_coil',     facing: Math.PI, eyeFlare: 0.78,
      wpn: { hand: 'R', pitch: 0.45, yaw: 0.25, roll: 0.0, len: 2.60 }, e: 'outCubic' },
    { t: 33.00, pos: [5.00, 0.00,  0.00], pose: 'stand_calm',      facing: Math.PI, eyeFlare: 0.85,
      wpn: { hand: 'R', pitch: 1.35, yaw: 0.0, roll: 0.0, len: 2.60 }, e: 'inOutCubic' },
  ]);

  // --------------------------------------------------------------------------
  // 7 EPHEMERAL VERMILION SHADOW CLONES (1 -> 2 -> 4 Waves)
  // Every single clone: tSpawn -> blazing lunge -> tStrike -> INSTANT DISSOLVE + POOF!
  // --------------------------------------------------------------------------
  const CLONE_SPECS = [
    // Wave 1 (1 clone): Ground-skimming front-left scythe blitz
    {
      id: 'c1', seed: 3101,
      tSpawn: 22.00, tStrike: 22.85, tPoof: 23.02, poofScale: 1.15,
      spawnPos: [-6.8, 0.1,  1.6], strikePos: [3.2, 0.0,  0.42],
      poseStart: 'dash_lean', poseHit: 'clone_lunge_low', arcY: 0.2,
    },
    // Wave 2 (2 clones): Right-flank aerial slash + Crushing overhead axe-kick!
    {
      id: 'c2', seed: 3102,
      tSpawn: 23.35, tStrike: 24.05, tPoof: 24.20, poofScale: 1.20,
      spawnPos: [ 0.6, 1.4,  4.8], strikePos: [3.6, 0.8,  1.15],
      poseStart: 'air_leap', poseHit: 'slash_horiz', arcY: 1.1,
    },
    {
      id: 'c3', seed: 3103,
      tSpawn: 23.50, tStrike: 24.55, tPoof: 24.72, poofScale: 1.35,
      spawnPos: [ 2.2, 6.4, -1.8], strikePos: [4.1, 1.35, -0.08],
      poseStart: 'air_flip', poseHit: 'axe_kick', arcY: 1.2, bigHit: true,
    },
    // Wave 3 (4 clones): 360° Omnidirectional Swarm culminating in decoy blindspot cloud!
    {
      id: 'c4', seed: 3104,
      tSpawn: 25.10, tStrike: 25.85, tPoof: 26.00, poofScale: 1.15,
      spawnPos: [ 8.8, 0.1, -3.8], strikePos: [5.1, 0.0, -0.65],
      poseStart: 'dash_lean', poseHit: 'slash_horiz', arcY: 0.25,
    },
    {
      id: 'c5', seed: 3105,
      tSpawn: 25.25, tStrike: 26.35, tPoof: 26.50, poofScale: 1.22,
      spawnPos: [-0.8, 1.4,  2.4], strikePos: [3.3, 0.9,  0.40],
      poseStart: 'air_leap', poseHit: 'flying_punch', arcY: 0.85,
    },
    {
      id: 'c6', seed: 3106,
      tSpawn: 25.40, tStrike: 26.90, tPoof: 27.05, poofScale: 1.20,
      spawnPos: [ 0.8, 0.0, -3.8], strikePos: [3.4, 0.1, -0.82],
      poseStart: 'clone_lunge_low', poseHit: 'slash_upper', arcY: 0.20,
    },
    {
      id: 'c7', seed: 3107,
      tSpawn: 25.60, tStrike: 27.55, tPoof: 27.72, poofScale: 1.85, // Massive decoy smoke burst!
      spawnPos: [ 5.8, 5.8,  3.2], strikePos: [3.65, 1.15, 0.65],
      poseStart: 'air_flip', poseHit: 'clone_drop_slash', arcY: 1.0,
    },
  ];

  const CLONE_ACTORS = CLONE_SPECS.map((sp) => {
    const face = POSES3D.facingBetween(sp.spawnPos, sp.strikePos);
    const midPos = [
      M3.lerp(sp.spawnPos[0], sp.strikePos[0], 0.52),
      M3.lerp(sp.spawnPos[1], sp.strikePos[1], 0.52) + sp.arcY * 0.6,
      M3.lerp(sp.spawnPos[2], sp.strikePos[2], 0.52),
    ];
    // Overshoot slightly on strike, then dissolve violently in 0.18s!
    const dirX = sp.strikePos[0] - sp.spawnPos[0];
    const dirZ = sp.strikePos[2] - sp.spawnPos[2];
    const dLen = Math.hypot(dirX, dirZ) || 1;
    const endPos = [
      sp.strikePos[0] + (dirX / dLen) * 0.65,
      sp.strikePos[1] + 0.35,
      sp.strikePos[2] + (dirZ / dLen) * 0.65,
    ];
    const fn = POSES3D.makeActor(POSES3D.cloneBase(sp.id, { cuts: [sp.tSpawn] }), [
      { t: sp.tSpawn - 0.02, pos: sp.spawnPos, pose: sp.poseStart, facing: face, alpha: 0, dissolve: 0 },
      { t: sp.tSpawn,        pos: sp.spawnPos, pose: sp.poseStart, facing: face, alpha: 0.92, dissolve: 0, cut: true },
      { t: M3.lerp(sp.tSpawn, sp.tStrike, 0.55), pos: midPos, pose: sp.poseStart, facing: face, alpha: 0.92, dissolve: 0, arcY: sp.arcY * 0.4, e: 'inQuad' },
      { t: sp.tStrike,       pos: sp.strikePos, pose: sp.poseHit, facing: face, alpha: 0.96, dissolve: 0.0, e: 'whip' },
      { t: sp.tPoof,         pos: endPos, pose: sp.poseHit, facing: face, alpha: 0.85, dissolve: 0.45, e: 'outQuad' },
      { t: sp.tPoof + 0.16,  pos: endPos, pose: sp.poseHit, facing: face, alpha: 0.0,  dissolve: 1.00, e: 'outExpo' },
    ]);
    return { id: sp.id, fn, spec: sp };
  });

  // --------------------------------------------------------------------------
  // CAMERA CHOREOGRAPHY (Starburst Hero Arc -> 300° Swarm Orbit -> Vertical Plunge)
  // --------------------------------------------------------------------------
  function buildCamera(t, at, trauma) {
    let cam;
    if (t < 22.00) {
      // S07 Star Seal: Dramatic low-angle dolly & 50° arc framing Claude + glowing starburst!
      const u = M3.E.inOutCubic(M3.inv(20.00, 22.00, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-4.6, 1.05, 5.2], [-5.2, 1.38, 3.65], u),
        target: M3.lerp3([-8.1, 1.35, -0.05], [-8.3, 1.55, -0.15], u),
        fov: M3.lerp(46, 36, u),
        roll: M3.lerp(-0.08, 0.06, u),
      });
    } else if (t < 24.30) {
      // S08 Wave 1 & Wave 2 start: Tight low heroic chase framing Clone 1's blitz & Codex's parry!
      const u = M3.E.inOutSine(M3.inv(22.00, 24.30, t));
      const ang = -0.58 + u * 1.38;
      const rad = M3.lerp(6.8, 5.4, u);
      cam = CAM3D.make({
        pos: [4.1 + Math.sin(ang) * rad, M3.lerp(1.22, 1.05, u), Math.cos(ang) * rad],
        target: [M3.lerp(0.6, 4.1, M3.E.outCubic(u)), 1.25, 0.15],
        fov: M3.lerp(45, 40, u),
        roll: M3.lerp(-0.10, 0.10, u),
      });
    } else if (t < 25.10) {
      // S08 Clone 3 Overhead Axe-Kick Hero Angle: Low heroic angle framing both Codex & overhead diving clone!
      const u = M3.inv(24.30, 25.10, t);
      cam = CAM3D.make({
        pos: M3.lerp3([1.8, 0.88, 4.4], [2.2, 0.80, 4.1], u),
        target: [4.15, M3.lerp(2.45, 1.55, M3.E.outExpo(u)), 0.0],
        fov: M3.lerp(44, 41, u),
        roll: -0.15,
      });
    } else if (t < 28.50) {
      // S08 4-Clone Omnidirectional Swarm: TIGHT 280° Low Hero 3D Orbit circling Codex!
      const u = M3.inv(25.10, 28.50, t);
      const ang = 0.65 + u * (Math.PI * 1.55);
      const rad = 5.8 - Math.sin(u * Math.PI) * 0.80;
      const y = 1.28 + Math.sin(u * Math.PI * 2.0) * 0.60;
      cam = CAM3D.make({
        pos: [4.2 + Math.sin(ang) * rad, y, Math.cos(ang) * rad],
        target: [4.2, 1.42, 0.0],
        fov: 43 + Math.sin(u * Math.PI * 3.0) * 2.5,
        roll: Math.sin(u * Math.PI * 3.0) * 0.13,
      });
    } else if (t < 30.20) {
      // S09 Blindspot Overhead Drop: Tight worm's-eye angle whipping violently DOWN onto Codex's crater!
      const u = M3.inv(28.50, 30.20, t);
      const cPos = claudeFn(at).pos;
      const lookY = M3.lerp(10.8, 1.05, M3.E.inCubic(u));
      cam = CAM3D.make({
        pos: M3.lerp3([1.5, 0.68, 4.4], [0.8, 0.92, 5.2], u),
        target: [4.2, Math.max(0.95, Math.min(cPos[1] * 0.85, lookY)), 0.0],
        fov: M3.lerp(46, 40, u),
        roll: M3.lerp(-0.16, 0.12, u),
      });
    } else if (t < 31.30) {
      // S09 30.20 Vermilion Crater Finisher Slow-Mo Shake & Tight Hero Push-Out
      const u = M3.E.outCubic(M3.inv(30.20, 31.30, t));
      cam = CAM3D.make({
        pos: M3.lerp3([0.8, 0.92, 5.2], [0.0, 1.55, 7.8], u),
        target: [4.1, 1.15, 0.0],
        fov: M3.lerp(44, 41, u),
        roll: M3.lerp(0.14, -0.04, u),
      });
    } else {
      // S09 Aftermath Hero Reveal: Tighter low-angle wide proving ZERO clones remain — solitary Claude vs cratered Codex!
      const u = M3.E.inOutCubic(M3.inv(31.30, 33.00, t));
      cam = CAM3D.make({
        pos: M3.lerp3([0.0, 1.55, 7.8], [-0.2, 1.48, 10.6], u),
        target: M3.lerp3([2.2, 1.65, 0.0], [0.4, 1.25, 0.0], u),
        fov: M3.lerp(43, 42, u),
        roll: M3.lerp(-0.04, 0.0, u),
      });
    }
    return CAM3D.shake(cam, t, trauma, 33);
  }

  // --------------------------------------------------------------------------
  // ACT III RENDER DISPATCH
  // --------------------------------------------------------------------------
  function render(ctx) {
    const { t, at, C, craters, trauma, fx } = ctx;
    const env = {
      domainMix: 0,
      storm: 0.56 + 0.18 * M3.smooth(20.0, 29.5, t),
      flashAmt: 0,
    };
    const cam = buildCamera(t, at, trauma);

    // 1. World Sky, Mountains & Plateau (including Act II crater + new 30.20 crater!)
    ARENA3D.drawSkyAndMountains(C, cam, at, env);
    ARENA3D.drawPlateau(C, cam, at, env, craters);

    // 2. Background Glow Layer: Claude's Iconic 8-Point Vermilion Starburst Sigil (20.10 – 22.6s)
    if (t >= 20.08 && t <= 22.75) {
      VFX3D.starburstSigil(C, cam, [-8.65, 1.82, -0.22], [1, 0, 0.18], t, 20.10, {
        radius: 4.35,
        spin: 1.25,
        dur: 2.55,
        fadeIn: 0.24,
        fadeOut: 0.45,
        color: '#ff3814',
        coreColor: '#fff2d8',
        alpha: 0.98,
        layer: 'glowB',
      });
      if (t >= 20.80 && t < 22.10) {
        VFX3D.burstSparks(C, cam, [-8.3, 0.8, 0.0], t, 20.82, {
          color: '#ff421c', coreColor: '#fff5e0', count: 36, speed: 9.0, dur: 1.15, seed: 2080,
        });
      }
      fx.glowGain += 0.30 * M3.win(t, 20.10, 22.40, 0.20, 0.35);
    }

    // Small sky starburst flash when real Claude drops from blindspot at 28.55!
    if (t >= 28.50 && t <= 29.80) {
      VFX3D.starburstSigil(C, cam, [4.2, 13.8, -0.3], [0, -1, 0.1], t, 28.55, {
        radius: 5.2, spin: 1.8, dur: 1.15, fadeIn: 0.14, fadeOut: 0.35,
        color: '#ff3814', coreColor: '#fff2d8', alpha: 0.90, layer: 'glowB',
      });
    }

    // 3. Depth-Sorted Real Actors + Active Ephemeral Shadow Clones
    const allActors = [
      { id: 'claude', fn: claudeFn },
      { id: 'codex',  fn: codexFn  },
    ];
    for (let i = 0; i < CLONE_ACTORS.length; i++) {
      const ca = CLONE_ACTORS[i];
      if (at >= ca.spec.tSpawn - 0.05 && at <= ca.spec.tPoof + 0.20) {
        allActors.push({ id: ca.id, fn: ca.fn });
      }
    }
    POSES3D.renderSceneActors(C, cam, allActors, at);

    // 4. Blazing Slash Ribbons (Codex halberd + Every active Clone + Real Claude's drop!)
    if (t >= 22.40 && t <= 28.20) {
      VFX3D.slashRibbon(C, cam, codexFn, at, {
        color: '#38e8ff', coreColor: '#e8ffff', dur: 0.14, samples: 12, widthScale: 1.15, alpha: 0.90,
      });
    }
    if (t >= 28.55 && t <= 30.65) {
      VFX3D.slashRibbon(C, cam, claudeFn, at, {
        color: '#ff3014', coreColor: '#fff8e8', dur: 0.20, samples: 16, widthScale: 1.45, alpha: 1.0,
      });
    }

    let focusWorld = [4.2, 1.3, 0.0];

    // 5. Ephemeral Shadow Clone Lifecycle VFX: Spawn Pop -> Slash Ribbon -> Strike Clash -> INSTANT POOF!
    for (let i = 0; i < CLONE_ACTORS.length; i++) {
      const ca = CLONE_ACTORS[i];
      const sp = ca.spec;

      // Spawn Pop Flash (clone_pop)
      if (t >= sp.tSpawn && t < sp.tSpawn + 0.42) {
        VFX3D.shockRing(C, cam, sp.spawnPos, [0, 0.3, 0.95], t, sp.tSpawn, {
          color: '#ff421c', r0: 0.18, r1: 2.35, dur: 0.34, width: 7,
        });
        VFX3D.burstSparks(C, cam, sp.spawnPos, t, sp.tSpawn, {
          color: '#ff421c', coreColor: '#fff4d8', count: 16, speed: 7.5, dur: 0.35, seed: sp.seed,
        });
      }

      // Clone Weapon Smear Ribbon during active lunge!
      if (at >= sp.tSpawn + 0.06 && at <= sp.tPoof + 0.02) {
        VFX3D.slashRibbon(C, cam, ca.fn, at, {
          color: '#ff421c', coreColor: '#fff4d8', dur: 0.14, samples: 10, widthScale: 1.1, alpha: 0.88, seed: sp.seed,
        });
      }

      // Strike Impact Clash
      if (t >= sp.tStrike && t < sp.tStrike + 0.55) {
        focusWorld = sp.strikePos;
        VFX3D.burstSparks(C, cam, sp.strikePos, t, sp.tStrike, {
          color: sp.bigHit ? '#ff3814' : '#ff6830', coreColor: '#ffffff',
          count: sp.bigHit ? 48 : 26, speed: sp.bigHit ? 14 : 10, dur: 0.48, seed: sp.seed + 30,
        });
        VFX3D.shockRing(C, cam, sp.strikePos, [0.2, 0.7, 0.6], t, sp.tStrike, {
          color: sp.bigHit ? '#ff3814' : '#38e8ff',
          r0: 0.22, r1: sp.bigHit ? 5.2 : 3.0, dur: 0.38, width: sp.bigHit ? 13 : 7,
        });
      }

      // IMMEDIATE VERMILION SHATTER / POOF! (The signature ephemeral tell!)
      if (t >= sp.tPoof && t < sp.tPoof + 0.68) {
        VFX3D.clonePoof(C, cam, [sp.strikePos[0], sp.strikePos[1] + 0.95, sp.strikePos[2]], t, sp.tPoof, {
          scale: sp.poofScale,
          dur: 0.62,
          color: '#ff3e14',
          seed: sp.seed + 77,
        });
      }
    }

    // 6. S09 Real Claude Plunge Speed Lines & 30.20 COLOSSAL VERMILION CRATER FINISHER!
    if (t >= 28.60 && t < 30.22) {
      const sp = CAM3D.project(cam, claudeFn(at).pos);
      VFX3D.speedLines(C, sp, {
        color: '#ff421c', alpha: 0.32 * M3.win(t, 28.60, 30.20, 0.15, 0.04), count: 54, t, seed: 2900,
      });
      fx.rblur = Math.max(fx.rblur, 0.09 * M3.inv(28.60, 30.15, t));
    }

    if (t >= 30.20 && t < 31.85) {
      focusWorld = [4.2, 0.6, 0.0];
      VFX3D.shockRing(C, cam, [4.2, 0.12, 0.0], [0, 1, 0], t, 30.20, {
        color: '#ff3814', r0: 0.6, r1: 14.5, dur: 1.15, width: 22,
      });
      VFX3D.shockRing(C, cam, [4.2, 0.55, 0.0], [0, 1, 0], t, 30.24, {
        color: '#fff0d0', r0: 0.4, r1: 10.5, dur: 0.85, width: 14,
      });
      VFX3D.shockRing(C, cam, [4.2, 1.15, 0.0], [0, 0.35, 0.94], t, 30.20, {
        color: '#ff421c', r0: 0.5, r1: 8.8, dur: 0.72, width: 12,
      });
      VFX3D.burstSparks(C, cam, [4.2, 0.45, 0.0], t, 30.20, {
        color: '#ff3814', coreColor: '#fff8e0', count: 84, speed: 19.5, dur: 1.25, seed: 3020,
      });
      if (t >= 30.78 && t < 31.50) {
        VFX3D.shockRing(C, cam, [5.4, 0.10, 0.0], [0, 1, 0], t, 30.80, {
          color: '#ff6430', r0: 0.3, r1: 6.0, dur: 0.60, width: 9,
        });
      }
      fx.glowGain += 0.45 * M3.pulse(t, 30.20, 0.05, 0.95);
    }

    const focusScreenPt = CAM3D.project(cam, focusWorld);
    return { cam, env, focusScreenPt };
  }

  root.CHOREO_ACT3 = { render, claudeFn, codexFn, CLONE_ACTORS };
})(typeof window !== 'undefined' ? window : globalThis);
