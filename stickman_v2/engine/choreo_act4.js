// ============================================================================
//  stickman_v2/engine/choreo_act4.js — ACT IV (v2): 4-Role Squad Relay Combo
//  & Second-Command Persistence Reveal (35.00 – 46.00s)
//  Shots: S09_squad_relay (35.0–40.8s), S10_persistence (40.8–46.0s)
//  ALL 4 Codex Specialists (#1 Shield, #2 Twin-Blade, #3 Breaker, #4 Lancer)
//  are ALREADY on the field from Acts I–III — ZERO portal re-summoning here!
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
  // 4 PERSISTENT SPECIALIST ANCHORS & ROLES (0.84–0.92x Codex height!)
  // Seamless handoff from Act III (35.00s) -> Diamond Formation -> Act V (46.00s)
  // --------------------------------------------------------------------------
  const SPIRIT_ANCHORS = [
    { id: 'sp1', role: 'shield',    weapon: 'shield',    startPos: [2.4, 0.0, -1.8], anchor: [3.4, 0.0, -1.7], startPose: 'shield_block', readyPose: 'shield_block',        tLock: 41.90, seed: 4101 },
    { id: 'sp2', role: 'twinblade', weapon: 'twinblade', startPos: [2.9, 0.0,  2.2], anchor: [3.6, 0.0,  1.8], startPose: 'twin_flurry',  readyPose: 'twin_flurry',         tLock: 41.90, seed: 4102 },
    { id: 'sp3', role: 'breaker',   weapon: 'breaker',   startPos: [5.8, 0.0, -2.5], anchor: [5.8, 0.0, -3.5], startPose: 'spirit_guard', readyPose: 'spirit_ready_unison', tLock: 42.15, seed: 4103 },
    { id: 'sp4', role: 'lancer',    weapon: 'lancer',    startPos: [6.5, 0.0,  1.8], anchor: [6.4, 0.0,  3.6], startPose: 'lancer_snipe', readyPose: 'lancer_snipe',        tLock: 42.15, seed: 4104 },
  ];

  // --------------------------------------------------------------------------
  // CODEX (Commander: Tactical Night Domain -> Command #1 -> Command #2!)
  // --------------------------------------------------------------------------
  const codexFn = POSES3D.makeActor(POSES3D.codexBase({
    cuts: [35.00, 40.80],
  }), [
    // Exact 35.00s handoff from Act III
    { t: 35.00, pos: [4.8, 0.0, 0.0], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.92 },
    // 35.10 Sharp palm pulse triggers midnight-indigo tactical night domain!
    { t: 35.12, pos: [4.8, 0.0, 0.0], pose: 'codex_quick_flick', facing: Math.PI, eyeFlare: 1.00, e: 'snap' },
    // 35.40 COMMAND TETHER #1 — directs all 4 specialists into seamless relay combo!
    { t: 35.40, pos: [4.8, 0.0, 0.0], pose: 'command_point',     facing: Math.PI, eyeFlare: 1.00, e: 'whip' },
    { t: 36.85, pos: [4.9, 0.0, 0.0], pose: 'command_point',     facing: Math.PI, eyeFlare: 0.96, e: 'inOutSine' },
    { t: 39.20, pos: [5.0, 0.0, 0.0], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.92, e: 'outCubic' },

    // S10 Persistence Reveal: Regal taller commander dead-center of diamond formation!
    { t: 40.80, pos: [5.0, 0.0, 0.0], pose: 'stand_calm',        facing: Math.PI, eyeFlare: 0.90,
      wpn: { hand: 'L', pitch: 1.38, yaw: 0.0, roll: 0.06, len: 2.60 } },
    { t: 43.25, pos: [5.0, 0.0, 0.0], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.96, e: 'inOutCubic' },
    // 43.50 COMMAND TETHER #2 — re-tasking all 4 persistent specialists!
    { t: 43.50, pos: [5.0, 0.0, 0.0], pose: 'command_point',     facing: Math.PI, eyeFlare: 1.00, e: 'whip' },
    { t: 46.00, pos: [5.0, 0.0, 0.0], pose: 'command_point',     facing: Math.PI, eyeFlare: 1.00, e: 'linear' },
  ]);

  // --------------------------------------------------------------------------
  // CLAUDE (Pinned by Lancer -> Juggled by Twin-Blade -> Shield-Bashed ->
  //         2 Emergency Decoys -> Iconic Sparking Blade-Brake -> Solitary OTS!)
  // --------------------------------------------------------------------------
  const claudeFn = POSES3D.makeActor(POSES3D.claudeBase({
    cuts: [35.00, 40.80],
  }), [
    // Exact 35.00s handoff from Act III
    { t: 35.00, pos: [-5.2, 0.0,  0.35], pose: 'guard_claude', facing: 0.06, eyeFlare: 0.92 },
    { t: 35.95, pos: [-4.8, 0.0,  0.30], pose: 'guard_claude', facing: 0.06, eyeFlare: 0.96, e: 'outQuad' },
    // 36.15 Relay 1: Pinned hard by #4 Lancer's supersonic cyan railBeam!
    { t: 36.15, pos: [-4.9, 0.0,  0.28], pose: 'guard_block',  facing: 0.08, eyeFlare: 1.00, squash: 0.84, e: 'snap' },
    { t: 36.68, pos: [-4.7, 0.0,  0.26], pose: 'guard_block',  facing: 0.06, eyeFlare: 0.98, e: 'outQuad' },
    // 37.00 Relay 2: #2 Twin-Blade sprints in & launches Claude off his feet!
    { t: 37.00, pos: [-4.3, 0.15, 0.22], pose: 'recoil_hit',   facing: -0.25, eyeFlare: 0.90, e: 'snap' },
    { t: 37.45, pos: [-3.9, 1.48, 0.25], pose: 'recoil_hit',   facing: -0.10, eyeFlare: 0.85, arcY: 0.35, e: 'outCubic' },
    // 37.85 Relay 3: #1 Shield intercepts with crushing hexagonal buckler bash!
    { t: 37.85, pos: [-3.4, 0.65, 0.18], pose: 'guard_block',  facing: 0.18, eyeFlare: 0.96, squash: 0.82, e: 'snap' },
    // 38.40 Emergency: Claude lands crouched, pops 2 decoy clones in front of #3 Breaker, rockets back!
    { t: 38.36, pos: [-3.3, 0.0,  0.20], pose: 'seal_onehand', facing: 0.06, eyeFlare: 1.00, e: 'outQuad' },
    { t: 38.72, pos: [-4.6, 0.55, 0.26], pose: 'air_leap',     facing: 0.04, eyeFlare: 1.00, arcY: 0.55, e: 'outExpo' },
    // 38.80 Breaker slam shockwave accelerates Claude into sparking katana blade-brake!
    { t: 39.15, pos: [-6.1, 0.35, 0.30], pose: 'skid_brake',   facing: 0.04, eyeFlare: 0.95, e: 'outExpo' },
    { t: 39.55, pos: [-7.2, 0.0,  0.32], pose: 'blade_brake',  facing: 0.04, eyeFlare: 0.98, e: 'outCubic' },
    { t: 39.95, pos: [-8.1, 0.0,  0.34], pose: 'blade_brake',  facing: 0.04, eyeFlare: 1.00, e: 'outQuart' },
    { t: 40.68, pos: [-8.6, 0.0,  0.35], pose: 'blade_brake',  facing: 0.04, eyeFlare: 0.92, e: 'outQuad' },

    // S10 OTS Foreground: Solitary Claude panting, zero clones remaining anywhere!
    { t: 40.80, pos: [-8.6, 0.0,  0.35], pose: 'crouch_coil',  facing: 0.04, eyeFlare: 0.88 },
    { t: 42.60, pos: [-8.6, 0.0,  0.35], pose: 'guard_claude', facing: 0.04, eyeFlare: 0.94, e: 'inOutCubic' },
    { t: 45.25, pos: [-8.6, 0.0,  0.35], pose: 'guard_claude', facing: 0.04, eyeFlare: 1.00, e: 'linear' },
    // Coiling deep at 46.00 for seamless Act V skyward rocket launch!
    { t: 46.00, pos: [-8.6, 0.0,  0.35], pose: 'crouch_coil',  facing: 0.04, eyeFlare: 1.00, squash: 0.76, e: 'inCubic' },
  ]);

  // --------------------------------------------------------------------------
  // 2 EMERGENCY VERMILION DECOY CLONES (Pop 38.40 / 38.52 -> Shatter 38.98!)
  // Absorb #3 Breaker's lethal 38.80 greatsword slam so real Claude escapes!
  // --------------------------------------------------------------------------
  const DECOY_SPECS = [
    {
      id: 'decoy1', seed: 4840,
      tPop: 38.40, tHit: 38.80, tPoof: 38.98,
      spawnPos: [-3.4, 0.0, 0.15], guardPos: [-3.1, 0.0, -0.25], blowPos: [-4.2, 0.65, -0.75],
    },
    {
      id: 'decoy2', seed: 4852,
      tPop: 38.52, tHit: 38.80, tPoof: 39.04,
      spawnPos: [-3.5, 0.0, 0.45], guardPos: [-3.2, 0.0,  0.58], blowPos: [-4.3, 0.75,  1.05],
    },
  ];

  const DECOY_ACTORS = DECOY_SPECS.map((d) => {
    const face = POSES3D.facingBetween(d.guardPos, [-1.5, 0.0, 0.1]);
    const fn = POSES3D.makeActor(POSES3D.cloneBase(d.id, { cuts: [d.tPop] }), [
      { t: d.tPop - 0.02, pos: d.spawnPos, pose: 'guard_block', facing: face, alpha: 0.0,  dissolve: 0.0 },
      { t: d.tPop,        pos: d.spawnPos, pose: 'guard_claude', facing: face, alpha: 0.94, dissolve: 0.0, cut: true },
      { t: d.tHit,        pos: d.guardPos, pose: 'guard_block', facing: face, alpha: 0.96, dissolve: 0.0, squash: 0.80, e: 'snap' },
      { t: d.tPoof,       pos: d.blowPos,  pose: 'recoil_hit',  facing: face, alpha: 0.86, dissolve: 0.48, e: 'outExpo' },
      { t: d.tPoof + 0.18, pos: d.blowPos, pose: 'recoil_hit',  facing: face, alpha: 0.00, dissolve: 1.00, e: 'outQuad' },
    ]);
    return { id: d.id, spec: d, fn };
  });

  // --------------------------------------------------------------------------
  // 4 DISTINCT PERSISTENT CODEX SPECIALISTS (ZERO upside-down leg poses!)
  // #1 Shield (sp1), #2 Twin-Blade (sp2), #3 Breaker (sp3), #4 Lancer (sp4)
  // --------------------------------------------------------------------------
  function buildSpecialist(idx) {
    const sp = SPIRIT_ANCHORS[idx];
    const sPos = sp.startPos;
    const anc = sp.anchor;
    let relayKeys;

    if (idx === 0) {
      // #1 SHIELD VANGUARD: Surges across at 37.85 in crushing shield_bash -> holds flank -> bounds back at 41.90!
      relayKeys = [
        { t: 35.00, pos: sPos,            pose: 'shield_block', facing: Math.PI, eyeFlare: 0.90 },
        { t: 35.52, pos: sPos,            pose: 'shield_block', facing: Math.PI, eyeFlare: 1.00, e: 'snap' },
        { t: 37.05, pos: [ 0.6, 0.0, -1.3], pose: 'spirit_charge', facing: Math.PI - 0.18, eyeFlare: 1.00, e: 'inOutCubic' },
        { t: 37.55, pos: [-1.4, 0.0, -0.7], pose: 'shield_block', facing: Math.PI - 0.35, eyeFlare: 1.00, e: 'inQuad' },
        // 37.85 RELAY 3: Heavy Hexagonal Buckler Intercept Bash!
        { t: 37.85, pos: [-2.4, 0.0, -0.25], pose: 'shield_bash',  facing: Math.PI - 0.25, eyeFlare: 1.00, e: 'whip' },
        { t: 38.65, pos: [-1.8, 0.0, -0.95], pose: 'shield_block', facing: Math.PI - 0.12, eyeFlare: 0.95, e: 'outCubic' },
        { t: 40.95, pos: [-1.4, 0.0, -1.25], pose: 'shield_block', facing: Math.PI, eyeFlare: 0.92, e: 'outQuad' },
        // Upright athletic power-bound back to anchor (ZERO inverted legs!)
        { t: 41.45, pos: M3.lerp3([-1.4, 0.0, -1.25], anc, 0.52), pose: 'shield_block', facing: Math.PI,
          arcY: 1.35, eyeFlare: 0.96, e: 'inOutQuad' },
        // 41.90 ARMOR-LOCK onto diamond anchor!
        { t: 41.90, pos: anc, pose: 'shield_block', facing: Math.PI, squash: 0.88, eyeFlare: 1.00, e: 'slam' },
        { t: 42.15, pos: anc, pose: 'shield_block', facing: Math.PI, squash: 1.00, eyeFlare: 0.94, e: 'outCubic' },
      ];
    } else if (idx === 1) {
      // #2 TWIN-BLADE STRIKER: Low-slung blitz -> 37.00 twin_launch juggle -> bounds back at 41.90!
      relayKeys = [
        { t: 35.00, pos: sPos,             pose: 'twin_flurry',  facing: Math.PI, eyeFlare: 0.90 },
        { t: 35.52, pos: sPos,             pose: 'twin_flurry',  facing: Math.PI + 0.12, eyeFlare: 1.00, e: 'snap' },
        { t: 36.45, pos: [-0.8, 0.0,  1.8], pose: 'dash_lean',   facing: Math.PI + 0.28, eyeFlare: 1.00, e: 'inQuad' },
        { t: 36.75, pos: [-2.9, 0.0,  1.1], pose: 'twin_flurry', facing: Math.PI + 0.42, eyeFlare: 1.00, e: 'outQuad' },
        // 37.00 RELAY 2: Explosive dual-dagger upward launch juggle!
        { t: 37.00, pos: [-3.5, 0.12, 0.65], pose: 'twin_launch', facing: Math.PI + 0.35, eyeFlare: 1.00, e: 'whip' },
        { t: 37.65, pos: [-2.5, 0.0,  1.65], pose: 'twin_flurry', facing: Math.PI + 0.25, eyeFlare: 0.96, e: 'outCubic' },
        { t: 40.95, pos: [-1.8, 0.0,  1.85], pose: 'twin_flurry', facing: Math.PI, eyeFlare: 0.92, e: 'outQuad' },
        // Agile upright bound back to diamond anchor!
        { t: 41.45, pos: M3.lerp3([-1.8, 0.0, 1.85], anc, 0.54), pose: 'twin_flurry', facing: Math.PI,
          arcY: 1.45, eyeFlare: 0.96, e: 'inOutQuad' },
        // 41.90 ARMOR-LOCK onto diamond anchor!
        { t: 41.90, pos: anc, pose: 'twin_flurry', facing: Math.PI, squash: 0.88, eyeFlare: 1.00, e: 'slam' },
        { t: 42.15, pos: anc, pose: 'twin_flurry', facing: Math.PI, squash: 1.00, eyeFlare: 0.94, e: 'outCubic' },
      ];
    } else if (idx === 2) {
      // #3 BREAKER: Heavy flank rush -> 38.80 devastating breaker_cleave obliterating 2 decoys -> bounds back 42.15!
      relayKeys = [
        { t: 35.00, pos: sPos,             pose: 'spirit_guard', facing: Math.PI, eyeFlare: 0.90 },
        { t: 35.52, pos: sPos,             pose: 'spirit_ready_unison', facing: Math.PI, eyeFlare: 1.00, e: 'snap' },
        { t: 37.30, pos: [ 1.8, 0.0, -2.0], pose: 'spirit_charge', facing: Math.PI - 0.22, eyeFlare: 1.00, e: 'inQuad' },
        { t: 38.25, pos: [-0.9, 0.0, -0.9], pose: 'spirit_charge', facing: Math.PI - 0.36, eyeFlare: 1.00, e: 'outQuad' },
        // Low-bound upright overhead windup (feet stay cleanly below pelvis!)
        { t: 38.55, pos: [-1.8, 1.15, -0.35], pose: 'spirit_ready_unison', facing: Math.PI - 0.20,
          arcY: 0.45, eyeFlare: 1.00, e: 'outCubic' },
        // 38.80 RELAY 4: Devastating greatsword crater cleave smashing BOTH decoys!
        { t: 38.80, pos: [-2.4, 0.0,  0.10], pose: 'breaker_cleave', facing: Math.PI - 0.08, eyeFlare: 1.00, e: 'slam' },
        { t: 39.65, pos: [-2.3, 0.0,  0.05], pose: 'breaker_cleave', facing: Math.PI, eyeFlare: 0.96, e: 'outQuad' },
        { t: 41.15, pos: [-1.2, 0.0, -0.60], pose: 'spirit_guard',   facing: Math.PI, eyeFlare: 0.94, e: 'outCubic' },
        // Heavy upright bound back to rear-left diamond flank!
        { t: 41.68, pos: M3.lerp3([-1.2, 0.0, -0.60], anc, 0.52), pose: 'spirit_guard', facing: Math.PI,
          arcY: 1.50, eyeFlare: 0.96, e: 'inOutQuad' },
        // 42.15 ARMOR-LOCK onto rear-left diamond anchor!
        { t: 42.15, pos: anc, pose: 'spirit_guard', facing: Math.PI, squash: 0.86, eyeFlare: 1.00, e: 'slam' },
        { t: 42.40, pos: anc, pose: 'spirit_guard', facing: Math.PI, squash: 1.00, eyeFlare: 0.94, e: 'outCubic' },
      ];
    } else {
      // #4 LANCER: Opens relay at 36.15 with supersonic cyan railBeam -> flanks overwatch -> locks diamond at 42.15!
      relayKeys = [
        { t: 35.00, pos: sPos,             pose: 'lancer_snipe', facing: Math.PI, eyeFlare: 0.92 },
        { t: 35.52, pos: [ 5.9, 0.0, 1.5], pose: 'lancer_snipe', facing: Math.PI + 0.10, eyeFlare: 1.00, e: 'outCubic' },
        // 36.15 RELAY 1: Supersonic cyan rail-lance shot pinning Claude!
        { t: 36.15, pos: [ 5.8, 0.0, 1.4], pose: 'lancer_snipe', facing: Math.PI + 0.10, squash: 1.08, eyeFlare: 1.00, e: 'snap' },
        { t: 36.75, pos: [ 6.1, 0.0, 1.5], pose: 'lancer_snipe', facing: Math.PI + 0.10, squash: 1.00, eyeFlare: 0.95, e: 'outCubic' },
        // Advances mid-right covering #3 Breaker's finisher
        { t: 38.40, pos: [ 3.8, 0.0, 2.2], pose: 'spirit_charge', facing: Math.PI + 0.24, eyeFlare: 0.96, e: 'inOutCubic' },
        { t: 39.20, pos: [ 3.6, 0.0, 2.3], pose: 'lancer_snipe',   facing: Math.PI + 0.20, eyeFlare: 0.95, e: 'outCubic' },
        { t: 41.15, pos: [ 4.2, 0.0, 2.2], pose: 'lancer_snipe',   facing: Math.PI + 0.12, eyeFlare: 0.94, e: 'outQuad' },
        // Crisp upright bound back to rear-right diamond anchor!
        { t: 41.68, pos: M3.lerp3([4.2, 0.0, 2.2], anc, 0.55), pose: 'lancer_snipe', facing: Math.PI,
          arcY: 1.25, eyeFlare: 0.96, e: 'inOutQuad' },
        // 42.15 ARMOR-LOCK onto rear-right diamond anchor!
        { t: 42.15, pos: anc, pose: 'lancer_snipe', facing: Math.PI, squash: 0.88, eyeFlare: 1.00, e: 'slam' },
        { t: 42.40, pos: anc, pose: 'lancer_snipe', facing: Math.PI, squash: 1.00, eyeFlare: 0.94, e: 'outCubic' },
      ];
    }

    // Hold disciplined formation -> 43.50 COMMAND TETHER #2 -> Synchronized 4-Role Unison!
    const tailKeys = [
      { t: 43.48, pos: anc, pose: idx === 2 ? 'spirit_guard' : sp.readyPose, facing: Math.PI, eyeFlare: 0.94 },
      // 43.50 – 43.95 ALL 4 SNAP INTO SIGNATURE BATTLE-READY UNISON!
      { t: 43.78, pos: anc, pose: sp.readyPose, facing: Math.PI, squash: 0.92, eyeFlare: 1.00, e: 'whip' },
      { t: 44.10, pos: anc, pose: sp.readyPose, facing: Math.PI, squash: 1.04, eyeFlare: 1.00, e: 'outCubic' },
      { t: 46.00, pos: anc, pose: sp.readyPose, facing: Math.PI, squash: 1.00, eyeFlare: 1.00, e: 'linear' },
    ];

    // NOTE: Deliberately omit `scale` on keys so POSES3D.makeActor inherits
    // exact 0.84–0.92x Codex role scaling from POSES3D.spiritBase / RIG3D!
    return {
      id: sp.id,
      spec: sp,
      fn: POSES3D.makeActor(
        POSES3D.spiritBase(idx, sp.weapon, { cuts: [35.00, 40.80] }),
        relayKeys.concat(tailKeys)
      ),
    };
  }

  const SPIRIT_ACTORS = [0, 1, 2, 3].map(buildSpecialist);

  // --------------------------------------------------------------------------
  // CAMERA CHOREOGRAPHY (Tactical Tether -> Dynamic 4-Role Relay -> OTS Reveal!)
  // --------------------------------------------------------------------------
  function buildCamera(t, at, trauma) {
    let cam;
    if (t < 35.95) {
      // S09 Opening: Crisp hero push framing Codex + Command Tether #1 fanning out to all 4 specialists!
      const u = M3.E.inOutCubic(M3.inv(35.00, 35.95, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-1.2, 2.25, 11.4], [0.6, 1.78, 9.2], u),
        target: M3.lerp3([3.8, 1.45, 0.0], [4.6, 1.48, 0.0], u),
        fov: M3.lerp(46, 42, u),
        roll: M3.lerp(-0.04, 0.05, u),
      });
    } else if (t < 36.75) {
      // Relay 1 (#4 Lancer railBeam shot): Whip-track along the supersonic cyan lance ray onto Claude!
      const u = M3.E.outExpo(M3.inv(35.95, 36.75, t));
      cam = CAM3D.make({
        pos: M3.lerp3([2.4, 1.55, 7.6], [-2.2, 1.38, 7.8], u),
        target: M3.lerp3([1.8, 1.35, 0.8], [-4.5, 1.25, 0.25], u),
        fov: M3.lerp(44, 42, u),
        roll: M3.lerp(0.06, -0.10, u),
      });
    } else if (t < 38.95) {
      // Relays 2–4 (Twin-Blade juggle -> Shield bash -> Breaker 2-decoy slam!): Dynamic low-angle 3D battle orbit!
      const u = M3.inv(36.75, 38.95, t);
      const ang = -0.35 + u * 1.42;
      const rad = 7.4 - Math.sin(u * Math.PI) * 1.1;
      const cPos = claudeFn(at).pos;
      const focus = [
        M3.lerp(cPos[0], -3.1, M3.smooth(38.20, 38.80, t)),
        M3.clamp(cPos[1] * 0.45 + 1.15, 1.05, 1.95),
        cPos[2] * 0.6,
      ];
      cam = CAM3D.make({
        pos: [focus[0] + Math.sin(ang) * rad, 1.18 + Math.sin(u * Math.PI * 2.0) * 0.45, focus[2] + Math.cos(ang) * rad],
        target: focus,
        fov: 46 + Math.sin(u * Math.PI) * 3,
        roll: Math.sin(u * Math.PI * 2.5) * 0.14,
      });
    } else if (t < 40.80) {
      // 38.98 Smoke Burst & Iconic Sparking Blade-Brake Skid Tracking!
      const u = M3.E.outCubic(M3.inv(38.95, 40.80, t));
      const cPos = claudeFn(at).pos;
      cam = CAM3D.make({
        pos: [
          M3.lerp(cPos[0] + 3.2, -11.35, M3.smooth(39.95, 40.80, t)),
          M3.lerp(0.95, 1.56, u),
          M3.lerp(5.4, 1.85, u),
        ],
        target: [
          M3.lerp(cPos[0] + 0.6, 3.2, M3.smooth(39.95, 40.80, t)),
          M3.lerp(0.95, 1.38, u),
          M3.lerp(0.25, 0.15, u),
        ],
        fov: M3.lerp(48, 43, u),
        roll: M3.lerp(-0.12, 0.0, u),
      });
    } else {
      // S10 SIGNATURE OVER-THE-SHOULDER (OTS) DEEP 3D PERSISTENCE REVEAL!
      // Solitary Claude foreground-left (crimson scarf clearly visible, ZERO clones!),
      // across plateau ALL 4 distinct specialists splayed non-overlapping around taller Codex!
      const u = M3.E.inOutSine(M3.inv(40.80, 46.00, t));
      cam = CAM3D.make({
        pos: [
          M3.lerp(-11.35, -10.55, u),
          M3.lerp(1.56, 1.76, u),
          M3.lerp(1.85, 2.35, u),
        ],
        target: [
          M3.lerp(3.2, 4.6, u),
          M3.lerp(1.38, 1.48, u),
          M3.lerp(0.15, 0.05, u),
        ],
        fov: M3.lerp(43, 39, u),
        roll: M3.lerp(0.0, -0.025, u),
      });
    }
    return CAM3D.shake(cam, t, trauma, 44);
  }

  // --------------------------------------------------------------------------
  // GLOWING CYAN GROUND ANCHOR RINGS FOR S10 FORMATION LOCK (41.90 – 46.00s)
  // --------------------------------------------------------------------------
  function drawAnchorRings(C, cam, t) {
    if (t < 41.75) return;
    const glowB = C.glowB;
    if (!glowB) return;

    glowB.save();
    glowB.globalCompositeOperation = 'lighter';
    for (let i = 0; i < SPIRIT_ANCHORS.length; i++) {
      const sp = SPIRIT_ANCHORS[i];
      if (t < sp.tLock - 0.10) continue;
      const a = M3.smooth(sp.tLock - 0.10, sp.tLock + 0.25, t);
      const pulse = 0.68 + 0.32 * Math.sin(t * 4.4 + i * 1.3);
      const boost = t >= 43.50 ? 1.48 : 1.0;
      const r = 1.18;
      const segs = 26;

      glowB.strokeStyle = `rgba(48, 224, 255, ${(0.52 * a * pulse * boost).toFixed(3)})`;
      glowB.lineWidth = 4.2 * boost;
      glowB.beginPath();
      let started = false;
      for (let s = 0; s <= segs; s++) {
        const ang = (s / segs) * Math.PI * 2 + t * 0.55;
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

      // Inner geometric diamond rune
      glowB.strokeStyle = `rgba(180, 248, 255, ${(0.38 * a * pulse * boost).toFixed(3)})`;
      glowB.lineWidth = 2.0;
      glowB.beginPath();
      started = false;
      for (let s = 0; s <= 4; s++) {
        const ang = (s / 4) * Math.PI * 2 - t * 0.85;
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
  // ACT IV RENDER DISPATCH
  // --------------------------------------------------------------------------
  function render(ctx) {
    const { t, at, C, craters, trauma, fx } = ctx;

    // Sky swiftly shifts into brooding midnight-indigo tactical night (35.00 -> 36.10s)
    const domainMix = M3.smooth(35.00, 36.10, t);
    const env = {
      domainMix,
      storm: 0.58 + 0.28 * domainMix,
      flashAmt: 0,
    };
    const cam = buildCamera(t, at, trauma);

    // 1. Sky, Mountains, Battle-Scarred Plateau & Persistent Craters
    ARENA3D.drawSkyAndMountains(C, cam, at, env);
    ARENA3D.drawPlateau(C, cam, at, env, craters);

    // 2. Crisp Cyan Anchor Rings under all 4 Diamond Slots during S10 Persistence Reveal
    drawAnchorRings(C, cam, t);

    // 3. Depth-Sorted Actors: Claude + Codex + ALL 4 Specialists + 2 Emergency Decoys!
    const actors = [
      { id: 'claude', fn: claudeFn },
      { id: 'codex',  fn: codexFn  },
    ];
    for (let i = 0; i < SPIRIT_ACTORS.length; i++) {
      actors.push({ id: SPIRIT_ACTORS[i].id, fn: SPIRIT_ACTORS[i].fn });
    }
    if (at >= 38.36 && at <= 39.28) {
      for (let i = 0; i < DECOY_ACTORS.length; i++) {
        actors.push({ id: DECOY_ACTORS[i].id, fn: DECOY_ACTORS[i].fn });
      }
    }
    POSES3D.renderSceneActors(C, cam, actors, at);

    // 4. Blazing Weapon Slash Ribbons during the 4-Role Squad Relay Blitz!
    if (t >= 36.60 && t <= 39.20) {
      VFX3D.slashRibbon(C, cam, claudeFn, at, {
        color: '#ff3b1f', coreColor: '#fff5e0', dur: 0.14, samples: 11, widthScale: 1.05, alpha: 0.85,
      });
      // #2 Twin-Blade & #3 Breaker slash ribbons
      VFX3D.slashRibbon(C, cam, SPIRIT_ACTORS[1].fn, at, {
        color: '#28e0ff', coreColor: '#e8ffff', dur: 0.15, samples: 11, widthScale: 1.15, alpha: 0.88, seed: 421,
      });
      VFX3D.slashRibbon(C, cam, SPIRIT_ACTORS[2].fn, at, {
        color: '#28e0ff', coreColor: '#ffffff', dur: 0.18, samples: 12, widthScale: 1.35, alpha: 0.92, seed: 422,
      });
    }

    let focusWorld = [4.8, 1.4, 0.0];

    // 5. Tactical Night Pulse (35.10) & COMMAND TETHER #1 (35.40s)!
    if (t >= 35.08 && t < 35.85) {
      VFX3D.shockRing(C, cam, [4.8, 0.08, 0.0], [0, 1, 0], t, 35.10, {
        color: '#38e8ff', r0: 0.4, r1: 12.5, dur: 0.72, width: 14,
      });
      VFX3D.burstSparks(C, cam, [4.8, 0.25, 0.0], t, 35.10, {
        color: '#38e8ff', coreColor: '#ffffff', count: 32, speed: 12.0, dur: 0.60, seed: 3510,
      });
    }

    if (t >= 35.38 && t <= 36.12) {
      const cJ = RIG3D && RIG3D.solve ? RIG3D.solve(codexFn(at)) : null;
      const handFrom = cJ && cJ.rHand ? cJ.rHand : [3.95, 1.65, -0.14];
      focusWorld = handFrom;
      for (let i = 0; i < SPIRIT_ACTORS.length; i++) {
        const spSt = SPIRIT_ACTORS[i].fn(at);
        const spJ = RIG3D && RIG3D.solve ? RIG3D.solve(spSt) : null;
        const chestTo = spJ && spJ.chest ? spJ.chest : [spSt.pos[0], spSt.pos[1] + 1.45, spSt.pos[2]];
        VFX3D.commandTether(C, cam, handFrom, chestTo, t, 35.40, 0.64, {
          color: '#28e0ff', coreColor: '#ffffff', width: 1.25, jitter: 0.34, seed: 3540 + i * 7,
        });
      }
      VFX3D.shockRing(C, cam, handFrom, [-1, 0, 0], t, 35.40, {
        color: '#38e8ff', r0: 0.15, r1: 2.8, dur: 0.40, width: 8,
      });
      fx.glowGain += 0.28 * M3.pulse(t, 35.40, 0.04, 0.50);
    }

    // 6. RELAY 1 (36.15s): #4 LANCER SUPERSONIC CYAN RAIL-BEAM PINNING CLAUDE!
    if (t >= 36.12 && t <= 36.85) {
      const lSt = SPIRIT_ACTORS[3].fn(at);
      const lJ = RIG3D && RIG3D.solve ? RIG3D.solve(lSt) : null;
      const from3 = lJ && lJ.wpnTip ? lJ.wpnTip : [4.2, 1.38, 1.28];
      const to3 = [-4.75, 1.26, 0.28];
      focusWorld = to3;
      if (VFX3D && VFX3D.railBeam) {
        VFX3D.railBeam(C, cam, from3, to3, t, 36.15, 0.52, { width: 1.05, seed: 3615 });
      } else if (VFX3D && VFX3D.commandTether) {
        VFX3D.commandTether(C, cam, from3, to3, t, 36.15, 0.45, {
          color: '#28e0ff', coreColor: '#ffffff', width: 2.2, jitter: 0.06, seed: 3615,
        });
      }
      VFX3D.burstSparks(C, cam, to3, t, 36.15, {
        color: '#28e0ff', coreColor: '#ffffff', count: 38, speed: 14.0, dur: 0.52, seed: 3616,
      });
      VFX3D.shockRing(C, cam, to3, [1, 0, 0], t, 36.15, {
        color: '#38e8ff', r0: 0.22, r1: 3.6, dur: 0.42, width: 10,
      });
    }

    // 7. RELAY 2 (37.00s): #2 TWIN-BLADE BLITZ UPPERCUT JUGGLE!
    if (t >= 36.98 && t < 37.65) {
      const hitPos = [-4.05, 1.18, 0.35];
      focusWorld = hitPos;
      VFX3D.burstSparks(C, cam, hitPos, t, 37.00, {
        color: '#28e0ff', coreColor: '#ffffff', count: 34, speed: 12.5, dur: 0.48, seed: 3700,
      });
      VFX3D.shockRing(C, cam, hitPos, [0.15, 0.92, 0.35], t, 37.00, {
        color: '#38e8ff', r0: 0.20, r1: 3.8, dur: 0.40, width: 9,
      });
    }

    // 8. RELAY 3 (37.85s): #1 SHIELD HEAVY HEXAGONAL BUCKLER BASH!
    if (t >= 37.82 && t < 38.55) {
      const bashPos = [-2.95, 1.15, 0.05];
      focusWorld = bashPos;
      VFX3D.shockRing(C, cam, bashPos, [-1, 0.08, 0.15], t, 37.85, {
        color: '#28e0ff', r0: 0.35, r1: 5.4, dur: 0.48, width: 14,
      });
      VFX3D.shockRing(C, cam, bashPos, [-1, 0.08, 0.15], t, 37.89, {
        color: '#ffffff', r0: 0.25, r1: 3.6, dur: 0.38, width: 8,
      });
      VFX3D.burstSparks(C, cam, bashPos, t, 37.85, {
        color: '#38e8ff', coreColor: '#ffffff', count: 44, speed: 14.5, dur: 0.52, seed: 3785,
      });
    }

    // 9. EMERGENCY 2-DECOY POP (38.40/38.52) -> RELAY 4 #3 BREAKER SLAM (38.80) -> DECOY POOF (38.98)!
    for (let i = 0; i < DECOY_SPECS.length; i++) {
      const d = DECOY_SPECS[i];
      if (t >= d.tPop && t < d.tPop + 0.38) {
        VFX3D.shockRing(C, cam, [d.spawnPos[0], 0.95, d.spawnPos[2]], [0, 0.2, 0.98], t, d.tPop, {
          color: '#ff421c', r0: 0.15, r1: 2.2, dur: 0.32, width: 7,
        });
      }
      if (t >= d.tPoof && t < d.tPoof + 0.72) {
        VFX3D.clonePoof(C, cam, [d.guardPos[0], 1.05, d.guardPos[2]], t, d.tPoof, {
          scale: 1.55, dur: 0.68, color: '#ff3e14', seed: d.seed + 55,
        });
      }
    }

    if (t >= 38.78 && t < 39.85) {
      const slamPos = [-3.2, 0.15, 0.20];
      focusWorld = [-3.2, 1.05, 0.20];
      VFX3D.shockRing(C, cam, slamPos, [0, 1, 0], t, 38.80, {
        color: '#28e0ff', r0: 0.45, r1: 11.2, dur: 0.85, width: 18,
      });
      VFX3D.shockRing(C, cam, [-3.2, 0.55, 0.20], [0, 1, 0], t, 38.84, {
        color: '#ffffff', r0: 0.35, r1: 7.8, dur: 0.65, width: 12,
      });
      VFX3D.burstSparks(C, cam, [-3.2, 0.50, 0.20], t, 38.80, {
        color: '#38e8ff', coreColor: '#ffffff', count: 68, speed: 17.5, dur: 0.85, seed: 3880,
      });
      fx.rblur = Math.max(fx.rblur, 0.10 * M3.pulse(t, 38.80, 0.03, 0.52));
    }

    // 10. CLAUDE'S ICONIC SPARKING KATANA BLADE-BRAKE (39.55 – 40.65s)!
    if (t >= 39.50 && t <= 40.68) {
      const cPos = claudeFn(at).pos;
      const sparkPos = [cPos[0] + 0.52, 0.08, cPos[2]];
      focusWorld = [cPos[0], 0.95, cPos[2]];
      const stepT = 39.55 + Math.floor((t - 39.55) / 0.14) * 0.14;
      if (t >= 39.55 && t < 40.55) {
        VFX3D.burstSparks(C, cam, sparkPos, t, stepT, {
          color: '#ff5c28', coreColor: '#fff6d8', count: 22, speed: 9.2, dur: 0.32,
          seed: 3955 + Math.floor(stepT * 10),
        });
      }
      if (t >= 39.88 && t < 40.42) {
        VFX3D.shockRing(C, cam, sparkPos, [0, 1, 0], t, 39.90, {
          color: '#ff4a24', r0: 0.25, r1: 3.4, dur: 0.45, width: 8,
        });
      }
    }

    // 11. S10 ARMOR-LOCK LANDINGS (41.90 & 42.15s) — ALL 4 SPECIALISTS RETURN SOLID!
    for (let i = 0; i < SPIRIT_ANCHORS.length; i++) {
      const sp = SPIRIT_ANCHORS[i];
      if (t >= sp.tLock && t < sp.tLock + 0.65) {
        VFX3D.shockRing(C, cam, [sp.anchor[0], 0.08, sp.anchor[2]], [0, 1, 0], t, sp.tLock, {
          color: '#28e0ff', r0: 0.30, r1: 3.4, dur: 0.52, width: 9,
        });
        VFX3D.burstSparks(C, cam, [sp.anchor[0], 0.15, sp.anchor[2]], t, sp.tLock, {
          color: '#38e8ff', coreColor: '#e8ffff', count: 16, speed: 7.2, dur: 0.40, seed: sp.seed + 50,
        });
      }
    }

    // 12. COMMAND TETHER #2 (43.50s) — ALL 4 PERSISTENT SPECIALISTS SNAP INTO UNISON!
    if (t >= 43.48 && t <= 45.45) {
      const cJ2 = RIG3D && RIG3D.solve ? RIG3D.solve(codexFn(at)) : null;
      const handFrom = cJ2 && cJ2.rHand ? cJ2.rHand : [4.15, 1.66, -0.14];
      focusWorld = [4.8, 1.55, 0.0];
      for (let i = 0; i < SPIRIT_ACTORS.length; i++) {
        const sp = SPIRIT_ANCHORS[i];
        const spSt = SPIRIT_ACTORS[i].fn(at);
        const spJ2 = RIG3D && RIG3D.solve ? RIG3D.solve(spSt) : null;
        const chestTo = spJ2 && spJ2.chest ? spJ2.chest : [sp.anchor[0], 1.45, sp.anchor[2]];
        if (t <= 44.35) {
          VFX3D.commandTether(C, cam, handFrom, chestTo, t, 43.50, 0.78, {
            color: '#28e0ff', coreColor: '#ffffff', width: 1.45, jitter: 0.38, seed: 4350 + i * 11,
          });
        }
        // Vertical war-hum aura shockwave rising around each specialist at 43.95!
        if (t >= 43.93 && t < 45.25) {
          VFX3D.shockRing(C, cam, [sp.anchor[0], 1.25, sp.anchor[2]], [0, 1, 0], t, 43.95, {
            color: '#38e8ff', r0: 0.35, r1: 3.1, dur: 0.75, width: 9,
          });
        }
      }
      VFX3D.shockRing(C, cam, handFrom, [-1, 0, 0], t, 43.50, {
        color: '#ffffff', r0: 0.15, r1: 3.0, dur: 0.45, width: 9,
      });
      fx.glowGain += 0.32 * M3.win(t, 43.50, 45.30, 0.08, 0.40);
    }

    const focusScreenPt = CAM3D.project(cam, focusWorld);
    return { cam, env, focusScreenPt };
  }

  root.CHOREO_ACT4 = {
    render,
    claudeFn,
    codexFn,
    SPIRIT_ACTORS,
    SPIRIT_ANCHORS,
    DECOY_ACTORS,
  };
})(typeof window !== 'undefined' ? window : globalThis);
