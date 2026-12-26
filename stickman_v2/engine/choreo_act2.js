// ============================================================================
//  stickman_v2/engine/choreo_act2.js — ACT II: Combat Gods CQC & Debris-Hop Chase
//  Shots: S04_cqc_juggle (8.0–12.5s), S05_debris_hop (12.5–16.5s), S06_counter (16.5–20.0s)
// ============================================================================
(function (root) {
  'use strict';

  const M3 = root.M3;
  const CAM3D = root.CAM3D;
  const ARENA3D = root.ARENA3D;
  const VFX3D = root.VFX3D;
  const POSES3D = root.POSES3D;

  // --------------------------------------------------------------------------
  // 14 FLOATING 3D BOULDERS LIFTED BY CODEX'S 11.20s CRATER SLAM
  // (Deterministic trajectories + recoil when kicked in S05!)
  // --------------------------------------------------------------------------
  const BOULDER_SPECS = [
    // Key stepping-stone boulders (exact alignment with kick beats!)
    { id: 0,  origin: [-1.2, 0.2,  0.9], hover: [-3.6, 2.7,  1.3], size: [1.15, 0.72, 1.05], kickT: 12.60, seed: 201 },
    { id: 1,  origin: [ 1.8, 0.2,  0.6], hover: [ 2.8, 4.3,  0.9], size: [1.10, 0.68, 0.95], kickT: 13.02, seed: 202 },
    { id: 2,  origin: [ 0.4, 0.2, -0.7], hover: [-0.5, 5.0, -1.4], size: [1.05, 0.64, 0.92], kickT: 13.15, seed: 203 },
    { id: 3,  origin: [-0.4, 0.2,  1.2], hover: [-1.8, 6.6,  2.0], size: [1.18, 0.70, 1.02], kickT: 13.85, seed: 204 },
    { id: 4,  origin: [ 2.4, 0.2, -0.9], hover: [ 3.5, 7.5, -1.6], size: [1.22, 0.76, 1.08], kickT: 15.10, seed: 205 },
    // Surrounding dramatic 3D parallax boulders
    { id: 5,  origin: [-2.2, 0.2, -1.6], hover: [-5.2, 4.4, -2.8], size: [1.35, 0.92, 1.15], kickT: 99,    seed: 206 },
    { id: 6,  origin: [ 3.2, 0.2,  1.8], hover: [ 6.8, 4.4,  3.4], size: [1.42, 0.95, 1.25], kickT: 99,    seed: 207 },
    { id: 7,  origin: [ 0.8, 0.2, -2.0], hover: [ 1.2, 8.4, -3.4], size: [1.25, 0.88, 1.12], kickT: 99,    seed: 208 },
    { id: 8,  origin: [-1.8, 0.2,  2.2], hover: [-4.0, 7.8,  3.2], size: [0.95, 0.74, 0.88], kickT: 99,    seed: 209 },
    { id: 9,  origin: [ 2.0, 0.2, -0.2], hover: [ 4.6, 2.9, -0.5], size: [0.88, 0.62, 0.84], kickT: 99,    seed: 210 },
    { id: 10, origin: [-0.2, 0.2, -1.4], hover: [-2.4, 3.6, -2.4], size: [0.82, 0.58, 0.78], kickT: 99,    seed: 211 },
    { id: 11, origin: [ 1.5, 0.2,  1.6], hover: [ 5.6, 8.6,  3.6], size: [0.92, 0.66, 0.86], kickT: 99,    seed: 212 },
    { id: 12, origin: [ 0.2, 0.2,  0.2], hover: [ 0.4, 9.1,  0.5], size: [0.74, 0.54, 0.70], kickT: 99,    seed: 213 },
    { id: 13, origin: [ 3.6, 0.2, -2.1], hover: [ 6.4, 6.8, -3.1], size: [1.30, 0.90, 1.18], kickT: 99,    seed: 214 },
  ];

  function evalBoulders(at) {
    if (at < 11.20 || at > 17.40) return [];
    const out = [];
    for (let i = 0; i < BOULDER_SPECS.length; i++) {
      const b = BOULDER_SPECS[i];
      // Rise from crater (11.20 -> 12.60)
      const riseU = M3.E.outCubic(M3.inv(11.20, 12.65, at));
      // Fall back to ground starting 15.85 -> 17.20
      const fallU = M3.E.inQuad(M3.inv(15.85, 17.15, at));
      const hoverFloat = Math.sin(at * (1.4 + (i % 4) * 0.25) + b.seed) * 0.22 * riseU * (1 - fallU);

      let px = M3.lerp(b.origin[0], b.hover[0], riseU);
      let py = M3.lerp(b.origin[1], b.hover[1], riseU) + hoverFloat;
      let pz = M3.lerp(b.origin[2], b.hover[2], riseU);

      // Kick recoil impulse when character pushes off this boulder!
      let kickSpin = 0;
      if (at >= b.kickT) {
        const dt = at - b.kickT;
        const recoil = M3.E.outExpo(Math.min(1, dt / 0.55));
        py -= recoil * 0.95;
        px += (i % 2 === 0 ? -0.35 : 0.35) * recoil;
        kickSpin = dt * 3.2;
      }

      // Gravity crash back to ground
      py = M3.lerp(py, -0.35, fallU);
      const alpha = M3.win(at, 11.20, 17.25, 0.08, 0.35);
      if (alpha <= 0.01) continue;

      const rotSpeed = 0.45 + (i % 5) * 0.16;
      const rot = [
        (at - 11.20) * rotSpeed * 0.7 + b.seed + kickSpin * 0.8,
        (at - 11.20) * rotSpeed + b.seed * 0.5 + kickSpin,
        (at - 11.20) * rotSpeed * 0.4 + kickSpin * 0.5,
      ];

      // Subtle cyan cel edge-rim highlight immediately after crater blast (fades cleanly before S05!)
      const rimGlow = at < 11.90 ? 'rgba(56,232,255,0.52)' : null;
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
  // ACTORS (Act II: 8.00 – 20.00s)
  // --------------------------------------------------------------------------
  const claudeFn = POSES3D.makeActor(POSES3D.claudeBase({
    cuts: [12.50, 16.50],
  }), [
    // S04 CQC Juggle (8.00 – 12.50s)
    { t: 8.00, pos: [-3.40, 0.0,  0.40], pose: 'guard_claude', facing: 0.08, eyeFlare: 0.85 },
    { t: 8.15, pos: [-2.40, 0.0,  0.30], pose: 'dash_lean',    facing: 0.06, eyeFlare: 0.95, e: 'inQuad' },
    { t: 8.38, pos: [-0.35, 0.08, 0.12], pose: 'crouch_coil',  facing: 0.04, eyeFlare: 0.95, e: 'outQuad' },
    // 8.50 Spinning back-heel kick to Codex's jaw!
    { t: 8.50, pos: [ 0.28, 0.15, 0.02], pose: 'spin_heel_kick', facing: 0.02, eyeFlare: 1.00, e: 'whip' },
    { t: 8.76, pos: [-0.20, 0.0, -0.25], pose: 'windup_slash', facing: -0.25, eyeFlare: 0.95, e: 'outQuad' },
    // 8.90 Low slash clash
    { t: 8.90, pos: [ 0.42, 0.0, -0.15], pose: 'slash_down',   facing: -0.12, eyeFlare: 1.00, e: 'snap' },
    // 9.30 Vault over halberd -> 9.65 Aerial superman punch crunch!
    { t: 9.30, pos: [ 0.80, 2.35, 0.35], pose: 'air_flip',     facing: 0.08, eyeFlare: 0.95, arcY: 0.9, e: 'outCubic' },
    { t: 9.65, pos: [ 0.65, 1.85, 0.06], pose: 'flying_punch', facing: 0.04, eyeFlare: 1.00, e: 'whip' },
    { t: 9.95, pos: [ 0.10, 2.40, 0.42], pose: 'windup_slash', facing: -0.18, eyeFlare: 0.95, e: 'outQuad' },
    // 10.20 Mid-air blade clash
    { t: 10.20, pos: [ 0.48, 2.25, 0.18], pose: 'slash_horiz', facing: -0.10, eyeFlare: 1.00, e: 'snap' },
    // Flip back to dodge Codex's 11.20 crater slam, landing cleanly onto rising Boulder #0!
    { t: 10.75, pos: [-1.60, 2.10, 0.65], pose: 'air_flip',    facing: 0.15, eyeFlare: 0.90, arcY: 0.65, e: 'outQuad' },
    { t: 11.20, pos: [-2.40, 0.85, 0.95], pose: 'guard_block', facing: 0.12, eyeFlare: 1.00, e: 'outCubic' },
    { t: 12.15, pos: [-3.55, 2.85, 1.25], pose: 'crouch_coil', facing: 0.18, eyeFlare: 0.95, arcY: 1.2, e: 'inOutCubic' },

    // S05 Mid-Air Debris-Hop Tracking Chase (12.50 – 16.50s)
    { t: 12.50, pos: [-3.55, 3.25, 1.28], pose: 'crouch_coil', facing: 0.25, eyeFlare: 1.00 },
    // 12.60 Kick off Boulder #0 (-3.6, 2.7+0.7, 1.3) -> 13.05 dash across to Boulder #2 (-0.5, 5.0, -1.4)
    { t: 12.62, pos: [-3.55, 3.35, 1.28], pose: 'rock_kickoff', facing: 0.48, eyeFlare: 1.00, e: 'snap' },
    { t: 13.05, pos: [-0.55, 5.62, -1.35], pose: 'dash_lean',   facing: -0.45, eyeFlare: 1.00, arcY: 0.85, e: 'outExpo' },
    // 13.40 Mid-air cross clash!
    { t: 13.40, pos: [ 0.42, 5.45, -0.35], pose: 'slash_horiz', facing: -0.25, eyeFlare: 1.00, e: 'whip' },
    // 13.85 Rebound onto Boulder #3 (-1.8, 6.6, 2.0) & kick off!
    { t: 13.75, pos: [-1.78, 7.22,  1.98], pose: 'air_flip',    facing: -0.38, eyeFlare: 0.95, arcY: 0.65, e: 'outCubic' },
    { t: 13.88, pos: [-1.75, 7.25,  1.95], pose: 'rock_kickoff', facing: -0.38, eyeFlare: 1.00, e: 'snap' },
    // 14.25 Whoosh diagonal dive -> 14.60 mid-air clash!
    { t: 14.25, pos: [-0.25, 6.85,  1.35], pose: 'air_dive_slash', facing: -0.30, eyeFlare: 1.00, e: 'inQuad' },
    { t: 14.60, pos: [ 0.95, 6.18,  0.78], pose: 'slash_down',  facing: -0.22, eyeFlare: 1.00, e: 'whip' },
    // 15.10 Vault up to meet Codex's high plunge -> 15.50 clash_big!
    { t: 15.12, pos: [-1.05, 6.45,  0.85], pose: 'air_leap',    facing: 0.25, eyeFlare: 0.98, arcY: 0.70, e: 'outQuad' },
    { t: 15.50, pos: [-0.15, 7.02,  0.25], pose: 'slash_upper', facing: 0.08, eyeFlare: 1.00, e: 'whip' },
    // 16.05 Plummet back to plateau
    { t: 16.05, pos: [-1.65, 3.45,  0.35], pose: 'air_dive_slash', facing: 0.06, eyeFlare: 0.95, e: 'inQuad' },
    { t: 16.45, pos: [-2.10, 0.0,   0.25], pose: 'crouch_coil', facing: 0.06, eyeFlare: 0.95, e: 'outQuad' },

    // S06 Counter: Blade Locked -> Spatial Blast -> Iconic Blade-Brake! (16.50 – 20.00s)
    { t: 16.50, pos: [-1.95, 0.0,   0.22], pose: 'dash_lean',   facing: 0.06, eyeFlare: 1.00 },
    // 16.65 Clash: Codex traps Claude's katana in halberd fork!
    { t: 16.65, pos: [-0.68, 0.0,   0.08], pose: 'clash_lock',  facing: 0.04, eyeFlare: 1.00, e: 'snap',
      wpn: { hand: 'BOTH', pitch: 0.44, yaw: 0.14, roll: 0.08, len: 1.82 } },
    { t: 17.58, pos: [-0.62, 0.0,   0.08], pose: 'clash_lock',  facing: 0.04, eyeFlare: 1.00, squash: 0.88, e: 'inOutSine' },
    // 17.60 SPATIAL BLAST! Hurled across the entire plateau!
    { t: 17.78, pos: [-2.85, 1.35,  0.14], pose: 'knockback_tumble', facing: 0.05, eyeFlare: 0.70, e: 'outExpo' },
    { t: 18.20, pos: [-5.65, 0.15,  0.12], pose: 'skid_brake',  facing: 0.04, eyeFlare: 0.85, arcY: 0.35, e: 'outQuad' },
    // 18.80 Iconic Blade-Brake carving sparks into stone!
    { t: 18.75, pos: [-7.55, 0.0,   0.04], pose: 'blade_brake', facing: 0.02, eyeFlare: 0.98, e: 'outCubic' },
    { t: 19.55, pos: [-8.40, 0.0,   0.00], pose: 'blade_brake', facing: 0.00, eyeFlare: 1.00, e: 'outQuart' },
    { t: 20.00, pos: [-8.40, 0.0,   0.00], pose: 'guard_claude', facing: 0.00, eyeFlare: 1.00, e: 'outCubic' },
  ]);

  const codexFn = POSES3D.makeActor(POSES3D.codexBase({
    cuts: [12.50, 16.50],
  }), [
    // S04 CQC Juggle (8.00 – 12.50s)
    { t: 8.00, pos: [ 3.45, 0.0, -0.40], pose: 'guard_codex', facing: Math.PI + 0.08, eyeFlare: 0.85 },
    { t: 8.28, pos: [ 1.65, 0.0, -0.18], pose: 'halberd_sweep', facing: Math.PI + 0.06, eyeFlare: 0.95, e: 'outQuad' },
    // 8.50 Takes spinning heel kick cleanly -> staggers!
    { t: 8.52, pos: [ 1.15, 0.0, -0.12], pose: 'recoil_hit',  facing: Math.PI + 0.04, eyeFlare: 0.65, e: 'snap',
      wpn: { hand: 'R', pitch: 0.75, yaw: -1.10, roll: -0.25, len: 2.60 } },
    // 8.90 Instant halberd parry recovery!
    { t: 8.90, pos: [ 1.35, 0.0, -0.15], pose: 'halberd_parry_low', facing: Math.PI - 0.12, eyeFlare: 0.95, e: 'whip' },
    { t: 9.35, pos: [ 1.25, 0.55, -0.05], pose: 'air_leap',   facing: Math.PI + 0.04, eyeFlare: 0.90, arcY: 0.8,
      wpn: { hand: 'BOTH', pitch: 0.45, yaw: 0.20, roll: 0.0, len: 2.60 }, e: 'outQuad' },
    // 9.65 Takes mid-air superman punch!
    { t: 9.67, pos: [ 1.55, 1.92, -0.05], pose: 'recoil_hit', facing: Math.PI + 0.05, eyeFlare: 0.70, e: 'snap',
      wpn: { hand: 'BOTH', pitch: 0.92, yaw: 0.40, roll: 0.15, len: 2.60 } },
    // 10.20 Aerial clash!
    { t: 10.20, pos: [ 1.48, 2.25,  0.14], pose: 'halberd_parry_high', facing: Math.PI - 0.10, eyeFlare: 1.00, e: 'whip' },
    // 10.70 Leap above & windup -> 11.20 APOCALYPTIC CRATER SLAM!
    { t: 10.72, pos: [ 1.30, 3.95,  0.32], pose: 'air_leap',   facing: Math.PI + 0.12, eyeFlare: 1.00, arcY: 0.7,
      wpn: { hand: 'BOTH', pitch: 1.35, yaw: 0.0, roll: 0.0, len: 2.68 }, e: 'outCubic' },
    { t: 11.20, pos: [ 1.20, 0.0,   0.40], pose: 'halberd_overhead_slam', facing: Math.PI + 0.12, eyeFlare: 1.00, e: 'slam' },
    { t: 11.95, pos: [ 1.25, 0.0,   0.40], pose: 'halberd_overhead_slam', facing: Math.PI + 0.12, eyeFlare: 0.95, e: 'linear' },
    { t: 12.48, pos: [ 2.75, 4.75,  0.88], pose: 'air_leap',   facing: Math.PI - 0.18, eyeFlare: 0.95, arcY: 1.1,
      wpn: { hand: 'BOTH', pitch: 0.45, yaw: 0.10, roll: 0.0, len: 2.62 }, e: 'outCubic' },

    // S05 Mid-Air Debris-Hop Chase (12.50 – 16.50s)
    { t: 12.50, pos: [ 2.78, 4.95,  0.88], pose: 'guard_codex', facing: Math.PI - 0.25, eyeFlare: 1.00 },
    { t: 13.02, pos: [ 2.75, 4.98,  0.85], pose: 'rock_kickoff', facing: Math.PI - 0.35, eyeFlare: 1.00,
      wpn: { hand: 'BOTH', pitch: 0.10, yaw: 0.0, roll: 0.0, len: 2.65 }, e: 'snap' },
    // 13.40 Mid-air cross clash!
    { t: 13.40, pos: [ 1.35, 5.55, -0.22], pose: 'halberd_thrust', facing: Math.PI - 0.25, eyeFlare: 1.00, e: 'whip' },
    { t: 14.05, pos: [ 2.65, 6.25,  0.55], pose: 'air_leap',    facing: Math.PI - 0.20, eyeFlare: 0.95, arcY: 0.55,
      wpn: { hand: 'BOTH', pitch: 0.65, yaw: 0.22, roll: 0.0, len: 2.65 }, e: 'outQuad' },
    // 14.60 Mid-air parry clash!
    { t: 14.60, pos: [ 1.85, 6.20,  0.82], pose: 'halberd_parry_high', facing: Math.PI - 0.22, eyeFlare: 1.00, e: 'snap' },
    // 15.10 Kick off Boulder #4 (3.5, 7.5, -1.6) plunging toward 15.50 clash_big!
    { t: 15.08, pos: [ 3.48, 8.20, -1.55], pose: 'rock_kickoff', facing: Math.PI + 0.42, eyeFlare: 1.00,
      wpn: { hand: 'BOTH', pitch: -0.65, yaw: 0.0, roll: 0.0, len: 2.68 }, e: 'outCubic' },
    { t: 15.50, pos: [ 0.78, 7.12,  0.12], pose: 'halberd_overhead_slam', facing: Math.PI + 0.08, eyeFlare: 1.00, e: 'whip' },
    // 16.05 Drop back to stone plateau
    { t: 16.05, pos: [ 1.45, 3.10, -0.18], pose: 'air_dive_slash', facing: Math.PI + 0.06, eyeFlare: 0.95,
      wpn: { hand: 'BOTH', pitch: -0.95, yaw: 0.0, roll: 0.0, len: 2.62 }, e: 'inQuad' },
    { t: 16.45, pos: [ 0.92, 0.0,  -0.08], pose: 'guard_codex', facing: Math.PI + 0.05, eyeFlare: 0.95, e: 'outQuad' },

    // S06 Counter: Locks Claude's Blade -> Charges Cyan Palm -> Point-Blank Blast!
    { t: 16.50, pos: [ 0.90, 0.0,  -0.08], pose: 'guard_codex', facing: Math.PI + 0.05, eyeFlare: 0.98 },
    { t: 16.65, pos: [ 0.74, 0.0,  -0.05], pose: 'halberd_lock_blast', facing: Math.PI + 0.04, eyeFlare: 1.00,
      rHand: { x: 0.28, y: 1.32, z: 0.36 }, e: 'snap' },
    // 17.10 – 17.58 Palm draws back charging blinding cyan lightning!
    { t: 17.48, pos: [ 0.78, 0.0,  -0.05], pose: 'halberd_lock_blast', facing: Math.PI + 0.04, eyeFlare: 1.00, squash: 0.90,
      poseOverrides: { rHand: { x: 0.16, y: 1.34, z: 0.34 }, spineYaw: -0.32 }, e: 'inCubic' },
    // 17.60 POINT-BLANK SPATIAL PALM BLAST!
    { t: 17.60, pos: [ 0.56, 0.0,  -0.04], pose: 'halberd_lock_blast', facing: Math.PI + 0.04, eyeFlare: 1.00, squash: 1.15, e: 'snap' },
    { t: 18.40, pos: [ 0.85, 0.0,  -0.06], pose: 'guard_codex', facing: Math.PI + 0.02, eyeFlare: 0.88, e: 'outCubic' },
    { t: 20.00, pos: [ 4.20, 0.0,   0.00], pose: 'guard_codex', facing: Math.PI, eyeFlare: 0.82, e: 'inOutCubic' },
  ]);

  // --------------------------------------------------------------------------
  // CAMERA CHOREOGRAPHY (CQC Low Angles -> Aerial Debris Chase -> OTS Blast Whip)
  // --------------------------------------------------------------------------
  function buildCamera(t, at, trauma) {
    let cam;
    if (t < 11.20) {
      // S04 Brutal CQC camera: sweeping low-angle orbit tracking heel kick, vault & aerial juggle!
      const cState = claudeFn(at);
      const xState = codexFn(at);
      const mid = [
        (cState.pos[0] + xState.pos[0]) * 0.5,
        Math.max(1.15, (cState.pos[1] + xState.pos[1]) * 0.5 + 1.05),
        (cState.pos[2] + xState.pos[2]) * 0.5,
      ];
      const u = M3.inv(8.00, 11.20, t);
      const ang = -0.35 + u * 1.45;
      const rad = M3.lerp(7.6, 6.2, u);
      const y = M3.lerp(1.45, 0.82, M3.E.inOutCubic(u)) + (mid[1] - 1.15) * 0.65;
      cam = CAM3D.make({
        pos: [mid[0] + Math.sin(ang) * rad, y, mid[2] + Math.cos(ang) * rad],
        target: mid,
        fov: M3.lerp(44, 48, u),
        roll: Math.sin(u * Math.PI * 2.5) * 0.14,
      });
    } else if (t < 12.50) {
      // Crater Slam & Slow-Mo Boulders Rising! Ultra-low hero tilt up into rising stone sky!
      const u = M3.E.outCubic(M3.inv(11.20, 12.50, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-2.4, 0.72, 6.2], [-5.2, 1.95, 10.6], u),
        target: M3.lerp3([1.0, 0.95, 0.3], [0.2, 3.85, 0.2], u),
        fov: M3.lerp(52, 48, u),
        roll: M3.lerp(-0.14, 0.06, u),
      });
    } else if (t < 16.50) {
      // S05 MID-AIR DEBRIS-HOP 3D TRACKING CAMERA!
      // Clean sweeping aerial track framing cel-shaded boulders + both leaping fighters razor-clearly!
      const cState = claudeFn(at);
      const xState = codexFn(at);
      const focus = [
        cState.pos[0] * 0.56 + xState.pos[0] * 0.44,
        cState.pos[1] * 0.56 + xState.pos[1] * 0.44 + 0.85,
        cState.pos[2] * 0.56 + xState.pos[2] * 0.44,
      ];
      const u = M3.inv(12.50, 16.50, t);
      const orbit = -0.35 + M3.E.inOutSine(u) * 1.95; // Clean 112° aerial sweep keeping boulders & clashes clear!
      const rad = 9.2 - Math.sin(u * Math.PI) * 1.1;
      const camPos = [
        focus[0] + Math.sin(orbit) * rad,
        Math.max(2.0, focus[1] + Math.sin(u * Math.PI * 1.5) * 1.0 - 0.35),
        focus[2] + Math.cos(orbit) * rad,
      ];
      cam = CAM3D.make({
        pos: camPos,
        target: focus,
        fov: 44 + Math.sin(u * Math.PI * 2.0) * 2.5,
        roll: Math.sin(u * Math.PI * 2.5) * 0.10,
      });
    } else if (t < 17.60) {
      // S06 Blade Lock & Cyan Palm Charge: Tense low-angle OTS behind Codex's glowing palm!
      const u = M3.E.inOutCubic(M3.inv(16.50, 17.60, t));
      cam = CAM3D.make({
        pos: M3.lerp3([2.6, 1.35, 3.8], [2.25, 1.28, 2.35], u),
        target: M3.lerp3([0.0, 1.25, 0.0], [-0.45, 1.28, 0.06], u),
        fov: M3.lerp(42, 33, u),
        roll: M3.lerp(0.06, 0.14, u),
      });
    } else if (t < 18.25) {
      // S06 Point-Blank Spatial Blast Explosion: Rapid whip-back watching Claude launch!
      const u = M3.E.outExpo(M3.inv(17.60, 18.25, t));
      cam = CAM3D.make({
        pos: M3.lerp3([1.8, 1.35, 4.5], [-4.2, 1.22, 6.8], u),
        target: M3.lerp3([-0.5, 1.30, 0.08], [-4.8, 1.05, 0.10], u),
        fov: M3.lerp(46, 52, u),
        roll: M3.lerp(0.18, -0.14, u),
      });
    } else {
      // S06 Blade-Brake Skid Tracking: Ground-skimming parallel dolly beside Claude's sparking blade!
      const u = M3.E.outCubic(M3.inv(18.25, 20.00, t));
      const cPos = claudeFn(at).pos;
      cam = CAM3D.make({
        pos: [cPos[0] + M3.lerp(2.8, 3.4, u), M3.lerp(0.82, 1.08, u), M3.lerp(4.4, 3.8, u)],
        target: [cPos[0] + 0.4, 0.88, cPos[2]],
        fov: M3.lerp(48, 38, u),
        roll: M3.lerp(-0.15, -0.05, u),
      });
    }
    return CAM3D.shake(cam, t, trauma, 22);
  }

  // --------------------------------------------------------------------------
  // IMPACT & CLASH TIMESTAMPS IN ACT II
  // --------------------------------------------------------------------------
  const ACT2_HITS = [
    { t0:  8.50, pos: [ 0.72, 1.65, -0.04], col: '#ff4a24', big: false, seed: 850 }, // Spin heel kick
    { t0:  8.90, pos: [ 0.88, 0.92, -0.14], col: '#38e8ff', big: false, seed: 890 }, // Low parry clash
    { t0:  9.65, pos: [ 1.12, 1.92,  0.00], col: '#ff5228', big: true,  seed: 965 }, // Flying punch crunch!
    { t0: 10.20, pos: [ 0.98, 2.28,  0.16], col: '#ffffff', big: false, seed: 1020 }, // Aerial clash
    { t0: 13.40, pos: [ 0.88, 5.50, -0.28], col: '#ff4224', big: false, seed: 1340 }, // Debris clash 1
    { t0: 14.60, pos: [ 1.40, 6.20,  0.80], col: '#38e8ff', big: false, seed: 1460 }, // Debris clash 2
    { t0: 15.50, pos: [ 0.32, 7.08,  0.18], col: '#ffffff', big: true,  seed: 1550 }, // High altitude clash_big!
    { t0: 16.65, pos: [ 0.04, 1.48,  0.02], col: '#38e8ff', big: false, seed: 1665 }, // Blade lock clash!
  ];

  const ROCK_KICKS = [
    { t0: 12.60, pos: [-3.55, 3.15,  1.28], col: '#ff6432', seed: 1260 },
    { t0: 13.05, pos: [-0.55, 5.45, -1.35], col: '#ff5228', seed: 1305 },
    { t0: 13.85, pos: [-1.75, 7.05,  1.95], col: '#ff6432', seed: 1385 },
    { t0: 15.10, pos: [ 3.48, 8.05, -1.55], col: '#38e8ff', seed: 1510 },
  ];

  // --------------------------------------------------------------------------
  // ACT II RENDER DISPATCH
  // --------------------------------------------------------------------------
  function render(ctx) {
    const { t, at, C, craters, trauma, fx } = ctx;
    const env = { domainMix: 0, storm: 0.45 + 0.12 * M3.smooth(11.0, 16.0, t), flashAmt: 0 };
    const cam = buildCamera(t, at, trauma);

    // 1. Sky, Mountains, Stone Plateau & Craters
    ARENA3D.drawSkyAndMountains(C, cam, at, env);
    ARENA3D.drawPlateau(C, cam, at, env, craters);

    // 2. Collect Deferred 3D Boulders so Characters & Boulders Z-SORT TOGETHER!
    const boulders = evalBoulders(at);
    const deferredBoulders = boulders.length > 0
      ? ARENA3D.drawBoulders(C, cam, at, boulders, { deferred: true, domainMix: 0 })
      : [];

    // 3. Render Characters + Floating Boulders in True 3D Painter's Order
    const actors = [
      { id: 'claude', fn: claudeFn },
      { id: 'codex',  fn: codexFn  },
    ];
    POSES3D.renderSceneActors(C, cam, actors, at, deferredBoulders);

    // 4. Weapon Slash Ribbons during high-speed CQC & aerial chase!
    if ((t >= 8.15 && t <= 11.40) || (t >= 12.60 && t <= 16.80)) {
      VFX3D.slashRibbon(C, cam, claudeFn, at, {
        color: '#ff3b1f', coreColor: '#fff5e4', dur: 0.14, samples: 12, widthScale: 1.08, alpha: 0.88,
      });
      VFX3D.slashRibbon(C, cam, codexFn, at, {
        color: '#38e8ff', coreColor: '#e8ffff', dur: 0.14, samples: 12, widthScale: 1.12, alpha: 0.88,
      });
    }

    let focusWorld = [0.5, 1.4, 0.0];

    // 5. Strike Impacts & Clashes
    for (let i = 0; i < ACT2_HITS.length; i++) {
      const h = ACT2_HITS[i];
      if (t >= h.t0 && t < h.t0 + 0.68) {
        focusWorld = h.pos;
        VFX3D.burstSparks(C, cam, h.pos, t, h.t0, {
          color: h.col, coreColor: '#ffffff',
          count: h.big ? 46 : 26, speed: h.big ? 14 : 10, dur: h.big ? 0.60 : 0.44, seed: h.seed,
        });
        VFX3D.shockRing(C, cam, h.pos, [0.2, 0.3, 0.9], t, h.t0, {
          color: h.col, r0: 0.2, r1: h.big ? 5.6 : 3.0, dur: h.big ? 0.50 : 0.34, width: h.big ? 13 : 7,
        });
      }
    }

    // 6. Codex 11.20s Cataclysmic Ground Crater Slam!
    if (t >= 11.18 && t < 12.60) {
      focusWorld = [1.2, 0.4, 0.4];
      VFX3D.shockRing(C, cam, [1.2, 0.08, 0.4], [0, 1, 0], t, 11.20, {
        color: '#38e8ff', r0: 0.5, r1: 11.5, dur: 0.95, width: 18,
      });
      VFX3D.shockRing(C, cam, [1.2, 0.35, 0.4], [0, 1, 0], t, 11.25, {
        color: '#ffffff', r0: 0.3, r1: 8.2, dur: 0.75, width: 11,
      });
      VFX3D.burstSparks(C, cam, [1.2, 0.25, 0.4], t, 11.20, {
        color: '#38e8ff', coreColor: '#e8ffff', count: 65, speed: 16.5, dur: 0.95, seed: 1120,
      });
    }

    // 7. S05 Mid-Air Boulder Kickoff Rings & Aerial Speed Lines!
    if (t >= 12.50 && t <= 16.40) {
      for (let i = 0; i < ROCK_KICKS.length; i++) {
        const rk = ROCK_KICKS[i];
        if (t >= rk.t0 && t < rk.t0 + 0.55) {
          VFX3D.shockRing(C, cam, rk.pos, [0.2, 0.9, 0.2], t, rk.t0, {
            color: rk.col, r0: 0.25, r1: 3.2, dur: 0.42, width: 8,
          });
          VFX3D.burstSparks(C, cam, rk.pos, t, rk.t0, {
            color: rk.col, coreColor: '#fff6e4', count: 22, speed: 9.5, dur: 0.42, seed: rk.seed,
          });
        }
      }
      // Crisp subtle impact-beat directional pulse ONLY (<= 0.018) so boulders & fighters stay razor-clear!
      const s05Beat = Math.max(
        M3.pulse(t, 12.60, 0.01, 0.12),
        M3.pulse(t, 13.05, 0.01, 0.12),
        M3.pulse(t, 13.40, 0.01, 0.15),
        M3.pulse(t, 13.85, 0.01, 0.12),
        M3.pulse(t, 14.60, 0.01, 0.15),
        M3.pulse(t, 15.10, 0.01, 0.12),
        M3.pulse(t, 15.50, 0.01, 0.18)
      );
      if (t >= 13.00 && t <= 15.85) {
        const sp = CAM3D.project(cam, claudeFn(at).pos);
        VFX3D.speedLines(C, sp, {
          color: '#ffffff', alpha: 0.10 * (0.35 + 0.65 * s05Beat), count: 24, innerR: 460, t, seed: 1400,
        });
      }
      fx.rblur = Math.max(fx.rblur, 0.018 * s05Beat);
    }

    // 8. S06 Codex Cyan Palm Electric Charge (17.10 – 17.60s) & Spatial Blast (17.60s)!
    if (t >= 17.08 && t < 17.64) {
      focusWorld = [0.08, 1.36, 0.04];
      const chU = M3.inv(17.10, 17.60, t);
      // Contracting energy rings into Codex's palm!
      VFX3D.shockRing(C, cam, [0.16, 1.38, 0.02], [-1, 0, 0], t, 17.10, {
        color: '#38e8ff', r0: 2.6, r1: 0.18, dur: 0.48, width: 9,
      });
      VFX3D.burstSparks(C, cam, [0.14, 1.38, 0.04], t, 17.12, {
        color: '#38e8ff', coreColor: '#ffffff', count: 32, speed: 5.0 + chU * 8, dur: 0.48, seed: 1710,
      });
      fx.glowGain += chU * 0.45;
    }

    if (t >= 17.60 && t < 18.65) {
      focusWorld = [-0.25, 1.35, 0.06];
      // Multi-layered directional cyan spatial blast cones!
      VFX3D.shockRing(C, cam, [0.05, 1.38, 0.04], [-1, 0, 0], t, 17.60, {
        color: '#38e8ff', r0: 0.35, r1: 8.8, dur: 0.72, width: 18,
      });
      VFX3D.shockRing(C, cam, [-1.40, 1.35, 0.06], [-1, 0, 0], t, 17.64, {
        color: '#ffffff', r0: 0.30, r1: 6.4, dur: 0.58, width: 12,
      });
      VFX3D.shockRing(C, cam, [-0.50, 0.08, 0.06], [0, 1, 0], t, 17.60, {
        color: '#4b7bff', r0: 0.40, r1: 9.2, dur: 0.78, width: 11,
      });
      VFX3D.burstSparks(C, cam, [-0.15, 1.38, 0.05], t, 17.60, {
        color: '#38e8ff', coreColor: '#ffffff', count: 72, speed: 18.0, dur: 0.85, seed: 1760,
      });
      fx.rblur = Math.max(fx.rblur, 0.11 * M3.pulse(t, 17.60, 0.03, 0.55));
    }

    // 9. S06 Iconic Blade-Brake Rooster-Tail Sparks (18.20 – 19.65s)!
    if (t >= 18.20 && t <= 19.70) {
      const cPos = claudeFn(at).pos;
      const sparkPos = [cPos[0] + 0.55, 0.08, cPos[2]];
      focusWorld = [cPos[0], 0.9, cPos[2]];
      // Repeated deterministic spark bursts along the carving track!
      const stepT = 18.25 + Math.floor((t - 18.25) / 0.14) * 0.14;
      if (t >= 18.25 && t < 19.55) {
        VFX3D.burstSparks(C, cam, sparkPos, t, stepT, {
          color: '#ff5c28', coreColor: '#fff6d8', count: 24, speed: 9.5, dur: 0.34,
          seed: 1880 + Math.floor(stepT * 10),
        });
      }
      if (t >= 18.78 && t < 19.35) {
        VFX3D.shockRing(C, cam, sparkPos, [0, 1, 0], t, 18.80, {
          color: '#ff4a24', r0: 0.25, r1: 3.4, dur: 0.45, width: 7,
        });
      }
    }

    const focusScreenPt = CAM3D.project(cam, focusWorld);
    return { cam, env, focusScreenPt };
  }

  root.CHOREO_ACT2 = { render, claudeFn, codexFn, evalBoulders };
})(typeof window !== 'undefined' ? window : globalThis);
