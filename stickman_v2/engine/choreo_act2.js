// ============================================================================
//  stickman_v2/engine/choreo_act2.js — ACT II: Aerial Debris-Hop Multi-Agent Relay
//  Shots: S05_crater_lift (11.00–13.30s), S06_aerial_squad (13.30–23.00s)
//  SHOW-DON'T-TELL: Codex deploys #2 Twin-Blade mid-air (13.45s) joining persistent
//  #1 Shield vs Claude hopping rocks & chaining 3 ephemeral aerial Clones (A, B, C)!
// ============================================================================
(function (root) {
  'use strict';

  const M3 = root.M3;
  const CAM3D = root.CAM3D;
  const ARENA3D = root.ARENA3D;
  const VFX3D = root.VFX3D;
  const POSES3D = root.POSES3D;

  // --------------------------------------------------------------------------
  // 14 MATTE CEL-SHADED 3D BOULDERS LIFTED BY 11.20s COMBO CRATER SLAM
  // Preserves Pass-2 clear center camera corridor (#6 & #11 pushed outward!)
  // --------------------------------------------------------------------------
  const BOULDER_SPECS = [
    // Key stepping-stone boulders aligned with aerial kick & anchor beats!
    { id: 0,  origin: [-1.4, 0.2,  0.9], hover: [-3.4, 2.7,  1.2], size: [1.18, 0.72, 1.06], kickT: 12.65, seed: 201 },
    { id: 1,  origin: [ 1.8, 0.2,  0.6], hover: [ 2.6, 3.8,  0.8], size: [1.14, 0.68, 0.98], kickT: 13.15, seed: 202 },
    { id: 2,  origin: [ 0.4, 0.2, -0.8], hover: [ 0.2, 5.1, -1.6], size: [1.22, 0.72, 1.06], kickT: 16.90, seed: 203 }, // #1 Shield aerial bastion!
    { id: 3,  origin: [-0.6, 0.2,  1.2], hover: [-2.2, 6.2,  1.8], size: [1.18, 0.70, 1.02], kickT: 14.62, seed: 204 }, // Claude Clone A rock-kick!
    { id: 4,  origin: [ 2.4, 0.2, -0.9], hover: [ 3.4, 6.8, -1.4], size: [1.20, 0.74, 1.06], kickT: 13.85, seed: 205 }, // #2 Twin-Blade upper perch!
    { id: 5,  origin: [-2.2, 0.2, -1.4], hover: [-4.6, 4.8, -2.2], size: [1.32, 0.86, 1.12], kickT: 15.75, seed: 206 }, // Claude Clone B/C rock-kick!
    // Surrounding dramatic 3D parallax boulders (CLEAR of center camera sightline!)
    { id: 6,  origin: [ 3.2, 0.2,  1.8], hover: [ 6.8, 4.4,  3.4], size: [1.38, 0.92, 1.22], kickT: 99,    seed: 207 },
    { id: 7,  origin: [ 0.8, 0.2, -2.0], hover: [ 1.2, 8.6, -3.5], size: [1.24, 0.86, 1.10], kickT: 99,    seed: 208 },
    { id: 8,  origin: [-1.8, 0.2,  2.2], hover: [-4.8, 7.9,  3.2], size: [0.96, 0.72, 0.88], kickT: 99,    seed: 209 },
    { id: 9,  origin: [ 2.0, 0.2, -0.2], hover: [ 4.8, 3.0, -0.6], size: [0.90, 0.62, 0.84], kickT: 99,    seed: 210 },
    { id: 10, origin: [-0.2, 0.2, -1.4], hover: [-2.4, 3.6, -2.6], size: [0.84, 0.58, 0.78], kickT: 99,    seed: 211 },
    { id: 11, origin: [ 1.5, 0.2,  1.6], hover: [ 5.6, 8.6,  3.6], size: [0.92, 0.66, 0.86], kickT: 99,    seed: 212 },
    { id: 12, origin: [ 0.2, 0.2,  0.2], hover: [ 0.4, 9.4, -0.8], size: [0.76, 0.54, 0.72], kickT: 99,    seed: 213 },
    { id: 13, origin: [ 3.6, 0.2, -2.1], hover: [ 6.6, 6.8, -3.2], size: [1.28, 0.88, 1.16], kickT: 99,    seed: 214 },
  ];

  function evalBoulders(at) {
    if (at < 11.20 || at > 21.85) return [];
    const out = [];
    for (let i = 0; i < BOULDER_SPECS.length; i++) {
      const b = BOULDER_SPECS[i];
      // Rise dramatically from crater (11.20 -> 12.60)
      const riseU = M3.E.outCubic(M3.inv(11.20, 12.60, at));
      // Crash back down right after Claude's 20.40 aerial spike cleave (20.48 -> 21.55)!
      const fallU = M3.E.inQuad(M3.inv(20.48, 21.55, at));
      const hoverFloat = Math.sin(at * (1.25 + (i % 4) * 0.22) + b.seed) * 0.20 * riseU * (1 - fallU);

      let px = M3.lerp(b.origin[0], b.hover[0], riseU);
      let py = M3.lerp(b.origin[1], b.hover[1], riseU) + hoverFloat;
      let pz = M3.lerp(b.origin[2], b.hover[2], riseU);

      // Subtle kick recoil impulse when a fighter springs off this stone!
      let kickSpin = 0;
      if (at >= b.kickT && at < 20.48) {
        const dt = at - b.kickT;
        const recoil = M3.E.outExpo(Math.min(1, dt / 0.50)) * Math.exp(-dt * 0.55);
        py -= recoil * 0.72;
        px += (i % 2 === 0 ? -0.25 : 0.25) * recoil;
        kickSpin = Math.min(dt, 1.2) * 2.2;
      }

      // Gravity crash back to ground on 21.40 crater slam
      py = M3.lerp(py, -0.35, fallU);
      const alpha = M3.win(at, 11.20, 21.75, 0.08, 0.30);
      if (alpha <= 0.01) continue;

      const rotSpeed = 0.32 + (i % 5) * 0.12;
      const rot = [
        (at - 11.20) * rotSpeed * 0.6 + b.seed + kickSpin * 0.6,
        (at - 11.20) * rotSpeed + b.seed * 0.5 + kickSpin,
        (at - 11.20) * rotSpeed * 0.35 + kickSpin * 0.4,
      ];

      // Strictly matte cel-shaded stone — NEVER pass rimCol past 11.85s!
      const rimGlow = at < 11.85 ? 'rgba(56,232,255,0.50)' : null;
      out.push({
        pos: [px, Math.max(0.05, py), pz],
        size: b.size,
        rot,
        seed: b.seed,
        alpha,
        rimCol: rimGlow,
      });
    }
    return out;
  }

  // --------------------------------------------------------------------------
  // REAL CLAUDE (Act II: 11.00 – 23.00s)
  // --------------------------------------------------------------------------
  const claudeFn = POSES3D.makeActor(POSES3D.claudeBase({
    cuts: [13.30],
  }), [
    // S05 Continuous from 11.00s! Braces against crater slam -> vaults onto rising Boulder B0!
    { t: 11.00, pos: [-3.20, 0.0,  0.40], pose: 'guard_claude', facing: 0.08, eyeFlare: 0.96 },
    { t: 11.20, pos: [-3.25, 0.0,  0.45], pose: 'guard_block',  facing: 0.08, eyeFlare: 1.00, squash: 0.84, e: 'snap' },
    { t: 11.85, pos: [-3.40, 1.85, 0.95], pose: 'air_leap',     facing: 0.14, eyeFlare: 0.95, arcY: 1.05, e: 'outCubic' },
    { t: 12.55, pos: [-3.40, 3.35, 1.20], pose: 'crouch_coil',  facing: 0.22, eyeFlare: 1.00, e: 'outQuad' },
    // 12.65 Rock kick off Boulder B0 -> soaring aerial intercept!
    { t: 12.68, pos: [-3.38, 3.42, 1.20], pose: 'rock_kickoff', facing: 0.36, eyeFlare: 1.00, e: 'snap' },
    { t: 13.28, pos: [-1.10, 5.65, 0.95], pose: 'dash_lean',    facing: -0.15, eyeFlare: 1.00, arcY: 0.75, e: 'outCubic' },

    // S06 Aerial Multi-Agent Relay (13.30 – 23.00s)
    { t: 13.30, pos: [-1.10, 5.65, 0.95], pose: 'dash_lean',    facing: -0.15, eyeFlare: 1.00 },
    { t: 13.88, pos: [-0.85, 6.20, 0.72], pose: 'windup_slash', facing: -0.18, eyeFlare: 1.00, e: 'outQuad' },
    // 14.15 Mid-air parry clash against newly summoned #2 Twin-Blade!
    { t: 14.15, pos: [-0.45, 6.35, 0.55], pose: 'slash_horiz',  facing: -0.22, eyeFlare: 1.00, e: 'whip' },
    // 14.55 / 14.62 Vaults onto Boulder B3 (-2.2, 6.2, 1.8), pops Aerial Clone A off rock kick!
    { t: 14.55, pos: [-2.18, 6.85, 1.78], pose: 'crouch_coil',  facing: -0.35, eyeFlare: 1.00, e: 'outCubic' },
    { t: 14.65, pos: [-2.16, 6.90, 1.76], pose: 'rock_kickoff', facing: -0.40, eyeFlare: 1.00, e: 'snap' },
    // 15.75 Flanks onto Boulder B5 (-4.6, 4.8, -2.2), chain-popping Clone B (16.05) & Clone C (16.25)!
    { t: 15.65, pos: [-4.58, 5.45, -2.18], pose: 'crouch_coil', facing: 0.28, eyeFlare: 1.00, arcY: 0.90, e: 'inOutCubic' },
    { t: 15.80, pos: [-4.56, 5.52, -2.16], pose: 'rock_kickoff', facing: 0.32, eyeFlare: 1.00, e: 'snap' },
    { t: 16.15, pos: [-3.55, 6.65, -1.35], pose: 'seal_onehand', facing: 0.25, eyeFlare: 1.00, e: 'outQuad' },
    // 17.20 Loops behind the drifting smoke clouds left by Clones B & C!
    { t: 17.35, pos: [-2.40, 7.60, -0.60], pose: 'air_flip',     facing: 0.12, eyeFlare: 0.98, arcY: 0.70, e: 'inOutSine' },
    // 18.45 Sonic Dash bursting straight out of vermilion smoke blindspot!
    { t: 18.45, pos: [-1.45, 7.05,  0.10], pose: 'dash_lean',    facing: 0.05, eyeFlare: 1.00, e: 'outExpo' },
    // 19.20 Cross-slashes past #2 Twin-Blade mid-air!
    { t: 19.20, pos: [ 0.35, 6.65,  0.22], pose: 'slash_horiz',  facing: 0.04, eyeFlare: 1.00, e: 'whip' },
    // 19.95 Rockets overhead above Codex -> 20.40 BLAZING AERIAL CLEAVE (bw_red hitstop!)
    { t: 19.95, pos: [ 1.65, 8.95,  0.08], pose: 'star_dive_apex', facing: 0.04, eyeFlare: 1.00, arcY: 0.85, e: 'outCubic' },
    { t: 20.40, pos: [ 1.55, 6.20,  0.04], pose: 'air_dive_slash', facing: 0.04, eyeFlare: 1.00, e: 'slam',
      wpn: { hand: 'R', pitch: -1.18, yaw: -0.15, roll: 0.15, len: 1.92 } },
    // 20.80–23.00 Graceful aerial backflip & skid landing solo far left at [-6.8, 0, 0.4]!
    { t: 21.15, pos: [-2.40, 3.80,  0.22], pose: 'air_flip',     facing: 0.04, eyeFlare: 0.94, arcY: 1.2, e: 'outCubic' },
    { t: 21.85, pos: [-5.40, 0.0,   0.35], pose: 'skid_brake',   facing: 0.04, eyeFlare: 0.92, e: 'outQuart' },
    { t: 22.35, pos: [-6.80, 0.0,   0.40], pose: 'blade_brake',  facing: 0.04, eyeFlare: 0.95, e: 'outCubic' },
    { t: 23.00, pos: [-6.80, 0.0,   0.40], pose: 'guard_claude', facing: 0.04, eyeFlare: 0.98, e: 'outQuad' },
  ]);

  // --------------------------------------------------------------------------
  // CODEX (Act II: 11.00 – 23.00s)
  // --------------------------------------------------------------------------
  const codexFn = POSES3D.makeActor(POSES3D.codexBase({
    cuts: [13.30],
  }), [
    // S05 Combo Crater Slam (11.20s bw_cyan hitstop) -> vaults onto rising Boulder B1!
    { t: 11.00, pos: [ 1.45, 0.0,  0.32], pose: 'guard_codex', facing: Math.PI + 0.08, eyeFlare: 1.00,
      wpn: { hand: 'BOTH', pitch: 1.15, yaw: 0.0, roll: 0.0, len: 2.64 } },
    { t: 11.08, pos: [ 1.32, 1.25, 0.36], pose: 'air_leap',    facing: Math.PI + 0.10, eyeFlare: 1.00,
      wpn: { hand: 'BOTH', pitch: 1.38, yaw: 0.0, roll: 0.0, len: 2.66 }, e: 'outQuad' },
    { t: 11.20, pos: [ 1.20, 0.0,  0.40], pose: 'halberd_overhead_slam', facing: Math.PI + 0.10, eyeFlare: 1.00, e: 'slam' },
    { t: 11.90, pos: [ 1.22, 0.0,  0.40], pose: 'halberd_overhead_slam', facing: Math.PI + 0.10, eyeFlare: 0.96, e: 'linear' },
    { t: 12.65, pos: [ 2.60, 4.42, 0.80], pose: 'air_leap',    facing: Math.PI - 0.12, eyeFlare: 0.98, arcY: 1.05,
      wpn: { hand: 'BOTH', pitch: 0.45, yaw: 0.10, roll: 0.0, len: 2.62 }, e: 'outCubic' },
    { t: 13.15, pos: [ 2.60, 4.48, 0.78], pose: 'rock_kickoff', facing: Math.PI - 0.22, eyeFlare: 1.00,
      wpn: { hand: 'BOTH', pitch: 0.25, yaw: 0.08, roll: 0.0, len: 2.62 }, e: 'snap' },

    // S06 Aerial Multi-Agent Relay: 13.45 mid-air codex_quick_flick -> deploys #2 Twin-Blade!
    { t: 13.30, pos: [ 2.55, 5.10, 0.55], pose: 'guard_codex',       facing: Math.PI - 0.18, eyeFlare: 1.00 },
    { t: 13.45, pos: [ 2.52, 5.45, 0.42], pose: 'codex_quick_flick', facing: Math.PI - 0.22, eyeFlare: 1.00, e: 'snap' },
    { t: 13.85, pos: [ 2.55, 5.65, 0.35], pose: 'codex_quick_flick', facing: Math.PI - 0.18, eyeFlare: 1.00, e: 'linear' },
    { t: 14.80, pos: [ 2.85, 5.95, 0.65], pose: 'guard_codex',       facing: Math.PI - 0.10, eyeFlare: 0.96, e: 'inOutSine' },
    { t: 16.40, pos: [ 2.35, 6.10, 0.55], pose: 'guard_codex',       facing: Math.PI + 0.06, eyeFlare: 0.96, e: 'inOutSine' },
    // 17.65 Parries Aerial Clone C right in front of his visor!
    { t: 17.65, pos: [ 2.10, 6.20, 0.45], pose: 'halberd_parry_high', facing: Math.PI + 0.05, eyeFlare: 1.00, e: 'whip' },
    { t: 18.60, pos: [ 2.30, 5.95, 0.25], pose: 'guard_codex',        facing: Math.PI + 0.04, eyeFlare: 0.96, e: 'outQuad' },
    { t: 19.95, pos: [ 2.25, 5.85, 0.10], pose: 'halberd_parry_high', facing: Math.PI + 0.04, eyeFlare: 1.00, e: 'snap' },
    // 20.40 Spiked downward by Real Claude's aerial smoke-ambush cleave (bw_red hitstop!)
    { t: 20.40, pos: [ 2.25, 5.55, 0.08], pose: 'halberd_parry_high', facing: Math.PI + 0.04, eyeFlare: 1.00, squash: 0.78, e: 'snap' },
    { t: 21.40, pos: [ 3.20, 0.0,  0.00], pose: 'crouch_coil',        facing: Math.PI, eyeFlare: 0.85, e: 'inQuad',
      wpn: { hand: 'BOTH', pitch: 0.35, yaw: 0.15, roll: 0.0, len: 2.62 } },
    { t: 22.25, pos: [ 3.60, 0.0,  0.00], pose: 'skid_brake',         facing: Math.PI, eyeFlare: 0.90,
      wpn: { hand: 'BOTH', pitch: 0.45, yaw: 0.18, roll: -0.08, len: 2.60 }, e: 'outCubic' },
    { t: 23.00, pos: [ 3.60, 0.0,  0.00], pose: 'guard_codex',        facing: Math.PI, eyeFlare: 0.94, e: 'outQuad' },
  ]);

  // --------------------------------------------------------------------------
  // PERSISTENT #1 SHIELD VANGUARD (sp1 — Grounded/Upright Boulder Bastion!)
  // Continuous from Act I [2.2, 0, 0.9] -> lands intact at [1.8, 0, -1.6] at 23.00s!
  // --------------------------------------------------------------------------
  const sp1Fn = POSES3D.makeActor(POSES3D.spiritBase(0, 'shield', { cuts: [13.30] }), [
    { t: 11.00, pos: [ 2.20, 0.0,  0.90], pose: 'shield_block', facing: Math.PI + 0.12, alpha: 1.0 },
    // 11.20 Combo-slams alongside Codex lifting the stone field!
    { t: 11.20, pos: [ 1.88, 0.0,  0.94], pose: 'shield_bash',  facing: Math.PI + 0.12, alpha: 1.0, squash: 0.88, e: 'slam' },
    { t: 11.90, pos: [ 1.92, 0.0,  0.92], pose: 'shield_block', facing: Math.PI + 0.10, alpha: 1.0, e: 'outQuad' },
    // Vaults cleanly upright onto mid-air Boulder B2 ([0.2, 5.1+0.72, -1.6]) and holds bastion!
    { t: 12.65, pos: [ 1.05, 3.25, -0.35], pose: 'spirit_guard', facing: Math.PI + 0.08, alpha: 1.0, arcY: 0.95, e: 'inOutCubic' },
    { t: 13.28, pos: [ 0.20, 5.78, -1.58], pose: 'shield_block', facing: Math.PI - 0.12, alpha: 1.0, e: 'outCubic' },
    { t: 16.55, pos: [ 0.20, 5.78, -1.58], pose: 'shield_block', facing: Math.PI - 0.20, alpha: 1.0, e: 'inOutSine' },
    // 16.90 HARD-BLOCKS Aerial Clone B slamming straight into his cyan buckler (shield_clang!)
    { t: 16.90, pos: [ 0.12, 5.62, -1.52], pose: 'shield_block', facing: Math.PI - 0.26, alpha: 1.0, squash: 0.86, e: 'snap' },
    { t: 17.35, pos: [ 0.22, 5.74, -1.58], pose: 'shield_bash',  facing: Math.PI - 0.22, alpha: 1.0, squash: 1.04, e: 'whip' },
    { t: 20.40, pos: [ 0.45, 5.65, -1.60], pose: 'shield_block', facing: Math.PI - 0.10, alpha: 1.0, e: 'inOutSine' },
    // Descends cleanly upright with falling boulders -> lands solidly beside Codex at [1.8, 0, -1.6]!
    { t: 21.45, pos: [ 1.65, 0.0,  -1.60], pose: 'shield_block', facing: Math.PI, alpha: 1.0, squash: 0.88, e: 'inQuad' },
    { t: 22.10, pos: [ 1.80, 0.0,  -1.60], pose: 'shield_block', facing: Math.PI, alpha: 1.0, squash: 1.00, e: 'outCubic' },
    { t: 23.00, pos: [ 1.80, 0.0,  -1.60], pose: 'shield_block', facing: Math.PI, alpha: 1.0, e: 'linear' },
  ]);

  // --------------------------------------------------------------------------
  // PERSISTENT #2 TWIN-BLADE STRIKER (sp2 — Agile 0.84x Codex height!)
  // Emerges from 13.45 aerial Spatial Slit #2 -> clashes Claude & Clone A -> lands [2.2, 0, 1.8]!
  // --------------------------------------------------------------------------
  const sp2Fn = POSES3D.makeActor(POSES3D.spiritBase(1, 'twinblade', { cuts: [13.48] }), [
    { t: 13.45, pos: [ 2.75, 5.45,  0.25], pose: 'twin_flurry', facing: Math.PI - 0.28, alpha: 0.0,  portalEmergence: 0.0 },
    { t: 13.52, pos: [ 2.70, 5.65,  0.22], pose: 'twin_flurry', facing: Math.PI - 0.28, alpha: 0.96, portalEmergence: 0.65, cut: true },
    // 13.72 Springs forward off open-sky slit directly at Claude!
    { t: 13.72, pos: [ 2.25, 6.25,  0.15], pose: 'rock_kickoff', facing: Math.PI - 0.30, alpha: 1.0, portalEmergence: 1.0, e: 'outCubic' },
    // 14.15 Blazing dual-dagger clash with Claude mid-air!
    { t: 14.15, pos: [ 0.42, 6.42,  0.32], pose: 'twin_flurry',  facing: Math.PI - 0.22, alpha: 1.0, portalEmergence: 1.0, e: 'whip' },
    // 15.10 Lightning flurry trade with Aerial Clone A -> blinded by 15.25 smoke poof!
    { t: 14.72, pos: [ 1.65, 6.95, -0.55], pose: 'dash_lean',    facing: Math.PI + 0.12, alpha: 1.0, portalEmergence: 1.0, e: 'outQuad' },
    { t: 15.10, pos: [ 0.72, 6.78, -0.22], pose: 'twin_flurry',  facing: Math.PI + 0.18, alpha: 1.0, portalEmergence: 1.0, e: 'whip' },
    { t: 15.55, pos: [ 1.25, 6.65, -0.10], pose: 'guard_block',  facing: Math.PI + 0.10, alpha: 1.0, portalEmergence: 1.0, e: 'outCubic' },
    // 17.40 Circles wide right flank -> 19.20 cross-clashes with Real Claude bursting out of smoke!
    { t: 17.50, pos: [ 2.20, 6.90,  1.25], pose: 'dash_lean',    facing: Math.PI + 0.32, alpha: 1.0, portalEmergence: 1.0, e: 'inOutSine' },
    { t: 19.20, pos: [ 1.18, 6.68,  0.48], pose: 'twin_flurry',  facing: Math.PI + 0.15, alpha: 1.0, portalEmergence: 1.0, e: 'whip' },
    { t: 20.15, pos: [ 1.95, 6.35,  1.35], pose: 'twin_launch',  facing: Math.PI + 0.12, alpha: 1.0, portalEmergence: 1.0, e: 'outQuad' },
    // Drops gracefully upright onto plateau right flank at [2.2, 0, 1.8] — 100% PERSISTENT!
    { t: 21.48, pos: [ 2.15, 0.0,   1.75], pose: 'crouch_coil',  facing: Math.PI, alpha: 1.0, portalEmergence: 1.0, e: 'inQuad' },
    { t: 22.15, pos: [ 2.20, 0.0,   1.80], pose: 'twin_flurry',  facing: Math.PI, alpha: 1.0, portalEmergence: 1.0, e: 'outCubic' },
    { t: 23.00, pos: [ 2.20, 0.0,   1.80], pose: 'twin_flurry',  facing: Math.PI, alpha: 1.0, portalEmergence: 1.0, e: 'linear' },
  ]);

  // --------------------------------------------------------------------------
  // 3 AERIAL EPHEMERAL CLONES (Clone A 14.55 -> 15.25; Clone B 16.05 -> 17.05; Clone C 16.25 -> 17.80)
  // --------------------------------------------------------------------------
  const AERIAL_CLONE_SPECS = [
    {
      id: 'cA_act2', seed: 2455,
      tSpawn: 14.55, tStrike: 15.10, tPoof: 15.25, poofScale: 1.55,
      spawnPos: [-2.15, 6.95,  1.75], strikePos: [-0.05, 6.75,  0.02],
      poseStart: 'dash_lean', poseHit: 'slash_horiz', arcY: 0.45,
    },
    {
      id: 'cB_act2', seed: 2605,
      tSpawn: 16.05, tStrike: 16.90, tPoof: 17.05, poofScale: 1.40,
      spawnPos: [-3.65, 6.55, -1.45], strikePos: [-0.62, 5.75, -1.45],
      poseStart: 'dash_lean', poseHit: 'slash_down', arcY: 0.55,
    },
    {
      id: 'cC_act2', seed: 2625,
      tSpawn: 16.25, tStrike: 17.65, tPoof: 17.80, poofScale: 1.70, // Thick decoy smoke cloud!
      spawnPos: [-3.25, 7.15,  0.85], strikePos: [ 1.25, 6.45,  0.42],
      poseStart: 'air_leap', poseHit: 'clone_drop_slash', arcY: 0.85,
    },
  ];

  const AERIAL_CLONES = AERIAL_CLONE_SPECS.map((sp) => {
    const face = POSES3D.facingBetween(sp.spawnPos, sp.strikePos);
    const midPos = [
      M3.lerp(sp.spawnPos[0], sp.strikePos[0], 0.5),
      M3.lerp(sp.spawnPos[1], sp.strikePos[1], 0.5) + sp.arcY * 0.55,
      M3.lerp(sp.spawnPos[2], sp.strikePos[2], 0.5),
    ];
    const endPos = [
      sp.strikePos[0] + 0.35,
      sp.strikePos[1] + 0.25,
      sp.strikePos[2] + 0.15,
    ];
    const fn = POSES3D.makeActor(POSES3D.cloneBase(sp.id, { cuts: [sp.tSpawn] }), [
      { t: sp.tSpawn - 0.02, pos: sp.spawnPos, pose: sp.poseStart, facing: face, alpha: 0.0,  dissolve: 0.0 },
      { t: sp.tSpawn,        pos: sp.spawnPos, pose: sp.poseStart, facing: face, alpha: 0.94, dissolve: 0.0, cut: true },
      { t: M3.lerp(sp.tSpawn, sp.tStrike, 0.52), pos: midPos, pose: sp.poseStart, facing: face, alpha: 0.95, dissolve: 0.0, e: 'inQuad' },
      { t: sp.tStrike,       pos: sp.strikePos, pose: sp.poseHit, facing: face, alpha: 0.98, dissolve: 0.0, e: 'whip' },
      { t: sp.tPoof,         pos: endPos, pose: sp.poseHit, facing: face, alpha: 0.82, dissolve: 0.50, e: 'outQuad' },
      { t: sp.tPoof + 0.16,  pos: endPos, pose: sp.poseHit, facing: face, alpha: 0.0,  dissolve: 1.00, e: 'outExpo' },
    ]);
    return { id: sp.id, fn, spec: sp };
  });

  // --------------------------------------------------------------------------
  // CAMERA CHOREOGRAPHY (Clear Unobstructed Aerial Tracking + Crater Plunge!)
  // --------------------------------------------------------------------------
  function buildCamera(t, at, trauma) {
    let cam;
    if (t < 11.20) {
      // S05A Continuous from Act I end [-0.9, 1.48, 8.6] -> dives low for 11.20 crater slam!
      const u = M3.E.inCubic(M3.inv(11.00, 11.20, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-0.9, 1.48, 8.6], [-2.0, 0.86, 6.4], u),
        target: M3.lerp3([-0.4, 1.16, 0.40], [1.0, 0.95, 0.40], u),
        fov: M3.lerp(42, 48, u),
        roll: M3.lerp(-0.02, -0.10, u),
      });
    } else if (t < 13.30) {
      // S05B Crater Slam Slow-Mo Rise & Vault onto Floating Stones!
      const u = M3.E.outCubic(M3.inv(11.20, 13.30, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-2.0, 0.86, 6.4], [-4.4, 4.4, 11.2], u),
        target: M3.lerp3([1.0, 0.95, 0.40], [0.2, 4.75, 0.10], u),
        fov: M3.lerp(48, 45, u),
        roll: M3.lerp(-0.10, 0.05, u),
      });
    } else if (t < 19.65) {
      // S06A RAZOR-CLEAR AERIAL SQUAD TRACKING CAMERA!
      // Smooth front-side arc keeping cel-shaded boulders, #1 Shield, #2 Twin-Blade & aerial Clones unobstructed!
      const cState = claudeFn(at);
      const xState = codexFn(at);
      const focus = [
        cState.pos[0] * 0.48 + xState.pos[0] * 0.52,
        M3.clamp(cState.pos[1] * 0.50 + xState.pos[1] * 0.50 + 0.55, 4.8, 7.6),
        cState.pos[2] * 0.48 + xState.pos[2] * 0.52,
      ];
      const u = M3.inv(13.30, 19.65, t);
      const orbit = -0.36 + M3.E.inOutSine(u) * 1.18; // Clean front-facing 68° sweep, ZERO boulder occlusion!
      const rad = 10.6 - Math.sin(u * Math.PI) * 1.2;
      cam = CAM3D.make({
        pos: [
          focus[0] + Math.sin(orbit) * rad,
          focus[1] + Math.sin(u * Math.PI * 2.0) * 0.85 - 0.35,
          focus[2] + Math.cos(orbit) * rad,
        ],
        target: focus,
        fov: 44 + Math.sin(u * Math.PI * 2.0) * 2.0,
        roll: Math.sin(u * Math.PI * 3.0) * 0.09,
      });
    } else if (t < 21.55) {
      // S06B Real Claude 20.40 Overhead Cleave & Falling Boulders Plunge!
      const u = M3.inv(19.65, 21.55, t);
      const xPos = codexFn(at).pos;
      cam = CAM3D.make({
        pos: M3.lerp3([1.8, 7.2, 8.8], [-1.6, 2.2, 10.2], M3.E.inOutCubic(u)),
        target: [M3.lerp(1.9, 2.2, u), Math.max(1.0, xPos[1] + 0.8), 0.1],
        fov: M3.lerp(45, 48, u),
        roll: M3.lerp(-0.12, 0.08, u),
      });
    } else {
      // S06C Plateau Settle (21.55–23.00s): Clean hero wide showing Claude left vs Codex + #1 Shield + #2 Twin-Blade intact right!
      const u = M3.E.outCubic(M3.inv(21.55, 23.00, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-1.6, 2.2, 10.2], [-1.4, 1.85, 13.6], u),
        target: M3.lerp3([1.2, 1.2, 0.1], [-0.9, 1.25, 0.15], u),
        fov: M3.lerp(48, 43, u),
        roll: M3.lerp(0.08, 0.0, u),
      });
    }
    return CAM3D.shake(cam, t, trauma, 22);
  }

  // --------------------------------------------------------------------------
  // ROCK KICK & CLASH TIMESTAMPS IN ACT II
  // --------------------------------------------------------------------------
  const ROCK_KICKS = [
    { t0: 12.65, pos: [-3.38, 3.25,  1.20], col: '#ff5c28', seed: 1265 },
    { t0: 13.15, pos: [ 2.60, 4.35,  0.78], col: '#38e8ff', seed: 1315 },
    { t0: 14.62, pos: [-2.18, 6.72,  1.78], col: '#ff5228', seed: 1462 },
    { t0: 15.75, pos: [-4.58, 5.32, -2.18], col: '#ff5228', seed: 1575 },
  ];

  const ACT2_HITS = [
    { t0: 14.15, pos: [-0.02, 6.38,  0.44], col: '#38e8ff', big: false, seed: 1415 }, // Claude vs #2 Twin-Blade!
    { t0: 15.10, pos: [ 0.35, 6.76, -0.10], col: '#ff4a20', big: false, seed: 1510 }, // Clone A vs #2 Twin-Blade!
    { t0: 16.90, pos: [-0.22, 5.72, -1.50], col: '#28e0ff', big: true,  seed: 1690 }, // Clone B CLANGS #1 Shield!
    { t0: 17.65, pos: [ 1.65, 6.35,  0.42], col: '#ff421c', big: false, seed: 1765 }, // Clone C intercepts Codex!
    { t0: 19.20, pos: [ 0.78, 6.66,  0.35], col: '#ff3814', big: false, seed: 1920 }, // Real Claude cross-slash past #2!
  ];

  // --------------------------------------------------------------------------
  // ACT II RENDER DISPATCH
  // --------------------------------------------------------------------------
  function render(ctx) {
    const { t, at, C, craters, trauma, fx } = ctx;
    const env = { domainMix: 0, storm: 0.48 + 0.14 * M3.smooth(11.0, 20.4, t), flashAmt: 0 };
    const cam = buildCamera(t, at, trauma);

    // 1. Sky, Mountains, Stone Plateau & Persistent Craters
    ARENA3D.drawSkyAndMountains(C, cam, at, env);
    ARENA3D.drawPlateau(C, cam, at, env, craters);

    // 2. Aerial Spatial Slit #2 (13.45s) deploying #2 Twin-Blade cleanly in open mid-sky beside Codex!
    if (t >= 13.43 && t <= 13.94) {
      if (VFX3D.spatialSlit) {
        VFX3D.spatialSlit(C, cam, [2.75, 6.15, 0.25], [-0.90, 0.06, 0.42], t, 13.45, {
          dur: 0.44, height: 2.7, width: 0.74, tilt: -0.18, seed: 1345,
        });
      }
    }

    // 3. Collect Deferred Matte Cel-Shaded 3D Boulders so Characters & Boulders Z-SORT TOGETHER!
    const boulders = evalBoulders(at);
    const deferredBoulders = boulders.length > 0
      ? ARENA3D.drawBoulders(C, cam, at, boulders, { deferred: true, domainMix: 0 })
      : [];

    // 4. Render All Active Characters (Claude, Codex, #1 Shield, #2 Twin-Blade, 3 Aerial Clones) + Boulders!
    const actors = [
      { id: 'claude', fn: claudeFn },
      { id: 'codex',  fn: codexFn  },
      { id: 'sp1',    fn: sp1Fn    },
    ];
    if (at >= 13.45) {
      actors.push({ id: 'sp2', fn: sp2Fn });
    }
    for (let i = 0; i < AERIAL_CLONES.length; i++) {
      const ca = AERIAL_CLONES[i];
      if (at >= ca.spec.tSpawn - 0.04 && at <= ca.spec.tPoof + 0.20) {
        actors.push({ id: ca.id, fn: ca.fn });
      }
    }
    POSES3D.renderSceneActors(C, cam, actors, at, deferredBoulders);

    // 5. Crisp 3D Weapon Slash Ribbons during aerial multi-agent clashes
    if (t >= 13.70 && t <= 20.90) {
      VFX3D.slashRibbon(C, cam, claudeFn, at, {
        color: '#ff3b1f', coreColor: '#fff5e4', dur: 0.14, samples: 12, widthScale: 1.12, alpha: 0.90,
      });
      VFX3D.slashRibbon(C, cam, codexFn, at, {
        color: '#38e8ff', coreColor: '#e8ffff', dur: 0.14, samples: 12, widthScale: 1.12, alpha: 0.88,
      });
      if (t >= 13.75 && t <= 20.40) {
        VFX3D.slashRibbon(C, cam, sp2Fn, at, {
          color: '#28e0ff', coreColor: '#ffffff', dur: 0.13, samples: 10, widthScale: 1.05, alpha: 0.86, seed: 222,
        });
      }
    }

    let focusWorld = [0.4, 5.8, 0.0];

    // 6. 11.20s Combo Crater Slam Lifting All 14 Boulders!
    if (t >= 11.18 && t < 12.60) {
      focusWorld = [1.2, 0.4, 0.4];
      VFX3D.shockRing(C, cam, [1.2, 0.08, 0.4], [0, 1, 0], t, 11.20, {
        color: '#38e8ff', r0: 0.5, r1: 11.5, dur: 0.95, width: 18,
      });
      VFX3D.shockRing(C, cam, [1.2, 0.35, 0.4], [0, 1, 0], t, 11.25, {
        color: '#ffffff', r0: 0.3, r1: 8.2, dur: 0.75, width: 11,
      });
      VFX3D.burstSparks(C, cam, [1.2, 0.25, 0.4], t, 11.20, {
        color: '#38e8ff', coreColor: '#e8ffff', count: 62, speed: 16.0, dur: 0.92, seed: 1120,
      });
    }

    // 7. Rock-Kick Impulses & Aerial Clashes
    for (let i = 0; i < ROCK_KICKS.length; i++) {
      const rk = ROCK_KICKS[i];
      if (t >= rk.t0 && t < rk.t0 + 0.50) {
        VFX3D.shockRing(C, cam, rk.pos, [0.15, 0.92, 0.15], t, rk.t0, {
          color: rk.col, r0: 0.22, r1: 3.0, dur: 0.38, width: 7,
        });
        VFX3D.burstSparks(C, cam, rk.pos, t, rk.t0, {
          color: rk.col, coreColor: '#fff6e4', count: 20, speed: 9.0, dur: 0.38, seed: rk.seed,
        });
      }
    }

    for (let i = 0; i < ACT2_HITS.length; i++) {
      const h = ACT2_HITS[i];
      if (t >= h.t0 && t < h.t0 + 0.60) {
        focusWorld = h.pos;
        VFX3D.burstSparks(C, cam, h.pos, t, h.t0, {
          color: h.col, coreColor: '#ffffff',
          count: h.big ? 48 : 26, speed: h.big ? 14.0 : 10.5, dur: h.big ? 0.55 : 0.42, seed: h.seed,
        });
        VFX3D.shockRing(C, cam, h.pos, [0.2, 0.3, 0.9], t, h.t0, {
          color: h.col, r0: 0.22, r1: h.big ? 5.2 : 3.0, dur: h.big ? 0.48 : 0.34, width: h.big ? 13 : 7,
        });
      }
    }

    // 8. Aerial Ephemeral Clones (A, B, C) Lifecycle: Pop -> Smear -> Billowing Ink Smoke Poof!
    for (let i = 0; i < AERIAL_CLONES.length; i++) {
      const ca = AERIAL_CLONES[i];
      const sp = ca.spec;
      if (t >= sp.tSpawn && t < sp.tSpawn + 0.38) {
        VFX3D.shockRing(C, cam, sp.spawnPos, [0, 0.3, 0.95], t, sp.tSpawn, {
          color: '#ff421c', r0: 0.18, r1: 2.2, dur: 0.32, width: 7,
        });
      }
      if (at >= sp.tSpawn + 0.05 && at <= sp.tPoof + 0.02) {
        VFX3D.slashRibbon(C, cam, ca.fn, at, {
          color: '#ff421c', coreColor: '#fff4d8', dur: 0.13, samples: 10, widthScale: 1.08, alpha: 0.88, seed: sp.seed,
        });
      }
      if (t >= sp.tPoof && t < sp.tPoof + 0.85) {
        VFX3D.clonePoof(C, cam, [sp.strikePos[0], sp.strikePos[1] + 0.85, sp.strikePos[2]], t, sp.tPoof, {
          scale: sp.poofScale, dur: 0.78, color: '#ff3e14', seed: sp.seed + 77,
        });
      }
    }

    // 9. S06 Crisp Subtle Impact-Beat rblur ONLY (<= 0.024 so cel-shaded boulders stay razor-sharp!)
    if (t >= 13.30 && t < 20.38) {
      const beat = Math.max(
        M3.pulse(t, 14.15, 0.01, 0.14),
        M3.pulse(t, 15.10, 0.01, 0.14),
        M3.pulse(t, 16.90, 0.01, 0.18),
        M3.pulse(t, 17.65, 0.01, 0.14),
        M3.pulse(t, 18.45, 0.01, 0.16),
        M3.pulse(t, 19.20, 0.01, 0.14)
      );
      fx.rblur = Math.min(Math.max(fx.rblur, 0.022 * beat), 0.025);
    }

    // 10. 20.40s REAL CLAUDE AERIAL SMOKE-AMBUSH CLEAVE (bw_red hitstop!) + 21.40 Plateau Crash!
    if (t >= 20.39 && t < 21.40) {
      focusWorld = [1.85, 5.85, 0.06];
      VFX3D.shockRing(C, cam, [1.85, 5.85, 0.06], [0, 0.45, 0.89], t, 20.40, {
        color: '#ff3814', r0: 0.4, r1: 9.2, dur: 0.72, width: 18,
      });
      VFX3D.shockRing(C, cam, [1.85, 5.85, 0.06], [0, 1, 0], t, 20.44, {
        color: '#fff0d0', r0: 0.3, r1: 7.4, dur: 0.60, width: 12,
      });
      VFX3D.burstSparks(C, cam, [1.85, 5.85, 0.06], t, 20.40, {
        color: '#ff3814', coreColor: '#ffffff', count: 72, speed: 18.0, dur: 0.88, seed: 2040,
      });
      fx.rblur = Math.min(Math.max(fx.rblur, 0.024 * M3.pulse(t, 20.40, 0.02, 0.45)), 0.025);
    }
    if (t >= 21.38 && t < 22.45) {
      focusWorld = [2.8, 0.4, 0.0];
      VFX3D.shockRing(C, cam, [3.2, 0.10, 0.0], [0, 1, 0], t, 21.40, {
        color: '#38e8ff', r0: 0.5, r1: 10.2, dur: 0.82, width: 14,
      });
      VFX3D.burstSparks(C, cam, [3.2, 0.20, 0.0], t, 21.40, {
        color: '#ff6430', coreColor: '#fff2d8', count: 44, speed: 13.5, dur: 0.72, seed: 2140,
      });
    }
    if (t >= 22.12 && t < 22.85) {
      const cPos = claudeFn(at).pos;
      VFX3D.burstSparks(C, cam, [cPos[0] + 0.5, 0.10, cPos[2]], t, 22.15, {
        color: '#ff5228', coreColor: '#fff4d8', count: 24, speed: 9.0, dur: 0.48, seed: 2215,
      });
    }

    const focusScreenPt = CAM3D.project(cam, focusWorld);
    return { cam, env, focusScreenPt };
  }

  root.CHOREO_ACT2 = {
    render,
    claudeFn,
    codexFn,
    sp1Fn,
    sp2Fn,
    AERIAL_CLONES,
    evalBoulders,
  };
})(typeof window !== 'undefined' ? window : globalThis);
