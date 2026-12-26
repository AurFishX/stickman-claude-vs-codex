// ============================================================================
//  stickman_v2/engine/choreo_act4.js — ACT IV: Codex's Persistent Spirit Warriors
//  Shots: S10_rift_open (33–36.5s), S11_spirit_rush (36.5–41.5s), S12_persistent (41.5–46s)
//  SHOW-DON'T-TELL: 4 Towering Spirits emerge -> Attack -> RETURN SOLID -> Obey 2nd Command!
// ============================================================================
(function (root) {
  'use strict';

  const M3 = root.M3;
  const CAM3D = root.CAM3D;
  const ARENA3D = root.ARENA3D;
  const VFX3D = root.VFX3D;
  const POSES3D = root.POSES3D;
  const RIG3D = root.RIG3D;

  // --------------------------------------------------------------------------
  // 4 PERSISTENT SPIRIT WARRIOR ANCHOR POSITIONS (Shared with Act V!)
  // --------------------------------------------------------------------------
  const SPIRIT_ANCHORS = [
    { id: 'sp1', weapon: 'halberd',    anchor: [3.6, 0.0, -2.7], portal: [3.6, 2.0, -3.2], tStep: 35.10, seed: 4101 },
    { id: 'sp2', weapon: 'spear',      anchor: [4.7, 0.0,  2.8], portal: [4.7, 2.0,  3.3], tStep: 35.40, seed: 4102 },
    { id: 'sp3', weapon: 'greatsword', anchor: [6.9, 0.0, -3.3], portal: [6.9, 2.1, -3.8], tStep: 35.70, seed: 4103 },
    { id: 'sp4', weapon: 'poleaxe',    anchor: [7.7, 0.0,  2.0], portal: [7.7, 2.1,  2.5], tStep: 36.00, seed: 4104 },
  ];

  // --------------------------------------------------------------------------
  // CODEX (Act IV: Plants Halberd -> Palm Slam Domain -> Command #1 -> Command #2!)
  // --------------------------------------------------------------------------
  const codexFn = POSES3D.makeActor(POSES3D.codexBase({
    cuts: [33.00, 36.50, 41.50],
  }), [
    // S10 Rift Open (33.00 – 36.50s)
    { t: 33.00, pos: [5.0, 0.0, 0.0], pose: 'stand_calm',    facing: Math.PI, eyeFlare: 0.85,
      wpn: { hand: 'R', pitch: 1.38, yaw: 0.0, roll: 0.0, len: 2.60 } },
    // 33.60 Drives halberd upright into stone!
    { t: 33.60, pos: [5.0, 0.0, 0.0], pose: 'halberd_plant', facing: Math.PI, eyeFlare: 0.95, e: 'snap' },
    { t: 33.92, pos: [5.0, 0.0, 0.0], pose: 'crouch_coil',   facing: Math.PI, eyeFlare: 1.00,
      wpn: { hand: 'GROUND', pitch: 1.54, yaw: 0.0, roll: 0.0, len: 2.60 }, e: 'inQuad' },
    // 34.10 PALM SLAM rips open midnight-indigo spatial domain + 4 portals!
    { t: 34.10, pos: [5.0, 0.0, 0.0], pose: 'palm_slam',     facing: Math.PI, eyeFlare: 1.00, e: 'slam' },
    { t: 35.40, pos: [5.0, 0.0, 0.0], pose: 'palm_slam',     facing: Math.PI, eyeFlare: 1.00, e: 'linear' },
    { t: 36.25, pos: [5.0, 0.0, 0.0], pose: 'guard_codex',   facing: Math.PI, eyeFlare: 0.95, e: 'outCubic' },

    // S11 Command #1 (36.80 command_zap!)
    { t: 36.50, pos: [5.0, 0.0, 0.0], pose: 'guard_codex',   facing: Math.PI, eyeFlare: 0.95 },
    { t: 36.80, pos: [5.0, 0.0, 0.0], pose: 'command_point', facing: Math.PI, eyeFlare: 1.00, e: 'whip' },
    { t: 38.20, pos: [5.0, 0.0, 0.0], pose: 'command_point', facing: Math.PI, eyeFlare: 0.95, e: 'linear' },
    { t: 40.50, pos: [5.2, 0.0, 0.0], pose: 'stand_calm',    facing: Math.PI, eyeFlare: 0.90,
      wpn: { hand: 'L', pitch: 1.38, yaw: 0.0, roll: 0.0, len: 2.60 }, e: 'outCubic' },

    // S12 Persistent Formation & SECOND Command Tether (43.90 command_zap!)
    { t: 41.50, pos: [5.2, 0.0, 0.0], pose: 'stand_calm',    facing: Math.PI, eyeFlare: 0.92,
      wpn: { hand: 'L', pitch: 1.38, yaw: 0.0, roll: 0.0, len: 2.60 } },
    { t: 43.65, pos: [5.2, 0.0, 0.0], pose: 'guard_codex',   facing: Math.PI, eyeFlare: 0.96, e: 'inOutCubic' },
    // 43.90 SECOND COMMAND TETHER!
    { t: 43.90, pos: [5.1, 0.0, 0.0], pose: 'command_point', facing: Math.PI, eyeFlare: 1.00, e: 'whip' },
    { t: 46.00, pos: [5.1, 0.0, 0.0], pose: 'command_point', facing: Math.PI, eyeFlare: 1.00, e: 'linear' },
  ]);

  // --------------------------------------------------------------------------
  // CLAUDE (Act IV: Overwhelmed by 4-Way Spirit Encirclement -> Guard Broken -> OTS!)
  // --------------------------------------------------------------------------
  const claudeFn = POSES3D.makeActor(POSES3D.claudeBase({
    cuts: [33.00, 36.50, 41.50],
  }), [
    { t: 33.00, pos: [-4.2, 0.0,  0.20], pose: 'guard_claude', facing: 0.0, eyeFlare: 0.85 },
    { t: 36.50, pos: [-4.2, 0.0,  0.20], pose: 'guard_claude', facing: 0.0, eyeFlare: 0.92 },

    // S11 Defending frantic 4-way pincer!
    { t: 37.65, pos: [-4.1, 0.0, -0.10], pose: 'guard_block',  facing: 0.52, eyeFlare: 0.95, e: 'snap' },
    { t: 38.20, pos: [-4.4, 0.1,  0.25], pose: 'slash_upper',  facing: -0.45, eyeFlare: 1.00, e: 'whip' },
    { t: 38.75, pos: [-4.9, 0.0, -0.20], pose: 'guard_block',  facing: 2.35, eyeFlare: 1.00, e: 'snap' },
    { t: 39.30, pos: [-4.7, 0.0,  0.10], pose: 'slash_horiz',  facing: -0.25, eyeFlare: 1.00, e: 'whip' },
    // 39.95 GUARD BREAK! Sent hurtling backward across the plateau!
    { t: 39.95, pos: [-4.8, 0.0,  0.15], pose: 'guard_block',  facing: 0.0, eyeFlare: 1.00, squash: 0.78, e: 'snap' },
    { t: 40.28, pos: [-7.2, 1.35, 0.30], pose: 'knockback_tumble', facing: 0.02, eyeFlare: 0.68, e: 'outExpo' },
    { t: 40.65, pos: [-8.8, 0.0,  0.38], pose: 'skid_brake',   facing: 0.02, eyeFlare: 0.82, e: 'outCubic' },
    { t: 41.35, pos: [-9.2, 0.0,  0.40], pose: 'crouch_coil',  facing: 0.02, eyeFlare: 0.85, e: 'outQuad' },

    // S12 OTS Foreground: Claude bracing, watching in disbelief as all 4 Spirits stay solid & regroup!
    { t: 41.50, pos: [-9.2, 0.0,  0.40], pose: 'crouch_coil',  facing: 0.02, eyeFlare: 0.88 },
    { t: 43.20, pos: [-9.2, 0.0,  0.40], pose: 'guard_claude', facing: 0.02, eyeFlare: 0.95, e: 'inOutCubic' },
    { t: 45.20, pos: [-9.2, 0.0,  0.40], pose: 'guard_claude', facing: 0.02, eyeFlare: 1.00, e: 'linear' },
    // Coiling deep right before Act V skyward rocket launch at 46.10!
    { t: 46.00, pos: [-9.2, 0.0,  0.40], pose: 'crouch_coil',  facing: 0.02, eyeFlare: 1.00, squash: 0.76, e: 'inCubic' },
  ]);

  // --------------------------------------------------------------------------
  // 4 TOWERING PERSISTENT SPIRIT WARRIOR ACTORS (height ~2.95, scale 1.34!)
  // Lifecycle: Emerge from Portal -> Blitz Attack -> JUMP BACK SOLID -> 2nd Command Unison!
  // --------------------------------------------------------------------------
  function buildSpirit(idx) {
    const sp = SPIRIT_ANCHORS[idx];
    const anc = sp.anchor;
    const prt = [sp.portal[0], 0.0, sp.portal[2]];

    // Coordinated 4-way assault strike points around Claude at (-4.6, 0, 0.1)
    const attacks = [
      // Spirit 1 (halberd): 37.65 low sweep + 39.95 finisher
      [
        { t: 37.15, pos: [-0.8, 0.0, -2.0], pose: 'spirit_charge', facing: Math.PI - 0.18, e: 'inQuad' },
        { t: 37.65, pos: [-2.8, 0.0, -0.9], pose: 'halberd_sweep', facing: Math.PI - 0.45, e: 'whip' },
        { t: 39.25, pos: [-3.2, 0.0, -1.6], pose: 'spirit_charge', facing: Math.PI - 0.65, e: 'outQuad' },
        { t: 39.95, pos: [-3.5, 0.0, -0.6], pose: 'spirit_cleave_down', facing: Math.PI - 0.55, e: 'snap' },
      ],
      // Spirit 2 (spear): disciplined heavy low-bound warlord spear blitz (ZERO upside-down flips!)
      [
        { t: 37.18, pos: [ 3.1, 0.0,  2.6], pose: 'spirit_charge',  facing: Math.PI + 0.16, e: 'inQuad' },
        { t: 37.68, pos: [-0.2, 0.65, 2.0], pose: 'spirit_charge',  facing: Math.PI + 0.36, arcY: 0.55,
          poseOverrides: { pelvisPitch: 0.28, spinePitch: 0.30, lFoot: { x: 0.44, y: 0.18, z: -0.26 }, rFoot: { x: -0.48, y: 0.04, z: 0.26 } }, e: 'outCubic' },
        { t: 38.20, pos: [-3.0, 0.0,  1.0], pose: 'halberd_thrust', facing: Math.PI + 0.44, e: 'whip' },
        { t: 39.20, pos: [-2.8, 0.0,  1.8], pose: 'spirit_charge',  facing: Math.PI + 0.58, e: 'outQuad' },
        { t: 39.95, pos: [-3.4, 0.0,  0.8], pose: 'halberd_thrust', facing: Math.PI + 0.48, e: 'snap' },
      ],
      // Spirit 3 (greatsword): 38.75 rear-left crushing overhead cleave + 39.95 finisher
      [
        { t: 37.60, pos: [ 0.2, 0.0, -3.4], pose: 'spirit_charge', facing: Math.PI - 0.20, e: 'inQuad' },
        { t: 38.30, pos: [-5.6, 0.0, -2.2], pose: 'spirit_charge', facing: -0.95, e: 'outQuad' },
        { t: 38.75, pos: [-5.6, 0.0, -0.9], pose: 'spirit_cleave_down', facing: -0.78, e: 'whip' },
        { t: 39.95, pos: [-5.5, 0.0, -0.7], pose: 'spirit_cleave_down', facing: -0.68, e: 'snap' },
      ],
      // Spirit 4 (poleaxe): 39.30 brutal flank sweep + 39.95 crushing pincer!
      [
        { t: 37.80, pos: [ 2.2, 0.0,  2.6], pose: 'spirit_charge', facing: Math.PI + 0.15, e: 'inQuad' },
        { t: 38.80, pos: [-2.4, 0.0,  2.2], pose: 'spirit_charge', facing: Math.PI + 0.52, e: 'inQuad' },
        { t: 39.30, pos: [-3.4, 0.0,  1.2], pose: 'halberd_sweep', facing: Math.PI + 0.65, e: 'whip' },
        { t: 39.95, pos: [-3.6, 0.0,  0.9], pose: 'spirit_cleave_down', facing: Math.PI + 0.55, e: 'snap' },
      ],
    ][idx];

    const tLand = idx < 2 ? 42.10 : 42.35;

    const keys = [
      // Hidden until portal summon_step — emerges cleanly with glowing portal scanline!
      { t: sp.tStep - 0.22, pos: prt, pose: 'spirit_guard', facing: Math.PI, alpha: 0.0, scale: 0.90, portalEmergence: 0.0 },
      { t: sp.tStep - 0.02, pos: prt, pose: 'spirit_guard', facing: Math.PI, alpha: 0.98, scale: 0.96, portalEmergence: 0.55, e: 'outCubic' },
      // Steps cleanly out of portal onto anchor ring like heavy granite armor! (ARCHETYPES.spirit heightScale = 2.95/2.20)
      { t: sp.tStep + 0.28, pos: anc, pose: 'spirit_guard', facing: Math.PI, alpha: 1.00, scale: 1.00, portalEmergence: 1.0, e: 'outCubic' },
      // Holds disciplined formation until Command Tether #1 at 36.80!
      { t: 36.78, pos: anc, pose: 'spirit_guard', facing: Math.PI, alpha: 1.0, scale: 1.0, portalEmergence: 1.0 },
      { t: 36.94, pos: anc, pose: 'spirit_ready_unison', facing: Math.PI, alpha: 1.0, scale: 1.0, e: 'snap' },
      // Coordinated 4-way pincer attack
      ...attacks.map(k => Object.assign({ alpha: 1.0, scale: 1.0, eyeFlare: 1.0 }, k)),
      // Hold briefly after breaking Claude's guard (40.65), then POWER-BOUND UPRIGHT BACK TO ANCHOR WITHOUT VANISHING!
      { t: 40.65, pos: attacks[attacks.length - 1].pos, pose: 'spirit_guard', facing: Math.PI, alpha: 1.0, scale: 1.0, e: 'outQuad' },
      { t: tLand - 0.45, pos: M3.lerp3(attacks[attacks.length - 1].pos, anc, 0.55), pose: 'spirit_guard', facing: Math.PI,
        poseOverrides: { pelvisPitch: 0.14, spinePitch: 0.16, lFoot: { x: 0.36, y: 0.22, z: -0.26 }, rFoot: { x: -0.38, y: 0.04, z: 0.26 } },
        alpha: 1.0, scale: 1.0, arcY: 1.55 + idx * 0.18, e: 'inOutQuad' },
      // 42.10 / 42.35 ARMOR-LOCK LANDING ON ANCHOR RINGS — 100% SOLID & PERSISTENT!
      { t: tLand, pos: anc, pose: 'spirit_guard', facing: Math.PI, alpha: 1.0, scale: 1.0, squash: 0.88, e: 'slam' },
      { t: tLand + 0.22, pos: anc, pose: 'spirit_guard', facing: Math.PI, alpha: 1.0, scale: 1.0, squash: 1.0, e: 'outCubic' },
      { t: 43.88, pos: anc, pose: 'spirit_guard', facing: Math.PI, alpha: 1.0, scale: 1.0 },
      // 43.90 SECOND COMMAND TETHER -> INSTANT 4-WAY UNISON SNAP!
      { t: 44.08, pos: anc, pose: 'spirit_ready_unison', facing: Math.PI, alpha: 1.0, scale: 1.0, eyeFlare: 1.0, e: 'whip' },
      { t: 46.00, pos: anc, pose: 'spirit_ready_unison', facing: Math.PI, alpha: 1.0, scale: 1.0, eyeFlare: 1.0, e: 'linear' },
    ];

    return {
      id: sp.id,
      spec: sp,
      fn: POSES3D.makeActor(POSES3D.spiritBase(idx, sp.weapon), keys),
    };
  }

  const SPIRIT_ACTORS = [0, 1, 2, 3].map(buildSpirit);

  // --------------------------------------------------------------------------
  // CAMERA CHOREOGRAPHY (Rift Hero Reveal -> 4-Way Battle Orbit -> OTS Persistent Reveal!)
  // --------------------------------------------------------------------------
  function buildCamera(t, at, trauma) {
    let cam;
    if (t < 34.30) {
      // S10 Halberd Plant & Palm Slam: Tight low heroic push on Codex!
      const u = M3.E.inOutCubic(M3.inv(33.00, 34.30, t));
      cam = CAM3D.make({
        pos: M3.lerp3([1.8, 1.35, 5.4], [2.4, 0.86, 4.1], u),
        target: M3.lerp3([5.0, 1.35, 0.0], [5.0, 0.78, 0.0], u),
        fov: M3.lerp(42, 48, u),
        roll: M3.lerp(0.0, 0.09, u),
      });
    } else if (t < 36.50) {
      // S10 Portals Rip Open & 4 Towering Giants Emerge: Sweeping wide crane pull-back!
      const u = M3.E.outCubic(M3.inv(34.30, 36.50, t));
      cam = CAM3D.make({
        pos: M3.lerp3([2.4, 0.86, 4.1], [-3.6, 2.55, 11.8], u),
        target: M3.lerp3([5.0, 0.95, 0.0], [5.4, 1.75, 0.0], u),
        fov: M3.lerp(48, 46, u),
        roll: M3.lerp(0.09, -0.04, u),
      });
    } else if (t < 37.35) {
      // S11 Command Tether #1: Crisp hero framing on Codex's pointing fingertip & 4 blazing tethers!
      const u = M3.E.outCubic(M3.inv(36.50, 37.35, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-2.4, 2.25, 10.6], [1.4, 1.75, 8.2], u),
        target: M3.lerp3([5.2, 1.65, 0.0], [4.8, 1.55, 0.0], u),
        fov: M3.lerp(46, 40, u),
        roll: M3.lerp(-0.04, 0.06, u),
      });
    } else if (t < 40.15) {
      // S11 Ferocious 4-Way Pincer Assault: Wild low 3D orbit weaving around surrounded Claude!
      const u = M3.inv(37.35, 40.15, t);
      const ang = -0.35 + u * 2.15;
      const rad = 7.4 - Math.sin(u * Math.PI) * 1.1;
      const cPos = claudeFn(at).pos;
      cam = CAM3D.make({
        pos: [cPos[0] + Math.sin(ang) * rad, 1.35 + Math.sin(u * Math.PI * 2.0) * 0.55, cPos[2] + Math.cos(ang) * rad],
        target: [cPos[0], 1.25, cPos[2]],
        fov: 48,
        roll: Math.sin(u * Math.PI * 3.0) * 0.16,
      });
    } else if (t < 41.50) {
      // S11 Guard Break Knockback Whip following Claude tumbling left!
      const u = M3.E.outExpo(M3.inv(40.15, 41.50, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-3.2, 1.5, 7.6], [-11.3, 1.62, 2.35], u),
        target: M3.lerp3([-6.8, 1.2, 0.25], [2.2, 1.60, 0.0], u),
        fov: M3.lerp(50, 40, u),
        roll: M3.lerp(-0.14, 0.0, u),
      });
    } else {
      // S12 ICONIC OVER-THE-SHOULDER (OTS) DEEP 3D REVEAL!
      // Looking past bruised Claude in foreground left across the indigo arena to Codex + ALL 4 SOLID SPIRITS!
      const u = M3.E.inOutSine(M3.inv(41.50, 46.00, t));
      cam = CAM3D.make({
        pos: [
          M3.lerp(-11.35, -9.85, u),
          M3.lerp(1.62, 1.92, u),
          M3.lerp(2.35, 4.15, u),
        ],
        target: [
          M3.lerp(3.2, 4.8, u),
          M3.lerp(1.65, 1.80, u),
          M3.lerp(-0.1, -0.2, u),
        ],
        fov: M3.lerp(40, 35, u),
        roll: M3.lerp(0.0, -0.04, u),
      });
    }
    return CAM3D.shake(cam, t, trauma, 44);
  }

  // --------------------------------------------------------------------------
  // HELPER: DRAW PERSISTENT GLOWING GROUND ANCHOR RINGS UNDER EACH SPIRIT SLOT
  // --------------------------------------------------------------------------
  function drawAnchorRings(C, cam, t) {
    if (t < 35.05) return;
    const glowB = C.glowB;
    if (!glowB) return;

    glowB.save();
    glowB.globalCompositeOperation = 'lighter';
    for (let i = 0; i < SPIRIT_ANCHORS.length; i++) {
      const sp = SPIRIT_ANCHORS[i];
      if (t < sp.tStep) continue;
      const a = M3.smooth(sp.tStep, sp.tStep + 0.35, t);
      const pulse = 0.65 + 0.35 * Math.sin(t * 4.2 + i * 1.4);
      const boost = t >= 43.90 ? 1.45 : 1.0;
      const r = 1.35;
      const segs = 28;

      glowB.strokeStyle = `rgba(48, 224, 255, ${(0.52 * a * pulse * boost).toFixed(3)})`;
      glowB.lineWidth = 4.5 * boost;
      glowB.beginPath();
      let started = false;
      for (let s = 0; s <= segs; s++) {
        const ang = (s / segs) * Math.PI * 2 + t * 0.5;
        const p = CAM3D.project(cam, [
          sp.anchor[0] + Math.cos(ang) * r,
          0.04,
          sp.anchor[2] + Math.sin(ang) * r,
        ]);
        if (!p.visible) { started = false; continue; }
        if (!started) { glowB.moveTo(p.x, p.y); started = true; }
        else glowB.lineTo(p.x, p.y);
      }
      glowB.stroke();

      // Inner crisp geometric diamond rune
      glowB.strokeStyle = `rgba(180, 248, 255, ${(0.38 * a * pulse * boost).toFixed(3)})`;
      glowB.lineWidth = 2.0;
      glowB.beginPath();
      started = false;
      for (let s = 0; s <= 4; s++) {
        const ang = (s / 4) * Math.PI * 2 - t * 0.8;
        const p = CAM3D.project(cam, [
          sp.anchor[0] + Math.cos(ang) * (r * 0.72),
          0.05,
          sp.anchor[2] + Math.sin(ang) * (r * 0.72),
        ]);
        if (!p.visible) { started = false; continue; }
        if (!started) { glowB.moveTo(p.x, p.y); started = true; }
        else glowB.lineTo(p.x, p.y);
      }
      glowB.stroke();
    }
    glowB.restore();
  }

  // --------------------------------------------------------------------------
  // CLASH TIMESTAMPS IN S11
  // --------------------------------------------------------------------------
  const S11_HITS = [
    { t0: 37.65, pos: [-3.5, 0.9, -0.4], big: false, seed: 3765 },
    { t0: 38.20, pos: [-3.8, 1.5,  0.5], big: false, seed: 3820 },
    { t0: 38.75, pos: [-5.1, 1.1, -0.5], big: false, seed: 3875 },
    { t0: 39.30, pos: [-4.1, 1.2,  0.5], big: true,  seed: 3930 },
  ];

  // --------------------------------------------------------------------------
  // ACT IV RENDER DISPATCH
  // --------------------------------------------------------------------------
  function render(ctx) {
    const { t, at, C, craters, trauma, fx } = ctx;

    // Midnight-indigo Spatial Domain smoothly engulfs sky & arena starting at 34.10 palm_slam!
    const domainMix = M3.smooth(34.10, 35.85, t);
    const env = {
      domainMix,
      storm: 0.60 + 0.25 * domainMix,
      flashAmt: 0,
    };
    const cam = buildCamera(t, at, trauma);

    // 1. Sky, Mountains, Stone Plateau & Craters (shifted to indigo domain!)
    ARENA3D.drawSkyAndMountains(C, cam, at, env);
    ARENA3D.drawPlateau(C, cam, at, env, craters);

    // 2. Persistent Cyan Anchor Rings under all 4 Spirit Warriors' Home Positions
    drawAnchorRings(C, cam, t);

    // 3. 4 Giant 3D Glowing Indigo Spatial Portals (tear open 34.30 -> close cleanly at 36.45!)
    if (t >= 34.28 && t <= 36.90) {
      for (let i = 0; i < SPIRIT_ANCHORS.length; i++) {
        const sp = SPIRIT_ANCHORS[i];
        const tOpen = 34.30 + i * 0.16;
        VFX3D.spatialPortal(C, cam, sp.portal, [-1, 0, i % 2 === 0 ? 0.35 : -0.35], t, tOpen, 36.45, {
          openDur: 0.32,
          closeDur: 0.28,
          radius: 2.75,
          spin: 1.15 * (i % 2 === 0 ? 1 : -1),
          alpha: 0.96,
          seed: sp.seed,
        });
      }
      fx.glowGain += 0.32 * M3.win(t, 34.30, 36.50, 0.25, 0.30);
    }

    // 4. Depth-Sorted Actors: Claude + Codex + ALL 4 Towering Spirit Warriors!
    const actors = [
      { id: 'claude', fn: claudeFn },
      { id: 'codex',  fn: codexFn  },
    ];
    for (let i = 0; i < SPIRIT_ACTORS.length; i++) {
      actors.push({ id: SPIRIT_ACTORS[i].id, fn: SPIRIT_ACTORS[i].fn });
    }
    POSES3D.renderSceneActors(C, cam, actors, at);

    // 5. Weapon Slash Ribbons during 4-Way Spirit Rush!
    if (t >= 37.15 && t <= 40.30) {
      VFX3D.slashRibbon(C, cam, claudeFn, at, {
        color: '#ff3b1f', coreColor: '#fff5e0', dur: 0.14, samples: 11, widthScale: 1.05, alpha: 0.88,
      });
      for (let i = 0; i < SPIRIT_ACTORS.length; i++) {
        VFX3D.slashRibbon(C, cam, SPIRIT_ACTORS[i].fn, at, {
          color: '#28e0ff', coreColor: '#e8ffff', dur: 0.16, samples: 11, widthScale: 1.25, alpha: 0.86, seed: 400 + i,
        });
      }
    }

    let focusWorld = [5.0, 1.4, 0.0];

    // 6. S10 Halberd Plant (33.60) & Palm Slam Shockwave (34.10) + Spirit Emergence Footsteps!
    if (t >= 33.58 && t < 34.10) {
      VFX3D.shockRing(C, cam, [4.7, 0.08, 0.0], [0, 1, 0], t, 33.60, {
        color: '#38e8ff', r0: 0.2, r1: 3.6, dur: 0.45, width: 8,
      });
    }
    if (t >= 34.08 && t < 35.40) {
      focusWorld = [5.0, 0.3, 0.0];
      VFX3D.shockRing(C, cam, [5.0, 0.08, 0.0], [0, 1, 0], t, 34.10, {
        color: '#38e8ff', r0: 0.4, r1: 14.5, dur: 1.10, width: 18,
      });
      VFX3D.shockRing(C, cam, [5.0, 0.14, 0.0], [0, 1, 0], t, 34.18, {
        color: '#4b7bff', r0: 0.3, r1: 11.2, dur: 0.95, width: 12,
      });
      VFX3D.burstSparks(C, cam, [5.0, 0.25, 0.0], t, 34.10, {
        color: '#38e8ff', coreColor: '#ffffff', count: 55, speed: 14.5, dur: 0.85, seed: 3410,
      });
    }
    for (let i = 0; i < SPIRIT_ANCHORS.length; i++) {
      const sp = SPIRIT_ANCHORS[i];
      if (t >= sp.tStep && t < sp.tStep + 0.55) {
        VFX3D.shockRing(C, cam, [sp.anchor[0], 0.06, sp.anchor[2]], [0, 1, 0], t, sp.tStep, {
          color: '#28e0ff', r0: 0.3, r1: 3.4, dur: 0.48, width: 9,
        });
      }
    }

    // 7. COMMAND TETHER #1 (36.80s) — Exact Solved Fingertip-to-Chest Cyan Lightning Tethers!
    if (t >= 36.78 && t <= 37.55) {
      const cJ = RIG3D && RIG3D.solve ? RIG3D.solve(codexFn(at)) : null;
      const handFrom = cJ && cJ.rHand ? cJ.rHand : [4.10, 1.69, -0.15];
      focusWorld = handFrom;
      for (let i = 0; i < SPIRIT_ACTORS.length; i++) {
        const spSt = SPIRIT_ACTORS[i].fn(at);
        const spJ = RIG3D && RIG3D.solve ? RIG3D.solve(spSt) : null;
        const chestTo = spJ && spJ.chest ? spJ.chest : [spSt.pos[0], spSt.pos[1] + 1.95, spSt.pos[2]];
        VFX3D.commandTether(C, cam, handFrom, chestTo, t, 36.80, 0.65, {
          color: '#28e0ff', coreColor: '#ffffff', width: 1.25, jitter: 0.36, seed: 3680 + i * 7,
        });
      }
      VFX3D.shockRing(C, cam, handFrom, [-1, 0, 0], t, 36.80, {
        color: '#38e8ff', r0: 0.15, r1: 2.8, dur: 0.40, width: 8,
      });
      fx.glowGain += 0.35 * M3.pulse(t, 36.80, 0.04, 0.55);
    }

    // 8. S11 4-Way Clashes & 39.95 GUARD-BREAK HEAVY IMPACT!
    for (let i = 0; i < S11_HITS.length; i++) {
      const h = S11_HITS[i];
      if (t >= h.t0 && t < h.t0 + 0.55) {
        focusWorld = h.pos;
        VFX3D.burstSparks(C, cam, h.pos, t, h.t0, {
          color: '#28e0ff', coreColor: '#ffffff',
          count: h.big ? 44 : 26, speed: h.big ? 13 : 10, dur: 0.48, seed: h.seed,
        });
        VFX3D.shockRing(C, cam, h.pos, [0.3, 0.4, 0.85], t, h.t0, {
          color: h.big ? '#38e8ff' : '#ffffff', r0: 0.2, r1: h.big ? 5.4 : 3.2, dur: 0.40, width: h.big ? 13 : 7,
        });
      }
    }

    if (t >= 39.95 && t < 41.15) {
      focusWorld = [-4.6, 1.25, 0.15];
      VFX3D.shockRing(C, cam, [-4.6, 1.15, 0.15], [-1, 0, 0], t, 39.95, {
        color: '#28e0ff', r0: 0.4, r1: 9.8, dur: 0.78, width: 18,
      });
      VFX3D.shockRing(C, cam, [-4.6, 0.10, 0.15], [0, 1, 0], t, 39.95, {
        color: '#4b7bff', r0: 0.5, r1: 11.2, dur: 0.85, width: 14,
      });
      VFX3D.burstSparks(C, cam, [-4.6, 1.20, 0.15], t, 39.95, {
        color: '#38e8ff', coreColor: '#ffffff', count: 72, speed: 17.5, dur: 0.85, seed: 3995,
      });
      fx.rblur = Math.max(fx.rblur, 0.11 * M3.pulse(t, 39.95, 0.03, 0.55));
    }

    // 9. S12 ARMOR-LOCK LANDINGS (42.10 & 42.35) — Proving ALL 4 Stay Solid!
    for (let i = 0; i < SPIRIT_ANCHORS.length; i++) {
      const sp = SPIRIT_ANCHORS[i];
      const tLand = i < 2 ? 42.10 : 42.35;
      if (t >= tLand && t < tLand + 0.65) {
        VFX3D.shockRing(C, cam, [sp.anchor[0], 0.08, sp.anchor[2]], [0, 1, 0], t, tLand, {
          color: '#28e0ff', r0: 0.35, r1: 3.8, dur: 0.55, width: 10,
        });
        VFX3D.burstSparks(C, cam, [sp.anchor[0], 0.15, sp.anchor[2]], t, tLand, {
          color: '#38e8ff', coreColor: '#e8ffff', count: 16, speed: 7.5, dur: 0.42, seed: sp.seed + 50,
        });
      }
    }

    // 10. COMMAND TETHER #2 (43.90s) — ALL 4 PERSISTENT SPIRITS SNAP INTO UNISON!
    if (t >= 43.88 && t <= 45.45) {
      const cJ2 = RIG3D && RIG3D.solve ? RIG3D.solve(codexFn(at)) : null;
      const handFrom = cJ2 && cJ2.rHand ? cJ2.rHand : [4.20, 1.69, -0.15];
      focusWorld = [4.8, 1.65, 0.0];
      for (let i = 0; i < SPIRIT_ACTORS.length; i++) {
        const sp = SPIRIT_ANCHORS[i];
        const spJ2 = RIG3D && RIG3D.solve ? RIG3D.solve(SPIRIT_ACTORS[i].fn(at)) : null;
        const chestTo = spJ2 && spJ2.chest ? spJ2.chest : [sp.anchor[0], 1.98, sp.anchor[2]];
        if (t <= 44.75) {
          VFX3D.commandTether(C, cam, handFrom, chestTo, t, 43.90, 0.78, {
            color: '#28e0ff', coreColor: '#ffffff', width: 1.45, jitter: 0.40, seed: 4390 + i * 11,
          });
        }
        // Vertical war-hum aura shockwave rising around each Spirit Warrior at 44.30!
        if (t >= 44.28 && t < 45.35) {
          VFX3D.shockRing(C, cam, [sp.anchor[0], 1.65, sp.anchor[2]], [0, 1, 0], t, 44.30, {
            color: '#38e8ff', r0: 0.4, r1: 3.4, dur: 0.75, width: 9,
          });
        }
      }
      VFX3D.shockRing(C, cam, handFrom, [-1, 0, 0], t, 43.90, {
        color: '#ffffff', r0: 0.15, r1: 3.2, dur: 0.48, width: 10,
      });
      fx.glowGain += 0.42 * M3.win(t, 43.90, 45.40, 0.08, 0.40);
    }

    const focusScreenPt = CAM3D.project(cam, focusWorld);
    return { cam, env, focusScreenPt };
  }

  root.CHOREO_ACT4 = { render, claudeFn, codexFn, SPIRIT_ACTORS, SPIRIT_ANCHORS };
})(typeof window !== 'undefined' ? window : globalThis);
