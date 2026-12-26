// ============================================================================
//  stickman_v2/engine/choreo_act3.js — ACT III (v3 Zero-Idle Concurrent Combat):
//  Clone Wave Blitz × Full 4-Unit Squad Completion & All-Out 5v4 Team Brawl
//  Shots: S07_clone_waves (23.00–29.00s), S08_lancer_brawl (29.00–35.00s)
//  ZERO-IDLE PRINCIPLE: Every active Codex Specialist (#1–#4) & Codex constantly
//  rotates, intercepts, flanks, herds, and brawls concurrently — ZERO statues!
// ============================================================================
(function (root) {
  'use strict';

  const M3 = root.M3;
  const CAM3D = root.CAM3D;
  const ARENA3D = root.ARENA3D;
  const VFX3D = root.VFX3D;
  const POSES3D = root.POSES3D;
  const RIG3D = root.RIG3D;

  const CODEX_DASH_WPN = { hand: 'BOTH', pitch: 0.14, yaw: 0.08, roll: 0.0, len: 2.62 };
  const CODEX_SKID_WPN = { hand: 'BOTH', pitch: 0.44, yaw: 0.18, roll: -0.08, len: 2.60 };
  const LANCER_STRAFE_WPN = { hand: 'BOTH', pitch: 0.08, yaw: 0.04, roll: 0.0, len: 2.85 };
  const LANCER_AA_WPN = { hand: 'BOTH', pitch: 0.28, yaw: 0.0, roll: 0.0, len: 2.85 };

  // --------------------------------------------------------------------------
  // REAL CLAUDE (Act III: 23.00 – 35.00s -> Exact Handoff [-5.20, 0, 0.35]!)
  // --------------------------------------------------------------------------
  const claudeFn = POSES3D.makeActor(POSES3D.claudeBase({
    cuts: [23.00, 29.00],
  }), [
    // Exact 23.00s Handoff from Act II: [-6.80, 0.0, 0.40]
    { t: 23.00, pos: [-6.80, 0.0,  0.40], pose: 'guard_claude', facing: 0.04, eyeFlare: 0.98 },
    // 23.15 Flashes 8-point vermilion starburst sigil -> fires Wave 1 (Clones 1–2)
    { t: 23.15, pos: [-6.80, 0.0,  0.40], pose: 'seal_onehand', facing: 0.04, eyeFlare: 1.00, e: 'snap' },
    { t: 23.85, pos: [-6.25, 0.0,  0.75], pose: 'dash_lean',    facing: 0.06, eyeFlare: 0.98, e: 'outQuad' },
    { t: 24.48, pos: [-5.85, 0.0,  0.15], pose: 'guard_claude', facing: 0.06, eyeFlare: 0.98, e: 'outQuad' },
    // 25.10 Fires Wave 2 triple swarm (Clones 3–5) then curves far-flank spawning Flank Clone 5B (26.75)!
    { t: 25.10, pos: [-5.30, 0.0, -0.45], pose: 'seal_onehand', facing: 0.08, eyeFlare: 1.00, e: 'outCubic' },
    { t: 25.85, pos: [-4.35, 0.0, -1.15], pose: 'dash_lean',    facing: 0.10, eyeFlare: 1.00, e: 'inQuad' },
    { t: 26.48, pos: [-3.50, 0.0, -1.40], pose: 'crouch_coil',  facing: 0.10, eyeFlare: 1.00, e: 'outQuad' },
    { t: 26.75, pos: [-3.15, 0.0, -1.08], pose: 'seal_onehand', facing: 0.08, eyeFlare: 1.00, e: 'snap' },
    // Mid-surge during #3 Breaker's 26.85 cleave & 27.00–27.60 slow-mo (at = 26.85..27.10)
    { t: 26.85, pos: [-2.85, 0.0, -0.92], pose: 'dash_lean',    facing: 0.08, eyeFlare: 1.00, e: 'outQuad' },
    { t: 27.10, pos: [-2.35, 0.0, -0.72], pose: 'dash_lean',    facing: 0.06, eyeFlare: 1.00, e: 'linear' },
    // Herded forward by #2 Twin-Blade's curving rear arc -> skids & charges straight into #3 Breaker!
    { t: 27.72, pos: [-1.45, 0.0, -0.50], pose: 'skid_brake',   facing: 0.04, eyeFlare: 0.98, e: 'outQuad' },
    { t: 28.15, pos: [-0.20, 0.0, -0.45], pose: 'windup_slash', facing: 0.04, eyeFlare: 1.00, e: 'inQuad' },
    // 28.45 Explosive blade clash against #3 Breaker's colossal greatsword!
    { t: 28.45, pos: [ 0.62, 0.0, -0.42], pose: 'slash_horiz',  facing: 0.02, eyeFlare: 1.00, e: 'whip' },
    { t: 28.76, pos: [-2.05, 1.80, 0.05], pose: 'air_flip',     facing: 0.04, eyeFlare: 0.94, arcY: 0.92, e: 'outCubic' },
    { t: 29.00, pos: [-3.65, 0.0,  0.28], pose: 'skid_brake',   facing: 0.05, eyeFlare: 0.96, e: 'outQuart' },

    // S08 (29.00–35.00s): Herded left into #4 Lancer's 29.75 rail-beam -> leads 5v4 Concurrent Brawl!
    { t: 29.00, pos: [-3.65, 0.0,  0.28], pose: 'skid_brake',   facing: 0.05, eyeFlare: 0.96 },
    { t: 29.48, pos: [-4.65, 0.0,  0.35], pose: 'guard_block',  facing: 0.06, eyeFlare: 1.00, e: 'outQuad' },
    // 29.75 Hair-raising crouch-duck directly under #4 Lancer's blinding cyan rail-beam!
    { t: 29.75, pos: [-4.85, 0.0,  0.35], pose: 'crouch_coil',  facing: 0.06, eyeFlare: 1.00, squash: 0.74, e: 'snap' },
    { t: 30.15, pos: [-4.40, 1.55, 0.45], pose: 'air_flip',     facing: 0.06, eyeFlare: 0.98, arcY: 0.75, e: 'outCubic' },
    // 30.55–31.55 Lands & fires 5 staggered vanguard clones initiating all-out 5v4 team brawl!
    { t: 30.55, pos: [-4.15, 0.0,  0.35], pose: 'seal_onehand', facing: 0.06, eyeFlare: 1.00, e: 'snap' },
    { t: 31.10, pos: [-3.35, 0.0,  0.08], pose: 'seal_onehand', facing: 0.06, eyeFlare: 1.00, e: 'outQuad' },
    { t: 31.55, pos: [-2.65, 0.0,  0.42], pose: 'dash_lean',    facing: 0.05, eyeFlare: 1.00, e: 'inQuad' },
    { t: 32.25, pos: [-1.85, 0.0,  0.22], pose: 'slash_horiz',  facing: 0.04, eyeFlare: 1.00, e: 'whip' },
    // 32.85–33.05 Trades razor sparks center with Codex weaving through the brawl!
    { t: 32.80, pos: [-1.05, 0.0,  0.14], pose: 'windup_slash', facing: 0.04, eyeFlare: 1.00, e: 'outQuad' },
    { t: 33.02, pos: [-0.45, 0.0,  0.12], pose: 'slash_horiz',  facing: 0.04, eyeFlare: 1.00, e: 'whip' },
    // 33.40 Heavy peak team clash locking blades against #3 Breaker & Codex!
    { t: 33.40, pos: [-0.82, 0.0,  0.08], pose: 'clash_lock',   facing: 0.04, eyeFlare: 1.00, e: 'whip',
      wpn: { hand: 'BOTH', pitch: 0.40, yaw: 0.16, roll: 0.10, len: 1.85 } },
    // 33.95–35.00 Continuous high-momentum backflip & late skid-brake right into Act IV (ZERO 0.6s dead pause!)
    { t: 34.12, pos: [-3.20, 1.05, 0.24], pose: 'air_flip',     facing: 0.06, eyeFlare: 0.94, arcY: 0.72, e: 'outCubic' },
    { t: 34.72, pos: [-4.95, 0.0,  0.34], pose: 'skid_brake',   facing: 0.06, eyeFlare: 0.96, e: 'outQuart' },
    { t: 35.00, pos: [-5.20, 0.0,  0.35], pose: 'guard_claude', facing: 0.06, eyeFlare: 0.96, e: 'outCubic' },
  ]);

  // --------------------------------------------------------------------------
  // CODEX (Act III: 23.00 – 35.00s -> Exact Handoff [4.80, 0, 0.00]!)
  // Constantly gliding, parrying, flicking slits & weaving center — ZERO static turret!
  // --------------------------------------------------------------------------
  const codexFn = POSES3D.makeActor(POSES3D.codexBase({
    cuts: [23.00, 29.00],
  }), [
    // Exact 23.00s Handoff from Act II: [3.60, 0.0, 0.00]
    { t: 23.00, pos: [ 3.60, 0.0,  0.00], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.94 },
    // Dynamic commander shifting behind #1 Shield & #2 Twin-Blade during Wave 1
    { t: 23.65, pos: [ 3.25, 0.0, -0.55], pose: 'guard_codex',       facing: Math.PI - 0.10, eyeFlare: 0.96, e: 'inOutSine' },
    { t: 24.35, pos: [ 2.95, 0.0,  0.55], pose: 'dash_lean',         facing: Math.PI + 0.10, eyeFlare: 0.98, wpn: CODEX_DASH_WPN, e: 'inOutCubic' },
    { t: 24.95, pos: [ 3.35, 0.0,  0.22], pose: 'halberd_sweep',     facing: Math.PI + 0.06, eyeFlare: 0.98, e: 'whip' },
    { t: 25.55, pos: [ 3.05, 0.0, -0.08], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.98, e: 'outQuad' },
    // 25.95 Parries Wave 2 Clone 3 pressing straight in!
    { t: 25.95, pos: [ 2.75, 0.0,  0.08], pose: 'halberd_parry_low', facing: Math.PI + 0.08, eyeFlare: 1.00, e: 'whip' },
    // 26.22 Steps back-right opening lane -> 26.40 snaps codex_quick_flick tearing Spatial Slit #3!
    { t: 26.22, pos: [ 3.45, 0.0,  0.28], pose: 'skid_brake',        facing: Math.PI - 0.12, eyeFlare: 1.00, wpn: CODEX_SKID_WPN, e: 'outCubic' },
    { t: 26.40, pos: [ 3.75, 0.0,  0.34], pose: 'codex_quick_flick', facing: Math.PI - 0.16, eyeFlare: 1.00, e: 'snap' },
    // Steps clear foreground-right during #3 Breaker's 26.85 cleave & slow-mo (at 26.85..27.10)
    { t: 26.85, pos: [ 4.15, 0.0,  0.72], pose: 'halberd_sweep',     facing: Math.PI - 0.10, eyeFlare: 1.00, e: 'outQuad' },
    { t: 27.10, pos: [ 3.45, 0.0,  0.38], pose: 'guard_codex',       facing: Math.PI - 0.06, eyeFlare: 0.98, e: 'linear' },
    // Directs pincer herd (27.85) then angles back-right setting up Slit #4
    { t: 27.85, pos: [ 3.18, 0.0,  0.22], pose: 'command_point',     facing: Math.PI, eyeFlare: 1.00, e: 'outCubic' },
    { t: 28.45, pos: [ 3.55, 0.0,  0.10], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.96, e: 'inOutCubic' },
    { t: 29.00, pos: [ 4.05, 0.0,  0.02], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.98, e: 'outQuad' },

    // S08 (29.00–35.00s): 29.25 Flicks Spatial Slit #4 -> Weaves center clashing Real Claude (32.8–33.6s)!
    { t: 29.00, pos: [ 4.05, 0.0,  0.02], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.98 },
    { t: 29.25, pos: [ 4.48, 0.0, -0.32], pose: 'codex_quick_flick', facing: Math.PI + 0.24, eyeFlare: 1.00, e: 'snap' },
    { t: 29.75, pos: [ 4.05, 0.0, -0.55], pose: 'command_point',     facing: Math.PI, eyeFlare: 1.00, e: 'outQuad' },
    // Weaves aggressively through center of 5v4 brawl!
    { t: 30.40, pos: [ 3.45, 0.0, -0.18], pose: 'dash_lean',         facing: Math.PI + 0.06, eyeFlare: 1.00, wpn: CODEX_DASH_WPN, e: 'inQuad' },
    { t: 31.15, pos: [ 2.45, 0.0,  0.32], pose: 'halberd_thrust',    facing: Math.PI + 0.08, eyeFlare: 1.00, e: 'whip' },
    { t: 31.95, pos: [ 2.05, 0.0, -0.14], pose: 'halberd_parry_low', facing: Math.PI - 0.06, eyeFlare: 1.00, e: 'outCubic' },
    { t: 32.60, pos: [ 1.45, 0.0,  0.22], pose: 'dash_lean',         facing: Math.PI + 0.04, eyeFlare: 1.00, wpn: CODEX_DASH_WPN, e: 'inQuad' },
    // 32.98 Sharp center halberd clash against Real Claude!
    { t: 32.98, pos: [ 0.78, 0.0,  0.16], pose: 'halberd_thrust',    facing: Math.PI + 0.04, eyeFlare: 1.00, e: 'whip' },
    // 33.40 Heavy peak team sweep alongside #3 Breaker vs Clone B3 + Real Claude!
    { t: 33.40, pos: [ 1.12, 0.0,  0.22], pose: 'halberd_sweep',     facing: Math.PI + 0.04, eyeFlare: 1.00, e: 'whip' },
    // 33.95–35.00 Smooth regal glide right into 35.10 Act IV palm-drop (zero premature dead-stop!)
    { t: 34.12, pos: [ 2.85, 0.0,  0.10], pose: 'skid_brake',        facing: Math.PI, eyeFlare: 0.96, wpn: CODEX_SKID_WPN, e: 'outCubic' },
    { t: 34.72, pos: [ 4.55, 0.0,  0.02], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.98, e: 'outCubic' },
    { t: 35.00, pos: [ 4.80, 0.0,  0.00], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.98, e: 'outQuad' },
  ]);

  // --------------------------------------------------------------------------
  // CODEX 4 PERSISTENT SPECIALISTS (ALL Grounded/Upright Athletic — ZERO inverted legs!)
  // ZERO IDLE: Every active specialist moves, flanks, intercepts & herds EVERY SECOND!
  // --------------------------------------------------------------------------

  // #1 Shield Vanguard (sp1): Act II [1.80, 0, -1.60] -> Act IV [2.40, 0, -1.80]!
  const sp1Fn = POSES3D.makeActor(POSES3D.spiritBase(0, 'shield', { cuts: [23.00, 29.00] }), [
    { t: 23.00, pos: [ 1.80, 0.0, -1.60], pose: 'shield_block',  facing: Math.PI, alpha: 1.0 },
    // Wave 1: Tightens screen -> charges forward hard-blocking Clone 1 (24.30) & bashing it apart!
    { t: 23.50, pos: [ 2.35, 0.0, -1.05], pose: 'spirit_charge', facing: Math.PI - 0.14, alpha: 1.0, e: 'inOutCubic' },
    { t: 23.95, pos: [ 1.35, 0.0, -1.40], pose: 'spirit_charge', facing: Math.PI - 0.12, alpha: 1.0, e: 'inQuad' },
    { t: 24.30, pos: [ 1.20, 0.0, -1.32], pose: 'shield_block',  facing: Math.PI - 0.14, alpha: 1.0, squash: 0.86, e: 'snap' },
    { t: 24.52, pos: [ 0.85, 0.0, -1.15], pose: 'shield_bash',   facing: Math.PI - 0.10, alpha: 1.0, squash: 1.06, e: 'whip' },
    // Wave 2: Rotates across front screen -> sprints far-left clearing #3 Breaker's lane & intercepting Clone 5B!
    { t: 25.05, pos: [ 1.75, 0.0, -0.35], pose: 'spirit_charge', facing: Math.PI - 0.08, alpha: 1.0, e: 'inOutCubic' },
    { t: 25.55, pos: [ 1.45, 0.0, -1.75], pose: 'shield_block',  facing: Math.PI - 0.18, alpha: 1.0, e: 'inOutQuad' },
    { t: 26.15, pos: [ 0.75, 0.0, -2.30], pose: 'spirit_charge', facing: Math.PI - 0.22, alpha: 1.0, e: 'inQuad' },
    { t: 26.62, pos: [-0.15, 0.0, -2.15], pose: 'spirit_charge', facing: Math.PI - 0.20, alpha: 1.0, e: 'linear' },
    // Caught mid-charge during 26.85 bw_cyan hitstop -> SMASHES Flank Clone 5B at at=27.01 (wall t=27.38 shield_clang!)
    { t: 26.85, pos: [-0.70, 0.0, -1.95], pose: 'shield_block',  facing: Math.PI - 0.18, alpha: 1.0, squash: 0.90, e: 'outQuad' },
    { t: 27.01, pos: [-1.08, 0.0, -1.82], pose: 'shield_bash',   facing: Math.PI - 0.18, alpha: 1.0, squash: 1.08, e: 'whip' },
    // Recovers weight & immediately pinches Claude's far flank during #3 Breaker's 28.45 clash!
    { t: 27.35, pos: [-0.65, 0.0, -2.05], pose: 'shield_block',  facing: Math.PI - 0.12, alpha: 1.0, e: 'outQuad' },
    { t: 27.95, pos: [ 0.35, 0.0, -1.85], pose: 'spirit_charge', facing: Math.PI - 0.14, alpha: 1.0, e: 'inOutCubic' },
    { t: 28.45, pos: [-0.45, 0.0, -1.80], pose: 'shield_block',  facing: Math.PI - 0.16, alpha: 1.0, e: 'outQuad' },
    { t: 29.00, pos: [-1.10, 0.0, -1.65], pose: 'spirit_charge', facing: Math.PI - 0.14, alpha: 1.0, e: 'inQuad' },
    // S08 Herding -> Clean Outer-Edge Split BEFORE #4 Lancer's 29.75 Rail-Beam!
    { t: 29.45, pos: [-2.35, 0.0, -1.35], pose: 'shield_bash',   facing: Math.PI - 0.16, alpha: 1.0, e: 'whip' },
    { t: 29.72, pos: [-1.65, 0.25, -2.75], pose: 'air_leap',     facing: Math.PI - 0.30, alpha: 1.0, arcY: 0.72, e: 'outExpo' },
    { t: 30.15, pos: [-0.85, 0.0, -2.55], pose: 'shield_block',  facing: Math.PI - 0.16, alpha: 1.0, e: 'outQuad' },
    // S08 5v4 Concurrent Brawl: Covers far flank -> 32.35 CLANGS & Bashes Clone B2 -> pinches 33.40 clash!
    { t: 30.85, pos: [ 0.15, 0.0, -2.15], pose: 'spirit_charge', facing: Math.PI - 0.14, alpha: 1.0, e: 'inOutQuad' },
    { t: 31.55, pos: [ 0.55, 0.0, -1.75], pose: 'shield_bash',   facing: Math.PI - 0.18, alpha: 1.0, e: 'whip' },
    { t: 32.05, pos: [-0.05, 0.0, -1.55], pose: 'spirit_charge', facing: Math.PI - 0.14, alpha: 1.0, e: 'inQuad' },
    { t: 32.35, pos: [-0.25, 0.0, -1.35], pose: 'shield_block',  facing: Math.PI - 0.12, alpha: 1.0, squash: 0.84, e: 'snap' },
    { t: 32.68, pos: [-0.45, 0.0, -1.38], pose: 'shield_bash',   facing: Math.PI - 0.12, alpha: 1.0, squash: 1.08, e: 'whip' },
    { t: 33.35, pos: [ 0.35, 0.0, -1.75], pose: 'spirit_charge', facing: Math.PI - 0.10, alpha: 1.0, e: 'inOutCubic' },
    { t: 33.95, pos: [ 1.15, 0.0, -1.94], pose: 'spirit_charge', facing: Math.PI - 0.08, alpha: 1.0, e: 'outQuad' },
    // Smooth decelerating slide across 34.0–35.0s into EXACT Act IV handoff [2.40, 0.0, -1.80]!
    { t: 34.68, pos: [ 2.18, 0.0, -1.83], pose: 'shield_block',  facing: Math.PI - 0.02, alpha: 1.0, e: 'outCubic' },
    { t: 35.00, pos: [ 2.40, 0.0, -1.80], pose: 'shield_block',  facing: Math.PI, alpha: 1.0, e: 'outQuad' },
  ]);

  // #2 Twin-Blade Striker (sp2): Act II [2.20, 0, 1.80] -> Act IV [2.90, 0, 2.20]!
  const sp2Fn = POSES3D.makeActor(POSES3D.spiritBase(1, 'twinblade', { cuts: [23.00, 29.00] }), [
    { t: 23.00, pos: [ 2.20, 0.0,  1.80], pose: 'twin_flurry', facing: Math.PI, alpha: 1.0 },
    // Wave 1: Carves foreground flank -> snaps back blocking & shredding Clone 2 (24.78 -> 24.92 poof)!
    { t: 23.55, pos: [ 1.30, 0.0,  2.35], pose: 'dash_lean',   facing: Math.PI + 0.18, alpha: 1.0, e: 'inOutCubic' },
    { t: 24.15, pos: [ 1.95, 0.0,  1.85], pose: 'twin_flurry', facing: Math.PI + 0.14, alpha: 1.0, e: 'inQuad' },
    { t: 24.78, pos: [ 1.85, 0.0,  1.48], pose: 'guard_block', facing: Math.PI + 0.16, alpha: 1.0, squash: 0.88, e: 'snap' },
    { t: 24.98, pos: [ 1.45, 0.18, 1.92], pose: 'twin_launch', facing: Math.PI + 0.14, alpha: 1.0, e: 'whip' },
    // Wave 2: Slices outer flank forcing Clone 5 inward into #3 Breaker's cleave -> curves behind Claude!
    { t: 25.55, pos: [ 1.05, 0.0,  2.55], pose: 'dash_lean',   facing: Math.PI + 0.20, alpha: 1.0, e: 'inQuad' },
    { t: 26.20, pos: [ 0.15, 0.0,  2.75], pose: 'twin_flurry', facing: Math.PI + 0.28, alpha: 1.0, e: 'whip' },
    { t: 26.68, pos: [-0.85, 0.0,  2.35], pose: 'dash_lean',   facing: Math.PI + 0.22, alpha: 1.0, e: 'inQuad' },
    // Fast curving arc behind Claude during slow-mo & catchup -> herds Claude into #3 Breaker's 28.45 clash!
    { t: 26.85, pos: [-1.25, 0.0,  2.15], pose: 'dash_lean',   facing: Math.PI + 0.20, alpha: 1.0, e: 'linear' },
    { t: 27.08, pos: [-2.30, 0.0,  1.85], pose: 'dash_lean',   facing: Math.PI + 0.35, alpha: 1.0, e: 'outQuad' },
    { t: 27.60, pos: [-3.35, 0.0,  0.85], pose: 'twin_flurry', facing: 0.38, alpha: 1.0, e: 'inOutCubic' },
    { t: 28.05, pos: [-2.45, 0.0,  0.45], pose: 'twin_launch', facing: 0.24, alpha: 1.0, e: 'whip' },
    { t: 28.45, pos: [-1.55, 0.0,  0.95], pose: 'twin_flurry', facing: 0.52, alpha: 1.0, e: 'inOutQuad' },
    { t: 29.00, pos: [-2.35, 0.0,  1.55], pose: 'dash_lean',   facing: Math.PI + 0.35, alpha: 1.0, e: 'inQuad' },
    // S08 Herding -> Clean Outer-Edge Foreground Split BEFORE #4 Lancer's 29.75 Rail-Beam!
    { t: 29.45, pos: [-3.20, 0.0,  1.30], pose: 'twin_flurry', facing: Math.PI + 0.24, alpha: 1.0, e: 'whip' },
    { t: 29.72, pos: [-2.15, 0.35, 3.15], pose: 'twin_launch', facing: Math.PI + 0.35, alpha: 1.0, arcY: 0.78, e: 'outExpo' },
    { t: 30.15, pos: [-0.95, 0.0,  2.75], pose: 'dash_lean',   facing: Math.PI + 0.16, alpha: 1.0, e: 'outQuad' },
    // S08 5v4 Concurrent Brawl: 31.35 Shreds Clone B1 -> harasses Claude -> flanks 33.40 peak clash!
    { t: 30.80, pos: [ 0.95, 0.0,  2.15], pose: 'dash_lean',   facing: Math.PI + 0.14, alpha: 1.0, e: 'inQuad' },
    { t: 31.35, pos: [ 0.38, 0.0,  1.65], pose: 'twin_flurry', facing: Math.PI + 0.18, alpha: 1.0, e: 'whip' },
    { t: 31.78, pos: [ 0.18, 0.24, 1.72], pose: 'twin_launch', facing: Math.PI + 0.15, alpha: 1.0, e: 'whip' },
    { t: 32.35, pos: [-1.05, 0.0,  2.20], pose: 'dash_lean',   facing: Math.PI + 0.28, alpha: 1.0, e: 'inOutCubic' },
    { t: 32.90, pos: [-0.15, 0.0,  1.35], pose: 'twin_flurry', facing: Math.PI + 0.18, alpha: 1.0, e: 'inQuad' },
    { t: 33.40, pos: [ 0.55, 0.0,  1.40], pose: 'twin_launch', facing: Math.PI + 0.14, alpha: 1.0, e: 'whip' },
    { t: 33.98, pos: [ 1.55, 0.0,  2.02], pose: 'dash_lean',   facing: Math.PI + 0.08, alpha: 1.0, e: 'outCubic' },
    // Smooth decelerating slide across 34.0–35.0s into EXACT Act IV handoff [2.90, 0.0, 2.20]!
    { t: 34.68, pos: [ 2.66, 0.0,  2.16], pose: 'twin_flurry', facing: Math.PI + 0.02, alpha: 1.0, e: 'outCubic' },
    { t: 35.00, pos: [ 2.90, 0.0,  2.20], pose: 'twin_flurry', facing: Math.PI, alpha: 1.0, e: 'outQuad' },
  ]);

  // #3 Heavy Breaker (sp3): Bursts from 26.40 Slit #3 -> ONE-SWING DUAL CLEAVE (26.85) -> Act IV [5.80, 0, -2.50]!
  const sp3Fn = POSES3D.makeActor(POSES3D.spiritBase(2, 'breaker', { cuts: [26.42, 29.00] }), [
    { t: 26.40, pos: [ 3.05, 0.0, -0.88], pose: 'spirit_guard',        facing: Math.PI - 0.12, alpha: 0.0,  portalEmergence: 0.0 },
    { t: 26.48, pos: [ 2.95, 0.0, -0.80], pose: 'spirit_charge',       facing: Math.PI - 0.10, alpha: 0.96, portalEmergence: 0.60, cut: true },
    // 26.85 MONSTROUS HORIZONTAL GREATSWORD CLEAVE slicing Clones 4 & 5 in ONE swing (bw_cyan hitstop)!
    { t: 26.85, pos: [ 2.38, 0.0, -0.25], pose: 'breaker_cleave',      facing: Math.PI + 0.10, alpha: 1.0,  portalEmergence: 1.0, squash: 1.12, e: 'whip' },
    // Heavy momentum follow-through across 27.00–27.60 slow-mo (at 26.85..27.10) -> re-cocks blade!
    { t: 27.10, pos: [ 1.92, 0.0, -0.58], pose: 'breaker_cleave',      facing: Math.PI + 0.14, alpha: 1.0,  portalEmergence: 1.0, e: 'outQuad' },
    { t: 27.72, pos: [ 2.45, 0.0, -0.68], pose: 'spirit_ready_unison', facing: Math.PI + 0.04, alpha: 1.0,  portalEmergence: 1.0, e: 'inOutCubic' },
    // 28.45 Heavy greatsword clash meeting herded Real Claude head-on!
    { t: 28.45, pos: [ 1.88, 0.0, -0.45], pose: 'breaker_cleave',      facing: Math.PI + 0.04, alpha: 1.0,  portalEmergence: 1.0, e: 'whip' },
    { t: 29.00, pos: [ 0.65, 0.0, -0.55], pose: 'spirit_charge',       facing: Math.PI - 0.06, alpha: 1.0,  portalEmergence: 1.0, e: 'inQuad' },
    // S08 Herding -> Clean Outer-Edge Far Split BEFORE #4 Lancer's 29.75 Rail-Beam!
    { t: 29.45, pos: [-0.95, 0.0, -0.25], pose: 'breaker_cleave',      facing: Math.PI - 0.04, alpha: 1.0,  portalEmergence: 1.0, e: 'whip' },
    { t: 29.72, pos: [ 0.35, 0.20, -2.35], pose: 'air_leap',           facing: Math.PI - 0.22, alpha: 1.0,  portalEmergence: 1.0, arcY: 0.65, e: 'outExpo' },
    { t: 30.18, pos: [ 1.25, 0.0, -2.10], pose: 'spirit_guard',        facing: Math.PI - 0.14, alpha: 1.0,  portalEmergence: 1.0, e: 'outQuad' },
    // S08 5v4 Concurrent Brawl: 31.65 EARLY CLEAVE smashing Clone B4 -> 33.40 PEAK CLASH vs Clone B3 + Claude!
    { t: 30.90, pos: [ 1.95, 0.0, -1.65], pose: 'spirit_charge',       facing: Math.PI - 0.10, alpha: 1.0,  portalEmergence: 1.0, e: 'inOutQuad' },
    { t: 31.35, pos: [ 1.55, 0.0, -1.35], pose: 'spirit_ready_unison', facing: Math.PI - 0.08, alpha: 1.0,  portalEmergence: 1.0, e: 'outQuad' },
    { t: 31.65, pos: [ 1.32, 0.0, -1.12], pose: 'breaker_cleave',      facing: Math.PI - 0.06, alpha: 1.0,  portalEmergence: 1.0, e: 'whip' },
    { t: 32.30, pos: [ 2.25, 0.0, -0.85], pose: 'spirit_charge',       facing: Math.PI - 0.08, alpha: 1.0,  portalEmergence: 1.0, e: 'inOutCubic' },
    { t: 32.90, pos: [ 1.60, 0.0, -0.70], pose: 'spirit_ready_unison', facing: Math.PI - 0.08, alpha: 1.0,  portalEmergence: 1.0, e: 'outQuad' },
    { t: 33.40, pos: [ 0.82, 0.0, -0.52], pose: 'breaker_cleave',      facing: Math.PI - 0.08, alpha: 1.0,  portalEmergence: 1.0, e: 'whip' },
    { t: 33.95, pos: [ 2.85, 0.0, -1.35], pose: 'air_leap',            facing: Math.PI - 0.05, alpha: 1.0, portalEmergence: 1.0, arcY: 0.72, e: 'outCubic' },
    // Smooth decelerating slide across 34.0–35.0s into EXACT Act IV handoff [5.80, 0.0, -2.50]!
    { t: 34.68, pos: [ 5.25, 0.0, -2.28], pose: 'spirit_charge',       facing: Math.PI - 0.02, alpha: 1.0, portalEmergence: 1.0, e: 'outCubic' },
    { t: 35.00, pos: [ 5.80, 0.0, -2.50], pose: 'spirit_guard',        facing: Math.PI, alpha: 1.0, portalEmergence: 1.0, e: 'outQuad' },
  ]);

  // #4 Rail Lancer (sp4): Bursts from 29.25 Slit #4 -> 29.75 RAIL BEAM -> Active Strafing & 32.95 Mid-Air Snipe -> Act IV [6.50, 0, 1.80]!
  const sp4Fn = POSES3D.makeActor(POSES3D.spiritBase(3, 'lancer', { cuts: [29.26] }), [
    { t: 29.25, pos: [ 6.25, 0.0, 1.65], pose: 'lancer_snipe',  facing: Math.PI + 0.12, alpha: 0.0,  portalEmergence: 0.0 },
    { t: 29.34, pos: [ 6.18, 0.0, 1.63], pose: 'lancer_snipe',  facing: Math.PI + 0.12, alpha: 0.96, portalEmergence: 0.62, cut: true },
    // Steps briskly into sniper lock -> 29.75 SUPERSONIC RAIL-BEAM kickback!
    { t: 29.65, pos: [ 5.88, 0.0, 1.56], pose: 'lancer_snipe',  facing: Math.PI + 0.12, alpha: 1.0,  portalEmergence: 1.0, e: 'outCubic' },
    { t: 29.75, pos: [ 6.24, 0.0, 1.65], pose: 'lancer_snipe',  facing: Math.PI + 0.12, alpha: 1.0,  portalEmergence: 1.0, squash: 0.90, e: 'snap' },
    // ZERO sniper-turret idling! Immediately strafes forward-right tracking 5v4 brawl!
    { t: 30.35, pos: [ 5.45, 0.0, 2.35], pose: 'spirit_charge', facing: Math.PI + 0.18, alpha: 1.0,  portalEmergence: 1.0, e: 'inOutQuad' },
    { t: 31.05, pos: [ 4.55, 0.0, 2.75], pose: 'dash_lean',     facing: Math.PI + 0.22, alpha: 1.0,  portalEmergence: 1.0, wpn: LANCER_STRAFE_WPN, e: 'inOutCubic' },
    { t: 31.70, pos: [ 3.85, 0.0, 2.30], pose: 'lancer_snipe',  facing: Math.PI + 0.20, alpha: 1.0,  portalEmergence: 1.0, e: 'outQuad' },
    { t: 32.35, pos: [ 4.75, 0.0, 2.65], pose: 'spirit_charge', facing: Math.PI + 0.16, alpha: 1.0,  portalEmergence: 1.0, e: 'inOutCubic' },
    // 32.95 Locks upward rail-lance & SNIPES airborne Clone B5 mid-air (32.95 rail_shot -> 33.15 clone_poof)!
    { t: 32.85, pos: [ 4.55, 0.0, 2.15], pose: 'lancer_snipe',  facing: Math.PI + 0.08, alpha: 1.0,  portalEmergence: 1.0, wpn: LANCER_AA_WPN, e: 'outQuad' },
    { t: 32.95, pos: [ 4.82, 0.0, 2.22], pose: 'lancer_snipe',  facing: Math.PI + 0.08, alpha: 1.0,  portalEmergence: 1.0, wpn: LANCER_AA_WPN, squash: 0.90, e: 'snap' },
    { t: 33.55, pos: [ 4.65, 0.0, 1.92], pose: 'spirit_charge', facing: Math.PI + 0.06, alpha: 1.0,  portalEmergence: 1.0, e: 'inOutQuad' },
    { t: 34.05, pos: [ 5.45, 0.0, 1.92], pose: 'dash_lean',     facing: Math.PI + 0.05, alpha: 1.0,  portalEmergence: 1.0, wpn: LANCER_STRAFE_WPN, e: 'outCubic' },
    // Smooth decelerating slide across 34.0–35.0s into EXACT Act IV handoff [6.50, 0.0, 1.80]!
    { t: 34.68, pos: [ 6.28, 0.0, 1.82], pose: 'spirit_charge', facing: Math.PI + 0.02, alpha: 1.0,  portalEmergence: 1.0, e: 'outCubic' },
    { t: 35.00, pos: [ 6.50, 0.0, 1.80], pose: 'lancer_snipe',  facing: Math.PI, alpha: 1.0, portalEmergence: 1.0, e: 'outQuad' },
  ]);

  // --------------------------------------------------------------------------
  // 11 FEROCIOUS *COMBAT GODS* PHANTOM ASSASSIN CLONES (v4 Overhaul!)
  // Wave 1 (2: c1, c2) -> Wave 2 (4: c3, c4, c5, c5b) -> 5v4 Brawl (5: c6–c10!)
  // ZERO conveyor-belt lineups, ZERO slow 2-pose drifting statues:
  // Every clone attacks along a widely separated 360° curved 3D vector at
  // 8.5–16+ u/s with a bespoke 5-to-8-stage martial-arts keyframe arc!
  // --------------------------------------------------------------------------
  const CLONE_SPECS = [
    // --- WAVE 1 (2 clones: 23.60, 23.80) ---
    {
      id: 'c1', seed: 3101,
      tSpawn: 23.60, tStrike: 24.30, tPoof: 24.45, poofScale: 1.25,
      targetPos: [1.20, 0.0, -1.32],
      waypoints: [
        { t: 23.60, pos: [-6.40, 0.00, -1.20], pose: 'crouch_coil',     squash: 0.78 },
        { t: 23.70, pos: [-5.55, 0.00, -1.75], pose: 'dash_lean',       e: 'outQuad' },
        { t: 23.92, pos: [-2.85, 0.00, -2.25], pose: 'dash_lean',       e: 'linear' },
        { t: 24.12, pos: [-0.85, 0.00, -1.65], pose: 'windup_slash',    e: 'inQuad' },
        { t: 24.30, pos: [ 0.52, 0.00, -1.30], pose: 'clone_lunge_low', squash: 1.18, e: 'inQuad', strike: true },
        { t: 24.45, pos: [ 0.95, 0.35, -1.10], pose: 'recoil_hit',      alpha: 0.85, dissolve: 0.48, e: 'outQuad' },
        { t: 24.59, pos: [ 1.15, 0.45, -1.00], pose: 'recoil_hit',      alpha: 0.00, dissolve: 1.00, e: 'outExpo' },
      ],
    },
    {
      id: 'c2', seed: 3102,
      tSpawn: 23.80, tStrike: 24.78, tPoof: 24.92, poofScale: 1.25,
      targetPos: [1.85, 0.0, 1.48],
      waypoints: [
        { t: 23.80, pos: [-6.20, 0.00,  3.80], pose: 'crouch_coil',    squash: 0.76 },
        { t: 24.02, pos: [-4.10, 0.35,  4.10], pose: 'dash_lean',      e: 'outQuad' },
        { t: 24.22, pos: [-2.10, 1.55,  3.45], pose: 'air_leap',       arcY: 0.45, e: 'outCubic' },
        { t: 24.44, pos: [-0.45, 2.15,  2.55], pose: 'air_flip',       arcY: 0.35, e: 'linear' },
        { t: 24.62, pos: [ 0.45, 1.15,  1.90], pose: 'windup_slash',   e: 'inQuad' },
        { t: 24.78, pos: [ 1.12, 0.35,  1.50], pose: 'spin_heel_kick', squash: 1.16, e: 'inQuad', strike: true },
        { t: 24.92, pos: [ 1.52, 0.65,  1.25], pose: 'recoil_hit',     alpha: 0.85, dissolve: 0.48, e: 'outQuad' },
        { t: 25.06, pos: [ 1.72, 0.75,  1.15], pose: 'recoil_hit',     alpha: 0.00, dissolve: 1.00, e: 'outExpo' },
      ],
    },

    // --- WAVE 2 (3+1 clones: 25.10, 25.25, 25.40, 26.75 — c4 & c5 cleaved in ONE swing by #3 Breaker at 26.85!) ---
    {
      id: 'c3', seed: 3103,
      tSpawn: 25.10, tStrike: 25.95, tPoof: 26.10, poofScale: 1.28,
      targetPos: [2.75, 0.0, 0.08],
      waypoints: [
        { t: 25.10, pos: [-6.20, 0.00,  0.30], pose: 'crouch_coil',  squash: 0.76 },
        { t: 25.24, pos: [-4.85, 0.00,  0.55], pose: 'dash_lean',    e: 'outQuad' },
        { t: 25.56, pos: [-1.55, 0.00,  0.60], pose: 'dash_lean',    e: 'linear' },
        { t: 25.78, pos: [ 0.75, 0.00,  0.25], pose: 'windup_slash', e: 'inQuad' },
        { t: 25.95, pos: [ 2.02, 0.00,  0.10], pose: 'slash_horiz',  squash: 1.16, e: 'inQuad', strike: true },
        { t: 26.10, pos: [ 2.38, 0.32, -0.18], pose: 'recoil_hit',   alpha: 0.85, dissolve: 0.48, e: 'outQuad' },
        { t: 26.24, pos: [ 2.55, 0.42, -0.32], pose: 'recoil_hit',   alpha: 0.00, dissolve: 1.00, e: 'outExpo' },
      ],
    },
    {
      id: 'c4', seed: 3104,
      tSpawn: 25.25, tStrike: 26.85, tPoof: 27.02, atPoof: 26.94, poofScale: 1.65, bigHit: true,
      targetPos: [2.38, 0.0, -0.25],
      waypoints: [
        { t: 25.25, pos: [-8.20, 0.00, -4.60], pose: 'crouch_coil',  squash: 0.76 },
        { t: 25.44, pos: [-6.45, 0.00, -4.95], pose: 'dash_lean',    e: 'outQuad' },
        { t: 25.88, pos: [-2.20, 0.00, -4.85], pose: 'dash_lean',    e: 'linear' },
        { t: 26.12, pos: [ 0.45, 0.25, -4.15], pose: 'air_leap',     arcY: 0.55, e: 'outCubic' },
        { t: 26.38, pos: [ 2.05, 1.95, -2.80], pose: 'air_flip',     arcY: 0.45, e: 'linear' },
        { t: 26.64, pos: [ 1.72, 1.10, -1.55], pose: 'windup_slash', e: 'inQuad' },
        { t: 26.85, pos: [ 1.48, 0.10, -0.62], pose: 'slash_down',   squash: 1.14, e: 'inQuad', strike: true },
        { t: 26.94, pos: [ 1.15, 0.48, -1.25], pose: 'recoil_hit',   alpha: 0.85, dissolve: 0.48, e: 'outQuad' },
        { t: 27.08, pos: [ 0.85, 0.65, -1.70], pose: 'recoil_hit',   alpha: 0.00, dissolve: 1.00, e: 'outExpo' },
      ],
    },
    {
      id: 'c5', seed: 3105,
      tSpawn: 25.40, tStrike: 26.85, tPoof: 27.02, atPoof: 26.94, poofScale: 1.65, bigHit: true,
      targetPos: [2.38, 0.0, -0.25],
      waypoints: [
        { t: 25.40, pos: [-7.80, 0.20,  4.65], pose: 'crouch_coil',      squash: 0.76 },
        { t: 25.60, pos: [-5.85, 0.00,  4.75], pose: 'dash_lean',        e: 'outQuad' },
        { t: 25.92, pos: [-2.45, 0.90,  4.35], pose: 'air_leap',         arcY: 0.50, e: 'outCubic' },
        { t: 26.22, pos: [-0.10, 2.45,  3.50], pose: 'air_flip',         arcY: 0.45, e: 'linear' },
        { t: 26.58, pos: [ 1.15, 1.65,  1.85], pose: 'windup_slash',     e: 'inQuad' },
        { t: 26.85, pos: [ 1.62, 0.15,  0.52], pose: 'clone_drop_slash', squash: 1.16, e: 'inQuad', strike: true },
        { t: 26.94, pos: [ 1.95, 0.55,  1.10], pose: 'recoil_hit',       alpha: 0.85, dissolve: 0.48, e: 'outQuad' },
        { t: 27.08, pos: [ 2.20, 0.72,  1.50], pose: 'recoil_hit',       alpha: 0.00, dissolve: 1.00, e: 'outExpo' },
      ],
    },
    // Concurrent Flank Clone 5B: supersonic far-flank ambush -> SMASHED by #1 Shield at t=27.38 (at=27.01)!
    {
      id: 'c5b', seed: 3155,
      tSpawn: 26.75, tStrike: 27.38, tPoof: 27.52,
      atSpawn: 26.75, atStrike: 27.01, atPoof: 27.07,
      poofScale: 1.38, shieldHit: true,
      targetPos: [-1.08, 0.0, -1.82],
      waypoints: [
        { t: 26.75, pos: [-6.60, 0.00, -2.85], pose: 'crouch_coil',     squash: 0.76 },
        { t: 26.81, pos: [-5.10, 0.00, -2.65], pose: 'dash_lean',       e: 'outQuad' },
        { t: 26.88, pos: [-3.55, 0.00, -2.28], pose: 'dash_lean',       e: 'linear' },
        { t: 26.95, pos: [-2.45, 0.00, -1.98], pose: 'windup_slash',    e: 'inQuad' },
        { t: 27.01, pos: [-1.70, 0.00, -1.78], pose: 'clone_lunge_low', squash: 1.18, e: 'inQuad', strike: true },
        { t: 27.07, pos: [-2.22, 0.35, -1.92], pose: 'recoil_hit',      alpha: 0.85, dissolve: 0.48, e: 'outQuad' },
        { t: 27.20, pos: [-2.58, 0.48, -2.02], pose: 'recoil_hit',      alpha: 0.00, dissolve: 1.00, e: 'outExpo' },
      ],
    },

    // --- S08 5v4 CONCURRENT TEAM BRAWL (5 widely spread 360° phantom assassins: c6–c10!) ---
    {
      id: 'c6', seed: 3106, // B1 -> 31.35 clash vs #2 Twin-Blade -> 31.85 poof
      tSpawn: 30.55, tStrike: 31.35, tPoof: 31.85, poofScale: 1.35,
      targetPos: [0.38, 0.0, 1.65],
      waypoints: [
        { t: 30.55, pos: [-7.20, 0.00,  3.15], pose: 'crouch_coil',  squash: 0.76 },
        { t: 30.68, pos: [-5.95, 0.00,  3.25], pose: 'dash_lean',    e: 'outQuad' },
        { t: 30.92, pos: [-3.35, 0.00,  2.85], pose: 'dash_lean',    e: 'linear' },
        { t: 31.14, pos: [-1.30, 0.00,  2.08], pose: 'windup_slash', e: 'inQuad' },
        { t: 31.35, pos: [-0.30, 0.00,  1.62], pose: 'slash_horiz',  squash: 1.16, e: 'inQuad', strike: true },
        { t: 31.58, pos: [-0.08, 0.22,  1.48], pose: 'slash_upper',  e: 'outQuad' },
        { t: 31.85, pos: [-0.65, 0.55,  1.88], pose: 'recoil_hit',   alpha: 0.85, dissolve: 0.48, e: 'outQuad' },
        { t: 31.99, pos: [-0.95, 0.65,  2.05], pose: 'recoil_hit',   alpha: 0.00, dissolve: 1.00, e: 'outExpo' },
      ],
    },
    {
      id: 'c7', seed: 3107, // B2 -> 32.35 shield_clang vs #1 Shield -> 32.75 poof (wide rear-rim flank!)
      tSpawn: 30.70, tStrike: 32.35, tPoof: 32.75, poofScale: 1.40, shieldHit: true,
      targetPos: [-0.25, 0.0, -1.35],
      waypoints: [
        { t: 30.70, pos: [-10.60, 0.00, -4.40], pose: 'crouch_coil',  squash: 0.76 },
        { t: 30.88, pos: [ -8.90, 0.00, -5.00], pose: 'dash_lean',    e: 'outQuad' },
        { t: 31.26, pos: [ -5.10, 0.00, -5.30], pose: 'dash_lean',    e: 'linear' },
        { t: 31.64, pos: [ -1.60, 0.20, -4.65], pose: 'air_leap',     arcY: 0.55, e: 'outCubic' },
        { t: 31.95, pos: [  0.15, 2.05, -3.10], pose: 'air_flip',     arcY: 0.45, e: 'linear' },
        { t: 32.16, pos: [ -0.45, 1.05, -2.05], pose: 'windup_slash', e: 'inQuad' },
        { t: 32.35, pos: [ -0.95, 0.00, -1.35], pose: 'flying_punch', squash: 1.18, e: 'inQuad', strike: true },
        { t: 32.56, pos: [ -1.28, 0.25, -1.52], pose: 'skid_brake',   e: 'outQuad' },
        { t: 32.75, pos: [ -1.75, 0.55, -1.75], pose: 'recoil_hit',   alpha: 0.85, dissolve: 0.48, e: 'outQuad' },
        { t: 32.89, pos: [ -2.05, 0.68, -1.90], pose: 'recoil_hit',   alpha: 0.00, dissolve: 1.00, e: 'outExpo' },
      ],
    },
    {
      id: 'c8', seed: 3108, // B3 -> 33.40 clash_big vs #3 Breaker + Codex -> 33.80 poof (360° double-vault finisher!)
      tSpawn: 30.85, tStrike: 33.40, tPoof: 33.80, poofScale: 1.50, bigHit: true,
      targetPos: [0.82, 0.0, -0.52],
      waypoints: [
        { t: 30.85, pos: [-10.80, 0.00,  2.80], pose: 'crouch_coil',  squash: 0.76 },
        { t: 31.08, pos: [ -9.00, 0.00,  4.05], pose: 'dash_lean',    e: 'outQuad' },
        { t: 31.42, pos: [ -6.30, 0.00,  5.25], pose: 'dash_lean',    e: 'linear' },
        { t: 31.78, pos: [ -3.20, 0.00,  5.55], pose: 'dash_lean',    e: 'linear' },
        { t: 32.12, pos: [ -0.45, 0.15,  4.65], pose: 'air_leap',     arcY: 0.65, e: 'outCubic' },
        { t: 32.48, pos: [  1.65, 2.25,  3.15], pose: 'air_flip',     arcY: 0.50, e: 'linear' },
        { t: 32.78, pos: [  1.45, 0.10,  1.55], pose: 'rock_kickoff', e: 'outQuad' },
        { t: 33.00, pos: [  0.85, 2.55,  0.55], pose: 'air_flip',     arcY: 0.45, e: 'outCubic' },
        { t: 33.20, pos: [  0.42, 1.85,  0.02], pose: 'windup_slash', e: 'inQuad' },
        { t: 33.40, pos: [  0.12, 0.00, -0.35], pose: 'slash_down',   squash: 1.18, e: 'inQuad', strike: true },
        { t: 33.60, pos: [ -0.28, 0.32, -0.42], pose: 'clash_lock',   e: 'outQuad' },
        { t: 33.80, pos: [ -0.95, 0.72, -0.68], pose: 'recoil_hit',   alpha: 0.85, dissolve: 0.48, e: 'outQuad' },
        { t: 33.94, pos: [ -1.35, 0.85, -0.82], pose: 'recoil_hit',   alpha: 0.00, dissolve: 1.00, e: 'outExpo' },
      ],
    },
    {
      id: 'c9', seed: 3109, // B4 -> 31.65 early clash vs #3 Breaker -> 32.05 poof (razor-fast 11.5 u/s missile!)
      tSpawn: 31.10, tStrike: 31.65, tPoof: 32.05, poofScale: 1.36,
      targetPos: [1.32, 0.0, -1.12],
      waypoints: [
        { t: 31.10, pos: [-5.60, 0.00, -2.40], pose: 'crouch_coil',  squash: 0.75 },
        { t: 31.18, pos: [-4.60, 0.00, -2.35], pose: 'dash_lean',    e: 'outQuad' },
        { t: 31.36, pos: [-2.35, 0.00, -1.95], pose: 'dash_lean',    e: 'linear' },
        { t: 31.50, pos: [-0.65, 0.00, -1.45], pose: 'windup_slash', e: 'inQuad' },
        { t: 31.65, pos: [ 0.58, 0.00, -1.12], pose: 'slash_horiz',  squash: 1.18, e: 'inQuad', strike: true },
        { t: 31.86, pos: [ 0.32, 0.30, -1.40], pose: 'guard_block',  e: 'outQuad' },
        { t: 32.05, pos: [-0.25, 0.55, -1.75], pose: 'recoil_hit',   alpha: 0.85, dissolve: 0.48, e: 'outQuad' },
        { t: 32.19, pos: [-0.60, 0.68, -1.95], pose: 'recoil_hit',   alpha: 0.00, dissolve: 1.00, e: 'outExpo' },
      ],
    },
    {
      id: 'c10', seed: 3110, // B5 -> 32.95 sniped MID-AIR by #4 Lancer's anti-air railBeam -> 33.15 poof!
      tSpawn: 31.55, tStrike: 32.95, tPoof: 33.15, poofScale: 1.45, railSniped: true,
      targetPos: [4.82, 0.0, 2.22],
      waypoints: [
        { t: 31.55, pos: [-8.60, 0.15,  5.10], pose: 'crouch_coil',      squash: 0.76 },
        { t: 31.74, pos: [-6.90, 0.00,  4.95], pose: 'dash_lean',        e: 'outQuad' },
        { t: 32.02, pos: [-4.20, 0.00,  4.35], pose: 'dash_lean',        e: 'linear' },
        { t: 32.32, pos: [-1.95, 2.35,  3.25], pose: 'air_leap',         arcY: 0.55, e: 'outCubic' },
        { t: 32.62, pos: [-0.65, 3.15,  2.35], pose: 'air_flip',         arcY: 0.40, e: 'linear' },
        { t: 32.80, pos: [-0.10, 2.65,  1.95], pose: 'windup_slash',     e: 'inQuad' },
        { t: 32.95, pos: [ 0.25, 2.05,  1.65], pose: 'clone_drop_slash', squash: 1.18, e: 'inQuad', strike: true },
        { t: 33.15, pos: [-0.45, 2.60,  1.95], pose: 'knockback_tumble', alpha: 0.85, dissolve: 0.48, e: 'outExpo' },
        { t: 33.29, pos: [-0.85, 2.85,  2.15], pose: 'knockback_tumble', alpha: 0.00, dissolve: 1.00, e: 'outExpo' },
      ],
    },
  ];

  const CLONE_ACTORS = CLONE_SPECS.map((sp) => {
    const wps = sp.waypoints;
    const aSpawn = sp.atSpawn != null ? sp.atSpawn : sp.tSpawn;
    const aStrike = sp.atStrike != null ? sp.atStrike : sp.tStrike;
    const aPoof = sp.atPoof != null ? sp.atPoof : sp.tPoof;
    const strikeWp = wps.find((w) => w.strike) || wps[wps.length - 3];
    const spawnPos = wps[0].pos;
    const strikePos = strikeWp.pos;
    const strikeIdx = wps.indexOf(strikeWp);

    // Compute dynamic curved-tangent facing per waypoint so every clone leans naturally into its 360° arc!
    const keys = [];
    for (let i = 0; i < wps.length; i++) {
      const w = wps[i];
      let face;
      if (w.facing != null) {
        face = w.facing;
      } else if (i >= strikeIdx && sp.targetPos) {
        face = POSES3D.facingBetween(strikePos, sp.targetPos);
      } else if (i + 1 < wps.length) {
        face = POSES3D.facingBetween(w.pos, wps[i + 1].pos);
      } else {
        face = POSES3D.facingBetween(wps[Math.max(0, i - 1)].pos, w.pos);
      }

      if (i === 0) {
        keys.push({
          t: aSpawn - 0.02, pos: w.pos, pose: w.pose, facing: face,
          alpha: 0.0, dissolve: 0.0, squash: w.squash != null ? w.squash : 1.0,
        });
      }
      keys.push({
        t: w.t,
        pos: w.pos,
        pose: w.pose,
        facing: face,
        arcY: w.arcY || 0,
        squash: w.squash != null ? w.squash : 1.0,
        alpha: w.alpha != null ? w.alpha : (i === 0 ? 0.94 : 0.97),
        dissolve: w.dissolve != null ? w.dissolve : 0.0,
        e: w.e || 'linear',
        cut: i === 0,
      });
    }

    const fn = POSES3D.makeActor(POSES3D.cloneBase(sp.id, { cuts: [aSpawn] }), keys);
    return {
      id: sp.id,
      fn,
      spec: Object.assign({}, sp, { spawnPos, strikePos, aSpawn, aStrike, aPoof }),
    };
  });

  // --------------------------------------------------------------------------
  // CAMERA CHOREOGRAPHY (Concurrent Multi-Unit Visibility + Exact Pass-1 Lancer Bounds!)
  // --------------------------------------------------------------------------
  function buildCamera(t, at, trauma) {
    let cam;
    if (t < 24.05) {
      // S07A Starburst flash & Wave 1 clone launch!
      const u = M3.E.inOutCubic(M3.inv(23.00, 24.05, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-2.8, 1.22, 6.2], [-3.4, 1.35, 5.6], u),
        target: M3.lerp3([-6.2, 1.35, 0.35], [-4.4, 1.32, 0.25], u),
        fov: M3.lerp(45, 42, u),
        roll: M3.lerp(-0.07, 0.05, u),
      });
    } else if (t < 26.25) {
      // S07B Dynamic low chase framing ALL 3 Codex units (#1 Shield, #2 Twin-Blade & Codex) vs Waves 1–2!
      const u = M3.inv(24.05, 26.25, t);
      const ang = -0.42 + u * 1.18;
      const rad = M3.lerp(6.9, 6.1, u);
      cam = CAM3D.make({
        pos: [1.8 + Math.sin(ang) * rad, 1.28 + Math.sin(u * Math.PI * 2.0) * 0.30, Math.cos(ang) * rad],
        target: [1.8, 1.22, 0.15],
        fov: M3.lerp(44, 42, u),
        roll: Math.sin(u * Math.PI * 2.0) * 0.10,
      });
    } else if (t < 27.12) {
      // S07C-1 #3 Breaker Emergence (26.40) -> ONE-SWING DUAL CLEAVE (26.85 bw_cyan hitstop)!
      const u = M3.E.outCubic(M3.inv(26.25, 27.12, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-0.8, 1.12, 6.2], [-1.2, 1.25, 7.0], u),
        target: M3.lerp3([2.2, 1.22, -0.35], [1.6, 1.20, -0.30], u),
        fov: M3.lerp(44, 42, u),
        roll: M3.lerp(-0.11, 0.04, u),
      });
    } else if (t < 27.85) {
      // S07C-2 Smooth Pull-Pan in Slow-Mo capturing BOTH #3 Breaker's shatter AND #1 Shield's 27.38 Flank Bash!
      const u = M3.E.inOutCubic(M3.inv(27.12, 27.85, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-1.2, 1.25, 7.0], [-1.4, 1.40, 8.6], u),
        target: M3.lerp3([1.6, 1.20, -0.30], [0.1, 1.18, -0.55], u),
        fov: M3.lerp(42, 45, u),
        roll: M3.lerp(0.04, 0.07, u),
      });
    } else if (t < 29.00) {
      // S07D #2 Twin-Blade Herding Arc behind Claude -> 28.45 Real Claude vs #3 Breaker Greatsword Clash!
      const u = M3.E.inOutCubic(M3.inv(27.85, 29.00, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-1.4, 1.40, 8.6], [-1.6, 1.48, 9.4], u),
        target: M3.lerp3([0.1, 1.18, -0.55], [-0.2, 1.22, -0.15], u),
        fov: M3.lerp(45, 44, u),
        roll: M3.lerp(0.07, -0.04, u),
      });
    } else if (t < 30.45) {
      // S08A Herding + #4 Lancer Slit (29.25) -> 29.75 SUPERSONIC RAIL-BEAM!
      // Preserves Pass-1 wide camera bounds [0.8 -> -0.4, 1.85 -> 1.55, 16.2 -> 13.6] keeping BOTH Lancer & Claude 100% inside frame!
      if (t < 29.68) {
        const uA = M3.E.outCubic(M3.inv(29.00, 29.68, t));
        cam = CAM3D.make({
          pos: M3.lerp3([0.6, 1.68, 12.2], [1.2, 1.62, 11.4], uA),
          target: M3.lerp3([1.6, 1.28, 0.35], [2.4, 1.28, 0.70], uA),
          fov: M3.lerp(47, 45, uA),
          roll: 0.04,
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
      // S08B ALL-OUT 5v4 CONCURRENT TEAM BRAWL! Sweeping wide low-angle 3D battle orbit framing ALL 4 specialists + airborne B5!
      const u = M3.inv(30.45, 33.95, t);
      const ang = -0.35 + u * 0.92;
      const rad = 10.4 - Math.sin(u * Math.PI) * 0.6;
      cam = CAM3D.make({
        pos: [1.15 + Math.sin(ang) * rad, 1.52 + Math.sin(u * Math.PI * 2.0) * 0.34, Math.cos(ang) * rad],
        target: [1.15, 1.42, 0.35],
        fov: 47 + Math.sin(u * Math.PI * 2.0) * 2.0,
        roll: Math.sin(u * Math.PI * 3.0) * 0.09,
      });
    } else {
      // S08C Seamless Continuous Camera Sweep into Act IV (matches Act IV 35.00s camera EXACTLY — ZERO jump-cut!)
      const u = M3.E.inOutCubic(M3.inv(33.95, 35.00, t));
      const angEnd = -0.35 + 0.92;
      const p0 = [1.15 + Math.sin(angEnd) * 10.4, 1.52, Math.cos(angEnd) * 10.4];
      cam = CAM3D.make({
        pos: M3.lerp3(p0, [-0.9, 2.00, 12.2], u),
        target: M3.lerp3([1.15, 1.42, 0.35], [2.2, 1.38, 0.0], u),
        fov: M3.lerp(47, 45, u),
        roll: M3.lerp(0.0, -0.02, u),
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
      domainMix: M3.smooth(34.10, 35.00, t) * 0.30,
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
      if (at >= ca.spec.aSpawn - 0.04 && at <= ca.spec.aPoof + 0.18) {
        allActors.push({ id: ca.id, fn: ca.fn });
      }
    }
    POSES3D.renderSceneActors(C, cam, allActors, at);

    // 5. Blazing Weapon Slash Ribbons (Codex, ALL active Specialists, Claude!)
    if (t >= 23.60 && t <= 34.05) {
      VFX3D.slashRibbon(C, cam, sp2Fn, at, {
        color: '#28e0ff', coreColor: '#ffffff', dur: 0.13, samples: 10, widthScale: 1.05, alpha: 0.86, seed: 302,
      });
      if (t >= 24.10 && t <= 33.90) {
        VFX3D.slashRibbon(C, cam, codexFn, at, {
          color: '#38e8ff', coreColor: '#e8ffff', dur: 0.14, samples: 12, widthScale: 1.12, alpha: 0.88,
        });
        VFX3D.slashRibbon(C, cam, sp1Fn, at, {
          color: '#28e0ff', coreColor: '#e8ffff', dur: 0.11, samples: 8, widthScale: 0.85, alpha: 0.72, seed: 301,
        });
      }
      if (t >= 26.52 && t <= 33.95) {
        VFX3D.slashRibbon(C, cam, sp3Fn, at, {
          color: '#20dcff', coreColor: '#ffffff', dur: 0.18, samples: 14, widthScale: 1.32, alpha: 0.96, seed: 303,
        });
      }
      if (t >= 27.95 && t <= 33.85) {
        VFX3D.slashRibbon(C, cam, claudeFn, at, {
          color: '#ff3814', coreColor: '#fff5e0', dur: 0.14, samples: 12, widthScale: 1.12, alpha: 0.90,
        });
      }
    }

    let focusWorld = [1.8, 1.25, 0.0];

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

      if (at >= sp.aSpawn + 0.08 && at <= sp.aPoof + 0.08) {
        VFX3D.slashRibbon(C, cam, ca.fn, at, {
          color: '#ff3410', coreColor: '#fff4dc', dur: 0.13, samples: 10, widthScale: 1.02, alpha: 0.88, seed: sp.seed,
        });
      }

      if (t >= sp.tStrike && t < sp.tStrike + 0.56) {
        focusWorld = sp.strikePos;
        const isCyanHit = sp.bigHit || sp.shieldHit || sp.railSniped;
        VFX3D.burstSparks(C, cam, sp.strikePos, t, sp.tStrike, {
          color: isCyanHit ? '#28e0ff' : '#ff5a24', coreColor: '#ffffff',
          count: sp.bigHit ? 52 : (sp.railSniped ? 40 : 28),
          speed: sp.bigHit ? 15.0 : (sp.railSniped ? 13.5 : 10.5),
          dur: sp.bigHit ? 0.56 : 0.44, seed: sp.seed + 30,
        });
        VFX3D.shockRing(
          C, cam, sp.strikePos,
          sp.shieldHit ? [-0.94, 0.15, -0.30] : [0.2, 0.5, 0.84],
          t, sp.tStrike, {
            color: isCyanHit ? '#28e0ff' : '#38e8ff',
            r0: 0.25, r1: sp.bigHit ? 6.4 : (sp.shieldHit ? 3.8 : 3.2),
            dur: sp.bigHit ? 0.50 : 0.36, width: sp.bigHit ? 15 : 9,
          }
        );
      }

      if (t >= sp.tPoof && t < sp.tPoof + 0.72) {
        VFX3D.clonePoof(C, cam, [sp.strikePos[0], sp.strikePos[1] + 0.90, sp.strikePos[2]], t, sp.tPoof, {
          scale: sp.poofScale, dur: 0.66, color: '#ff3e14', seed: sp.seed + 77,
        });
      }
    }

    // 7. #3 Breaker 26.85s MONSTROUS HORIZONTAL CLEAVE SHOCKWAVE (Dual-Clone Shatter!)
    if (t >= 26.84 && t < 27.75) {
      focusWorld = [2.05, 1.20, -0.10];
      VFX3D.shockRing(C, cam, [2.05, 1.15, -0.10], [0, 1, 0], t, 26.85, {
        color: '#28e0ff', r0: 0.45, r1: 9.4, dur: 0.76, width: 17,
      });
      VFX3D.shockRing(C, cam, [2.05, 1.25, -0.10], [0, 0.35, 0.94], t, 26.88, {
        color: '#ffffff', r0: 0.35, r1: 6.8, dur: 0.58, width: 11,
      });
      fx.rblur = Math.min(Math.max(fx.rblur, 0.065 * M3.pulse(t, 26.85, 0.02, 0.42)), 0.085);
    }

    // 8. 28.45s Real Claude vs #3 Breaker Greatsword Clash!
    if (t >= 28.44 && t < 29.00) {
      focusWorld = [1.25, 1.28, -0.44];
      VFX3D.burstSparks(C, cam, [1.25, 1.28, -0.44], t, 28.45, {
        color: '#ff4a20', coreColor: '#ffffff', count: 38, speed: 13.0, dur: 0.48, seed: 2845,
      });
      VFX3D.shockRing(C, cam, [1.25, 1.28, -0.44], [0.1, 0.3, 0.95], t, 28.45, {
        color: '#38e8ff', r0: 0.25, r1: 4.4, dur: 0.40, width: 10,
      });
    }

    // 9. #4 LANCER SUPERSONIC RAIL-LANCE BEAMS
    //    (A) 29.75s Pinning Corridor Shot straight between splitting #1/#2/#3!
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

    //    (B) 32.95s Covering Anti-Air Rail-Beam SNIPING Clone B5 mid-air! (Matches cues.js 32.95 rail_shot!)
    if (t >= 32.93 && t <= 33.42) {
      const sp4J2 = RIG3D && RIG3D.solve ? RIG3D.solve(sp4Fn(at)) : null;
      const beamFrom2 = sp4J2 && sp4J2.wpnTip ? sp4J2.wpnTip : [3.25, 1.68, 2.05];
      const b5Hit = [0.25, 2.05, 1.65];
      const dir = M3.norm(M3.sub(b5Hit, beamFrom2), [-1, 0.14, -0.10]);
      const beamTo2 = M3.mad(b5Hit, dir, 5.5);
      focusWorld = b5Hit;
      if (VFX3D.railBeam) {
        VFX3D.railBeam(C, cam, beamFrom2, beamTo2, t, 32.95, 0.40, { width: 0.94, seed: 3295 });
      }
      VFX3D.shockRing(C, cam, beamFrom2, dir, t, 32.95, {
        color: '#38e8ff', r0: 0.18, r1: 3.2, dur: 0.34, width: 9,
      });
      fx.rblur = Math.min(Math.max(fx.rblur, 0.048 * M3.pulse(t, 32.95, 0.01, 0.24)), 0.075);
    }

    //    (C) 33.00s Codex weaving center clashing Real Claude mid-brawl!
    if (t >= 32.98 && t < 33.38) {
      VFX3D.burstSparks(C, cam, [0.16, 1.24, 0.14], t, 33.00, {
        color: '#ff421c', coreColor: '#ffffff', count: 22, speed: 10.5, dur: 0.34, seed: 3300,
      });
    }

    // 10. 33.40s 5v4 Brawl Peak Clash Big!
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

    // Diegetic 3D Skill Callouts: Claude's Starburst Agent() blitz + Codex's spawn_agent() #3 & #4!
    if (VFX3D.skillCallout) {
      if (t >= 23.22 && t <= 24.20) {
        VFX3D.skillCallout(C, cam, [-3.35, 2.25, 0.20], t, 23.22, {
          label: 'Agent', suffix: '()', style: 'claude', dur: 0.95, size: 35,
          drift: [0.22, 0.16, 0.0], seed: 2322,
        });
      }
      if (t >= 26.38 && t <= 27.26) {
        VFX3D.skillCallout(C, cam, [5.35, 2.80, -0.45], t, 26.38, {
          label: 'spawn_agent', suffix: '()', style: 'codex', dur: 0.86, size: 30,
          drift: [0.08, 0.10, 0.0], anchor3: [3.20, 1.95, -0.85], seed: 2638,
        });
      }
      if (t >= 29.23 && t <= 30.12) {
        VFX3D.skillCallout(C, cam, [6.20, 3.25, 1.40], t, 29.23, {
          label: 'spawn_agent', suffix: '()', style: 'codex', dur: 0.86, size: 30,
          drift: [0.06, 0.10, 0.0], anchor3: [6.25, 2.20, 1.65], seed: 2923,
        });
      }
      if (t >= 30.52 && t <= 31.24) {
        VFX3D.skillCallout(C, cam, [-4.15, 2.75, 0.35], t, 30.52, {
          label: 'Agent', suffix: '()', style: 'claude', dur: 0.68, outDur: 0.18, size: 29,
          drift: [0.20, 0.18, 0.0], seed: 3052,
        });
      }
    }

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
