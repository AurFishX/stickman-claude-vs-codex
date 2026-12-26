// ============================================================================
//  stickman_v2/engine/choreo_act3.js — ACT III: Clone Waves × Full 4-Unit Squad & 3v4 Brawl
//  Shots: S07_clone_waves (23.00–29.00s), S08_lancer_brawl (29.00–35.00s)
//  SHOW-DON'T-TELL: Claude's 2->3->3 ephemeral clone waves shatter on contact while Codex
//  completes his 4-specialist squad (#3 Breaker 26.40s, #4 Lancer 29.25s) — ALL 4 SURVIVE!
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
  // REAL CLAUDE (Act III: 23.00 – 35.00s -> Exact Handoff [-5.2, 0, 0.35]!)
  // --------------------------------------------------------------------------
  const claudeFn = POSES3D.makeActor(POSES3D.claudeBase({
    cuts: [23.00, 29.00],
  }), [
    // S07 (23.00–29.00s): 23.15 Starburst seal -> launches Wave 1 (2) & Wave 2 (3) -> tests #3 Breaker!
    { t: 23.00, pos: [-6.80, 0.0,  0.40], pose: 'guard_claude', facing: 0.04, eyeFlare: 0.98 },
    { t: 23.15, pos: [-6.80, 0.0,  0.40], pose: 'seal_onehand', facing: 0.04, eyeFlare: 1.00, e: 'snap' },
    { t: 24.45, pos: [-6.55, 0.0,  0.35], pose: 'guard_claude', facing: 0.05, eyeFlare: 0.98, e: 'outQuad' },
    { t: 25.10, pos: [-5.60, 0.0, -0.30], pose: 'seal_onehand', facing: 0.06, eyeFlare: 1.00, e: 'outCubic' },
    { t: 26.85, pos: [-3.40, 0.0, -0.80], pose: 'dash_lean',    facing: 0.08, eyeFlare: 1.00, e: 'inQuad' },
    // 28.45 Charges in to clash sparks directly off #3 Breaker's colossal greatsword, then backflips away!
    { t: 28.15, pos: [-0.20, 0.0, -0.45], pose: 'windup_slash', facing: 0.04, eyeFlare: 1.00, e: 'inQuad' },
    { t: 28.45, pos: [ 0.72, 0.0, -0.42], pose: 'slash_horiz',  facing: 0.02, eyeFlare: 1.00, e: 'whip' },
    { t: 28.76, pos: [-2.10, 1.85, 0.05], pose: 'air_flip',     facing: 0.04, eyeFlare: 0.94, arcY: 0.95, e: 'outCubic' },
    { t: 29.00, pos: [-4.40, 0.0,  0.32], pose: 'skid_brake',   facing: 0.05, eyeFlare: 0.95, e: 'outQuart' },

    // S08 (29.00–35.00s): Evades #4 Lancer's 29.75 rail-lance -> leads 3v4 Team Brawl -> exact 35.00s handoff!
    { t: 29.00, pos: [-4.40, 0.0,  0.32], pose: 'skid_brake',   facing: 0.05, eyeFlare: 0.95 },
    { t: 29.52, pos: [-4.65, 0.0,  0.35], pose: 'guard_claude', facing: 0.06, eyeFlare: 1.00, e: 'outQuad' },
    // 29.75 Ducks/vaults cleanly over #4 Lancer's blinding supersonic rail-beam pinning his retreat!
    { t: 29.75, pos: [-4.85, 0.0,  0.35], pose: 'crouch_coil',  facing: 0.06, eyeFlare: 1.00, squash: 0.76, e: 'snap' },
    { t: 30.15, pos: [-4.40, 1.55, 0.45], pose: 'air_flip',     facing: 0.06, eyeFlare: 0.98, arcY: 0.75, e: 'outCubic' },
    // 30.55 Lands & pops 3 fast vanguard clones initiating all-out 3v4 team brawl!
    { t: 30.55, pos: [-4.15, 0.0,  0.35], pose: 'seal_onehand', facing: 0.06, eyeFlare: 1.00, e: 'snap' },
    { t: 31.70, pos: [-2.60, 0.0,  0.20], pose: 'dash_lean',    facing: 0.05, eyeFlare: 1.00, e: 'inQuad' },
    { t: 32.75, pos: [-1.55, 0.0,  0.12], pose: 'windup_slash', facing: 0.04, eyeFlare: 1.00, e: 'outQuad' },
    // 33.40 Heavy team clash against #3 Breaker & Codex!
    { t: 33.40, pos: [-0.85, 0.0,  0.08], pose: 'clash_lock',   facing: 0.04, eyeFlare: 1.00, e: 'whip',
      wpn: { hand: 'BOTH', pitch: 0.40, yaw: 0.16, roll: 0.10, len: 1.85 } },
    // 34.00–35.00 Rebound skid brake into EXACT Act IV handoff [-5.2, 0.0, 0.35]!
    { t: 33.95, pos: [-3.40, 0.95, 0.24], pose: 'air_flip',     facing: 0.06, eyeFlare: 0.92, arcY: 0.65, e: 'outCubic' },
    { t: 34.45, pos: [-4.95, 0.0,  0.34], pose: 'skid_brake',   facing: 0.06, eyeFlare: 0.94, e: 'outQuart' },
    { t: 35.00, pos: [-5.20, 0.0,  0.35], pose: 'guard_claude', facing: 0.06, eyeFlare: 0.96, e: 'outCubic' },
  ]);

  // --------------------------------------------------------------------------
  // CODEX (Act III: 23.00 – 35.00s -> Exact Handoff [4.8, 0, 0]!)
  // --------------------------------------------------------------------------
  const codexFn = POSES3D.makeActor(POSES3D.codexBase({
    cuts: [23.00, 29.00],
  }), [
    { t: 23.00, pos: [ 3.60, 0.0,  0.00], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.94 },
    { t: 25.35, pos: [ 3.65, 0.0,  0.00], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.96, e: 'inOutSine' },
    // 25.95 Parries Clone 3 pressing straight in!
    { t: 25.95, pos: [ 3.55, 0.0,  0.05], pose: 'halberd_parry_low', facing: Math.PI + 0.08, eyeFlare: 1.00, e: 'whip' },
    // 26.40 Backhand codex_quick_flick -> tears Spatial Slit #3 deploying #3 Breaker!
    { t: 26.40, pos: [ 3.72, 0.0,  0.12], pose: 'codex_quick_flick', facing: Math.PI - 0.14, eyeFlare: 1.00, e: 'snap' },
    { t: 26.82, pos: [ 3.78, 0.0,  0.12], pose: 'codex_quick_flick', facing: Math.PI - 0.12, eyeFlare: 1.00, e: 'linear' },
    { t: 28.45, pos: [ 4.10, 0.0,  0.08], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.96, e: 'outCubic' },

    // S08 (29.00–35.00s): 29.25 Sideways finger-flick -> Spatial Slit #4 deploying #4 Lancer!
    { t: 29.00, pos: [ 4.20, 0.0,  0.04], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.98 },
    { t: 29.25, pos: [ 4.30, 0.0,  0.00], pose: 'codex_quick_flick', facing: Math.PI + 0.22, eyeFlare: 1.00, e: 'snap' },
    { t: 29.75, pos: [ 4.35, 0.0,  0.00], pose: 'command_point',     facing: Math.PI, eyeFlare: 1.00, e: 'outQuad' },
    // 31.80–33.40 Advances in 3v4 brawl, sweeping halberd alongside #3 Breaker!
    { t: 32.35, pos: [ 2.65, 0.0,  0.22], pose: 'dash_lean',         facing: Math.PI + 0.06, eyeFlare: 1.00,
      wpn: { hand: 'BOTH', pitch: 0.12, yaw: 0.06, roll: 0.0, len: 2.62 }, e: 'inQuad' },
    { t: 33.40, pos: [ 1.15, 0.0,  0.22], pose: 'halberd_sweep',     facing: Math.PI + 0.04, eyeFlare: 1.00, e: 'whip' },
    // 34.45–35.00 Smooth regal glide into EXACT Act IV handoff [4.8, 0.0, 0.0]!
    { t: 34.45, pos: [ 4.55, 0.0,  0.02], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.96, e: 'outCubic' },
    { t: 35.00, pos: [ 4.80, 0.0,  0.00], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.98, e: 'outQuad' },
  ]);

  // --------------------------------------------------------------------------
  // CODEX 4 PERSISTENT SPECIALISTS (ALL Grounded/Athletic — ZERO inverted legs!)
  // Exact 35.00s handoff positions verified against Act IV spec!
  // --------------------------------------------------------------------------

  // #1 Shield Vanguard (sp1): continuous from Act II [1.8, 0, -1.6] -> Act IV [2.4, 0, -1.8]!
  const sp1Fn = POSES3D.makeActor(POSES3D.spiritBase(0, 'shield', { cuts: [23.00, 29.00] }), [
    { t: 23.00, pos: [ 1.80, 0.0, -1.60], pose: 'shield_block', facing: Math.PI, alpha: 1.0 },
    // 24.30 Hard-blocks Wave 1 Clone 1!
    { t: 24.30, pos: [ 1.65, 0.0, -1.35], pose: 'shield_block', facing: Math.PI - 0.14, alpha: 1.0, squash: 0.88, e: 'snap' },
    { t: 24.65, pos: [ 1.72, 0.0, -1.45], pose: 'shield_bash',  facing: Math.PI - 0.10, alpha: 1.0, squash: 1.04, e: 'whip' },
    { t: 27.60, pos: [ 2.15, 0.0, -1.75], pose: 'shield_block', facing: Math.PI, alpha: 1.0, e: 'outCubic' },
    { t: 29.00, pos: [ 2.15, 0.0, -1.75], pose: 'shield_block', facing: Math.PI, alpha: 1.0 },
    // S08 3v4 Brawl: 32.35 CLANGS Vanguard Clone 7!
    { t: 31.40, pos: [ 0.75, 0.0, -1.45], pose: 'spirit_charge', facing: Math.PI - 0.10, alpha: 1.0, e: 'inQuad' },
    { t: 32.35, pos: [-0.25, 0.0, -1.20], pose: 'shield_block',  facing: Math.PI - 0.12, alpha: 1.0, squash: 0.86, e: 'snap' },
    { t: 32.68, pos: [-0.38, 0.0, -1.25], pose: 'shield_bash',   facing: Math.PI - 0.12, alpha: 1.0, squash: 1.06, e: 'whip' },
    // Exact 35.00s handoff [2.4, 0.0, -1.8]!
    { t: 34.45, pos: [ 2.25, 0.0, -1.78], pose: 'shield_block',  facing: Math.PI, alpha: 1.0, e: 'outCubic' },
    { t: 35.00, pos: [ 2.40, 0.0, -1.80], pose: 'shield_block',  facing: Math.PI, alpha: 1.0, e: 'outQuad' },
  ]);

  // #2 Twin-Blade Striker (sp2): continuous from Act II [2.2, 0, 1.8] -> Act IV [2.9, 0, 2.2]!
  const sp2Fn = POSES3D.makeActor(POSES3D.spiritBase(1, 'twinblade', { cuts: [23.00, 29.00] }), [
    { t: 23.00, pos: [ 2.20, 0.0,  1.80], pose: 'twin_flurry', facing: Math.PI, alpha: 1.0 },
    // 24.78 Clipped by Clone 2 aerial kick -> spins cleanly into twin_launch counter!
    { t: 24.78, pos: [ 2.10, 0.0,  1.52], pose: 'guard_block', facing: Math.PI + 0.16, alpha: 1.0, squash: 0.88, e: 'snap' },
    { t: 25.10, pos: [ 2.35, 0.0,  1.78], pose: 'twin_launch', facing: Math.PI + 0.10, alpha: 1.0, e: 'whip' },
    { t: 27.60, pos: [ 2.65, 0.0,  2.05], pose: 'twin_flurry', facing: Math.PI, alpha: 1.0, e: 'outCubic' },
    { t: 29.00, pos: [ 2.65, 0.0,  2.05], pose: 'twin_flurry', facing: Math.PI, alpha: 1.0 },
    // S08 3v4 Brawl: 31.35 Blazing dual-dagger clash shredding Vanguard Clone 6!
    { t: 30.85, pos: [ 1.45, 0.0,  1.85], pose: 'dash_lean',   facing: Math.PI + 0.12, alpha: 1.0, e: 'inQuad' },
    { t: 31.35, pos: [ 0.45, 0.0,  1.58], pose: 'twin_flurry', facing: Math.PI + 0.18, alpha: 1.0, e: 'whip' },
    { t: 31.82, pos: [ 0.35, 0.15, 1.62], pose: 'twin_launch', facing: Math.PI + 0.15, alpha: 1.0, e: 'whip' },
    { t: 33.20, pos: [ 1.65, 0.0,  2.05], pose: 'twin_flurry', facing: Math.PI + 0.08, alpha: 1.0, e: 'outCubic' },
    // Exact 35.00s handoff [2.9, 0.0, 2.2]!
    { t: 34.45, pos: [ 2.80, 0.0,  2.18], pose: 'twin_flurry', facing: Math.PI, alpha: 1.0, e: 'outCubic' },
    { t: 35.00, pos: [ 2.90, 0.0,  2.20], pose: 'twin_flurry', facing: Math.PI, alpha: 1.0, e: 'outQuad' },
  ]);

  // #3 Heavy Breaker (sp3): Bursts out of 26.40 Slit #3 -> ONE-SWING DUAL CLEAVE (26.85s bw_cyan) -> Act IV [5.8, 0, -2.5]!
  const sp3Fn = POSES3D.makeActor(POSES3D.spiritBase(2, 'breaker', { cuts: [26.42, 29.00] }), [
    { t: 26.40, pos: [ 3.05, 0.0, -0.88], pose: 'spirit_guard',   facing: Math.PI - 0.12, alpha: 0.0,  portalEmergence: 0.0 },
    { t: 26.48, pos: [ 2.95, 0.0, -0.82], pose: 'spirit_charge',  facing: Math.PI - 0.10, alpha: 0.96, portalEmergence: 0.60, cut: true },
    // 26.85 MONSTROUS HORIZONTAL GREATSWORD CLEAVE slicing Clones 4 & 5 in ONE swing (bw_cyan hitstop)!
    { t: 26.85, pos: [ 2.48, 0.0, -0.32], pose: 'breaker_cleave', facing: Math.PI + 0.10, alpha: 1.0,  portalEmergence: 1.0, squash: 1.10, e: 'whip' },
    { t: 27.60, pos: [ 2.45, 0.0, -0.35], pose: 'breaker_cleave', facing: Math.PI + 0.12, alpha: 1.0,  portalEmergence: 1.0, e: 'outQuad' },
    // 28.45 Heavy blade clash testing Real Claude's katana!
    { t: 28.45, pos: [ 2.08, 0.0, -0.45], pose: 'breaker_cleave', facing: Math.PI + 0.04, alpha: 1.0,  portalEmergence: 1.0, e: 'snap' },
    { t: 29.00, pos: [ 3.40, 0.0, -1.20], pose: 'spirit_guard',   facing: Math.PI, alpha: 1.0, portalEmergence: 1.0, e: 'outCubic' },
    // S08 3v4 Brawl: 33.40 Crushing team clash with Clone 8 + Real Claude!
    { t: 32.10, pos: [ 2.40, 0.0, -1.05], pose: 'spirit_charge',  facing: Math.PI - 0.08, alpha: 1.0, portalEmergence: 1.0, e: 'inQuad' },
    { t: 33.40, pos: [ 0.72, 0.0, -0.58], pose: 'breaker_cleave', facing: Math.PI - 0.08, alpha: 1.0, portalEmergence: 1.0, e: 'whip' },
    // Exact 35.00s handoff [5.8, 0.0, -2.5]!
    { t: 34.45, pos: [ 5.45, 0.0, -2.35], pose: 'spirit_guard',   facing: Math.PI, alpha: 1.0, portalEmergence: 1.0, e: 'outCubic' },
    { t: 35.00, pos: [ 5.80, 0.0, -2.50], pose: 'spirit_guard',   facing: Math.PI, alpha: 1.0, portalEmergence: 1.0, e: 'outQuad' },
  ]);

  // #4 Rail Lancer (sp4): Steps out of 29.25 Slit #4 on right flank -> 29.75 RAIL BEAM -> Act IV [6.5, 0, 1.8]!
  const sp4Fn = POSES3D.makeActor(POSES3D.spiritBase(3, 'lancer', { cuts: [29.26] }), [
    { t: 29.25, pos: [ 6.25, 0.0, 1.65], pose: 'lancer_snipe', facing: Math.PI + 0.12, alpha: 0.0,  portalEmergence: 0.0 },
    { t: 29.34, pos: [ 6.22, 0.0, 1.65], pose: 'lancer_snipe', facing: Math.PI + 0.12, alpha: 0.96, portalEmergence: 0.62, cut: true },
    // 29.75 Locks piercing rail-lance & fires blinding supersonic cyan beam across entire plateau!
    { t: 29.65, pos: [ 6.18, 0.0, 1.62], pose: 'lancer_snipe', facing: Math.PI + 0.12, alpha: 1.0,  portalEmergence: 1.0, e: 'outCubic' },
    { t: 29.75, pos: [ 6.24, 0.0, 1.64], pose: 'lancer_snipe', facing: Math.PI + 0.12, alpha: 1.0,  portalEmergence: 1.0, squash: 0.92, e: 'snap' },
    { t: 30.50, pos: [ 6.15, 0.0, 1.62], pose: 'lancer_snipe', facing: Math.PI + 0.10, alpha: 1.0,  portalEmergence: 1.0, e: 'outQuad' },
    // 32.42 Covering rail-shot supporting #1 Shield against Clone 7 during 3v4 brawl!
    { t: 32.35, pos: [ 5.85, 0.0, 1.48], pose: 'lancer_snipe', facing: Math.PI + 0.24, alpha: 1.0,  portalEmergence: 1.0, e: 'inOutCubic' },
    { t: 32.44, pos: [ 5.95, 0.0, 1.50], pose: 'lancer_snipe', facing: Math.PI + 0.24, alpha: 1.0,  portalEmergence: 1.0, squash: 0.92, e: 'snap' },
    // Exact 35.00s handoff [6.5, 0.0, 1.8]!
    { t: 34.45, pos: [ 6.42, 0.0, 1.76], pose: 'lancer_snipe', facing: Math.PI, alpha: 1.0, portalEmergence: 1.0, e: 'outCubic' },
    { t: 35.00, pos: [ 6.50, 0.0, 1.80], pose: 'lancer_snipe', facing: Math.PI, alpha: 1.0, portalEmergence: 1.0, e: 'outQuad' },
  ]);

  // --------------------------------------------------------------------------
  // 8 EPHEMERAL CLONES ACROSS ACT III (Wave 1: 2 -> Wave 2: 3 -> Brawl Wave 3: 3!)
  // Every single clone strikes fast & SHATTERS IMMEDIATELY in vermilion embers!
  // --------------------------------------------------------------------------
  const CLONE_SPECS = [
    // Wave 1 (2 clones: 23.60, 23.80)
    {
      id: 'c1', seed: 3101,
      tSpawn: 23.60, tStrike: 24.30, tPoof: 24.45, poofScale: 1.25,
      spawnPos: [-5.8, 0.0, -0.8], strikePos: [0.85, 0.0, -1.32],
      poseStart: 'dash_lean', poseHit: 'clone_lunge_low', arcY: 0.15,
    },
    {
      id: 'c2', seed: 3102,
      tSpawn: 23.80, tStrike: 24.78, tPoof: 24.92, poofScale: 1.25,
      spawnPos: [-4.8, 0.6,  2.8], strikePos: [1.30, 0.35, 1.55],
      poseStart: 'air_leap', poseHit: 'spin_heel_kick', arcY: 1.10,
    },
    // Wave 2 (3 clones: 25.10, 25.25, 25.40 — Clones 4 & 5 cleaved in half by #3 Breaker at 26.85!)
    {
      id: 'c3', seed: 3103,
      tSpawn: 25.10, tStrike: 25.95, tPoof: 26.10, poofScale: 1.28,
      spawnPos: [-4.6, 0.0,  0.2], strikePos: [2.62, 0.0,  0.08],
      poseStart: 'dash_lean', poseHit: 'slash_horiz', arcY: 0.20,
    },
    {
      id: 'c4', seed: 3104,
      tSpawn: 25.25, tStrike: 26.85, tPoof: 27.02, poofScale: 1.65, bigHit: true,
      spawnPos: [-3.4, 0.4, -3.2], strikePos: [1.55, 0.10, -0.68],
      poseStart: 'dash_lean', poseHit: 'slash_down', arcY: 0.45,
    },
    {
      id: 'c5', seed: 3105,
      tSpawn: 25.40, tStrike: 26.85, tPoof: 27.02, poofScale: 1.65, bigHit: true,
      spawnPos: [-2.8, 1.2,  3.2], strikePos: [1.72, 0.15,  0.58],
      poseStart: 'air_leap', poseHit: 'clone_drop_slash', arcY: 0.90,
    },
    // S08 3v4 Team Brawl Vanguard (3 clones: 30.55, 30.70, 30.85)
    {
      id: 'c6', seed: 3106,
      tSpawn: 30.55, tStrike: 31.35, tPoof: 31.85, poofScale: 1.35,
      spawnPos: [-3.6, 0.0,  1.8], strikePos: [-0.35, 0.0,  1.52],
      poseStart: 'dash_lean', poseHit: 'slash_horiz', arcY: 0.25,
    },
    {
      id: 'c7', seed: 3107,
      tSpawn: 30.70, tStrike: 32.35, tPoof: 32.75, poofScale: 1.40,
      spawnPos: [-3.4, 0.2, -1.8], strikePos: [-1.05, 0.0, -1.18],
      poseStart: 'dash_lean', poseHit: 'flying_punch', arcY: 0.45,
    },
    {
      id: 'c8', seed: 3108,
      tSpawn: 30.85, tStrike: 33.40, tPoof: 33.80, poofScale: 1.50, bigHit: true,
      spawnPos: [-3.2, 0.5,  0.2], strikePos: [ 0.05, 0.0, -0.45],
      poseStart: 'air_leap', poseHit: 'slash_down', arcY: 0.70,
    },
  ];

  const CLONE_ACTORS = CLONE_SPECS.map((sp) => {
    const face = POSES3D.facingBetween(sp.spawnPos, sp.strikePos);
    const midPos = [
      M3.lerp(sp.spawnPos[0], sp.strikePos[0], 0.52),
      M3.lerp(sp.spawnPos[1], sp.strikePos[1], 0.52) + sp.arcY * 0.55,
      M3.lerp(sp.spawnPos[2], sp.strikePos[2], 0.52),
    ];
    const dirX = sp.strikePos[0] - sp.spawnPos[0];
    const dirZ = sp.strikePos[2] - sp.spawnPos[2];
    const dLen = Math.hypot(dirX, dirZ) || 1;
    const endPos = [
      sp.strikePos[0] + (dirX / dLen) * 0.55,
      sp.strikePos[1] + 0.30,
      sp.strikePos[2] + (dirZ / dLen) * 0.55,
    ];
    const fn = POSES3D.makeActor(POSES3D.cloneBase(sp.id, { cuts: [sp.tSpawn] }), [
      { t: sp.tSpawn - 0.02, pos: sp.spawnPos, pose: sp.poseStart, facing: face, alpha: 0.0,  dissolve: 0.0 },
      { t: sp.tSpawn,        pos: sp.spawnPos, pose: sp.poseStart, facing: face, alpha: 0.94, dissolve: 0.0, cut: true },
      { t: M3.lerp(sp.tSpawn, sp.tStrike, 0.55), pos: midPos, pose: sp.poseStart, facing: face, alpha: 0.95, dissolve: 0.0, e: 'inQuad' },
      { t: sp.tStrike,       pos: sp.strikePos, pose: sp.poseHit, facing: face, alpha: 0.98, dissolve: 0.0, e: 'whip' },
      { t: sp.tPoof,         pos: endPos, pose: sp.poseHit, facing: face, alpha: 0.85, dissolve: 0.48, e: 'outQuad' },
      { t: sp.tPoof + 0.16,  pos: endPos, pose: sp.poseHit, facing: face, alpha: 0.0,  dissolve: 1.00, e: 'outExpo' },
    ]);
    return { id: sp.id, fn, spec: sp };
  });

  // --------------------------------------------------------------------------
  // CAMERA CHOREOGRAPHY (Tight Heroic Low Angles -> Breaker Cleave -> Lancer Shot -> 3v4 Brawl!)
  // --------------------------------------------------------------------------
  function buildCamera(t, at, trauma) {
    let cam;
    if (t < 24.05) {
      // S07A Starburst flash & Wave 1 clone launch!
      const u = M3.E.inOutCubic(M3.inv(23.00, 24.05, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-3.2, 1.15, 5.4], [-3.8, 1.32, 4.4], u),
        target: M3.lerp3([-6.5, 1.35, 0.35], [-5.2, 1.32, 0.25], u),
        fov: M3.lerp(44, 39, u),
        roll: M3.lerp(-0.07, 0.05, u),
      });
    } else if (t < 26.25) {
      // S07B Tight dynamic low chase tracking Clones 1–3 hitting #1 Shield, #2 Twin-Blade & Codex!
      const u = M3.inv(24.05, 26.25, t);
      const ang = -0.45 + u * 1.25;
      const rad = M3.lerp(6.4, 5.6, u);
      cam = CAM3D.make({
        pos: [2.4 + Math.sin(ang) * rad, 1.22 + Math.sin(u * Math.PI * 2.0) * 0.32, Math.cos(ang) * rad],
        target: [2.2, 1.22, 0.10],
        fov: M3.lerp(43, 40, u),
        roll: Math.sin(u * Math.PI * 2.0) * 0.11,
      });
    } else if (t < 27.85) {
      // S07C #3 Breaker Emergence (26.40) -> ONE-SWING DUAL CLEAVE (26.85s bw_cyan + slow-mo)!
      const u = M3.E.outCubic(M3.inv(26.25, 27.85, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-1.2, 1.05, 5.2], [-1.8, 1.28, 6.2], u),
        target: M3.lerp3([2.4, 1.22, -0.25], [2.2, 1.20, -0.15], u),
        fov: M3.lerp(42, 38, u),
        roll: M3.lerp(-0.12, 0.08, u),
      });
    } else if (t < 29.00) {
      // S07D Real Claude clashes off #3 Breaker's greatsword & flips back!
      const u = M3.E.inOutCubic(M3.inv(27.85, 29.00, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-1.5, 1.20, 6.4], [-1.8, 1.45, 8.8], u),
        target: M3.lerp3([1.4, 1.20, -0.35], [-0.4, 1.20, 0.10], u),
        fov: M3.lerp(42, 44, u),
        roll: M3.lerp(0.08, -0.04, u),
      });
    } else if (t < 30.45) {
      // S08A #4 Lancer Spatial Slit (29.25) -> 29.75 SUPERSONIC RAIL-LANCE SHOT framing BOTH Lancer right & Claude left!
      if (t < 29.68) {
        const uA = M3.E.outCubic(M3.inv(29.00, 29.68, t));
        cam = CAM3D.make({
          pos: M3.lerp3([1.8, 1.45, 7.8], [2.4, 1.42, 7.2], uA),
          target: M3.lerp3([4.6, 1.28, 0.85], [5.1, 1.28, 1.15], uA),
          fov: M3.lerp(44, 41, uA),
          roll: 0.05,
        });
      } else {
        const uB = M3.E.outCubic(M3.inv(29.68, 30.45, t));
        cam = CAM3D.make({
          pos: M3.lerp3([0.8, 1.85, 16.2], [-0.4, 1.55, 13.6], uB),
          target: M3.lerp3([0.9, 1.28, 0.65], [-0.6, 1.22, 0.50], uB),
          fov: M3.lerp(48, 45, uB),
          roll: M3.lerp(0.05, -0.05, uB),
        });
      }
    } else if (t < 33.95) {
      // S08B ALL-OUT 3v4 SUB-AGENT TEAM BRAWL! Sweeping tight low-angle 3D battle orbit!
      const u = M3.inv(30.45, 33.95, t);
      const ang = -0.42 + u * 1.48;
      const rad = 6.9 - Math.sin(u * Math.PI) * 0.9;
      cam = CAM3D.make({
        pos: [0.6 + Math.sin(ang) * rad, 1.30 + Math.sin(u * Math.PI * 2.0) * 0.42, Math.cos(ang) * rad],
        target: [0.4, 1.20, 0.15],
        fov: 44 + Math.sin(u * Math.PI * 2.0) * 2.5,
        roll: Math.sin(u * Math.PI * 3.0) * 0.11,
      });
    } else {
      // S08C Clean 4-Unit Squad Survival Showcase leading into Act IV (33.95–35.00s)!
      const u = M3.E.outCubic(M3.inv(33.95, 35.00, t));
      cam = CAM3D.make({
        pos: M3.lerp3([2.4, 1.55, 8.2], [-0.8, 1.82, 12.8], u),
        target: M3.lerp3([0.8, 1.20, 0.10], [0.8, 1.28, 0.0], u),
        fov: M3.lerp(45, 43, u),
        roll: M3.lerp(0.05, 0.0, u),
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
      domainMix: M3.smooth(34.20, 35.00, t) * 0.22, // Subtle hint of approaching Act IV night domain!
      storm: 0.56 + 0.16 * M3.smooth(23.0, 34.5, t),
      flashAmt: 0,
    };
    const cam = buildCamera(t, at, trauma);

    // 1. World Sky, Mountains & Plateau
    ARENA3D.drawSkyAndMountains(C, cam, at, env);
    ARENA3D.drawPlateau(C, cam, at, env, craters);

    // 2. Claude's 8-Point Vermilion Starburst Sigil (23.15 – 24.65s)
    if (t >= 23.12 && t <= 24.75) {
      VFX3D.starburstSigil(C, cam, [-7.05, 1.80, 0.25], [1, 0, 0.18], t, 23.15, {
        radius: 4.15, spin: 1.35, dur: 1.55, fadeIn: 0.18, fadeOut: 0.35,
        color: '#ff3814', coreColor: '#fff2d8', alpha: 0.98, layer: 'glowB',
      });
      fx.glowGain += 0.22 * M3.win(t, 23.15, 24.55, 0.16, 0.30);
    }

    // 3. Snappy 0.3s Spatial Slits #3 (#3 Breaker at 26.40s) & #4 (#4 Lancer at 29.25s)!
    if (t >= 26.38 && t <= 26.90 && VFX3D.spatialSlit) {
      VFX3D.spatialSlit(C, cam, [3.05, 1.35, -0.88], [-0.95, 0, 0.32], t, 26.40, {
        dur: 0.42, height: 2.8, width: 0.78, tilt: 0.18, seed: 2640,
      });
    }
    if (t >= 29.23 && t <= 29.75 && VFX3D.spatialSlit) {
      VFX3D.spatialSlit(C, cam, [6.25, 1.35, 1.65], [-0.96, 0, -0.28], t, 29.25, {
        dur: 0.42, height: 2.7, width: 0.72, tilt: -0.15, seed: 2925,
      });
    }

    // 4. Depth-Sorted Actors: Claude + Codex + ALL Active Specialists (#1–#4) + Ephemeral Clones!
    const allActors = [
      { id: 'claude', fn: claudeFn },
      { id: 'codex',  fn: codexFn  },
      { id: 'sp1',    fn: sp1Fn    },
      { id: 'sp2',    fn: sp2Fn    },
    ];
    if (at >= 26.40) allActors.push({ id: 'sp3', fn: sp3Fn });
    if (at >= 29.25) allActors.push({ id: 'sp4', fn: sp4Fn });
    for (let i = 0; i < CLONE_ACTORS.length; i++) {
      const ca = CLONE_ACTORS[i];
      if (at >= ca.spec.tSpawn - 0.04 && at <= ca.spec.tPoof + 0.20) {
        allActors.push({ id: ca.id, fn: ca.fn });
      }
    }
    POSES3D.renderSceneActors(C, cam, allActors, at);

    // 5. Blazing Weapon Slash Ribbons (Codex, Specialists, Claude!)
    if (t >= 24.10 && t <= 33.90) {
      VFX3D.slashRibbon(C, cam, codexFn, at, {
        color: '#38e8ff', coreColor: '#e8ffff', dur: 0.14, samples: 12, widthScale: 1.12, alpha: 0.88,
      });
      VFX3D.slashRibbon(C, cam, sp2Fn, at, {
        color: '#28e0ff', coreColor: '#ffffff', dur: 0.13, samples: 10, widthScale: 1.05, alpha: 0.86, seed: 302,
      });
      if (t >= 26.55) {
        VFX3D.slashRibbon(C, cam, sp3Fn, at, {
          color: '#20dcff', coreColor: '#ffffff', dur: 0.18, samples: 14, widthScale: 1.32, alpha: 0.96, seed: 303,
        });
      }
      if (t >= 28.05) {
        VFX3D.slashRibbon(C, cam, claudeFn, at, {
          color: '#ff3814', coreColor: '#fff5e0', dur: 0.14, samples: 12, widthScale: 1.12, alpha: 0.90,
        });
      }
    }

    let focusWorld = [2.2, 1.25, 0.0];

    // 6. Ephemeral Clones Lifecycle VFX (Spawn Pop -> Smear -> Strike Clash -> INSTANT POOF!)
    for (let i = 0; i < CLONE_ACTORS.length; i++) {
      const ca = CLONE_ACTORS[i];
      const sp = ca.spec;

      if (t >= sp.tSpawn && t < sp.tSpawn + 0.38) {
        VFX3D.shockRing(C, cam, sp.spawnPos, [0, 0.3, 0.95], t, sp.tSpawn, {
          color: '#ff421c', r0: 0.18, r1: 2.3, dur: 0.32, width: 7,
        });
        VFX3D.burstSparks(C, cam, sp.spawnPos, t, sp.tSpawn, {
          color: '#ff421c', coreColor: '#fff4d8', count: 16, speed: 7.5, dur: 0.32, seed: sp.seed,
        });
      }

      if (at >= sp.tSpawn + 0.06 && at <= sp.tPoof + 0.02) {
        VFX3D.slashRibbon(C, cam, ca.fn, at, {
          color: '#ff421c', coreColor: '#fff4d8', dur: 0.14, samples: 10, widthScale: 1.10, alpha: 0.88, seed: sp.seed,
        });
      }

      if (t >= sp.tStrike && t < sp.tStrike + 0.56) {
        focusWorld = sp.strikePos;
        VFX3D.burstSparks(C, cam, sp.strikePos, t, sp.tStrike, {
          color: sp.bigHit ? '#28e0ff' : '#ff5a24', coreColor: '#ffffff',
          count: sp.bigHit ? 52 : 28, speed: sp.bigHit ? 15.0 : 10.5, dur: sp.bigHit ? 0.56 : 0.44, seed: sp.seed + 30,
        });
        VFX3D.shockRing(C, cam, sp.strikePos, [0.2, 0.5, 0.84], t, sp.tStrike, {
          color: sp.bigHit ? '#28e0ff' : '#38e8ff',
          r0: 0.25, r1: sp.bigHit ? 6.4 : 3.2, dur: sp.bigHit ? 0.50 : 0.36, width: sp.bigHit ? 15 : 8,
        });
      }

      if (t >= sp.tPoof && t < sp.tPoof + 0.72) {
        VFX3D.clonePoof(C, cam, [sp.strikePos[0], sp.strikePos[1] + 0.90, sp.strikePos[2]], t, sp.tPoof, {
          scale: sp.poofScale, dur: 0.66, color: '#ff3e14', seed: sp.seed + 77,
        });
      }
    }

    // 7. #3 Breaker 26.85s MONSTROUS HORIZONTAL CLEAVE SHOCKWAVE (Dual-Clone Shatter!)
    if (t >= 26.84 && t < 27.75) {
      focusWorld = [2.10, 1.20, -0.10];
      VFX3D.shockRing(C, cam, [2.10, 1.15, -0.10], [0, 1, 0], t, 26.85, {
        color: '#28e0ff', r0: 0.45, r1: 9.4, dur: 0.76, width: 17,
      });
      VFX3D.shockRing(C, cam, [2.10, 1.25, -0.10], [0, 0.35, 0.94], t, 26.88, {
        color: '#ffffff', r0: 0.35, r1: 6.8, dur: 0.58, width: 11,
      });
      fx.rblur = Math.min(Math.max(fx.rblur, 0.065 * M3.pulse(t, 26.85, 0.02, 0.42)), 0.085);
    }

    // 8. 28.45s Real Claude vs #3 Breaker Greatsword Clash!
    if (t >= 28.44 && t < 29.00) {
      focusWorld = [1.40, 1.28, -0.44];
      VFX3D.burstSparks(C, cam, [1.40, 1.28, -0.44], t, 28.45, {
        color: '#ff4a20', coreColor: '#ffffff', count: 38, speed: 13.0, dur: 0.48, seed: 2845,
      });
      VFX3D.shockRing(C, cam, [1.40, 1.28, -0.44], [0.1, 0.3, 0.95], t, 28.45, {
        color: '#38e8ff', r0: 0.25, r1: 4.4, dur: 0.40, width: 10,
      });
    }

    // 9. #4 LANCER SUPERSONIC RAIL-LANCE BEAMS (29.75s pinning Claude + 32.42s covering fire!)
    if (t >= 29.73 && t <= 30.22) {
      const sp4J = RIG3D && RIG3D.solve ? RIG3D.solve(sp4Fn(at)) : null;
      const beamFrom = sp4J && sp4J.wpnTip ? sp4J.wpnTip : [4.65, 1.32, 1.48];
      const beamTo = [-9.6, 1.12, -0.12];
      focusWorld = [-2.2, 1.22, 0.55];
      if (VFX3D.railBeam) {
        VFX3D.railBeam(C, cam, beamFrom, beamTo, t, 29.75, 0.42, { width: 1.05, seed: 2975 });
      }
      VFX3D.shockRing(C, cam, beamFrom, [-1, 0, -0.14], t, 29.75, {
        color: '#38e8ff', r0: 0.20, r1: 3.8, dur: 0.38, width: 10,
      });
      VFX3D.burstSparks(C, cam, [-4.85, 1.15, 0.35], t, 29.77, {
        color: '#28e0ff', coreColor: '#ffffff', count: 36, speed: 14.0, dur: 0.44, seed: 2977,
      });
      fx.rblur = Math.min(Math.max(fx.rblur, 0.055 * M3.pulse(t, 29.75, 0.01, 0.26)), 0.080);
    }

    if (t >= 32.40 && t <= 32.86) {
      const sp4J2 = RIG3D && RIG3D.solve ? RIG3D.solve(sp4Fn(at)) : null;
      const beamFrom2 = sp4J2 && sp4J2.wpnTip ? sp4J2.wpnTip : [4.45, 1.32, 1.15];
      const beamTo2 = [-5.8, 1.05, -2.25];
      if (VFX3D.railBeam) {
        VFX3D.railBeam(C, cam, beamFrom2, beamTo2, t, 32.42, 0.38, { width: 0.88, seed: 3242 });
      }
    }

    // 10. 33.40s 3v4 Brawl Peak Clash Big!
    if (t >= 33.39 && t < 34.15) {
      focusWorld = [0.15, 1.22, -0.10];
      VFX3D.shockRing(C, cam, [0.15, 0.12, -0.10], [0, 1, 0], t, 33.40, {
        color: '#38e8ff', r0: 0.4, r1: 8.6, dur: 0.68, width: 15,
      });
      VFX3D.burstSparks(C, cam, [0.15, 1.25, -0.10], t, 33.40, {
        color: '#ff421c', coreColor: '#ffffff', count: 48, speed: 15.0, dur: 0.60, seed: 3340,
      });
      fx.rblur = Math.min(Math.max(fx.rblur, 0.055 * M3.pulse(t, 33.40, 0.02, 0.34)), 0.080);
    }

    // Clamp Act III rblur strictly <= 0.095 for crisp tactical squad readability
    fx.rblur = Math.min(fx.rblur, 0.095);

    const focusScreenPt = CAM3D.project(cam, focusWorld);
    return { cam, env, focusScreenPt };
  }

  root.CHOREO_ACT3 = {
    render,
    claudeFn,
    codexFn,
    sp1Fn,
    sp2Fn,
    sp3Fn,
    sp4Fn,
    CLONE_ACTORS,
  };
})(typeof window !== 'undefined' ? window : globalThis);
