// ============================================================================
//  stickman_v2/engine/choreo_act2.js — ACT II: v3 ZERO-IDLE Aerial Multi-Agent Relay
//  Shots: S05_crater_lift (11.00–13.30s), S06_aerial_squad (13.30–23.00s)
//  CONCURRENT NONSTOP AERIAL CHOREOGRAPHY: Claude + Codex + #1 Shield + #2 Twin-Blade
//  constantly hopping boulders, cutting off lanes, and clashing with 5 aerial Clones
//  (A2, A, B, C, D) — ZERO idle standing ("原地罚站") at any frame!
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
    // Key stepping-stone boulders aligned with concurrent aerial hops & kick beats!
    { id: 0,  origin: [-1.4, 0.2,  0.9], hover: [-3.4, 2.7,  1.2], size: [1.18, 0.72, 1.06], kickT: 12.65, seed: 201 },
    { id: 1,  origin: [ 1.8, 0.2,  0.6], hover: [ 2.6, 3.8,  0.8], size: [1.14, 0.68, 0.98], kickT: 13.15, seed: 202 },
    { id: 2,  origin: [ 0.4, 0.2, -0.8], hover: [ 0.2, 5.1, -1.6], size: [1.22, 0.72, 1.06], kickT: 16.90, seed: 203 },
    { id: 3,  origin: [-0.6, 0.2,  1.2], hover: [-2.2, 6.2,  1.8], size: [1.18, 0.70, 1.02], kickT: 14.62, seed: 204 },
    { id: 4,  origin: [ 2.4, 0.2, -0.9], hover: [ 3.4, 6.8, -1.4], size: [1.20, 0.74, 1.06], kickT: 14.65, seed: 205 },
    { id: 5,  origin: [-2.2, 0.2, -1.4], hover: [-4.6, 4.8, -2.2], size: [1.32, 0.86, 1.12], kickT: 15.75, seed: 206 },
    // Surrounding dramatic 3D parallax boulders (CLEAR of center camera sightline!)
    { id: 6,  origin: [ 3.2, 0.2,  1.8], hover: [ 6.8, 4.4,  3.4], size: [1.38, 0.92, 1.22], kickT: 99,    seed: 207 },
    { id: 7,  origin: [ 0.8, 0.2, -2.0], hover: [ 1.2, 8.6, -3.5], size: [1.24, 0.86, 1.10], kickT: 99,    seed: 208 },
    { id: 8,  origin: [-1.8, 0.2,  2.2], hover: [-4.8, 7.9,  3.2], size: [0.96, 0.72, 0.88], kickT: 16.85, seed: 209 },
    { id: 9,  origin: [ 2.0, 0.2, -0.2], hover: [ 4.8, 3.0, -0.6], size: [0.90, 0.62, 0.84], kickT: 14.95, seed: 210 },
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
  // REAL CLAUDE (Act II: 11.00 – 23.00s — Continuous Aerial Vault & Clone Relay!)
  // --------------------------------------------------------------------------
  const claudeFn = POSES3D.makeActor(POSES3D.claudeBase({
    cuts: [13.30],
  }), [
    // S05 Seamless handoff from Act I [-3.20, 0, 0.40] -> vaults onto rising Boulder B0!
    { t: 11.00, pos: [-3.20, 0.0,  0.40], pose: 'guard_claude', facing: 0.08, eyeFlare: 0.96 },
    { t: 11.20, pos: [-3.25, 0.0,  0.45], pose: 'guard_block',  facing: 0.08, eyeFlare: 1.00, squash: 0.84, e: 'snap' },
    { t: 11.85, pos: [-3.40, 1.85, 0.95], pose: 'air_leap',     facing: 0.14, eyeFlare: 0.95, arcY: 1.05, e: 'outCubic' },
    { t: 12.55, pos: [-3.40, 3.35, 1.20], pose: 'crouch_coil',  facing: 0.22, eyeFlare: 1.00, e: 'outQuad' },
    // 12.65 Rock kick off Boulder B0 dodging #1 Shield's low boulder ram!
    { t: 12.68, pos: [-3.38, 3.42, 1.20], pose: 'rock_kickoff', facing: 0.36, eyeFlare: 1.00, e: 'snap' },
    { t: 13.28, pos: [-1.10, 5.65, 0.95], pose: 'dash_lean',    facing: -0.15, eyeFlare: 1.00, arcY: 0.75, e: 'outCubic' },

    // S06 Nonstop 4-Way Concurrent Aerial Skirmish (13.30 – 23.00s)
    { t: 13.30, pos: [-1.10, 5.65, 0.95], pose: 'dash_lean',    facing: -0.15, eyeFlare: 1.00 },
    { t: 13.86, pos: [-0.85, 6.20, 0.72], pose: 'windup_slash', facing: -0.18, eyeFlare: 1.00, e: 'outQuad' },
    // 14.15 Mid-air parry clash against newly summoned #2 Twin-Blade -> 14.28 flicks Clone A2 down at #1 Shield!
    { t: 14.15, pos: [-0.45, 6.35, 0.55], pose: 'slash_horiz',  facing: -0.22, eyeFlare: 1.00, e: 'whip' },
    { t: 14.28, pos: [-0.95, 6.52, 0.92], pose: 'seal_onehand', facing: -0.32, eyeFlare: 1.00, e: 'snap' },
    // 14.55 / 14.62 Vaults onto Boulder B3 (-2.2, 6.2, 1.8), pops Aerial Clone A off rock kick!
    { t: 14.55, pos: [-2.18, 6.85, 1.78], pose: 'crouch_coil',  facing: -0.35, eyeFlare: 1.00, e: 'outCubic' },
    { t: 14.65, pos: [-2.16, 6.90, 1.76], pose: 'rock_kickoff', facing: -0.40, eyeFlare: 1.00, e: 'snap' },
    // 15.25–15.75 Evades #1 Shield + #2 Twin-Blade chasing across B3->B5, kicks off B5!
    { t: 15.22, pos: [-3.55, 6.25, -0.35], pose: 'air_flip',    facing: 0.12, eyeFlare: 0.98, arcY: 0.65, e: 'inOutQuad' },
    { t: 15.72, pos: [-4.58, 5.45, -2.18], pose: 'crouch_coil', facing: 0.28, eyeFlare: 1.00, e: 'outCubic' },
    { t: 15.80, pos: [-4.56, 5.52, -2.16], pose: 'rock_kickoff', facing: 0.32, eyeFlare: 1.00, e: 'snap' },
    // 16.05 & 16.25 Forced by Twin-Blade's chase to chain-pop Aerial Clone B & Clone C!
    { t: 16.18, pos: [-3.65, 6.85, -1.25], pose: 'seal_onehand', facing: 0.25, eyeFlare: 1.00, e: 'outQuad' },
    // 16.85 Kicks cleanly off upper Boulder B8 -> 17.16 whips around spotting #2 Twin-Blade -> 17.42 MID-AIR SPINNING PARRY CLASH!
    { t: 16.85, pos: [-3.85, 8.20,  1.85], pose: 'rock_kickoff', facing: 0.22, eyeFlare: 1.00, arcY: 0.55, e: 'outCubic' },
    { t: 17.16, pos: [-2.85, 7.82,  0.88], pose: 'windup_slash', facing: Math.PI - 0.35, eyeFlare: 1.00, e: 'inQuad' },
    { t: 17.42, pos: [-2.55, 7.58,  0.62], pose: 'spin_heel_kick', facing: Math.PI - 0.28, eyeFlare: 1.00, squash: 1.16, e: 'outExpo' },
    // 17.74 Acrobatic backflip rebounding onto upper-center sky apex -> 18.02 coiled seal launching Clone D!
    { t: 17.74, pos: [-1.15, 8.65,  0.35], pose: 'air_flip',     facing: 0.14, eyeFlare: 0.98, arcY: 0.72, e: 'outCubic' },
    { t: 18.02, pos: [-0.85, 8.45,  0.22], pose: 'seal_onehand', facing: 0.10, eyeFlare: 1.00, squash: 0.86, e: 'snap' },
    // 18.24 Explosive mid-air dive plunge straight through drifting smoke -> 18.88 windup -> 19.20 cross-slash clash!
    { t: 18.24, pos: [-0.95, 8.25,  0.18], pose: 'rock_kickoff', facing: 0.08, eyeFlare: 1.00, e: 'snap' },
    { t: 18.55, pos: [-1.15, 7.05,  0.12], pose: 'air_dive_slash', facing: 0.06, eyeFlare: 1.00, e: 'outExpo' },
    { t: 18.88, pos: [-0.45, 6.72,  0.18], pose: 'windup_slash', facing: 0.05, eyeFlare: 1.00, e: 'inQuad' },
    // 19.20 Cross-slashes past #2 Twin-Blade mid-air!
    { t: 19.20, pos: [ 0.35, 6.65,  0.22], pose: 'slash_horiz',  facing: 0.04, eyeFlare: 1.00, e: 'outExpo' },
    // 19.95 Rockets overhead above Codex -> 20.40 BLAZING AERIAL CLEAVE (bw_red hitstop!)
    { t: 19.95, pos: [ 1.65, 8.95,  0.08], pose: 'star_dive_apex', facing: 0.04, eyeFlare: 1.00, arcY: 0.85, e: 'outCubic' },
    { t: 20.40, pos: [ 1.55, 6.20,  0.04], pose: 'air_dive_slash', facing: 0.04, eyeFlare: 1.00, e: 'slam',
      wpn: { hand: 'R', pitch: -1.18, yaw: -0.15, roll: 0.15, len: 1.92 } },
    // 20.80–23.00 Graceful aerial backflip & skid landing solo far left at EXACT [-6.80, 0, 0.40]!
    { t: 21.15, pos: [-2.40, 3.80,  0.22], pose: 'air_flip',     facing: 0.04, eyeFlare: 0.94, arcY: 1.2, e: 'outCubic' },
    { t: 21.85, pos: [-5.40, 0.0,   0.35], pose: 'skid_brake',   facing: 0.04, eyeFlare: 0.92, e: 'outQuart' },
    { t: 22.35, pos: [-6.80, 0.0,   0.40], pose: 'blade_brake',  facing: 0.04, eyeFlare: 0.95, e: 'outCubic' },
    { t: 23.00, pos: [-6.80, 0.0,   0.40], pose: 'guard_claude', facing: 0.04, eyeFlare: 0.98, e: 'outQuad' },
  ]);

  // --------------------------------------------------------------------------
  // CODEX (Act II: 11.00 – 23.00s — NONSTOP Boulder-to-Boulder Assault, ZERO Idle!)
  // --------------------------------------------------------------------------
  const codexFn = POSES3D.makeActor(POSES3D.codexBase({
    cuts: [13.30],
  }), [
    // S05 Seamless handoff from Act I [1.40, 0.85, 0.34] -> 11.20 Combo Crater Slam!
    { t: 11.00, pos: [ 1.40, 0.85, 0.34], pose: 'air_leap',    facing: Math.PI + 0.10, eyeFlare: 1.00,
      wpn: { hand: 'BOTH', pitch: 1.32, yaw: 0.0, roll: 0.0, len: 2.66 } },
    { t: 11.20, pos: [ 1.20, 0.0,  0.40], pose: 'halberd_overhead_slam', facing: Math.PI + 0.10, eyeFlare: 1.00, e: 'slam' },
    { t: 11.82, pos: [ 1.32, 0.45, 0.46], pose: 'crouch_coil', facing: Math.PI + 0.06, eyeFlare: 0.98, squash: 0.86,
      wpn: { hand: 'BOTH', pitch: 0.55, yaw: 0.08, roll: 0.0, len: 2.62 }, e: 'outQuad' },
    { t: 12.60, pos: [ 2.60, 4.42, 0.80], pose: 'air_leap',    facing: Math.PI - 0.12, eyeFlare: 0.98, arcY: 1.05,
      wpn: { hand: 'BOTH', pitch: 0.45, yaw: 0.10, roll: 0.0, len: 2.62 }, e: 'outCubic' },
    { t: 13.15, pos: [ 2.60, 4.48, 0.78], pose: 'rock_kickoff', facing: Math.PI - 0.22, eyeFlare: 1.00,
      wpn: { hand: 'BOTH', pitch: 0.25, yaw: 0.08, roll: 0.0, len: 2.62 }, e: 'snap' },

    // S06 Nonstop Boulder-Hopping Commander! (NEVER stands still watching!)
    { t: 13.30, pos: [ 2.52, 5.15, 0.52], pose: 'dash_lean',         facing: Math.PI - 0.18, eyeFlare: 1.00 },
    // 13.45 Mid-air codex_quick_flick -> tears open-sky Spatial Slit #2 at [2.75, 6.15, 0.25]!
    { t: 13.45, pos: [ 2.45, 5.55, 0.42], pose: 'codex_quick_flick', facing: Math.PI - 0.22, eyeFlare: 1.00, e: 'snap' },
    { t: 13.78, pos: [ 2.22, 5.88, 0.22], pose: 'dash_lean',         facing: Math.PI - 0.16, eyeFlare: 1.00,
      wpn: { hand: 'BOTH', pitch: 0.18, yaw: 0.08, roll: 0.0, len: 2.62 }, e: 'outQuad' },
    // 14.35 Vaults high-right onto upper Boulder B4!
    { t: 14.35, pos: [ 3.42, 7.25, -1.25], pose: 'air_leap',         facing: Math.PI - 0.26, eyeFlare: 0.98, arcY: 0.55,
      wpn: { hand: 'BOTH', pitch: 0.48, yaw: 0.12, roll: 0.0, len: 2.62 }, e: 'outCubic' },
    // 14.95 Dives & kicks off right-side Boulder B9 ([4.8, 3.0, -0.6]) sweeping across the arena!
    { t: 14.95, pos: [ 4.55, 3.72, -0.58], pose: 'rock_kickoff',     facing: Math.PI + 0.15, eyeFlare: 1.00, arcY: 0.45,
      wpn: { hand: 'BOTH', pitch: 0.12, yaw: 0.05, roll: 0.0, len: 2.62 }, e: 'inOutCubic' },
    // 15.60 Rebounds off Boulder B1 surging back into center sky!
    { t: 15.60, pos: [ 2.55, 4.55,  0.78], pose: 'dash_lean',        facing: Math.PI + 0.12, eyeFlare: 1.00, arcY: 0.65,
      wpn: { hand: 'BOTH', pitch: 0.10, yaw: 0.08, roll: 0.0, len: 2.62 }, e: 'outCubic' },
    // 16.25 Massive aerial crescent halberd sweep cutting off Claude's center lane!
    { t: 16.25, pos: [ 1.15, 6.45,  1.15], pose: 'halberd_sweep',    facing: Math.PI + 0.18, eyeFlare: 1.00, arcY: 0.55, e: 'whip' },
    // 16.95 Vaults across upper B4 curving sharply back to intercept Aerial Clone C!
    { t: 16.95, pos: [ 2.85, 7.15, -0.45], pose: 'rock_kickoff',     facing: Math.PI - 0.20, eyeFlare: 0.98, arcY: 0.50,
      wpn: { hand: 'BOTH', pitch: 0.35, yaw: 0.10, roll: 0.0, len: 2.62 }, e: 'inOutCubic' },
    // 17.65 Slashes cleanly through Aerial Clone C mid-air!
    { t: 17.65, pos: [ 2.05, 6.25,  0.45], pose: 'halberd_parry_high', facing: Math.PI + 0.05, eyeFlare: 1.00, e: 'whip' },
    // 18.30 Presses straight into the drifting smoke cloud hunting Claude!
    { t: 18.30, pos: [ 0.65, 6.65, -0.45], pose: 'dash_lean',        facing: Math.PI - 0.14, eyeFlare: 1.00, arcY: 0.45,
      wpn: { hand: 'BOTH', pitch: 0.14, yaw: 0.08, roll: 0.0, len: 2.62 }, e: 'outQuad' },
    // 18.95 Lunges high-center driving halberd spearhead to trap Claude's upper lane!
    { t: 18.95, pos: [ 1.55, 7.55,  0.15], pose: 'halberd_thrust',   facing: Math.PI + 0.06, eyeFlare: 1.00, arcY: 0.55, e: 'whip' },
    // 19.75 Snaps halberd overhead sensing Real Claude diving out of smoke blindspot!
    { t: 19.75, pos: [ 2.25, 6.15,  0.12], pose: 'halberd_parry_high', facing: Math.PI + 0.04, eyeFlare: 1.00, arcY: 0.30, e: 'snap' },
    // 20.40 Spiked downward by Real Claude's aerial cleave (bw_red hitstop!) -> 21.40 plateau crash -> EXACT [3.60, 0, 0]!
    { t: 20.40, pos: [ 2.25, 5.55,  0.08], pose: 'halberd_parry_high', facing: Math.PI + 0.04, eyeFlare: 1.00, squash: 0.78, e: 'snap' },
    { t: 21.40, pos: [ 3.20, 0.0,   0.00], pose: 'crouch_coil',      facing: Math.PI, eyeFlare: 0.85, e: 'inQuad',
      wpn: { hand: 'BOTH', pitch: 0.35, yaw: 0.15, roll: 0.0, len: 2.62 } },
    { t: 22.25, pos: [ 3.60, 0.0,   0.00], pose: 'skid_brake',       facing: Math.PI, eyeFlare: 0.90,
      wpn: { hand: 'BOTH', pitch: 0.45, yaw: 0.18, roll: -0.08, len: 2.60 }, e: 'outCubic' },
    { t: 23.00, pos: [ 3.60, 0.0,   0.00], pose: 'guard_codex',      facing: Math.PI, eyeFlare: 0.94, e: 'outQuad' },
  ]);

  // --------------------------------------------------------------------------
  // PERSISTENT #1 SHIELD VANGUARD (sp1 — NONSTOP Boulder-Hopping Interceptor!)
  // ZERO idle pauses, ALWAYS upright/athletic (ZERO inverted legs!)
  // Continuous from Act I [2.02, 0.55, 0.93] -> EXACT Act III [1.80, 0, -1.60]!
  // --------------------------------------------------------------------------
  const sp1Fn = POSES3D.makeActor(POSES3D.spiritBase(0, 'shield', { cuts: [13.30] }), [
    { t: 11.00, pos: [ 2.02, 0.55,  0.93], pose: 'spirit_charge', facing: Math.PI + 0.12, alpha: 1.0 },
    // 11.20 Combo-slams alongside Codex lifting the 14 boulders!
    { t: 11.20, pos: [ 1.88, 0.0,   0.94], pose: 'shield_bash',   facing: Math.PI + 0.12, alpha: 1.0, squash: 0.88, e: 'slam' },
    { t: 11.82, pos: [ 1.65, 0.45,  0.45], pose: 'crouch_coil',   facing: Math.PI + 0.10, alpha: 1.0, e: 'outQuad' },
    // 12.35–12.95 Hops low across rising stone field ramming past B0 & cutting off Claude's lower escape!
    { t: 12.35, pos: [-0.25, 2.35,  0.95], pose: 'spirit_charge', facing: Math.PI + 0.14, alpha: 1.0, arcY: 0.65, e: 'inOutCubic' },
    { t: 12.95, pos: [-1.95, 3.65,  0.65], pose: 'shield_bash',   facing: Math.PI + 0.18, alpha: 1.0, arcY: 0.45, e: 'whip' },
    // 13.60–14.18 Vaults upward across B2 -> B1 sweeping the mid-tier rocks!
    { t: 13.60, pos: [-0.35, 4.95, -0.75], pose: 'spirit_charge', facing: Math.PI - 0.18, alpha: 1.0, arcY: 0.60, e: 'inOutCubic' },
    { t: 14.18, pos: [ 1.45, 4.45,  0.35], pose: 'rock_kickoff',  facing: Math.PI + 0.12, alpha: 1.0, arcY: 0.50, e: 'outCubic' },
    // 14.58–14.80 Surges forward-up to intercept & SMASH concurrent Clone A2 (14.80 shield_clang!)
    { t: 14.58, pos: [ 0.65, 5.25,  0.65], pose: 'spirit_charge', facing: Math.PI + 0.18, alpha: 1.0, arcY: 0.45, e: 'inQuad' },
    { t: 14.80, pos: [-0.55, 5.65,  0.88], pose: 'shield_bash',   facing: Math.PI + 0.22, alpha: 1.0, squash: 1.06, e: 'whip' },
    // 15.45–16.20 Bounds off Boulder B3 pressing Claude -> pivots left-high toward B2!
    { t: 15.45, pos: [-1.85, 6.45,  1.55], pose: 'rock_kickoff',  facing: Math.PI - 0.25, alpha: 1.0, arcY: 0.55, e: 'inOutCubic' },
    { t: 16.20, pos: [-0.85, 5.95, -0.35], pose: 'spirit_charge', facing: Math.PI - 0.22, alpha: 1.0, arcY: 0.55, e: 'outQuad' },
    // 16.90 HARD-BLOCKS Aerial Clone B slamming into his cyan buckler (16.90 shield_clang!) -> 17.35 shield_bash!
    { t: 16.90, pos: [-0.15, 5.75, -1.48], pose: 'shield_block',  facing: Math.PI - 0.26, alpha: 1.0, squash: 0.86, e: 'snap' },
    { t: 17.35, pos: [-0.55, 5.90, -1.20], pose: 'shield_bash',   facing: Math.PI - 0.20, alpha: 1.0, squash: 1.06, e: 'whip' },
    // 17.98–18.62 Dashes right-mid across B2->B1 smashing concurrent Clone D aside (18.62 shield_clang!)
    { t: 17.98, pos: [ 0.85, 5.20, -0.55], pose: 'spirit_charge', facing: Math.PI - 0.12, alpha: 1.0, arcY: 0.50, e: 'inQuad' },
    { t: 18.62, pos: [ 1.35, 5.55, -0.25], pose: 'shield_bash',   facing: Math.PI + 0.08, alpha: 1.0, squash: 1.08, e: 'whip' },
    // 19.35–20.45 Rockets upward trying to shield Codex during Claude's ambush -> descends upright to [1.80, 0, -1.60]!
    { t: 19.35, pos: [ 1.70, 6.20, -0.65], pose: 'spirit_charge', facing: Math.PI - 0.12, alpha: 1.0, arcY: 0.55, e: 'outCubic' },
    { t: 20.05, pos: [ 1.95, 5.75, -0.85], pose: 'shield_block',  facing: Math.PI - 0.08, alpha: 1.0, arcY: 0.35, e: 'snap' },
    { t: 20.45, pos: [ 1.55, 5.10, -1.25], pose: 'shield_block',  facing: Math.PI - 0.10, alpha: 1.0, squash: 0.88, e: 'outQuad' },
    { t: 21.45, pos: [ 1.65, 0.0,  -1.60], pose: 'shield_block',  facing: Math.PI, alpha: 1.0, squash: 0.88, e: 'inQuad' },
    { t: 22.15, pos: [ 1.80, 0.0,  -1.60], pose: 'shield_block',  facing: Math.PI, alpha: 1.0, squash: 1.00, e: 'outCubic' },
    { t: 23.00, pos: [ 1.80, 0.0,  -1.60], pose: 'shield_block',  facing: Math.PI, alpha: 1.0, e: 'linear' },
  ]);

  // --------------------------------------------------------------------------
  // PERSISTENT #2 TWIN-BLADE STRIKER (sp2 — NONSTOP High-Speed Assassin Pressure!)
  // Emerges from open-sky 13.45 Spatial Slit #2 -> vaults THROUGH smoke chasing Claude -> EXACT [2.20, 0, 1.80]!
  // --------------------------------------------------------------------------
  const sp2Fn = POSES3D.makeActor(POSES3D.spiritBase(1, 'twinblade', { cuts: [13.48] }), [
    { t: 13.45, pos: [ 2.75, 5.45,  0.25], pose: 'twin_flurry',  facing: Math.PI - 0.28, alpha: 0.0,  portalEmergence: 0.0 },
    { t: 13.52, pos: [ 2.70, 5.65,  0.22], pose: 'twin_flurry',  facing: Math.PI - 0.28, alpha: 0.96, portalEmergence: 0.65, cut: true },
    // 13.72 Springs straight out of open-sky slit directly at Claude!
    { t: 13.72, pos: [ 2.10, 6.35,  0.15], pose: 'rock_kickoff', facing: Math.PI - 0.28, alpha: 1.0, portalEmergence: 1.0, e: 'outCubic' },
    // 14.15 Blazing dual-dagger clash with Claude mid-air!
    { t: 14.15, pos: [ 0.42, 6.42,  0.32], pose: 'twin_flurry',  facing: Math.PI - 0.22, alpha: 1.0, portalEmergence: 1.0, e: 'whip' },
    // 14.65 Rebounds dynamically off upper Boulder B4 -> 15.10 lightning flurry with Aerial Clone A!
    { t: 14.65, pos: [ 3.25, 7.42, -1.32], pose: 'rock_kickoff', facing: Math.PI + 0.16, alpha: 1.0, portalEmergence: 1.0, arcY: 0.55, e: 'outCubic' },
    { t: 15.10, pos: [ 0.72, 6.78, -0.22], pose: 'twin_flurry',  facing: Math.PI + 0.18, alpha: 1.0, portalEmergence: 1.0, e: 'whip' },
    // 15.65–17.45 IMMEDIATELY VAULTS THROUGH FADING SMOKE CHASING CLAUDE ACROSS BOULDERS B3 & B8!
    { t: 15.65, pos: [-0.65, 6.95,  0.72], pose: 'dash_lean',    facing: Math.PI + 0.28, alpha: 1.0, portalEmergence: 1.0, arcY: 0.45, e: 'outQuad' },
    { t: 16.25, pos: [-2.18, 6.85,  1.75], pose: 'rock_kickoff', facing: Math.PI + 0.34, alpha: 1.0, portalEmergence: 1.0, arcY: 0.40, e: 'inOutCubic' },
    { t: 16.85, pos: [-4.35, 8.25,  2.75], pose: 'twin_launch',  facing: Math.PI - 0.45, alpha: 1.0, portalEmergence: 1.0, arcY: 0.55, e: 'whip' },
    // 17.42 Dives directly into Claude's mid-air spinning counter-parry! -> 17.78 rebounds wide-flipping onto upper right!
    { t: 17.42, pos: [-3.15, 7.60,  0.82], pose: 'twin_flurry',  facing: -0.22,          alpha: 1.0, portalEmergence: 1.0, squash: 1.12, e: 'outExpo' },
    { t: 17.82, pos: [-2.85, 8.15,  2.05], pose: 'air_flip',     facing: -0.35,          alpha: 1.0, portalEmergence: 1.0, arcY: 0.55, e: 'outCubic' },
    // 18.38 Springs cleanly forward-right tightening the net -> 19.20 cross-clash with Real Claude!
    { t: 18.38, pos: [-0.65, 7.65,  1.65], pose: 'rock_kickoff', facing: -0.18,          alpha: 1.0, portalEmergence: 1.0, arcY: 0.48, e: 'inOutCubic' },
    { t: 19.20, pos: [ 1.15, 6.68,  0.48], pose: 'twin_flurry',  facing: Math.PI + 0.15, alpha: 1.0, portalEmergence: 1.0, e: 'whip' },
    // 19.88–20.48 Rebounds wide right & dives cleanly down beside Codex -> EXACT [2.20, 0, 1.80]!
    { t: 19.88, pos: [ 2.35, 6.45,  1.45], pose: 'twin_launch',  facing: Math.PI + 0.14, alpha: 1.0, portalEmergence: 1.0, arcY: 0.45, e: 'outQuad' },
    { t: 20.48, pos: [ 2.55, 5.25,  1.60], pose: 'dash_lean',    facing: Math.PI + 0.08, alpha: 1.0, portalEmergence: 1.0, e: 'inQuad' },
    { t: 21.48, pos: [ 2.15, 0.0,   1.75], pose: 'crouch_coil',  facing: Math.PI, alpha: 1.0, portalEmergence: 1.0, e: 'inQuad' },
    { t: 22.15, pos: [ 2.20, 0.0,   1.80], pose: 'twin_flurry',  facing: Math.PI, alpha: 1.0, portalEmergence: 1.0, e: 'outCubic' },
    { t: 23.00, pos: [ 2.20, 0.0,   1.80], pose: 'twin_flurry',  facing: Math.PI, alpha: 1.0, portalEmergence: 1.0, e: 'linear' },
  ]);

  // --------------------------------------------------------------------------
  // 5 PHANTOM ASSASSIN AERIAL CLONES (v4 5-Stage Acrobatic Martial-Arts Builder!)
  // Wide blazing 3D curved paths (9–15 u/s) + 5-6 distinct poses:
  // Coiled Launch -> Blazing Vault -> Air Flip/Relay -> Windup Backswing -> Explosive Cleave!
  // --------------------------------------------------------------------------
  const AERIAL_CLONE_SPECS = [
    // Concurrent Clone A2 (14.28 -> 14.80 hits #1 Shield -> 14.94 poof!)
    {
      id: 'cA2_act2', seed: 2428,
      tSpawn: 14.28, tStrike: 14.80, tPoof: 14.94, poofScale: 1.35,
      spawnPos:  [-1.05, 6.55,  0.95],
      dashPos:   [-2.35, 7.35,  2.35],
      midPos:    [-2.65, 7.65,  2.85],
      windupPos: [-1.55, 6.75,  1.95],
      strikePos: [-0.88, 5.65,  0.88],
      poseLaunch: 'crouch_coil', poseDash: 'dash_lean', poseMid: 'air_flip', poseHit: 'slash_down',
      arcY: 0.55,
    },
    // Aerial Clone A (14.55 -> 15.10 trades flurry with #2 Twin-Blade -> 15.25 smoke poof!)
    {
      id: 'cA_act2', seed: 2455,
      tSpawn: 14.55, tStrike: 15.10, tPoof: 15.25, poofScale: 1.55,
      spawnPos:  [-2.20, 6.88,  1.78],
      dashPos:   [-1.65, 6.20,  3.05],
      midPos:    [-0.45, 7.15,  2.75],
      windupPos: [-0.35, 7.10,  1.35],
      strikePos: [ 0.02, 6.76, -0.04],
      poseLaunch: 'rock_kickoff', poseDash: 'dash_lean', poseMid: 'air_flip', poseHit: 'slash_horiz',
      arcY: 0.60,
    },
    // Aerial Clone B (16.05 -> 16.90 slams #1 Shield's buckler -> 17.05 poof!)
    {
      id: 'cB_act2', seed: 2605,
      tSpawn: 16.05, tStrike: 16.90, tPoof: 17.05, poofScale: 1.40,
      spawnPos:  [-3.85, 6.35, -1.55],
      dashPos:   [-4.45, 7.45, -3.15],
      midPos:    [-2.55, 8.65, -3.55],
      windupPos: [-1.25, 7.45, -2.55],
      strikePos: [-0.58, 5.75, -1.45],
      poseLaunch: 'crouch_coil', poseDash: 'air_leap', poseMid: 'air_flip', poseHit: 'slash_down',
      arcY: 0.75,
    },
    // Aerial Clone C (16.25 -> 17.65 TRUE BOULDER-TO-BOULDER RELAY HOP onto Codex -> 17.80 decoy smoke!)
    {
      id: 'cC_act2', seed: 2625,
      tSpawn: 16.25, tStrike: 17.65, tPoof: 17.80, poofScale: 1.70,
      spawnPos:  [-3.55, 6.95,  0.65],
      strikePos: [ 1.35, 6.42,  0.42],
      relayKeys: [
        { t: 16.25, pos: [-3.55, 6.95, 0.65], pose: 'crouch_coil',      squash: 0.78, cut: true },
        { t: 16.46, pos: [-4.45, 7.95, 2.25], pose: 'dash_lean',        squash: 1.12, e: 'outQuad' },
        // 16.68 Kicks explosively off upper Boulder B8!
        { t: 16.68, pos: [-4.68, 8.52, 3.05], pose: 'rock_kickoff',     squash: 0.82, e: 'snap' },
        // 17.08 Full soaring mid-air somersault across center sky!
        { t: 17.08, pos: [-1.65, 9.55, 2.35], pose: 'air_flip',         squash: 0.90, arcY: 0.85, e: 'inOutQuad' },
        // 17.38 Exaggerated overhead backswing directly above Codex!
        { t: 17.38, pos: [ 0.55, 8.35, 1.25], pose: 'windup_slash',     squash: 0.84, e: 'inQuad' },
        // 17.65 Explosive plunging cleave onto Codex's halberd!
        { t: 17.65, pos: [ 1.35, 6.42, 0.42], pose: 'clone_drop_slash', squash: 1.18, e: 'outExpo' },
      ],
    },
    // Concurrent Clone D (18.02 -> 18.62 rushes #1 Shield -> 18.78 poof!)
    {
      id: 'cD_act2', seed: 2802,
      tSpawn: 18.02, tStrike: 18.62, tPoof: 18.78, poofScale: 1.38,
      spawnPos:  [-1.95, 7.25, -0.20],
      dashPos:   [-2.35, 6.25, -1.65],
      midPos:    [-0.95, 5.25, -2.05],
      windupPos: [ 0.15, 5.15, -1.15],
      strikePos: [ 0.85, 5.58, -0.25],
      poseLaunch: 'crouch_coil', poseDash: 'dash_lean', poseMid: 'air_flip', poseHit: 'slash_upper',
      arcY: 0.55,
    },
  ];

  const AERIAL_CLONES = AERIAL_CLONE_SPECS.map((sp) => {
    let keys;
    let faceEnd;
    let carryDir;
    let hitPose;

    if (sp.relayKeys) {
      // Custom multi-hop boulder relay trajectory (cC_act2)
      const rk = sp.relayKeys;
      keys = [
        {
          t: sp.tSpawn - 0.02, pos: rk[0].pos, pose: rk[0].pose,
          facing: POSES3D.facingBetween(rk[0].pos, rk[1].pos), alpha: 0.0, dissolve: 0.0, squash: 0.78,
        },
      ];
      for (let i = 0; i < rk.length; i++) {
        const cur = rk[i];
        const next = rk[Math.min(i + 1, rk.length - 1)];
        const prev = rk[Math.max(i - 1, 0)];
        const f = i < rk.length - 1
          ? POSES3D.facingBetween(cur.pos, next.pos)
          : POSES3D.facingBetween(prev.pos, cur.pos);
        keys.push(Object.assign({ alpha: i === rk.length - 1 ? 1.0 : 0.96, dissolve: 0.0, facing: f }, cur));
      }
      const pPrev = rk[rk.length - 2].pos;
      const pHit = rk[rk.length - 1].pos;
      faceEnd = POSES3D.facingBetween(pPrev, pHit);
      carryDir = M3.norm(M3.sub(pHit, pPrev));
      hitPose = rk[rk.length - 1].pose;
    } else {
      // Dynamic 5-stage acrobatic assassin trajectory!
      const dur = sp.tStrike - sp.tSpawn;
      const tDash   = sp.tSpawn + dur * 0.16;
      const tMid    = sp.tSpawn + dur * 0.48;
      const tWindup = sp.tSpawn + dur * 0.76;

      const f0 = POSES3D.facingBetween(sp.spawnPos, sp.dashPos);
      const f1 = POSES3D.facingBetween(sp.dashPos, sp.midPos);
      const f2 = POSES3D.facingBetween(sp.midPos, sp.windupPos);
      const f3 = POSES3D.facingBetween(sp.windupPos, sp.strikePos);
      faceEnd = f3;
      carryDir = M3.norm(M3.sub(sp.strikePos, sp.windupPos));
      hitPose = sp.poseHit;

      keys = [
        { t: sp.tSpawn - 0.02, pos: sp.spawnPos,  pose: sp.poseLaunch, facing: f0, alpha: 0.0,  dissolve: 0.0, squash: 0.78 },
        // 1. Tight coiled spring launch!
        { t: sp.tSpawn,        pos: sp.spawnPos,  pose: sp.poseLaunch, facing: f0, alpha: 0.94, dissolve: 0.0, squash: 0.78, cut: true },
        // 2. Blazing vault/dash acceleration!
        { t: tDash,            pos: sp.dashPos,   pose: sp.poseDash,   facing: f1, alpha: 0.96, dissolve: 0.0, squash: 1.12, e: 'outQuad' },
        // 3. Full acrobatic mid-air somersault along wide curved arc!
        { t: tMid,             pos: sp.midPos,    pose: sp.poseMid,    facing: f2, alpha: 0.98, dissolve: 0.0, squash: 0.90, arcY: sp.arcY, e: 'inOutQuad' },
        // 4. Exaggerated anime anticipation windup_slash cocking tang dao way back!
        { t: tWindup,          pos: sp.windupPos, pose: 'windup_slash', facing: f3, alpha: 0.98, dissolve: 0.0, squash: 0.84, e: 'inQuad' },
        // 5. Explosive outExpo cleave impact!
        { t: sp.tStrike,       pos: sp.strikePos, pose: sp.poseHit,    facing: f3, alpha: 1.00, dissolve: 0.0, squash: 1.18, e: 'outExpo' },
      ];
    }

    // Momentum carry past strike point into billowing vermilion clonePoof!
    const poofPos = [
      sp.strikePos[0] + carryDir[0] * 0.85,
      sp.strikePos[1] + carryDir[1] * 0.45 + 0.18,
      sp.strikePos[2] + carryDir[2] * 0.85,
    ];
    const endPos = [
      poofPos[0] + carryDir[0] * 0.45,
      poofPos[1] + 0.24,
      poofPos[2] + carryDir[2] * 0.45,
    ];
    keys.push(
      { t: sp.tPoof,        pos: poofPos, pose: hitPose, facing: faceEnd, alpha: 0.86, dissolve: 0.48, squash: 1.05, e: 'outQuad' },
      { t: sp.tPoof + 0.16, pos: endPos,  pose: hitPose, facing: faceEnd, alpha: 0.0,  dissolve: 1.00, e: 'outExpo' }
    );

    const fn = POSES3D.makeActor(POSES3D.cloneBase(sp.id, { cuts: [sp.tSpawn] }), keys);
    return { id: sp.id, fn, spec: sp };
  });

  // --------------------------------------------------------------------------
  // CAMERA CHOREOGRAPHY (Clear Unobstructed 4-Way Aerial Tracking + Crater Plunge!)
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
      // S06A RAZOR-CLEAR 4-WAY CONCURRENT AERIAL TRACKING CAMERA!
      // Smooth front-side arc framing Claude, Codex, #1 Shield, #2 Twin-Blade & 5 aerial Clones unobstructed!
      const cState = claudeFn(at);
      const xState = codexFn(at);
      const focus = [
        cState.pos[0] * 0.46 + xState.pos[0] * 0.54,
        M3.clamp(cState.pos[1] * 0.50 + xState.pos[1] * 0.50 + 0.45, 4.8, 7.6),
        cState.pos[2] * 0.46 + xState.pos[2] * 0.54,
      ];
      const u = M3.inv(13.30, 19.65, t);
      const orbit = -0.34 + M3.E.inOutSine(u) * 1.12; // Clean front-facing sweep, ZERO boulder occlusion!
      const rad = 11.0 - Math.sin(u * Math.PI) * 1.1;
      cam = CAM3D.make({
        pos: [
          focus[0] + Math.sin(orbit) * rad,
          focus[1] + Math.sin(u * Math.PI * 2.0) * 0.85 - 0.35,
          focus[2] + Math.cos(orbit) * rad,
        ],
        target: focus,
        fov: 45 + Math.sin(u * Math.PI * 2.0) * 2.0,
        roll: Math.sin(u * Math.PI * 3.0) * 0.08,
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
  // ROCK KICK & CONCURRENT CLASH TIMESTAMPS IN ACT II
  // --------------------------------------------------------------------------
  const ROCK_KICKS = [
    { t0: 12.65, pos: [-3.38, 3.25,  1.20], col: '#ff5c28', seed: 1265 },
    { t0: 13.15, pos: [ 2.60, 4.35,  0.78], col: '#38e8ff', seed: 1315 },
    { t0: 14.62, pos: [-2.18, 6.72,  1.78], col: '#ff5228', seed: 1462 },
    { t0: 14.65, pos: [ 3.25, 7.25, -1.32], col: '#28e0ff', seed: 1465 }, // #2 Twin-Blade off B4!
    { t0: 14.95, pos: [ 4.55, 3.60, -0.58], col: '#38e8ff', seed: 1495 }, // Codex off B9!
    { t0: 15.75, pos: [-4.58, 5.32, -2.18], col: '#ff5228', seed: 1575 },
    { t0: 16.25, pos: [-2.18, 6.72,  1.75], col: '#28e0ff', seed: 1625 }, // #2 Twin-Blade off B3!
    { t0: 16.68, pos: [-4.68, 8.40,  3.05], col: '#ff3c14', seed: 1668 }, // Clone C boulder-relay kickoff off B8!
    { t0: 16.85, pos: [-3.85, 8.05,  1.85], col: '#ff4a20', seed: 1685 }, // Claude springs off B8!
    { t0: 18.24, pos: [-0.95, 8.15,  0.18], col: '#ff3814', seed: 1824 }, // Claude mid-air plunge kickoff!
  ];

  const ACT2_HITS = [
    { t0: 14.15, pos: [-0.02, 6.38,  0.44], col: '#38e8ff', big: false, seed: 1415 }, // Claude vs #2 Twin-Blade!
    { t0: 14.80, pos: [-0.75, 5.65,  0.88], col: '#28e0ff', big: false, seed: 1480 }, // #1 Shield smashes Clone A2!
    { t0: 15.10, pos: [ 0.35, 6.76, -0.10], col: '#ff4a20', big: false, seed: 1510 }, // Clone A vs #2 Twin-Blade!
    { t0: 16.90, pos: [-0.28, 5.74, -1.46], col: '#28e0ff', big: true,  seed: 1690 }, // Clone B CLANGS #1 Shield!
    { t0: 17.42, pos: [-2.85, 7.60,  0.72], col: '#ff4a20', big: false, seed: 1742 }, // Real Claude mid-air spin-parry vs #2 Twin-Blade!
    { t0: 17.65, pos: [ 1.65, 6.35,  0.42], col: '#ff421c', big: false, seed: 1765 }, // Clone C intercepts Codex!
    { t0: 18.62, pos: [ 1.08, 5.56, -0.25], col: '#28e0ff', big: false, seed: 1862 }, // #1 Shield smashes Clone D!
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

    // 4. Render All Active Characters (Claude, Codex, #1 Shield, #2 Twin-Blade, 5 Aerial Clones) + Boulders!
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

    // 5. Crisp 3D Weapon Slash Ribbons for ALL 4 active aerial fighters!
    if (t >= 12.40 && t <= 20.90) {
      VFX3D.slashRibbon(C, cam, claudeFn, at, {
        color: '#ff3b1f', coreColor: '#fff5e4', dur: 0.14, samples: 12, widthScale: 1.12, alpha: 0.90,
      });
      VFX3D.slashRibbon(C, cam, codexFn, at, {
        color: '#38e8ff', coreColor: '#e8ffff', dur: 0.14, samples: 12, widthScale: 1.12, alpha: 0.88,
      });
      VFX3D.slashRibbon(C, cam, sp1Fn, at, {
        color: '#28e0ff', coreColor: '#e8ffff', dur: 0.13, samples: 10, widthScale: 1.02, alpha: 0.80, seed: 211,
      });
      if (t >= 13.75 && t <= 20.55) {
        VFX3D.slashRibbon(C, cam, sp2Fn, at, {
          color: '#28e0ff', coreColor: '#ffffff', dur: 0.13, samples: 10, widthScale: 1.06, alpha: 0.88, seed: 222,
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

    // 7. Rock-Kick Impulses & Concurrent Aerial Clashes
    for (let i = 0; i < ROCK_KICKS.length; i++) {
      const rk = ROCK_KICKS[i];
      if (t >= rk.t0 && t < rk.t0 + 0.50) {
        VFX3D.shockRing(C, cam, rk.pos, [0.15, 0.92, 0.15], t, rk.t0, {
          color: rk.col, r0: 0.22, r1: 3.0, dur: 0.38, width: 7,
        });
        VFX3D.burstSparks(C, cam, rk.pos, t, rk.t0, {
          color: rk.col, coreColor: '#fff6e4', count: 18, speed: 9.0, dur: 0.38, seed: rk.seed,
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
          color: h.col, r0: 0.22, r1: h.big ? 5.2 : 3.2, dur: h.big ? 0.48 : 0.34, width: h.big ? 13 : 8,
        });
      }
    }

    // 8. Aerial Ephemeral Clones (A2, A, B, C, D) Lifecycle: Pop -> Blazing Vermilion Slash Ribbon -> Ink Smoke Poof!
    for (let i = 0; i < AERIAL_CLONES.length; i++) {
      const ca = AERIAL_CLONES[i];
      const sp = ca.spec;
      if (t >= sp.tSpawn && t < sp.tSpawn + 0.38) {
        VFX3D.shockRing(C, cam, sp.spawnPos, [0, 0.3, 0.95], t, sp.tSpawn, {
          color: '#ff421c', r0: 0.18, r1: 2.3, dur: 0.32, width: 7,
        });
      }
      if (t >= sp.tSpawn + 0.10 && t <= sp.tPoof + 0.08) {
        VFX3D.slashRibbon(C, cam, ca.fn, at, {
          color: '#ff3410', coreColor: '#fff5d8', dur: 0.15, samples: 12, widthScale: 1.24, alpha: 0.94, seed: sp.seed,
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
        M3.pulse(t, 14.80, 0.01, 0.14),
        M3.pulse(t, 15.10, 0.01, 0.14),
        M3.pulse(t, 16.90, 0.01, 0.18),
        M3.pulse(t, 17.65, 0.01, 0.14),
        M3.pulse(t, 18.45, 0.01, 0.16),
        M3.pulse(t, 18.62, 0.01, 0.14),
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

    // Diegetic 3D Skill Callouts: Mid-air Codex spawn_agent() (#2 Twin-Blade) + lightweight Claude aerial wave Agent()!
    if (VFX3D.skillCallout) {
      if (t >= 13.43 && t <= 14.35) {
        VFX3D.skillCallout(C, cam, [4.85, 8.65, 0.25], t, 13.43, {
          label: 'spawn_agent', suffix: '()', style: 'codex', dur: 0.90, size: 30,
          drift: [0.10, 0.14, 0.0], anchor3: [2.85, 6.65, 0.25], seed: 1343,
        });
      }
      if (t >= 16.02 && t <= 16.70) {
        VFX3D.skillCallout(C, cam, [-4.15, 11.55, -0.60], t, 16.02, {
          label: 'Agent', suffix: '()', style: 'claude', dur: 0.66, outDur: 0.18, size: 29,
          drift: [0.18, 0.25, 0.0], seed: 1602,
        });
      }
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
