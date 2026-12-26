// ============================================================================
//  stickman_v2/engine/choreo_act1.js — ACT I: Fast Opener & First Sub-Agent Exchange
//  Shots: S01_establish (0.00–1.80s), S02_eyes (1.80–3.30s),
//         S03_first_exchange (3.30–6.20s), S04_first_deploy (6.20–11.00s)
//  SHOW-DON'T-TELL: Clone #1 kicks & shatters (7.05s) vs Codex 0.3s Spatial Slit
//  deploys #1 Shield Vanguard (7.50s) who hard-blocks (7.75s) & STAYS SOLID (10.35s)!
// ============================================================================
(function (root) {
  'use strict';

  const M3 = root.M3;
  const CAM3D = root.CAM3D;
  const ARENA3D = root.ARENA3D;
  const VFX3D = root.VFX3D;
  const POSES3D = root.POSES3D;

  // --------------------------------------------------------------------------
  // REAL CLAUDE (Act I: 0.00 – 11.00s)
  // --------------------------------------------------------------------------
  const claudeFn = POSES3D.makeActor(POSES3D.claudeBase({
    cuts: [1.80, 2.35, 2.85, 3.30],
  }), [
    // S01 Establish (0.00–1.80s): poised on left plateau, smoothly dropping into battle guard
    { t: 0.00, pos: [-6.80, 0.0,  0.40], pose: 'stand_calm',   facing: 0.06, eyeFlare: 0.30 },
    { t: 1.10, pos: [-6.80, 0.0,  0.40], pose: 'stand_calm',   facing: 0.06, eyeFlare: 0.45, e: 'inOutSine' },
    { t: 1.78, pos: [-6.70, 0.0,  0.40], pose: 'guard_claude', facing: 0.08, eyeFlare: 0.80, e: 'outCubic' },

    // S02 Cut 2A (1.80–2.35s): Razor iaido draw + crimson eye flare (1.90 sword_draw, 1.98 eye_flare)
    { t: 1.80, pos: [-6.70, 0.0,  0.40], pose: 'draw_sheath',  facing: 0.14, eyeFlare: 0.65, cut: true },
    { t: 1.92, pos: [-6.58, 0.0,  0.40], pose: 'guard_claude', facing: 0.10, eyeFlare: 1.00, e: 'whip',
      wpn: { hand: 'R', pitch: 0.24, yaw: 0.22, roll: 0.08, len: 1.82 } },
    { t: 2.34, pos: [-6.55, 0.0,  0.40], pose: 'guard_claude', facing: 0.10, eyeFlare: 0.96, e: 'outQuad' },

    // S02 Cut 2C (2.85–3.30s): Diagonal split-screen deep coil with gleaming forward blade!
    { t: 2.85, pos: [-6.65, 0.0,  0.42], pose: 'guard_claude', facing: 0.10, eyeFlare: 0.96,
      wpn: { hand: 'R', pitch: 0.36, yaw: 0.25, roll: 0.12, len: 1.82 }, cut: true },
    { t: 3.28, pos: [-6.80, 0.0,  0.38], pose: 'crouch_coil',  facing: 0.06, eyeFlare: 1.00, squash: 0.78,
      wpn: { hand: 'R', pitch: 0.22, yaw: 0.20, roll: 0.10, len: 1.82 }, e: 'inCubic' },

    // S03 Supersonic dash -> 4.20 FIRST HUGE COLLISION (bw_red hitstop!)
    { t: 3.30, pos: [-6.80, 0.0,  0.38], pose: 'crouch_coil',  facing: 0.06, eyeFlare: 1.00, cut: true },
    { t: 3.55, pos: [-4.45, 0.16, 0.24], pose: 'dash_lean',    facing: 0.05, eyeFlare: 1.00, e: 'outExpo' },
    { t: 3.88, pos: [-2.05, 0.08, 0.12], pose: 'windup_slash', facing: 0.04, eyeFlare: 1.00, e: 'inQuad' },
    { t: 4.20, pos: [-0.88, 0.0,  0.04], pose: 'clash_lock',   facing: 0.02, eyeFlare: 1.00, e: 'snap',
      wpn: { hand: 'BOTH', pitch: 0.42, yaw: 0.18, roll: 0.12, len: 1.85 } },

    // S03 270° Ground-skimming orbit flurry (clashes: 4.62, 5.02, 5.45, 5.88!)
    { t: 4.44, pos: [-1.35, 0.0,  0.58], pose: 'windup_slash', facing: -0.35, eyeFlare: 0.96, e: 'outQuad' },
    { t: 4.62, pos: [-0.72, 0.0,  0.48], pose: 'slash_horiz',  facing: -0.45, eyeFlare: 1.00, e: 'whip' },

    { t: 4.82, pos: [-0.25, 0.78, 0.88], pose: 'air_leap',     facing: -0.95, eyeFlare: 0.98, arcY: 0.55, e: 'outQuad' },
    { t: 5.02, pos: [ 0.28, 0.10, 0.72], pose: 'slash_down',   facing: -1.45, eyeFlare: 1.00, e: 'snap' },

    { t: 5.24, pos: [ 0.75, 0.0, -0.35], pose: 'dash_lean',    facing:  2.45, eyeFlare: 0.98, e: 'inQuad' },
    { t: 5.45, pos: [ 0.32, 0.0, -0.68], pose: 'slash_upper',  facing:  2.05, eyeFlare: 1.00, e: 'whip' },

    { t: 5.68, pos: [-0.62, 0.10, -0.38], pose: 'windup_slash', facing: 0.45, eyeFlare: 1.00, e: 'outQuad' },
    { t: 5.88, pos: [-0.82, 0.0,  -0.08], pose: 'slash_horiz',  facing: 0.12, eyeFlare: 1.00, e: 'whip' },

    // S04 FIRST SUB-AGENT EXCHANGE (6.20–11.00s):
    // 6.20–6.40 Spin back & quick-pop Clone #1 mid-spin (6.40 clone_pop)!
    { t: 6.20, pos: [-2.35, 0.0,  0.52], pose: 'skid_brake',   facing: 0.08, eyeFlare: 0.95, e: 'outCubic' },
    { t: 6.40, pos: [-2.75, 0.0,  0.60], pose: 'seal_onehand', facing: 0.08, eyeFlare: 1.00, e: 'snap' },
    { t: 6.95, pos: [-2.95, 0.0,  0.48], pose: 'crouch_coil',  facing: 0.06, eyeFlare: 1.00, squash: 0.80, e: 'inCubic' },

    // 7.32 Charges Codex's stagger opening -> 7.75 HARD-BLOCKED BY #1 SHIELD (bw_cyan hitstop!)
    { t: 7.32, pos: [-2.40, 0.12, 0.34], pose: 'dash_lean',    facing: 0.05, eyeFlare: 1.00, e: 'outExpo' },
    { t: 7.56, pos: [-1.35, 0.06, 0.22], pose: 'windup_slash', facing: 0.04, eyeFlare: 1.00, e: 'inQuad' },
    { t: 7.75, pos: [-0.62, 0.0,  0.16], pose: 'slash_horiz',  facing: 0.02, eyeFlare: 1.00, e: 'whip' },
    { t: 8.20, pos: [-0.72, 0.0,  0.18], pose: 'clash_lock',   facing: 0.02, eyeFlare: 0.96, e: 'outQuad' },

    // 8.65 Takes #1 Shield's heavy shield_bash -> skids back into crisscrossing 2v1 pincer!
    { t: 8.65, pos: [-1.25, 0.10, 0.28], pose: 'recoil_hit',   facing: 0.04, eyeFlare: 0.84, e: 'snap' },
    { t: 9.00, pos: [-2.20, 0.0,  0.34], pose: 'skid_brake',   facing: 0.06, eyeFlare: 0.94, e: 'outCubic' },

    // 9.35 & 9.85 Frantic parries against crisscrossing Codex (high-flank) + #1 Shield (low-front)!
    { t: 9.35, pos: [-1.35, 0.0,  0.20], pose: 'guard_block',  facing: 0.10, eyeFlare: 1.00, e: 'snap' },
    { t: 9.62, pos: [-1.05, 0.55, 0.44], pose: 'air_leap',     facing: -0.20, eyeFlare: 1.00, arcY: 0.35, e: 'outQuad' },
    { t: 9.85, pos: [-0.95, 0.0,  0.22], pose: 'slash_upper',  facing: 0.04, eyeFlare: 1.00, e: 'whip' },

    // 10.22–11.00 Vaults back to [-3.2, 0, 0.4] bracing as Codex & #1 Shield immediately launch combo-slam!
    { t: 10.22, pos: [-2.45, 0.72, 0.34], pose: 'air_flip',     facing: 0.08, eyeFlare: 0.94, arcY: 0.55, e: 'outCubic' },
    { t: 10.52, pos: [-3.20, 0.0,  0.40], pose: 'skid_brake',   facing: 0.08, eyeFlare: 0.95, e: 'outQuart' },
    { t: 10.82, pos: [-3.25, 0.0,  0.42], pose: 'crouch_coil',  facing: 0.08, eyeFlare: 0.96, squash: 0.88, e: 'inOutQuad' },
    { t: 11.00, pos: [-3.20, 0.0,  0.40], pose: 'guard_claude', facing: 0.08, eyeFlare: 0.96, e: 'outQuad' },
  ]);

  // --------------------------------------------------------------------------
  // CODEX (Act I: 0.00 – 11.00s)
  // --------------------------------------------------------------------------
  const codexFn = POSES3D.makeActor(POSES3D.codexBase({
    cuts: [1.80, 2.35, 2.85, 3.30],
  }), [
    // S01 Establish (0.00–1.80s)
    { t: 0.00, pos: [ 6.80, 0.0, -0.40], pose: 'stand_calm',  facing: Math.PI + 0.06, eyeFlare: 0.30,
      wpn: { hand: 'R', pitch: 1.38, yaw: 0.0, roll: 0.06, len: 2.58 } },
    { t: 1.15, pos: [ 6.80, 0.0, -0.40], pose: 'stand_calm',  facing: Math.PI + 0.06, eyeFlare: 0.45,
      wpn: { hand: 'R', pitch: 1.38, yaw: 0.0, roll: 0.06, len: 2.58 }, e: 'inOutSine' },
    { t: 1.78, pos: [ 6.70, 0.0, -0.40], pose: 'guard_codex', facing: Math.PI + 0.08, eyeFlare: 0.80, e: 'outCubic' },

    // S02 Cut 2B (2.35–2.85s): Halberd cyan spark + ice eye flare (2.45 electric_seal, 2.52 eye_flare)
    { t: 2.35, pos: [ 6.70, 0.0, -0.40], pose: 'guard_codex',    facing: Math.PI + 0.14, eyeFlare: 0.65, cut: true },
    { t: 2.47, pos: [ 6.58, 0.0, -0.40], pose: 'halberd_thrust', facing: Math.PI + 0.10, eyeFlare: 1.00, e: 'whip',
      wpn: { hand: 'BOTH', pitch: 0.28, yaw: 0.16, roll: -0.06, len: 2.60 } },
    { t: 2.84, pos: [ 6.62, 0.0, -0.40], pose: 'guard_codex',    facing: Math.PI + 0.10, eyeFlare: 0.96, e: 'outQuad' },

    // S02 Cut 2C (2.85–3.30s): Diagonal split-screen deep coil
    { t: 2.85, pos: [ 6.65, 0.0, -0.42], pose: 'guard_codex', facing: Math.PI + 0.10, eyeFlare: 0.96, cut: true },
    { t: 3.28, pos: [ 6.80, 0.0, -0.38], pose: 'crouch_coil', facing: Math.PI + 0.06, eyeFlare: 1.00, squash: 0.82,
      wpn: { hand: 'BOTH', pitch: 0.18, yaw: 0.15, roll: 0.0, len: 2.60 }, e: 'inCubic' },

    // S03 Supersonic dash -> 4.20 FIRST COLLISION -> 270° Orbit Flurry
    { t: 3.30, pos: [ 6.80, 0.0, -0.38], pose: 'crouch_coil', facing: Math.PI + 0.06, eyeFlare: 1.00,
      wpn: { hand: 'BOTH', pitch: 0.18, yaw: 0.15, roll: 0.0, len: 2.60 }, cut: true },
    { t: 3.55, pos: [ 4.50, 0.14, -0.24], pose: 'dash_lean',  facing: Math.PI + 0.05, eyeFlare: 1.00,
      wpn: { hand: 'BOTH', pitch: 0.06, yaw: 0.08, roll: 0.0, len: 2.62 }, e: 'outExpo' },
    { t: 3.88, pos: [ 2.08, 0.06, -0.12], pose: 'halberd_parry_high', facing: Math.PI + 0.04, eyeFlare: 1.00, e: 'inQuad' },
    { t: 4.20, pos: [ 0.90, 0.0,  -0.04], pose: 'clash_lock', facing: Math.PI + 0.02, eyeFlare: 1.00, e: 'snap',
      wpn: { hand: 'BOTH', pitch: 0.34, yaw: -0.22, roll: -0.10, len: 2.62 } },

    { t: 4.44, pos: [ 1.12, 0.0, -0.32], pose: 'guard_codex',       facing: Math.PI - 0.32, eyeFlare: 0.95, e: 'outQuad' },
    { t: 4.62, pos: [ 0.68, 0.0, -0.26], pose: 'halberd_parry_low', facing: Math.PI - 0.42, eyeFlare: 1.00, e: 'snap' },

    { t: 4.84, pos: [ 0.42, 0.0, -0.45], pose: 'guard_codex',       facing: Math.PI - 1.15, eyeFlare: 0.96, e: 'outQuad' },
    { t: 5.02, pos: [ 0.18, 0.0, -0.52], pose: 'halberd_sweep',     facing: Math.PI - 1.40, eyeFlare: 1.00, e: 'whip' },

    { t: 5.24, pos: [-0.42, 0.0,  0.34], pose: 'guard_codex',       facing: -1.05, eyeFlare: 0.96, e: 'outQuad' },
    { t: 5.45, pos: [-0.22, 0.0,  0.54], pose: 'halberd_parry_high', facing: -1.18, eyeFlare: 1.00, e: 'snap' },

    { t: 5.68, pos: [ 0.68, 0.0,  0.34], pose: 'halberd_parry_low', facing: Math.PI + 0.35, eyeFlare: 0.98, e: 'outQuad' },
    { t: 5.88, pos: [ 0.88, 0.0,  0.12], pose: 'halberd_sweep',     facing: Math.PI + 0.12, eyeFlare: 1.00, e: 'whip' },

    // S04 FIRST SUB-AGENT EXCHANGE (6.20–11.00s):
    // 6.20–6.85 Rebounds back to [1.8, 0, -0.1] -> 6.90 clipped from behind by Clone #1!
    { t: 6.24, pos: [ 1.85, 0.0, -0.15], pose: 'skid_brake',   facing: Math.PI + 0.06, eyeFlare: 0.90,
      wpn: { hand: 'BOTH', pitch: 0.48, yaw: 0.20, roll: -0.10, len: 2.60 }, e: 'outCubic' },
    { t: 6.72, pos: [ 1.95, 0.0, -0.12], pose: 'guard_codex',  facing: Math.PI + 0.06, eyeFlare: 0.92, e: 'outQuad' },
    // 6.90 Takes Clone #1's surprise spinning flank kick -> staggers slightly forward-left!
    { t: 6.92, pos: [ 1.55, 0.0,  0.12], pose: 'recoil_hit',   facing: Math.PI + 0.14, eyeFlare: 0.78, e: 'snap',
      wpn: { hand: 'R', pitch: 0.78, yaw: -0.95, roll: -0.22, len: 2.60 } },
    // 7.50 ULTRA-SNAPPY 0.3s codex_quick_flick -> immediately flanks into crisscrossing 2v1 pincer!
    { t: 7.46, pos: [ 1.72, 0.0,  0.14], pose: 'codex_quick_flick', facing: Math.PI + 0.06, eyeFlare: 1.00, e: 'snap' },
    { t: 7.82, pos: [ 1.74, 0.0,  0.02], pose: 'codex_quick_flick', facing: Math.PI + 0.04, eyeFlare: 1.00, e: 'outQuad' },
    // 8.15–8.72 Vaults wide right-high while #1 Shield delivers 8.65 buckler bash low-front!
    { t: 8.20, pos: [ 1.35, 0.0, -0.58], pose: 'dash_lean',    facing: Math.PI - 0.22, eyeFlare: 0.98,
      wpn: { hand: 'BOTH', pitch: 0.16, yaw: 0.10, roll: 0.0, len: 2.62 }, e: 'inQuad' },
    { t: 8.72, pos: [ 0.95, 1.35, -0.95], pose: 'air_leap',    facing: Math.PI - 0.30, eyeFlare: 1.00, arcY: 0.55,
      wpn: { hand: 'BOTH', pitch: 0.55, yaw: 0.15, roll: 0.0, len: 2.62 }, e: 'outCubic' },

    // 9.12–9.85 Plunging crisscrossing halberd sweep -> vaults OVER #1 Shield's back for opposite-side strike!
    { t: 9.12, pos: [ 0.38, 0.52, -0.45], pose: 'dash_lean',   facing: Math.PI - 0.18, eyeFlare: 1.00,
      wpn: { hand: 'BOTH', pitch: 0.10, yaw: 0.08, roll: 0.0, len: 2.62 }, e: 'inQuad' },
    { t: 9.35, pos: [ 0.08, 0.0,  -0.18], pose: 'halberd_sweep', facing: Math.PI - 0.14, eyeFlare: 1.00, e: 'whip' },
    { t: 9.62, pos: [ 0.45, 1.15,  0.42], pose: 'air_leap',    facing: Math.PI + 0.16, eyeFlare: 1.00, arcY: 0.45,
      wpn: { hand: 'BOTH', pitch: 0.42, yaw: 0.10, roll: 0.0, len: 2.62 }, e: 'outCubic' },
    { t: 9.85, pos: [ 0.42, 0.0,   0.08], pose: 'halberd_parry_high', facing: Math.PI + 0.06, eyeFlare: 1.00, e: 'snap' },

    // 10.35–11.00 Slides to [1.55, 0, 0.28], coils at 10.68 & ALREADY rises into 11.20 combo crater slam (ZERO idle!)
    { t: 10.35, pos: [ 1.55, 0.0,  0.28], pose: 'guard_codex', facing: Math.PI + 0.08, eyeFlare: 0.96, e: 'outCubic' },
    { t: 10.70, pos: [ 1.48, 0.0,  0.30], pose: 'crouch_coil', facing: Math.PI + 0.08, eyeFlare: 1.00, squash: 0.84,
      wpn: { hand: 'BOTH', pitch: 0.85, yaw: 0.0, roll: 0.0, len: 2.66 }, e: 'inQuad' },
    { t: 11.00, pos: [ 1.40, 0.85, 0.34], pose: 'air_leap',    facing: Math.PI + 0.10, eyeFlare: 1.00,
      wpn: { hand: 'BOTH', pitch: 1.32, yaw: 0.0, roll: 0.0, len: 2.66 }, e: 'outCubic' },
  ]);

  // --------------------------------------------------------------------------
  // CLAUDE EPHEMERAL CLONE #1 (v4 Phantom Assassin 5-Stage Flank Burst!)
  // 6.40 coiled split -> 6.52 sprint curve -> 6.74 air_flip -> 6.90 spin_heel_kick -> 7.05 poof!
  // --------------------------------------------------------------------------
  const clone1Fn = POSES3D.makeActor(POSES3D.cloneBase('c1_act1', { cuts: [6.40] }), [
    { t: 6.38, pos: [-2.35, 0.00, -0.45], pose: 'crouch_coil',    facing:  0.42, alpha: 0.0,  dissolve: 0.0, squash: 0.78 },
    // Stage 1 (6.40): Explosive coiled split bursting off Claude's flank!
    { t: 6.40, pos: [-2.35, 0.00, -0.45], pose: 'crouch_coil',    facing:  0.42, alpha: 0.94, dissolve: 0.0, squash: 0.78, cut: true },
    // Stage 2 (6.52): Blistering low bipedal sprint curving wide behind Codex's blindspot!
    { t: 6.52, pos: [-0.65, 0.06, -2.15], pose: 'dash_lean',      facing:  0.10, alpha: 0.96, dissolve: 0.0, squash: 1.14, e: 'outQuad' },
    // Stage 3 (6.74): Mid-air vaulting somersault & coiled kick windup arcing past Codex's back!
    { t: 6.74, pos: [ 1.35, 0.85, -2.10], pose: 'air_flip',       facing: -1.12, alpha: 0.98, dissolve: 0.0, squash: 0.86, arcY: 0.55, e: 'inOutQuad' },
    // Stage 4 (6.90): Explosive spin_heel_kick impact slamming into Codex's flank!
    { t: 6.90, pos: [ 1.52, 0.16, -0.76], pose: 'spin_heel_kick', facing: -1.42, alpha: 1.00, dissolve: 0.0, squash: 1.18, e: 'outExpo' },
    // Stage 5 (7.05): Momentum follow-through bursting into billowing vermilion smoke & embers!
    { t: 7.05, pos: [ 1.36, 0.34, -1.12], pose: 'slash_horiz',    facing: -1.55, alpha: 0.86, dissolve: 0.48, squash: 1.06, e: 'outQuad' },
    { t: 7.22, pos: [ 1.20, 0.52, -1.42], pose: 'slash_horiz',    facing: -1.65, alpha: 0.0,  dissolve: 1.00, e: 'outExpo' },
  ]);

  // --------------------------------------------------------------------------
  // CODEX SUB-AGENT #1: SHIELD VANGUARD (sp1 — 0.90x Codex height, PERSISTENT!)
  // Bursts from 7.50 Spatial Slit -> 7.75 Hard Block -> 8.65 Bash -> 10.35 STAYS SOLID!
  // --------------------------------------------------------------------------
  const sp1Fn = POSES3D.makeActor(POSES3D.spiritBase(0, 'shield', { cuts: [7.52] }), [
    // Hidden until Codex's 7.50 spatial slit snaps open right in front of him!
    { t: 7.50, pos: [ 0.72, 0.0, 0.12], pose: 'shield_block', facing: Math.PI + 0.04, alpha: 0.0,  portalEmergence: 0.0 },
    { t: 7.56, pos: [ 0.66, 0.0, 0.12], pose: 'shield_block', facing: Math.PI + 0.04, alpha: 0.96, portalEmergence: 0.55, cut: true },
    // 7.75 Bursts fully out in grounded heavy shield_block HARD-BLOCKING Claude's slash (CLANG!)
    { t: 7.75, pos: [ 0.34, 0.0, 0.12], pose: 'shield_block', facing: Math.PI + 0.02, alpha: 1.00, portalEmergence: 1.0, squash: 0.90, e: 'snap' },
    { t: 8.20, pos: [ 0.24, 0.0, 0.15], pose: 'crouch_coil',  facing: Math.PI + 0.04, alpha: 1.00, portalEmergence: 1.0, squash: 0.86, e: 'inQuad' },
    // 8.65 Heavy Shield Bash counter-drive pushing Claude back!
    { t: 8.65, pos: [-0.42, 0.0, 0.24], pose: 'shield_bash',  facing: Math.PI + 0.05, alpha: 1.00, portalEmergence: 1.0, squash: 1.08, e: 'whip' },
    // 8.95–9.85 Continuous crisscrossing low-left vanguard pressure under Codex's high flank!
    { t: 8.98, pos: [-0.96, 0.0, 0.58], pose: 'spirit_charge',  facing: Math.PI + 0.22, alpha: 1.00, portalEmergence: 1.0, e: 'inQuad' },
    { t: 9.35, pos: [-0.48, 0.0, 0.52], pose: 'halberd_thrust', facing: Math.PI + 0.26, alpha: 1.00, portalEmergence: 1.0, e: 'whip' },
    { t: 9.66, pos: [ 0.05, 0.0, 0.72], pose: 'spirit_charge',  facing: Math.PI + 0.20, alpha: 1.00, portalEmergence: 1.0, e: 'outQuad' },
    { t: 9.85, pos: [-0.15, 0.0, 0.55], pose: 'shield_block',   facing: Math.PI + 0.18, alpha: 1.00, portalEmergence: 1.0, e: 'snap' },
    // 10.35 Slides smoothly onto Codex's flank [2.2, 0, 0.9] (PERSISTENT LOCK!) -> ALREADY coils & launches into 11.20 slam!
    { t: 10.35, pos: [ 2.20, 0.0, 0.90], pose: 'shield_block',  facing: Math.PI + 0.12, alpha: 1.00, portalEmergence: 1.0, squash: 0.92, e: 'outCubic' },
    { t: 10.70, pos: [ 2.12, 0.0, 0.92], pose: 'crouch_coil',   facing: Math.PI + 0.12, alpha: 1.00, portalEmergence: 1.0, squash: 0.85, e: 'inQuad' },
    { t: 11.00, pos: [ 2.02, 0.55, 0.93], pose: 'spirit_charge', facing: Math.PI + 0.12, alpha: 1.00, portalEmergence: 1.0, e: 'outCubic' },
  ]);

  // --------------------------------------------------------------------------
  // CAMERA CHOREOGRAPHY (Crisp 1.8s Dive -> Eyes/Split -> 270° Orbit -> Sub-Agent Reveal!)
  // --------------------------------------------------------------------------
  const s01CamTrack = [
    { t: 0.00, pos: [-1.4, 10.2, 20.0], target: [ 0.0, 1.25, 0.0], fov: 48, roll: -0.04 },
    { t: 0.85, pos: [ 1.0,  4.4, 14.6], target: [-0.3, 1.22, 0.0], fov: 45, roll:  0.025, e: 'inOutCubic' },
    { t: 1.80, pos: [-7.2,  1.65, 9.8], target: [-1.6, 1.20, 0.0], fov: 47, roll:  0.03,  e: 'outCubic' },
  ];

  function buildCamera(t, at, trauma) {
    let cam;
    if (t < 1.80) {
      cam = CAM3D.evalTrack(s01CamTrack, t);
    } else if (t < 2.35) {
      // S02 Cut 2A: Extreme low-angle CU on Claude's katana draw
      const u = M3.smooth(1.80, 2.35, t);
      cam = CAM3D.make({
        pos: M3.lerp3([-4.05, 1.60, 2.45], [-4.75, 1.72, 1.88], u),
        target: [-6.65, 1.62, 0.40],
        fov: M3.lerp(33, 27, u),
        roll: M3.lerp(-0.13, -0.07, u),
      });
    } else if (t < 2.85) {
      // S02 Cut 2B: Extreme low-angle CU on Codex's cyan halberd spark
      const u = M3.smooth(2.35, 2.85, t);
      cam = CAM3D.make({
        pos: M3.lerp3([4.05, 1.76, 2.45], [4.75, 1.88, 1.88], u),
        target: [6.65, 1.72, -0.40],
        fov: M3.lerp(32, 26, u),
        roll: M3.lerp(0.12, 0.07, u),
      });
    } else if (t < 3.30) {
      cam = CAM3D.make({ pos: [0, 1.8, 14], target: [0, 1.2, 0], fov: 40, roll: 0 });
    } else if (t < 4.20) {
      // S03 Supersonic dash tracking into 4.20 collision!
      const u = M3.E.inOutCubic(M3.inv(3.30, 4.20, t));
      cam = CAM3D.make({
        pos: [
          M3.lerp(-5.4, -1.25, u),
          M3.lerp(1.22, 1.12, u) + Math.sin(u * Math.PI) * 0.40,
          M3.lerp(5.2, 6.0, u),
        ],
        target: [M3.lerp(-3.0, 0.0, M3.E.outCubic(u)), 1.15, 0.0],
        fov: M3.lerp(46, 38, u),
        roll: M3.lerp(-0.14, 0.09, u),
      });
    } else if (t < 6.20) {
      // S03 WILD 270° GROUND-SKIMMING 3D ORBIT FLURRY!
      const u = M3.inv(4.20, 6.20, t);
      const ang = 0.22 + M3.E.inOutSine(u) * (Math.PI * 1.52);
      const rad = 5.9 + Math.sin(u * Math.PI * 3.0) * 0.75;
      const y = 1.22 + Math.sin(u * Math.PI * 2.0 + 0.4) * 0.46;
      const roll = Math.sin(u * Math.PI * 4.0) * 0.16;
      cam = CAM3D.make({
        pos: [Math.sin(ang) * rad, y, Math.cos(ang) * rad],
        target: [0.0, 1.18, 0.0],
        fov: 42 + Math.sin(u * Math.PI * 2.0) * 3.5,
        roll,
      });
    } else if (t < 7.25) {
      // S04A Clone #1 sneak flank kick & instant vermilion smoke shatter!
      const u = M3.E.inOutCubic(M3.inv(6.20, 7.25, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-1.4, 1.45, 7.6], [3.6, 1.38, 4.8], u),
        target: M3.lerp3([-0.4, 1.15, -0.3], [1.25, 1.18, -0.35], u),
        fov: M3.lerp(44, 39, u),
        roll: M3.lerp(-0.08, 0.10, u),
      });
    } else if (t < 8.45) {
      // S04B Codex 7.50 quick_flick -> Spatial Slit #1 -> 7.75 #1 Shield HARD-BLOCK hero angle!
      const u = M3.E.outCubic(M3.inv(7.25, 8.45, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-0.9, 1.02, 5.4], [-1.35, 1.10, 4.7], u),
        target: M3.lerp3([0.55, 1.18, 0.12], [0.15, 1.15, 0.12], u),
        fov: M3.lerp(42, 37, u),
        roll: M3.lerp(0.11, -0.09, u),
      });
    } else if (t < 10.15) {
      // S04C 2v1 Shield Bash & Codex+Shield combo pressure!
      const u = M3.inv(8.45, 10.15, t);
      const ang = -0.32 + u * 0.92;
      const rad = M3.lerp(5.8, 6.4, u);
      cam = CAM3D.make({
        pos: [-0.4 + Math.sin(ang) * rad, 1.18 + Math.sin(u * Math.PI) * 0.35, Math.cos(ang) * rad],
        target: [-0.35, 1.16, 0.18],
        fov: 42,
        roll: Math.sin(u * Math.PI * 2.0) * 0.11,
      });
    } else {
      // S04D Persistence Beat #1 (10.15–11.00s): Clean low hero wide framing solo Claude left vs Codex + #1 Shield right!
      const u = M3.E.outCubic(M3.inv(10.15, 11.00, t));
      cam = CAM3D.make({
        pos: M3.lerp3([0.8, 1.35, 7.0], [-0.9, 1.48, 8.6], u),
        target: M3.lerp3([-0.3, 1.18, 0.25], [-0.4, 1.16, 0.40], u),
        fov: M3.lerp(43, 42, u),
        roll: M3.lerp(0.06, -0.02, u),
      });
    }
    return CAM3D.shake(cam, t, trauma, 11);
  }

  // --------------------------------------------------------------------------
  // DIAGONAL SPLIT-SCREEN RENDERER FOR S02 CUT 2C (2.85 – 3.30s)
  // Pass-1 Verified Symmetric Framing: Claude centered LEFT, Codex centered RIGHT!
  // --------------------------------------------------------------------------
  function renderSplitScreen(ctx) {
    const { t, at, C, craters, trauma } = ctx;
    const u = M3.inv(2.85, 3.30, t);
    const jitter = M3.noise1(t * 48, 7) * 14 * (0.4 + u * 0.8);
    const xTop = 1090 + jitter;
    const xBot = 830 + jitter;
    const env = { domainMix: 0, storm: 0.25 + u * 0.25, flashAmt: 0 };

    // Left half: Claude extreme CU coiling squarely inside LEFT diagonal half (x ≈ 520)!
    const camL = CAM3D.shake(CAM3D.make({
      pos: M3.lerp3([-4.00, 1.44, 3.38], [-4.30, 1.18, 2.95], u),
      target: M3.lerp3([-5.75, 1.24, -0.26], [-5.90, 0.92, -0.22], u),
      fov: M3.lerp(40, 35, u),
      roll: -0.09,
    }), t, trauma + 0.16 * u, 21);

    // Right half: Codex extreme CU coiling squarely inside RIGHT diagonal half (x ≈ 1420)!
    const camR = CAM3D.shake(CAM3D.make({
      pos: M3.lerp3([4.00, 1.62, 2.52], [4.30, 1.32, 2.08], u),
      target: M3.lerp3([5.76, 1.48, -1.14], [5.92, 1.12, -1.08], u),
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

    // Vibrating anime ink/energy slash divider
    if (VFX3D && VFX3D.splitSlashDivider) {
      VFX3D.splitSlashDivider(C, M3.inv(2.85, 3.08, t), {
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
  // CLASH TIMESTAMPS FOR S03 & S04
  // --------------------------------------------------------------------------
  const S03_CLASHES = [
    { t0: 4.20, pos: [ 0.02, 1.32,  0.00], big: true,  col: '#ff4224', nrm: [ 0.0, 0.2, 1.0], seed: 101 },
    { t0: 4.62, pos: [-0.02, 1.12,  0.12], big: false, col: '#38e8ff', nrm: [ 0.3, 0.8, 0.4], seed: 102 },
    { t0: 5.02, pos: [ 0.22, 1.24,  0.10], big: false, col: '#ff4224', nrm: [ 0.8, 0.4, 0.3], seed: 103 },
    { t0: 5.45, pos: [ 0.04, 1.65, -0.06], big: false, col: '#38e8ff', nrm: [-0.4, 0.8, 0.4], seed: 104 },
    { t0: 5.88, pos: [ 0.04, 1.22,  0.02], big: true,  col: '#ff4224', nrm: [ 0.0, 0.5, 0.85], seed: 105 },
  ];

  // --------------------------------------------------------------------------
  // ACT I RENDER DISPATCH
  // --------------------------------------------------------------------------
  function render(ctx) {
    const { t, at, C, craters, trauma, fx } = ctx;

    // Special Split-Screen Cut 2C (2.85 – 3.30s)
    if (t >= 2.85 && t < 3.30) {
      fx.contrast += 0.14;
      fx.glowGain += 0.22;
      return renderSplitScreen(ctx);
    }

    // S02 Macro Sakuga Eye Close-Up Flashes (Claude 2.05–2.35s, Codex 2.58–2.85s)!
    const RIG3D = root.RIG3D;
    if (RIG3D && RIG3D.drawCloseUpEye) {
      if (t >= 2.05 && t < 2.35) {
        const p = M3.inv(2.05, 2.35, t);
        RIG3D.drawCloseUpEye(C, 'claude', t, p);
        VFX3D.focusLines(C, { x: 960, y: 540 }, {
          color: '#ff3b1f', alpha: 0.45 * (1 - p * 0.3), count: 52, innerR: 260, t, seed: 205,
        });
        fx.contrast += 0.12;
        fx.glowGain += 0.26;
        return { cam: buildCamera(t, at, trauma), env: { domainMix: 0, storm: 0.3, flashAmt: 0 }, focusScreenPt: { x: 960, y: 540 } };
      }
      if (t >= 2.58 && t < 2.85) {
        const p = M3.inv(2.58, 2.85, t);
        RIG3D.drawCloseUpEye(C, 'codex', t, p);
        VFX3D.focusLines(C, { x: 960, y: 540 }, {
          color: '#38e8ff', alpha: 0.45 * (1 - p * 0.3), count: 52, innerR: 260, t, seed: 258,
        });
        fx.contrast += 0.12;
        fx.glowGain += 0.26;
        return { cam: buildCamera(t, at, trauma), env: { domainMix: 0.22, storm: 0.35, flashAmt: 0 }, focusScreenPt: { x: 960, y: 540 } };
      }
    }

    const storm = t < 1.80 ? 0.12 : (t < 3.30 ? 0.25 : (t < 6.20 ? 0.40 : 0.48));
    const env = { domainMix: 0, storm, flashAmt: 0 };
    const cam = buildCamera(t, at, trauma);

    // 1. Sky, Mountains, Stone Plateau & Persistent Craters
    ARENA3D.drawSkyAndMountains(C, cam, at, env);
    ARENA3D.drawPlateau(C, cam, at, env, craters);

    // 2. Snappy 0.3s Spatial Slit #1 (7.50s) tearing open right in front of Codex for #1 Shield!
    if (t >= 7.48 && t <= 7.98) {
      if (VFX3D.spatialSlit) {
        VFX3D.spatialSlit(C, cam, [0.60, 1.30, 0.10], [-1, 0, 0.15], t, 7.50, {
          dur: 0.42, height: 2.7, width: 0.72, tilt: 0.16, seed: 750,
        });
      }
    }

    // 3. Depth-Sorted 3D Actors (Claude, Codex, Clone #1, Persistent #1 Shield Vanguard!)
    const actors = [
      { id: 'claude', fn: claudeFn },
      { id: 'codex',  fn: codexFn  },
    ];
    if (at >= 6.36 && at <= 7.26) {
      actors.push({ id: 'c1_act1', fn: clone1Fn });
    }
    if (at >= 7.50) {
      actors.push({ id: 'sp1', fn: sp1Fn });
    }
    POSES3D.renderSceneActors(C, cam, actors, at);

    // 4. Shot-Specific Sakuga VFX
    let focusWorld = [0, 1.25, 0];

    // S02 Cut 2A: Blade draw glint (1.90 / 1.98)
    if (t >= 1.80 && t < 2.35) {
      focusWorld = [-6.60, 1.60, 0.40];
      if (t >= 1.88) {
        VFX3D.burstSparks(C, cam, [-5.75, 1.32, 0.58], t, 1.90, {
          color: '#ff5228', coreColor: '#fff5e0', count: 22, speed: 6.5, dur: 0.42, seed: 190,
        });
      }
    }

    // S02 Cut 2B: Halberd electric arc (2.45 / 2.52)
    if (t >= 2.35 && t < 2.85) {
      focusWorld = [6.60, 1.70, -0.40];
      if (t >= 2.43) {
        VFX3D.burstSparks(C, cam, [5.58, 1.58, -0.32], t, 2.45, {
          color: '#38e8ff', coreColor: '#e8ffff', count: 26, speed: 7.5, dur: 0.45, seed: 245,
        });
        VFX3D.shockRing(C, cam, [5.75, 1.55, -0.32], [1, 0, 0.3], t, 2.45, {
          color: '#38e8ff', r0: 0.2, r1: 2.0, dur: 0.40, width: 6,
        });
      }
    }

    // S03 Supersonic Dash & 270° Orbit Flurry (3.30 – 6.20s)
    if (t >= 3.30 && t < 6.35) {
      if (t < 4.18) {
        VFX3D.shockRing(C, cam, [-6.5, 0.85, 0.38], [1, 0, 0], t, 3.30, {
          color: '#ff4224', r0: 0.3, r1: 3.4, dur: 0.48, width: 9,
        });
        VFX3D.shockRing(C, cam, [6.5, 0.85, -0.38], [-1, 0, 0], t, 3.30, {
          color: '#38e8ff', r0: 0.3, r1: 3.4, dur: 0.48, width: 9,
        });
        const sp = CAM3D.project(cam, [0, 1.2, 0]);
        VFX3D.speedLines(C, sp, {
          color: '#ffffff', alpha: 0.24 * M3.win(t, 3.30, 4.18, 0.08, 0.08), count: 44, innerR: 420, t, seed: 330,
        });
        // Cap dash rblur <= 0.065 for razor readability!
        fx.rblur = Math.max(fx.rblur, 0.062 * M3.win(t, 3.30, 4.20, 0.08, 0.05));
      }

      // Blazing curved 3D weapon slash ribbons throughout S03
      if (t >= 3.55 && t <= 6.22) {
        VFX3D.slashRibbon(C, cam, claudeFn, at, {
          color: '#ff3b1f', coreColor: '#fff6e8', dur: 0.14, samples: 12, widthScale: 1.10, alpha: 0.92,
        });
        VFX3D.slashRibbon(C, cam, codexFn, at, {
          color: '#38e8ff', coreColor: '#ecffff', dur: 0.14, samples: 12, widthScale: 1.15, alpha: 0.90,
        });
      }

      for (let i = 0; i < S03_CLASHES.length; i++) {
        const cl = S03_CLASHES[i];
        if (t >= cl.t0 && t < cl.t0 + 0.65) {
          focusWorld = cl.pos;
          VFX3D.burstSparks(C, cam, cl.pos, t, cl.t0, {
            color: cl.col, coreColor: '#ffffff',
            count: cl.big ? 52 : 28, speed: cl.big ? 14.0 : 10.5, dur: cl.big ? 0.58 : 0.42, seed: cl.seed,
          });
          VFX3D.shockRing(C, cam, cl.pos, cl.nrm, t, cl.t0, {
            color: cl.col, r0: 0.25, r1: cl.big ? 5.8 : 3.0, dur: cl.big ? 0.50 : 0.34, width: cl.big ? 13 : 7,
          });
          if (cl.big) {
            VFX3D.shockRing(C, cam, [cl.pos[0], 0.08, cl.pos[2]], [0, 1, 0], t, cl.t0, {
              color: '#38e8ff', r0: 0.4, r1: 6.8, dur: 0.56, width: 10,
            });
          }
        }
      }
    }

    // S04 FIRST SUB-AGENT EXCHANGE VFX (6.20 – 11.00s)
    if (t >= 6.20) {
      // Weapon slash ribbons during S04 blitz & 2v1 exchange
      if (t >= 7.30 && t <= 10.25) {
        VFX3D.slashRibbon(C, cam, claudeFn, at, {
          color: '#ff3b1f', coreColor: '#fff5e4', dur: 0.14, samples: 12, widthScale: 1.10, alpha: 0.90,
        });
        VFX3D.slashRibbon(C, cam, codexFn, at, {
          color: '#38e8ff', coreColor: '#e8ffff', dur: 0.14, samples: 12, widthScale: 1.12, alpha: 0.88,
        });
      }
      if (t >= 6.50 && t <= 7.08) {
        VFX3D.slashRibbon(C, cam, clone1Fn, at, {
          color: '#ff3410', coreColor: '#fff5d8', dur: 0.15, samples: 12, widthScale: 1.24, alpha: 0.96, seed: 640,
        });
      }
      if (t >= 8.45 && t <= 10.10) {
        VFX3D.slashRibbon(C, cam, sp1Fn, at, {
          color: '#28e0ff', coreColor: '#e8ffff', dur: 0.14, samples: 10, widthScale: 1.05, alpha: 0.84, seed: 845,
        });
      }

      // 6.40 Clone #1 coiled split pop off Claude!
      if (t >= 6.39 && t < 6.82) {
        focusWorld = [-2.35, 0.85, -0.45];
        VFX3D.shockRing(C, cam, [-2.35, 0.80, -0.45], [0, 0.25, 0.96], t, 6.40, {
          color: '#ff421c', r0: 0.18, r1: 2.5, dur: 0.35, width: 7,
        });
        VFX3D.burstSparks(C, cam, [-2.35, 0.80, -0.45], t, 6.40, {
          color: '#ff421c', coreColor: '#fff4d8', count: 20, speed: 8.5, dur: 0.36, seed: 640,
        });
      }

      // 6.90 Clone #1 flank kick impact!
      if (t >= 6.89 && t < 7.45) {
        focusWorld = [1.52, 1.25, -0.35];
        VFX3D.burstSparks(C, cam, [1.52, 1.25, -0.35], t, 6.90, {
          color: '#ff4a20', coreColor: '#ffffff', count: 34, speed: 12.0, dur: 0.45, seed: 690,
        });
        VFX3D.shockRing(C, cam, [1.52, 1.25, -0.35], [0.2, 0.2, 0.96], t, 6.90, {
          color: '#ff421c', r0: 0.2, r1: 3.6, dur: 0.38, width: 9,
        });
      }

      // 7.05 Clone #1 IMMEDIATE billowing vermilion smoke & ember shatter!
      if (t >= 7.04 && t < 7.75) {
        VFX3D.clonePoof(C, cam, [1.40, 1.15, -0.95], t, 7.05, {
          scale: 1.35, dur: 0.68, color: '#ff3e14', seed: 705,
        });
      }

      // 7.50 Codex quick_flick glint + 7.75 #1 SHIELD HARD-BLOCK CLANG (bw_cyan hitstop!)
      if (t >= 7.49 && t < 7.95) {
        focusWorld = [0.60, 1.30, 0.10];
        VFX3D.burstSparks(C, cam, [0.60, 1.30, 0.10], t, 7.50, {
          color: '#28e0ff', coreColor: '#ffffff', count: 24, speed: 9.5, dur: 0.38, seed: 750,
        });
      }
      if (t >= 7.74 && t < 8.48) {
        focusWorld = [-0.08, 1.22, 0.14];
        VFX3D.shockRing(C, cam, [-0.08, 1.22, 0.14], [-1, 0, 0.12], t, 7.75, {
          color: '#28e0ff', r0: 0.30, r1: 6.4, dur: 0.56, width: 15,
        });
        VFX3D.shockRing(C, cam, [-0.08, 1.22, 0.14], [-1, 0, 0.12], t, 7.78, {
          color: '#ffffff', r0: 0.22, r1: 4.2, dur: 0.44, width: 9,
        });
        VFX3D.burstSparks(C, cam, [-0.08, 1.22, 0.14], t, 7.75, {
          color: '#28e0ff', coreColor: '#ffffff', count: 52, speed: 15.0, dur: 0.62, seed: 775,
        });
        VFX3D.burstSparks(C, cam, [-0.08, 1.22, 0.14], t, 7.75, {
          color: '#ff421c', coreColor: '#fff5e0', count: 28, speed: 12.5, dur: 0.50, seed: 776,
        });
      }

      // 8.65 #1 Shield Bash punch crunch!
      if (t >= 8.64 && t < 9.20) {
        focusWorld = [-0.65, 1.20, 0.24];
        VFX3D.shockRing(C, cam, [-0.65, 1.20, 0.24], [-1, 0, 0.15], t, 8.65, {
          color: '#28e0ff', r0: 0.25, r1: 4.5, dur: 0.42, width: 11,
        });
        VFX3D.burstSparks(C, cam, [-0.65, 1.20, 0.24], t, 8.65, {
          color: '#38e8ff', coreColor: '#ffffff', count: 34, speed: 12.5, dur: 0.48, seed: 865,
        });
      }

      // 9.35 & 9.85 Snappy 2v1 blade trades!
      if (t >= 9.34 && t < 9.85) {
        focusWorld = [-0.60, 1.18, 0.16];
        VFX3D.burstSparks(C, cam, [-0.60, 1.18, 0.16], t, 9.35, {
          color: '#38e8ff', coreColor: '#ffffff', count: 28, speed: 11.0, dur: 0.42, seed: 935,
        });
        VFX3D.shockRing(C, cam, [-0.60, 1.18, 0.16], [0.2, 0.4, 0.88], t, 9.35, {
          color: '#ffffff', r0: 0.2, r1: 3.1, dur: 0.34, width: 7,
        });
      }
      if (t >= 9.84 && t < 10.35) {
        focusWorld = [-0.30, 1.32, 0.18];
        VFX3D.burstSparks(C, cam, [-0.30, 1.32, 0.18], t, 9.85, {
          color: '#ff421c', coreColor: '#ffffff', count: 30, speed: 11.5, dur: 0.44, seed: 985,
        });
        VFX3D.shockRing(C, cam, [-0.30, 1.32, 0.18], [0.1, 0.5, 0.85], t, 9.85, {
          color: '#ff421c', r0: 0.2, r1: 3.4, dur: 0.36, width: 8,
        });
      }

      // 10.35 #1 Shield armor-lock ground ring proving he STAYS SOLID beside Codex!
      if (t >= 10.34 && t < 11.00) {
        focusWorld = [0.6, 1.15, 0.45];
        VFX3D.shockRing(C, cam, [2.20, 0.08, 0.90], [0, 1, 0], t, 10.35, {
          color: '#28e0ff', r0: 0.25, r1: 3.0, dur: 0.50, width: 8,
        });
      }
    }

    // Diegetic 3D Skill Callouts: First reveal of Claude's ephemeral Agent() vs Codex's persistent spawn_agent()!
    if (VFX3D.skillCallout) {
      if (t >= 6.38 && t <= 7.26) {
        VFX3D.skillCallout(C, cam, [-2.35, 2.75, 0.25], t, 6.38, {
          label: 'Agent', suffix: '()', style: 'claude', dur: 0.86, size: 33,
          drift: [0.18, 0.24, 0.0], seed: 638,
        });
      }
      if (t >= 7.48 && t <= 8.44) {
        VFX3D.skillCallout(C, cam, [2.85, 2.55, 0.15], t, 7.48, {
          label: 'spawn_agent', suffix: '()', style: 'codex', dur: 0.94, size: 30,
          drift: [0.06, 0.10, 0.0], anchor3: [0.85, 1.95, 0.10], seed: 748,
        });
      }
    }

    const focusScreenPt = CAM3D.project(cam, focusWorld);
    return { cam, env, focusScreenPt };
  }

  // --------------------------------------------------------------------------
  // V8 VIRAL 3-SECOND HOOK OPENER: Low Heroic Standoff + Diegetic Faction Labels
  // (0.000–0.867s -> cuts directly into Crimson Eye -> Cyan Eye -> Split -> 2.77s Clash!)
  // --------------------------------------------------------------------------
  function renderHeroStandoff(t, dur, C) {
    const u = M3.clamp(t / dur, 0, 1);
    const at = M3.lerp(0.85, 1.78, u);
    const e = M3.E.outCubic(u);

    const cam = CAM3D.shake(CAM3D.make({
      pos: [
        M3.lerp(1.2, -1.3, e),
        M3.lerp(1.38, 1.56, e) + Math.sin(u * Math.PI) * 0.12,
        M3.lerp(15.2, 12.6, e),
      ],
      target: [M3.lerp(0.0, -0.2, e), 1.32, 0.0],
      fov: M3.lerp(52, 50, e),
      roll: M3.lerp(-0.038, 0.025, e),
    }), t, 0.14 * (1 - u * 0.5) + 0.06, 71);

    const env = { domainMix: 0.06 * (1 - u), storm: 0.40 + 0.12 * u, flashAmt: 0 };
    ARENA3D.drawSkyAndMountains(C, cam, at, env);
    ARENA3D.drawPlateau(C, cam, at, env, []);

    POSES3D.renderSceneActors(C, cam, [
      { id: 'claude', fn: claudeFn },
      { id: 'codex',  fn: codexFn  },
    ], at);

    VFX3D.shockRing(C, cam, [-6.75, 0.14, 0.40], [0, 1, 0], u, 0.00, {
      color: '#ff421c', r0: 0.4, r1: 5.0, dur: 0.58, width: 10,
    });
    VFX3D.shockRing(C, cam, [6.75, 0.14, -0.40], [0, 1, 0], u, 0.03, {
      color: '#28e0ff', r0: 0.4, r1: 5.0, dur: 0.58, width: 10,
    });
    VFX3D.burstSparks(C, cam, [-6.65, 1.25, 0.40], u, 0.00, {
      color: '#ff4a20', coreColor: '#fff5de', count: 24, speed: 9.5, dur: 0.60, seed: 901,
    });
    VFX3D.burstSparks(C, cam, [6.65, 1.35, -0.40], u, 0.02, {
      color: '#28e0ff', coreColor: '#e8ffff', count: 24, speed: 9.5, dur: 0.60, seed: 902,
    });

    if (VFX3D.fighterNameplates) VFX3D.fighterNameplates(C, t, dur);

    return {
      rblur: 0.0, rblurCenter: [0.5, 0.5], chroma: 0.003, invert: 0.0,
      flash: u < 0.06 ? (1 - u / 0.06) * 0.16 : 0.0,
      hitColor: [1.0, 0.32, 0.12], impactMode: null, grain: 0.020,
      fade: 0.0, fadeWhite: 0.0, contrast: 1.10, sat: 1.13,
      tint: [1.01, 1.00, 0.99], glowGain: 1.26, vignette: 0.27, uiAlpha: 1.0,
    };
  }

  root.CHOREO_ACT1 = { render, renderHeroStandoff, claudeFn, codexFn, clone1Fn, sp1Fn };
})(typeof window !== 'undefined' ? window : globalThis);
