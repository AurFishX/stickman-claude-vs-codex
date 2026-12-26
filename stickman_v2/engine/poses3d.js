// ============================================================================
//  stickman_v2/engine/poses3d.js — 3D Martial Arts & Sakuga Pose Library
//  44 expressive, anatomically grounded 3D poses conforming to ARCH_CONTRACT.
//  Local space (+X forward, +Y up, +Z character right; ground y = 0, H ≈ 2.2)
// ============================================================================
(function (root) {
  'use strict';

  function cloneVec(v) {
    return v ? { x: v.x, y: v.y, z: v.z } : { x: 0, y: 0, z: 0 };
  }

  function cloneWpn(w) {
    return w ? {
      hand: w.hand || 'R',
      pitch: w.pitch || 0,
      yaw: w.yaw || 0,
      roll: w.roll || 0,
      len: w.len != null ? w.len : 1.75,
      spin: w.spin || 0,
    } : { hand: 'R', pitch: 0, yaw: 0, roll: 0, len: 1.75, spin: 0 };
  }

  function makePose(p) {
    return {
      facing:      p.facing      != null ? p.facing      : 0,
      pelvisY:     p.pelvisY     != null ? p.pelvisY     : 1.06,
      pelvisPitch: p.pelvisPitch != null ? p.pelvisPitch : 0,
      pelvisRoll:  p.pelvisRoll  != null ? p.pelvisRoll  : 0,
      hipTwist:    p.hipTwist    != null ? p.hipTwist    : 0,
      spinePitch:  p.spinePitch  != null ? p.spinePitch  : 0,
      spineYaw:    p.spineYaw    != null ? p.spineYaw    : 0,
      spineRoll:   p.spineRoll   != null ? p.spineRoll   : 0,
      headPitch:   p.headPitch   != null ? p.headPitch   : 0,
      headYaw:     p.headYaw     != null ? p.headYaw     : 0,
      headRoll:    p.headRoll    != null ? p.headRoll    : 0,
      lFoot:       cloneVec(p.lFoot || { x: -0.18, y: 0.0, z: -0.18 }),
      rFoot:       cloneVec(p.rFoot || { x:  0.20, y: 0.0, z:  0.18 }),
      lHand:       cloneVec(p.lHand || { x:  0.14, y: 1.12, z: -0.32 }),
      rHand:       cloneVec(p.rHand || { x:  0.26, y: 1.10, z:  0.32 }),
      wpn:         cloneWpn(p.wpn),
      squash:      p.squash      != null ? p.squash      : 1.0,
      eyeFlare:    p.eyeFlare    != null ? p.eyeFlare    : 0.25,
    };
  }

  const LIB = {
    // ------------------------------------------------------------------------
    // STANCES & SEALS
    // ------------------------------------------------------------------------
    stand_calm: makePose({
      pelvisY: 1.06, spinePitch: 0.04, spineYaw: -0.12, headPitch: 0.02, headYaw: 0.12,
      lFoot: { x: -0.20, y: 0.0, z: -0.19 },
      rFoot: { x:  0.22, y: 0.0, z:  0.19 },
      lHand: { x:  0.08, y: 1.02, z: -0.34 },
      rHand: { x:  0.22, y: 1.04, z:  0.34 },
      wpn: { hand: 'R', pitch: -0.68, yaw: 0.18, roll: 0.08, len: 1.75, spin: 0 },
      squash: 1.0, eyeFlare: 0.22,
    }),

    guard_claude: makePose({
      // Low athletic shinobi/swordsman ready stance: blade angled low-back, left palm forward
      pelvisY: 0.88, pelvisPitch: 0.18, hipTwist: -0.35,
      spinePitch: 0.30, spineYaw: -0.25, spineRoll: 0.08,
      headPitch: -0.22, headYaw: 0.35,
      lFoot: { x:  0.46, y: 0.0, z: -0.22 },
      rFoot: { x: -0.44, y: 0.0, z:  0.26 },
      lHand: { x:  0.64, y: 1.38, z: -0.16 },
      rHand: { x: -0.22, y: 1.02, z:  0.40 },
      wpn: { hand: 'R', pitch: -0.42, yaw: -2.45, roll: 0.20, len: 1.78, spin: 0 },
      squash: 0.94, eyeFlare: 0.65,
    }),

    guard_codex: makePose({
      // Regal towering halberdier stance: wide planted boots, polearm held diagonally across chest
      pelvisY: 1.00, pelvisPitch: 0.08, hipTwist: 0.28,
      spinePitch: 0.10, spineYaw: 0.18, spineRoll: -0.05,
      headPitch: -0.06, headYaw: -0.22,
      lFoot: { x:  0.40, y: 0.0, z: -0.24 },
      rFoot: { x: -0.38, y: 0.0, z:  0.26 },
      lHand: { x:  0.52, y: 1.48, z: -0.14 },
      rHand: { x: -0.10, y: 1.12, z:  0.32 },
      wpn: { hand: 'BOTH', pitch: 0.56, yaw: 0.18, roll: -0.12, len: 2.55, spin: 0 },
      squash: 1.0, eyeFlare: 0.60,
    }),

    draw_sheath: makePose({
      // S02 razor-sharp iaido draw stance: left thumb on tsuba, right hand snapping hilt
      pelvisY: 0.84, pelvisPitch: 0.22, hipTwist: -0.42,
      spinePitch: 0.26, spineYaw: -0.32,
      headPitch: -0.24, headYaw: 0.45,
      lFoot: { x:  0.42, y: 0.0, z: -0.20 },
      rFoot: { x: -0.38, y: 0.0, z:  0.22 },
      lHand: { x:  0.18, y: 1.04, z: -0.24 },
      rHand: { x:  0.56, y: 1.18, z:  0.12 },
      wpn: { hand: 'R', pitch: 0.12, yaw: 0.35, roll: 0.0, len: 1.78, spin: 0 },
      squash: 0.90, eyeFlare: 0.95,
    }),

    crouch_coil: makePose({
      // Deep sakuga anticipation coil before supersonic dash / vault
      pelvisY: 0.58, pelvisPitch: 0.46, hipTwist: -0.30,
      spinePitch: 0.52, spineYaw: -0.20,
      headPitch: -0.44, headYaw: 0.22,
      lFoot: { x:  0.34, y: 0.0, z: -0.24 },
      rFoot: { x: -0.46, y: 0.0, z:  0.22 },
      lHand: { x:  0.56, y: 0.18, z: -0.22 },
      rHand: { x: -0.36, y: 0.72, z:  0.38 },
      wpn: { hand: 'R', pitch: -0.25, yaw: -2.65, roll: 0.15, len: 1.78, spin: 0 },
      squash: 0.82, eyeFlare: 0.85,
    }),

    seal_onehand: makePose({
      // Claude's iconic one-hand starburst finger-seal raised before chin; blade gripped reverse behind
      pelvisY: 0.98, pelvisPitch: 0.06, hipTwist: -0.22,
      spinePitch: 0.08, spineYaw: -0.18,
      headPitch: -0.06, headYaw: 0.22,
      lFoot: { x:  0.28, y: 0.0, z: -0.20 },
      rFoot: { x: -0.28, y: 0.0, z:  0.22 },
      lHand: { x:  0.44, y: 1.66, z: -0.06 },
      rHand: { x: -0.24, y: 1.08, z:  0.38 },
      wpn: { hand: 'R', pitch: -0.82, yaw: -2.20, roll: 0.12, len: 1.78, spin: 0 },
      squash: 0.97, eyeFlare: 1.0,
    }),

    seal_twohand: makePose({
      // Dual-hand mystical seal at chest center (Codex / Claude heavy invocation)
      pelvisY: 0.94, pelvisPitch: 0.10, hipTwist: 0.0,
      spinePitch: 0.12, spineYaw: 0.0,
      headPitch: -0.08, headYaw: 0.0,
      lFoot: { x:  0.24, y: 0.0, z: -0.26 },
      rFoot: { x: -0.24, y: 0.0, z:  0.26 },
      lHand: { x:  0.42, y: 1.48, z: -0.08 },
      rHand: { x:  0.42, y: 1.48, z:  0.08 },
      wpn: { hand: 'GROUND', pitch: 1.52, yaw: 0.0, roll: 0.0, len: 2.55, spin: 0 },
      squash: 0.95, eyeFlare: 0.95,
    }),

    palm_slam: makePose({
      // Codex Act IV dramatic ground palm-strike ripping open 4 spatial portals!
      pelvisY: 0.56, pelvisPitch: 0.54, hipTwist: 0.35,
      spinePitch: 0.56, spineYaw: 0.28, spineRoll: 0.14,
      headPitch: -0.40, headYaw: -0.22,
      lFoot: { x:  0.44, y: 0.0, z: -0.32 },
      rFoot: { x: -0.50, y: 0.0, z:  0.28 },
      lHand: { x: -0.32, y: 1.24, z: -0.44 },
      rHand: { x:  0.54, y: 0.04, z:  0.14 },
      wpn: { hand: 'GROUND', pitch: 1.54, yaw: 0.0, roll: 0.0, len: 2.55, spin: 0 },
      squash: 0.80, eyeFlare: 1.0,
    }),

    command_point: makePose({
      // Codex imperial command gesture: left hand gripping planted/held halberd, right fingers stabbing forward!
      pelvisY: 1.04, pelvisPitch: 0.04, hipTwist: 0.26,
      spinePitch: 0.08, spineYaw: 0.32, spineRoll: -0.06,
      headPitch: -0.04, headYaw: -0.28,
      lFoot: { x: -0.26, y: 0.0, z: -0.22 },
      rFoot: { x:  0.34, y: 0.0, z:  0.20 },
      lHand: { x: -0.18, y: 1.38, z: -0.36 },
      rHand: { x:  0.86, y: 1.62, z:  0.14 },
      wpn: { hand: 'L', pitch: 1.26, yaw: -0.15, roll: 0.08, len: 2.55, spin: 0 },
      squash: 1.03, eyeFlare: 1.0,
    }),

    halberd_plant: makePose({
      // Codex driving halberd vertically into stone with royal authority
      pelvisY: 0.96, pelvisPitch: 0.12, hipTwist: -0.15,
      spinePitch: 0.14, spineYaw: -0.10,
      headPitch: -0.10, headYaw: 0.12,
      lFoot: { x:  0.32, y: 0.0, z: -0.24 },
      rFoot: { x: -0.30, y: 0.0, z:  0.24 },
      lHand: { x:  0.38, y: 1.48, z: -0.16 },
      rHand: { x:  0.38, y: 1.18, z:  0.14 },
      wpn: { hand: 'BOTH', pitch: -1.52, yaw: 0.0, roll: 0.0, len: 2.55, spin: 0 },
      squash: 0.92, eyeFlare: 0.85,
    }),

    seal_recall_close: makePose({
      // S15 poetic closing seal: left hand cradling halberd, right hand elevated drawing helical ribbons inward
      pelvisY: 1.06, pelvisPitch: -0.03, hipTwist: 0.18,
      spinePitch: -0.02, spineYaw: 0.22, spineRoll: -0.04,
      headPitch: 0.05, headYaw: -0.18,
      lFoot: { x: -0.22, y: 0.0, z: -0.20 },
      rFoot: { x:  0.26, y: 0.0, z:  0.20 },
      lHand: { x: -0.20, y: 1.32, z: -0.34 },
      rHand: { x:  0.54, y: 1.88, z:  0.22 },
      wpn: { hand: 'L', pitch: 1.42, yaw: 0.0, roll: 0.06, len: 2.55, spin: 0 },
      squash: 1.0, eyeFlare: 0.78,
    }),

    // ------------------------------------------------------------------------
    // LOCOMOTION & AERIAL ACROBATICS
    // ------------------------------------------------------------------------
    dash_lean: makePose({
      // Supersonic horizontal sprint lean: torso almost parallel to ground, blade trailing sparks!
      pelvisY: 0.78, pelvisPitch: 0.56, hipTwist: 0.28,
      spinePitch: 0.64, spineYaw: -0.24, spineRoll: 0.12,
      headPitch: -0.54, headYaw: 0.24,
      lFoot: { x:  0.56, y: 0.08, z: -0.18 },
      rFoot: { x: -0.68, y: 0.34, z:  0.20 },
      lHand: { x:  0.72, y: 1.12, z: -0.24 },
      rHand: { x: -0.54, y: 1.08, z:  0.34 },
      wpn: { hand: 'R', pitch: -0.18, yaw: -2.88, roll: 0.10, len: 1.78, spin: 0 },
      squash: 1.16, eyeFlare: 0.95,
    }),

    air_leap: makePose({
      // Dynamic mid-air spring vault: front knee tucked high, rear leg extended trailing
      pelvisY: 1.08, pelvisPitch: 0.22, hipTwist: -0.25,
      spinePitch: 0.20, spineYaw: -0.20, spineRoll: 0.10,
      headPitch: -0.16, headYaw: 0.20,
      lFoot: { x:  0.44, y: 0.62, z: -0.22 },
      rFoot: { x: -0.52, y: 0.10, z:  0.24 },
      lHand: { x:  0.58, y: 1.66, z: -0.28 },
      rHand: { x: -0.34, y: 1.48, z:  0.38 },
      wpn: { hand: 'R', pitch: 0.62, yaw: -2.10, roll: 0.22, len: 1.78, spin: 0 },
      squash: 1.10, eyeFlare: 0.80,
    }),

    air_flip: makePose({
      // Compact mid-air somersault tuck (great for spinning over halberd sweeps & debris hops!)
      pelvisY: 1.04, pelvisPitch: 1.25, hipTwist: 0.18,
      spinePitch: 0.88, spineYaw: 0.15, spineRoll: 0.24,
      headPitch: 0.40, headYaw: 0.0,
      lFoot: { x:  0.22, y: 0.78, z: -0.24 },
      rFoot: { x: -0.10, y: 0.64, z:  0.26 },
      lHand: { x:  0.42, y: 1.18, z: -0.32 },
      rHand: { x:  0.28, y: 1.24, z:  0.36 },
      wpn: { hand: 'R', pitch: -1.10, yaw: -1.60, roll: 0.55, len: 1.78, spin: 0 },
      squash: 0.88, eyeFlare: 0.75,
    }),

    air_dive_slash: makePose({
      // Blazing head-first vertical/diagonal plunging strike (S09 blindspot drop & S13 meteor dive!)
      pelvisY: 1.02, pelvisPitch: 0.84, hipTwist: -0.38,
      spinePitch: 0.74, spineYaw: -0.42, spineRoll: 0.18,
      headPitch: -0.58, headYaw: 0.35,
      lFoot: { x: -0.46, y: 1.42, z: -0.24 },
      rFoot: { x: -0.66, y: 1.16, z:  0.26 },
      lHand: { x:  0.52, y: 0.78, z: -0.32 },
      rHand: { x:  0.76, y: 0.54, z:  0.24 },
      wpn: { hand: 'R', pitch: -1.24, yaw: 0.22, roll: 0.18, len: 1.85, spin: 0 },
      squash: 1.18, eyeFlare: 1.0,
    }),

    star_dive_apex: makePose({
      // S13 apex of vertical dive: arms flung wide, blade cocked like a falling comet
      pelvisY: 1.06, pelvisPitch: 0.96, hipTwist: 0.0,
      spinePitch: 0.80, spineYaw: 0.0, spineRoll: 0.0,
      headPitch: -0.64, headYaw: 0.0,
      lFoot: { x: -0.40, y: 1.48, z: -0.32 },
      rFoot: { x: -0.42, y: 1.44, z:  0.32 },
      lHand: { x:  0.24, y: 1.12, z: -0.68 },
      rHand: { x:  0.28, y: 1.12, z:  0.68 },
      wpn: { hand: 'R', pitch: -1.35, yaw: 0.15, roll: 0.0, len: 1.85, spin: 0 },
      squash: 1.16, eyeFlare: 1.0,
    }),

    rock_kickoff: makePose({
      // S05 explosive push-off from a floating mid-air boulder!
      pelvisY: 0.92, pelvisPitch: 0.44, hipTwist: 0.36,
      spinePitch: 0.46, spineYaw: -0.30, spineRoll: -0.18,
      headPitch: -0.36, headYaw: 0.28,
      lFoot: { x: -0.62, y: 0.02, z: -0.18 },
      rFoot: { x:  0.54, y: 0.56, z:  0.24 },
      lHand: { x:  0.66, y: 1.42, z: -0.26 },
      rHand: { x: -0.30, y: 1.38, z:  0.42 },
      wpn: { hand: 'R', pitch: 0.35, yaw: -2.40, roll: -0.22, len: 1.78, spin: 0 },
      squash: 1.14, eyeFlare: 0.90,
    }),

    skid_brake: makePose({
      // Dramatic knockback slide-brake: heels dug into stone, leaning back against momentum
      pelvisY: 0.72, pelvisPitch: -0.28, hipTwist: -0.30,
      spinePitch: -0.20, spineYaw: -0.22, spineRoll: 0.12,
      headPitch: 0.24, headYaw: 0.28,
      lFoot: { x:  0.58, y: 0.0, z: -0.22 },
      rFoot: { x: -0.16, y: 0.0, z:  0.28 },
      lHand: { x: -0.36, y: 0.42, z: -0.38 },
      rHand: { x:  0.46, y: 0.98, z:  0.34 },
      wpn: { hand: 'R', pitch: -0.55, yaw: 0.65, roll: 0.25, len: 1.78, spin: 0 },
      squash: 0.86, eyeFlare: 0.75,
    }),

    blade_brake: makePose({
      // S06 iconic anime stop: Claude jams sword deep into rock to arrest knockback, sparks roaring!
      pelvisY: 0.62, pelvisPitch: 0.36, hipTwist: 0.32,
      spinePitch: 0.38, spineYaw: 0.24, spineRoll: -0.14,
      headPitch: -0.34, headYaw: -0.20,
      lFoot: { x:  0.52, y: 0.0, z: -0.26 },
      rFoot: { x: -0.44, y: 0.0, z:  0.26 },
      lHand: { x:  0.50, y: 0.86, z: -0.06 },
      rHand: { x:  0.52, y: 0.74, z:  0.14 },
      wpn: { hand: 'BOTH', pitch: -1.32, yaw: 0.10, roll: 0.0, len: 1.78, spin: 0 },
      squash: 0.82, eyeFlare: 0.95,
    }),

    // ------------------------------------------------------------------------
    // SWORD STRIKES & CLOSE-QUARTERS MARTIAL ARTS
    // ------------------------------------------------------------------------
    windup_slash: makePose({
      // Coiled backswing before whip-snapping a massive slash
      pelvisY: 0.84, pelvisPitch: 0.14, hipTwist: -0.58,
      spinePitch: 0.10, spineYaw: -0.56, spineRoll: -0.16,
      headPitch: -0.08, headYaw: 0.68,
      lFoot: { x:  0.46, y: 0.0, z: -0.20 },
      rFoot: { x: -0.46, y: 0.0, z:  0.26 },
      lHand: { x:  0.54, y: 1.44, z: -0.12 },
      rHand: { x: -0.34, y: 1.76, z:  0.34 },
      wpn: { hand: 'R', pitch: 1.12, yaw: -2.20, roll: -0.30, len: 1.82, spin: 0 },
      squash: 0.86, eyeFlare: 0.90,
    }),

    slash_down: makePose({
      // Explosive full-body cleaving downward slash follow-through
      pelvisY: 0.74, pelvisPitch: 0.44, hipTwist: 0.52,
      spinePitch: 0.50, spineYaw: 0.48, spineRoll: 0.18,
      headPitch: -0.36, headYaw: -0.36,
      lFoot: { x:  0.56, y: 0.0, z: -0.24 },
      rFoot: { x: -0.52, y: 0.0, z:  0.24 },
      lHand: { x: -0.36, y: 1.24, z: -0.38 },
      rHand: { x:  0.78, y: 0.58, z: -0.18 },
      wpn: { hand: 'R', pitch: -0.92, yaw: -0.36, roll: 0.25, len: 1.85, spin: 0 },
      squash: 1.12, eyeFlare: 1.0,
    }),

    slash_horiz: makePose({
      // Full-torque 180° horizontal iai slash with massive smear arc
      pelvisY: 0.80, pelvisPitch: 0.26, hipTwist: 0.74,
      spinePitch: 0.28, spineYaw: 0.70, spineRoll: 0.14,
      headPitch: -0.20, headYaw: -0.62,
      lFoot: { x:  0.54, y: 0.0, z: -0.22 },
      rFoot: { x: -0.48, y: 0.0, z:  0.26 },
      lHand: { x: -0.38, y: 1.32, z: -0.40 },
      rHand: { x:  0.76, y: 1.26, z: -0.34 },
      wpn: { hand: 'R', pitch: -0.06, yaw: -1.18, roll: 1.48, len: 1.85, spin: 0 },
      squash: 1.14, eyeFlare: 1.0,
    }),

    slash_upper: makePose({
      // Rising anti-air uppercut slash launching target / sparks skyward
      pelvisY: 1.04, pelvisPitch: -0.22, hipTwist: 0.48,
      spinePitch: -0.24, spineYaw: 0.42, spineRoll: -0.18,
      headPitch: -0.18, headYaw: -0.34,
      lFoot: { x:  0.48, y: 0.0, z: -0.22 },
      rFoot: { x: -0.44, y: 0.06, z:  0.24 },
      lHand: { x: -0.28, y: 1.06, z: -0.36 },
      rHand: { x:  0.64, y: 2.02, z: -0.10 },
      wpn: { hand: 'R', pitch: 1.18, yaw: -0.22, roll: -0.20, len: 1.85, spin: 0 },
      squash: 1.14, eyeFlare: 0.98,
    }),

    spin_heel_kick: makePose({
      // Combat Gods tornado spinning back-heel kick at head height!
      pelvisY: 1.02, pelvisPitch: -0.28, pelvisRoll: -0.46, hipTwist: 1.10,
      spinePitch: -0.22, spineYaw: 0.56, spineRoll: -0.42,
      headPitch: 0.14, headYaw: -0.64,
      lFoot: { x: -0.06, y: 0.0, z: -0.14 },
      rFoot: { x:  0.96, y: 1.62, z:  0.10 },
      lHand: { x: -0.42, y: 1.22, z: -0.36 },
      rHand: { x: -0.18, y: 1.06, z:  0.44 },
      wpn: { hand: 'R', pitch: -0.65, yaw: -2.40, roll: 0.30, len: 1.78, spin: 0 },
      squash: 1.14, eyeFlare: 0.95,
    }),

    axe_kick: makePose({
      // Crushing overhead heel drop (S08 Clone 3 aerial axe-kick!)
      pelvisY: 1.10, pelvisPitch: 0.38, pelvisRoll: 0.24, hipTwist: 0.25,
      spinePitch: 0.40, spineYaw: 0.18, spineRoll: 0.18,
      headPitch: -0.28, headYaw: -0.14,
      lFoot: { x: -0.26, y: 0.26, z: -0.22 },
      rFoot: { x:  0.84, y: 0.68, z:  0.06 },
      lHand: { x: -0.42, y: 1.56, z: -0.38 },
      rHand: { x: -0.32, y: 1.64, z:  0.40 },
      wpn: { hand: 'R', pitch: 0.85, yaw: -2.50, roll: 0.10, len: 1.78, spin: 0 },
      squash: 1.15, eyeFlare: 1.0,
    }),

    flying_punch: makePose({
      // Brutal Combat Gods mid-air superman punch (S04 aerial juggle crunch!)
      pelvisY: 1.04, pelvisPitch: 0.58, hipTwist: 0.62,
      spinePitch: 0.52, spineYaw: 0.58, spineRoll: 0.16,
      headPitch: -0.42, headYaw: -0.48,
      lFoot: { x: -0.68, y: 0.42, z: -0.22 },
      rFoot: { x:  0.18, y: 0.64, z:  0.24 },
      lHand: { x:  0.92, y: 1.50, z:  0.04 },
      rHand: { x: -0.46, y: 1.18, z:  0.42 },
      wpn: { hand: 'R', pitch: -0.28, yaw: -2.75, roll: 0.0, len: 1.78, spin: 0 },
      squash: 1.18, eyeFlare: 1.0,
    }),

    clone_lunge_low: makePose({
      // Feral shadow-clone low ankle-level scythe dash
      pelvisY: 0.54, pelvisPitch: 0.62, hipTwist: 0.55,
      spinePitch: 0.66, spineYaw: 0.52, spineRoll: 0.22,
      headPitch: -0.52, headYaw: -0.42,
      lFoot: { x:  0.54, y: 0.0, z: -0.28 },
      rFoot: { x: -0.62, y: 0.16, z:  0.26 },
      lHand: { x: -0.34, y: 0.88, z: -0.40 },
      rHand: { x:  0.84, y: 0.72, z: -0.14 },
      wpn: { hand: 'R', pitch: -0.12, yaw: -0.82, roll: 1.40, len: 1.82, spin: 0 },
      squash: 1.18, eyeFlare: 1.0,
    }),

    clone_drop_slash: makePose({
      // Inverted / twisting overhead ambush cleave
      pelvisY: 1.02, pelvisPitch: 0.92, pelvisRoll: -0.28, hipTwist: -0.44,
      spinePitch: 0.78, spineYaw: -0.40, spineRoll: -0.22,
      headPitch: -0.54, headYaw: 0.36,
      lFoot: { x: -0.38, y: 1.52, z: -0.24 },
      rFoot: { x: -0.64, y: 1.24, z:  0.24 },
      lHand: { x:  0.44, y: 0.76, z: -0.36 },
      rHand: { x:  0.76, y: 0.50, z:  0.18 },
      wpn: { hand: 'R', pitch: -1.16, yaw: 0.25, roll: 0.35, len: 1.84, spin: 0 },
      squash: 1.16, eyeFlare: 1.0,
    }),

    // ------------------------------------------------------------------------
    // CODEX HALBERD ARTISTRY
    // ------------------------------------------------------------------------
    halberd_thrust: makePose({
      // Piercing long-reach lunge driving polearm spearhead straight forward
      pelvisY: 0.84, pelvisPitch: 0.34, hipTwist: 0.48,
      spinePitch: 0.38, spineYaw: 0.46, spineRoll: 0.08,
      headPitch: -0.28, headYaw: -0.42,
      lFoot: { x:  0.62, y: 0.0, z: -0.22 },
      rFoot: { x: -0.58, y: 0.0, z:  0.24 },
      lHand: { x:  0.78, y: 1.40, z: -0.06 },
      rHand: { x:  0.14, y: 1.32, z:  0.20 },
      wpn: { hand: 'BOTH', pitch: 0.04, yaw: 0.02, roll: 0.0, len: 2.65, spin: 0 },
      squash: 1.14, eyeFlare: 0.95,
    }),

    halberd_sweep: makePose({
      // Huge wide horizontal crescent sweep clearing surrounding space
      pelvisY: 0.82, pelvisPitch: 0.22, hipTwist: 0.76,
      spinePitch: 0.24, spineYaw: 0.72, spineRoll: 0.12,
      headPitch: -0.16, headYaw: -0.64,
      lFoot: { x:  0.56, y: 0.0, z: -0.24 },
      rFoot: { x: -0.52, y: 0.0, z:  0.26 },
      lHand: { x:  0.64, y: 1.24, z: -0.34 },
      rHand: { x:  0.12, y: 1.28, z: -0.04 },
      wpn: { hand: 'BOTH', pitch: -0.04, yaw: -1.12, roll: 1.45, len: 2.65, spin: 0 },
      squash: 1.12, eyeFlare: 0.92,
    }),

    halberd_overhead_slam: makePose({
      // Cataclysmic two-handed overhead crater-cracking smash (S04 11.20s!)
      pelvisY: 0.64, pelvisPitch: 0.56, hipTwist: 0.22,
      spinePitch: 0.60, spineYaw: 0.18, spineRoll: 0.06,
      headPitch: -0.44, headYaw: -0.14,
      lFoot: { x:  0.56, y: 0.0, z: -0.26 },
      rFoot: { x: -0.50, y: 0.0, z:  0.26 },
      lHand: { x:  0.72, y: 0.64, z: -0.14 },
      rHand: { x:  0.32, y: 0.96, z:  0.14 },
      wpn: { hand: 'BOTH', pitch: -0.82, yaw: 0.0, roll: 0.0, len: 2.65, spin: 0 },
      squash: 0.84, eyeFlare: 1.0,
    }),

    halberd_parry_high: makePose({
      // Deflecting overhead drop-attack: polearm angled horizontally above head
      pelvisY: 0.88, pelvisPitch: -0.12, hipTwist: -0.22,
      spinePitch: -0.10, spineYaw: -0.18, spineRoll: -0.10,
      headPitch: -0.34, headYaw: 0.18,
      lFoot: { x:  0.44, y: 0.0, z: -0.24 },
      rFoot: { x: -0.42, y: 0.0, z:  0.26 },
      lHand: { x:  0.46, y: 1.98, z: -0.24 },
      rHand: { x: -0.08, y: 1.88, z:  0.28 },
      wpn: { hand: 'BOTH', pitch: 0.18, yaw: 1.24, roll: 0.25, len: 2.55, spin: 0 },
      squash: 0.90, eyeFlare: 0.85,
    }),

    halberd_parry_low: makePose({
      // Deflecting low sweeps / spinning back-guards during S08 clone blitz!
      pelvisY: 0.78, pelvisPitch: 0.24, hipTwist: -0.40,
      spinePitch: 0.26, spineYaw: -0.35, spineRoll: 0.12,
      headPitch: -0.18, headYaw: 0.38,
      lFoot: { x:  0.48, y: 0.0, z: -0.24 },
      rFoot: { x: -0.44, y: 0.0, z:  0.26 },
      lHand: { x:  0.54, y: 0.82, z: -0.22 },
      rHand: { x:  0.16, y: 1.26, z:  0.24 },
      wpn: { hand: 'BOTH', pitch: -0.74, yaw: 0.75, roll: -0.20, len: 2.55, spin: 0 },
      squash: 0.90, eyeFlare: 0.85,
    }),

    halberd_lock_blast: makePose({
      // S06 17.60s: Left arm locks Claude's blade in halberd fork, right palm fires point-blank cyan blast!
      pelvisY: 0.86, pelvisPitch: 0.24, hipTwist: 0.44,
      spinePitch: 0.26, spineYaw: 0.46, spineRoll: 0.06,
      headPitch: -0.18, headYaw: -0.42,
      lFoot: { x:  0.52, y: 0.0, z: -0.24 },
      rFoot: { x: -0.48, y: 0.0, z:  0.24 },
      lHand: { x:  0.52, y: 1.62, z: -0.26 },
      rHand: { x:  0.88, y: 1.38, z:  0.14 },
      wpn: { hand: 'L', pitch: 0.72, yaw: -0.35, roll: 0.15, len: 2.55, spin: 0 },
      squash: 1.12, eyeFlare: 1.0,
    }),

    clash_lock: makePose({
      // High-tension weapon deadlock (S03 5.80s impact frame & blade presses!)
      pelvisY: 0.80, pelvisPitch: 0.34, hipTwist: 0.22,
      spinePitch: 0.36, spineYaw: 0.18, spineRoll: 0.10,
      headPitch: -0.26, headYaw: -0.14,
      lFoot: { x:  0.56, y: 0.0, z: -0.24 },
      rFoot: { x: -0.54, y: 0.0, z:  0.26 },
      lHand: { x:  0.66, y: 1.48, z: -0.12 },
      rHand: { x:  0.64, y: 1.42, z:  0.16 },
      wpn: { hand: 'BOTH', pitch: 0.38, yaw: 0.28, roll: 0.12, len: 1.82, spin: 0 },
      squash: 0.90, eyeFlare: 1.0,
    }),

    sky_thrust_beam: makePose({
      // S13 Codex & 4 Spirit Warriors thrusting polearms skyward channeling the cobalt-cyan pillar!
      pelvisY: 0.88, pelvisPitch: -0.26, hipTwist: 0.12,
      spinePitch: -0.30, spineYaw: 0.10, spineRoll: 0.0,
      headPitch: -0.58, headYaw: 0.0,
      lFoot: { x:  0.44, y: 0.0, z: -0.28 },
      rFoot: { x: -0.44, y: 0.0, z:  0.28 },
      lHand: { x:  0.22, y: 2.02, z: -0.16 },
      rHand: { x:  0.24, y: 2.12, z:  0.16 },
      wpn: { hand: 'BOTH', pitch: 1.54, yaw: 0.0, roll: 0.0, len: 2.65, spin: 0 },
      squash: 1.08, eyeFlare: 1.0,
    }),

    // ------------------------------------------------------------------------
    // DEFENSE, RECOIL & KNOCKBACK
    // ------------------------------------------------------------------------
    guard_block: makePose({
      // Brace-for-impact cross-weapon block against colossal force
      pelvisY: 0.78, pelvisPitch: -0.12, hipTwist: -0.26,
      spinePitch: -0.10, spineYaw: -0.24, spineRoll: 0.12,
      headPitch: 0.10, headYaw: 0.24,
      lFoot: { x:  0.50, y: 0.0, z: -0.24 },
      rFoot: { x: -0.48, y: 0.0, z:  0.26 },
      lHand: { x:  0.56, y: 1.46, z: -0.06 },
      rHand: { x:  0.50, y: 1.38, z:  0.22 },
      wpn: { hand: 'R', pitch: 0.88, yaw: 0.92, roll: 0.25, len: 1.78, spin: 0 },
      squash: 0.86, eyeFlare: 0.85,
    }),

    recoil_hit: makePose({
      // Sharp whip-back stagger when taking a clean strike
      pelvisY: 0.94, pelvisPitch: -0.38, hipTwist: -0.32,
      spinePitch: -0.48, spineYaw: -0.36, spineRoll: -0.18,
      headPitch: -0.34, headYaw: 0.30,
      lFoot: { x:  0.34, y: 0.0, z: -0.22 },
      rFoot: { x: -0.36, y: 0.08, z:  0.24 },
      lHand: { x:  0.34, y: 1.62, z: -0.44 },
      rHand: { x: -0.24, y: 1.42, z:  0.48 },
      wpn: { hand: 'R', pitch: 0.65, yaw: -1.40, roll: -0.35, len: 1.78, spin: 0 },
      squash: 0.90, eyeFlare: 0.50,
    }),

    knockback_tumble: makePose({
      // Airborne violent blast launch (S06 spatial blast & S11 guard break!)
      pelvisY: 1.04, pelvisPitch: -0.96, pelvisRoll: 0.28, hipTwist: -0.24,
      spinePitch: -0.68, spineYaw: -0.28, spineRoll: 0.22,
      headPitch: -0.36, headYaw: 0.20,
      lFoot: { x:  0.58, y: 0.66, z: -0.26 },
      rFoot: { x:  0.36, y: 0.34, z:  0.28 },
      lHand: { x: -0.24, y: 1.68, z: -0.52 },
      rHand: { x:  0.24, y: 1.56, z:  0.52 },
      wpn: { hand: 'R', pitch: 0.92, yaw: 0.45, roll: 0.65, len: 1.78, spin: 0 },
      squash: 1.12, eyeFlare: 0.65,
    }),

    // ------------------------------------------------------------------------
    // CODEX PERSISTENT SPIRIT WARRIORS (Towering Heavy Silhouettes, scale ~1.34)
    // ------------------------------------------------------------------------
    spirit_guard: makePose({
      // Imposing, immovable armored guardian stance at spatial anchor ring!
      pelvisY: 1.02, pelvisPitch: 0.06, hipTwist: 0.16,
      spinePitch: 0.08, spineYaw: 0.14, spineRoll: 0.0,
      headPitch: -0.08, headYaw: -0.14,
      lFoot: { x:  0.34, y: 0.0, z: -0.28 },
      rFoot: { x: -0.34, y: 0.0, z:  0.28 },
      lHand: { x:  0.46, y: 1.44, z: -0.22 },
      rHand: { x:  0.28, y: 1.18, z:  0.30 },
      wpn: { hand: 'BOTH', pitch: 1.14, yaw: 0.12, roll: 0.0, len: 2.60, spin: 0 },
      squash: 1.0, eyeFlare: 0.85,
    }),

    spirit_charge: makePose({
      // Heavy juggernaut forward blitz with towering polearm/greatsword
      pelvisY: 0.82, pelvisPitch: 0.44, hipTwist: 0.38,
      spinePitch: 0.48, spineYaw: 0.34, spineRoll: 0.12,
      headPitch: -0.36, headYaw: -0.30,
      lFoot: { x:  0.56, y: 0.06, z: -0.26 },
      rFoot: { x: -0.60, y: 0.24, z:  0.26 },
      lHand: { x:  0.74, y: 1.32, z: -0.14 },
      rHand: { x:  0.16, y: 1.24, z:  0.28 },
      wpn: { hand: 'BOTH', pitch: 0.12, yaw: 0.08, roll: 0.0, len: 2.65, spin: 0 },
      squash: 1.12, eyeFlare: 1.0,
    }),

    spirit_cleave_down: makePose({
      // Heavy crushing vertical cleave from towering Spirit Warrior
      pelvisY: 0.70, pelvisPitch: 0.52, hipTwist: 0.30,
      spinePitch: 0.56, spineYaw: 0.28, spineRoll: 0.10,
      headPitch: -0.40, headYaw: -0.24,
      lFoot: { x:  0.54, y: 0.0, z: -0.28 },
      rFoot: { x: -0.50, y: 0.0, z:  0.28 },
      lHand: { x:  0.74, y: 0.68, z: -0.16 },
      rHand: { x:  0.52, y: 0.88, z:  0.18 },
      wpn: { hand: 'BOTH', pitch: -0.88, yaw: 0.04, roll: 0.0, len: 2.65, spin: 0 },
      squash: 0.86, eyeFlare: 1.0,
    }),

    spirit_ready_unison: makePose({
      // S12 43.90s: Instant sharp snap into unified battle-raised salute upon 2nd command tether!
      pelvisY: 0.88, pelvisPitch: 0.20, hipTwist: -0.28,
      spinePitch: 0.22, spineYaw: -0.24, spineRoll: -0.06,
      headPitch: -0.16, headYaw: 0.24,
      lFoot: { x:  0.48, y: 0.0, z: -0.28 },
      rFoot: { x: -0.44, y: 0.0, z:  0.28 },
      lHand: { x:  0.60, y: 1.56, z: -0.18 },
      rHand: { x:  0.10, y: 1.38, z:  0.30 },
      wpn: { hand: 'BOTH', pitch: 0.42, yaw: 0.10, roll: 0.0, len: 2.65, spin: 0 },
      squash: 0.94, eyeFlare: 1.0,
    }),

    spirit_salute_recall: makePose({
      // S13 dignified upright knightly salute as helical cyan-ink ribbons recall them into portal!
      pelvisY: 0.96, pelvisPitch: 0.12, hipTwist: 0.0,
      spinePitch: 0.16, spineYaw: 0.0, spineRoll: 0.0,
      headPitch: 0.22, headYaw: 0.0,
      lFoot: { x:  0.22, y: 0.0, z: -0.24 },
      rFoot: { x: -0.22, y: 0.0, z:  0.24 },
      lHand: { x:  0.34, y: 1.48, z: -0.06 },
      rHand: { x:  0.32, y: 1.32, z:  0.22 },
      wpn: { hand: 'R', pitch: 1.46, yaw: 0.0, roll: 0.0, len: 2.10, spin: 0 },
      squash: 1.0, eyeFlare: 0.90,
    }),

    // ------------------------------------------------------------------------
    // V2 SPECIALIST SUB-AGENT & FAST TACTICAL COMMAND POSES
    // ------------------------------------------------------------------------
    shield_block: makePose({
      // #1 Shield Vanguard braced low: left forearm holding energy buckler squarely forward, right spear coiled back!
      pelvisY: 0.80, pelvisPitch: 0.16, hipTwist: -0.24,
      spinePitch: 0.18, spineYaw: -0.20, spineRoll: 0.06,
      headPitch: -0.14, headYaw: 0.22,
      lFoot: { x:  0.48, y: 0.0, z: -0.26 },
      rFoot: { x: -0.46, y: 0.0, z:  0.26 },
      lHand: { x:  0.62, y: 1.24, z: -0.10 },
      rHand: { x: -0.26, y: 1.05, z:  0.34 },
      wpn: { hand: 'R', pitch: -0.22, yaw: -2.35, roll: 0.12, len: 1.85, spin: 0 },
      squash: 0.90, eyeFlare: 0.95,
    }),

    shield_bash: makePose({
      // #1 Shield Vanguard exploding forward slamming left energy buckler straight ahead!
      pelvisY: 0.78, pelvisPitch: 0.38, hipTwist: -0.42,
      spinePitch: 0.44, spineYaw: -0.36, spineRoll: 0.10,
      headPitch: -0.32, headYaw: 0.34,
      lFoot: { x:  0.58, y: 0.0, z: -0.24 },
      rFoot: { x: -0.58, y: 0.10, z:  0.26 },
      lHand: { x:  0.88, y: 1.28, z: -0.04 },
      rHand: { x: -0.38, y: 1.08, z:  0.42 },
      wpn: { hand: 'R', pitch: -0.32, yaw: -2.55, roll: 0.15, len: 1.85, spin: 0 },
      squash: 1.14, eyeFlare: 1.0,
    }),

    twin_flurry: makePose({
      // #2 Twin-Blade Striker crouching lean forward whipping dual reverse-grip daggers in X-cross!
      pelvisY: 0.74, pelvisPitch: 0.46, hipTwist: 0.34,
      spinePitch: 0.50, spineYaw: 0.28, spineRoll: 0.12,
      headPitch: -0.40, headYaw: -0.24,
      lFoot: { x:  0.52, y: 0.0, z: -0.22 },
      rFoot: { x: -0.56, y: 0.08, z:  0.24 },
      lHand: { x:  0.72, y: 1.24, z: -0.26 },
      rHand: { x:  0.76, y: 1.18, z:  0.24 },
      wpn: { hand: 'R', pitch: 0.14, yaw: -0.45, roll: 0.85, len: 1.05, spin: 0 },
      squash: 1.12, eyeFlare: 1.0,
    }),

    twin_launch: makePose({
      // #2 Twin-Blade Striker springing skyward in a double-rising twin-blade uppercut!
      pelvisY: 1.16, pelvisPitch: -0.24, hipTwist: 0.22,
      spinePitch: -0.26, spineYaw: 0.18, spineRoll: -0.10,
      headPitch: -0.22, headYaw: -0.14,
      lFoot: { x:  0.36, y: 0.54, z: -0.20 },
      rFoot: { x: -0.44, y: 0.12, z:  0.22 },
      lHand: { x:  0.62, y: 1.98, z: -0.26 },
      rHand: { x:  0.68, y: 2.04, z:  0.24 },
      wpn: { hand: 'R', pitch: 1.12, yaw: -0.18, roll: -0.25, len: 1.05, spin: 0 },
      squash: 1.16, eyeFlare: 1.0,
    }),

    breaker_cleave: makePose({
      // #3 Breaker wide low-torque horizontal/diagonal heavy greatsword sweep!
      pelvisY: 0.76, pelvisPitch: 0.32, hipTwist: 0.78,
      spinePitch: 0.34, spineYaw: 0.72, spineRoll: 0.16,
      headPitch: -0.24, headYaw: -0.62,
      lFoot: { x:  0.58, y: 0.0, z: -0.26 },
      rFoot: { x: -0.54, y: 0.0, z:  0.28 },
      lHand: { x:  0.64, y: 1.16, z: -0.34 },
      rHand: { x:  0.76, y: 1.12, z: -0.18 },
      wpn: { hand: 'BOTH', pitch: 0.08, yaw: 1.25, roll: 1.35, len: 2.35, spin: 0 },
      squash: 1.14, eyeFlare: 1.0,
    }),

    lancer_snipe: makePose({
      // #4 Lancer deep planted forward rail-lance aim extending ultra-long spear dead-level!
      pelvisY: 0.78, pelvisPitch: 0.30, hipTwist: 0.54,
      spinePitch: 0.32, spineYaw: 0.52, spineRoll: 0.06,
      headPitch: -0.26, headYaw: -0.48,
      lFoot: { x:  0.66, y: 0.0, z: -0.20 },
      rFoot: { x: -0.64, y: 0.0, z:  0.22 },
      lHand: { x:  0.86, y: 1.34, z: -0.06 },
      rHand: { x:  0.12, y: 1.30, z:  0.18 },
      wpn: { hand: 'BOTH', pitch: 0.04, yaw: 0.0, roll: 0.0, len: 2.85, spin: 0 },
      squash: 1.08, eyeFlare: 1.0,
    }),

    codex_quick_flick: makePose({
      // Codex snappy mid-combat 0.3s spatial slit flick: left hand gripping halberd cleanly, right hand whipping sideways/forward!
      pelvisY: 0.98, pelvisPitch: 0.08, hipTwist: 0.32,
      spinePitch: 0.10, spineYaw: 0.36, spineRoll: -0.06,
      headPitch: -0.06, headYaw: -0.30,
      lFoot: { x:  0.38, y: 0.0, z: -0.22 },
      rFoot: { x: -0.36, y: 0.0, z:  0.24 },
      lHand: { x: -0.12, y: 1.38, z: -0.34 },
      rHand: { x:  0.68, y: 1.48, z:  0.32 },
      wpn: { hand: 'L', pitch: 1.08, yaw: -0.18, roll: 0.10, len: 2.55, spin: 0 },
      squash: 1.04, eyeFlare: 1.0,
    }),
  };

  function get(name, overrides) {
    const base = LIB[name] || LIB.stand_calm;
    const out = makePose(base);
    if (!overrides) return out;
    for (const k in overrides) {
      if (!Object.prototype.hasOwnProperty.call(overrides, k)) continue;
      const val = overrides[k];
      if (val == null) continue;
      if (k === 'lFoot' || k === 'rFoot' || k === 'lHand' || k === 'rHand') {
        out[k] = {
          x: val.x != null ? val.x : out[k].x,
          y: val.y != null ? val.y : out[k].y,
          z: val.z != null ? val.z : out[k].z,
        };
      } else if (k === 'wpn') {
        out.wpn = {
          hand:  val.hand  != null ? val.hand  : out.wpn.hand,
          pitch: val.pitch != null ? val.pitch : out.wpn.pitch,
          yaw:   val.yaw   != null ? val.yaw   : out.wpn.yaw,
          roll:  val.roll  != null ? val.roll  : out.wpn.roll,
          len:   val.len   != null ? val.len   : out.wpn.len,
          spin:  val.spin  != null ? val.spin  : out.wpn.spin,
        };
      } else {
        out[k] = val;
      }
    }
    return out;
  }

  function lerp(a, b, u) { return a + (b - a) * u; }

  function lerpAngle(a, b, u) {
    let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * u;
  }

  function lerpVec(a, b, u) {
    return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: lerp(a.z, b.z, u) };
  }

  function blend(a, b, u) {
    const pA = typeof a === 'string' ? get(a) : a;
    const pB = typeof b === 'string' ? get(b) : b;
    return {
      facing:      lerpAngle(pA.facing, pB.facing, u),
      pelvisY:     lerp(pA.pelvisY, pB.pelvisY, u),
      pelvisPitch: lerp(pA.pelvisPitch, pB.pelvisPitch, u),
      pelvisRoll:  lerp(pA.pelvisRoll, pB.pelvisRoll, u),
      hipTwist:    lerp(pA.hipTwist, pB.hipTwist, u),
      spinePitch:  lerp(pA.spinePitch, pB.spinePitch, u),
      spineYaw:    lerp(pA.spineYaw, pB.spineYaw, u),
      spineRoll:   lerp(pA.spineRoll, pB.spineRoll, u),
      headPitch:   lerp(pA.headPitch, pB.headPitch, u),
      headYaw:     lerp(pA.headYaw, pB.headYaw, u),
      headRoll:    lerp(pA.headRoll, pB.headRoll, u),
      lFoot:       lerpVec(pA.lFoot, pB.lFoot, u),
      rFoot:       lerpVec(pA.rFoot, pB.rFoot, u),
      lHand:       lerpVec(pA.lHand, pB.lHand, u),
      rHand:       lerpVec(pA.rHand, pB.rHand, u),
      wpn: {
        hand:  u < 0.5 ? pA.wpn.hand : pB.wpn.hand,
        pitch: lerp(pA.wpn.pitch, pB.wpn.pitch, u),
        yaw:   lerpAngle(pA.wpn.yaw, pB.wpn.yaw, u),
        roll:  lerp(pA.wpn.roll, pB.wpn.roll, u),
        len:   lerp(pA.wpn.len, pB.wpn.len, u),
        spin:  lerp(pA.wpn.spin, pB.wpn.spin, u),
      },
      squash:   lerp(pA.squash, pB.squash, u),
      eyeFlare: lerp(pA.eyeFlare, pB.eyeFlare, u),
    };
  }

  // --------------------------------------------------------------------------
  // SHARED CHOREOGRAPHY BUILDERS & TRUE-3D DEPTH SORTER
  // --------------------------------------------------------------------------
  function getEase(e) {
    const M3 = root.M3;
    if (typeof e === 'function') return e;
    if (M3 && M3.E && typeof e === 'string' && M3.E[e]) return M3.E[e];
    return (u) => u * u * (3 - 2 * u);
  }

  function resolvePose(p, facingOverride) {
    let out;
    if (typeof p === 'string') out = get(p);
    else if (p && typeof p === 'object') {
      if (p.base) out = get(p.base, p);
      else out = makePose(p);
    } else {
      out = get('stand_calm');
    }
    if (facingOverride != null) out.facing = facingOverride;
    return out;
  }

  /**
   * Builds a pure deterministic actorFn(t) -> state conforming to ARCH_CONTRACT.
   * Each keyframe: { t, pos:[x,y,z], pose:'name'|obj, facing, arcY, alpha,
   *                  dissolve, portalClipY, scale, eyeFlare, squash, e, cut, wpn }
   */
  function makeActor(base, keys) {
    const cuts = Array.isArray(base.cuts) ? base.cuts.slice() : [];
    const sorted = (keys || []).map((k, idx) => ({ k, idx }))
      .sort((a, b) => (a.k.t - b.k.t) || (a.idx - b.idx))
      .map(x => x.k);

    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i].cut && cuts.indexOf(sorted[i].t) < 0) cuts.push(sorted[i].t);
    }
    cuts.sort((a, b) => a - b);

    const parsed = sorted.map(k => {
      const p = resolvePose(k.pose, k.facing);
      if (k.eyeFlare != null) p.eyeFlare = k.eyeFlare;
      if (k.squash != null) p.squash = k.squash;
      if (k.wpn) {
        p.wpn = Object.assign({}, p.wpn, k.wpn);
      }
      if (k.poseOverrides) {
        const merged = get('stand_calm', Object.assign({}, p, k.poseOverrides));
        Object.assign(p, merged);
      }
      return {
        t: k.t,
        pos: k.pos || [0, 0, 0],
        pose: p,
        arcY: k.arcY || 0,
        alpha: k.alpha != null ? k.alpha : (base.alpha != null ? base.alpha : 1),
        dissolve: k.dissolve != null ? k.dissolve : 0,
        recallFade: k.recallFade != null ? k.recallFade : 0,
        portalEmergence: k.portalEmergence != null ? k.portalEmergence : 1,
        portalClipY: k.portalClipY !== undefined ? k.portalClipY : null,
        scale: k.scale != null ? k.scale : (base.scale != null ? base.scale : 1.0),
        e: k.e || 'inOutCubic',
        cut: !!k.cut,
      };
    });

    function buildState(pos, pose, alpha, dissolve, recallFade, portalEmergence, portalClipY, scale) {
      return {
        kind: base.kind || 'claude',
        spiritRole: base.spiritRole || null,
        pos: [pos[0], pos[1], pos[2]],
        pose,
        alpha,
        dissolve,
        recallFade,
        portalEmergence,
        portalClipY,
        scale,
        weaponType: base.weaponType || 'tangdao',
        eyeCol: base.eyeCol || '#ff3b1f',
        accentCol: base.accentCol || '#e63b1c',
        cuts,
        seed: base.seed != null ? base.seed : (base.spiritId != null ? base.spiritId + 17 : (base.cloneId != null ? base.cloneId + 7 : 1)),
      };
    }

    return function actorFn(t) {
      const n = parsed.length;
      if (n === 0) {
        return buildState([0, 0, 0], get('stand_calm'), 0, 0, 0, 1, null, base.scale || 1);
      }
      if (t <= parsed[0].t) {
        let i0 = 0;
        while (i0 + 1 < n && parsed[i0 + 1].t <= t) i0++;
        const k = parsed[i0];
        return buildState(k.pos, k.pose, k.alpha, k.dissolve, k.recallFade, k.portalEmergence, k.portalClipY, k.scale);
      }
      if (t >= parsed[n - 1].t) {
        const k = parsed[n - 1];
        return buildState(k.pos, k.pose, k.alpha, k.dissolve, k.recallFade, k.portalEmergence, k.portalClipY, k.scale);
      }

      let lo = 0, hi = n - 1;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (parsed[mid].t <= t) lo = mid;
        else hi = mid;
      }
      while (lo + 1 < n && parsed[lo + 1].t <= t) lo++;
      const i1 = Math.min(lo + 1, n - 1);
      const k0 = parsed[lo];
      const k1 = parsed[i1];
      const dt = k1.t - k0.t;
      if (dt <= 1e-7 || lo === i1 || k1.cut) {
        const kk = (k1.cut && t < k1.t) ? k0 : k1;
        return buildState(kk.pos, kk.pose, kk.alpha, kk.dissolve, kk.recallFade, kk.portalEmergence, kk.portalClipY, kk.scale);
      }

      const rawU = Math.max(0, Math.min(1, (t - k0.t) / dt));
      const u = getEase(k1.e)(rawU);
      const px = lerp(k0.pos[0], k1.pos[0], u);
      const py = lerp(k0.pos[1], k1.pos[1], u) + (k1.arcY ? Math.sin(rawU * Math.PI) * k1.arcY : 0);
      const pz = lerp(k0.pos[2], k1.pos[2], u);
      const pose = blend(k0.pose, k1.pose, Math.max(0, Math.min(1, u)));
      const alpha = lerp(k0.alpha, k1.alpha, rawU);
      const dissolve = lerp(k0.dissolve, k1.dissolve, rawU);
      const recallFade = lerp(k0.recallFade, k1.recallFade, rawU);
      const portalEmergence = lerp(k0.portalEmergence, k1.portalEmergence, u);
      const scale = lerp(k0.scale, k1.scale, rawU);
      let clipY = null;
      if (k0.portalClipY != null && k1.portalClipY != null) {
        clipY = lerp(k0.portalClipY, k1.portalClipY, u);
      } else if (k0.portalClipY != null) {
        clipY = k0.portalClipY;
      } else if (k1.portalClipY != null) {
        clipY = k1.portalClipY;
      }
      return buildState([px, py, pz], pose, alpha, dissolve, recallFade, portalEmergence, clipY, scale);
    };
  }

  function claudeBase(extra) {
    return Object.assign({
      kind: 'claude',
      scale: 1.0,
      weaponType: 'tangdao',
      eyeCol: '#ff4224',
      accentCol: '#ef3c1e',
      cuts: [3.00, 3.85, 4.50, 5.00, 12.50, 20.00, 28.50, 33.00, 41.50, 46.00, 51.50, 54.50],
    }, extra || {});
  }

  function codexBase(extra) {
    return Object.assign({
      kind: 'codex',
      scale: 1.0, // ARCHETYPES.codex.heightScale is already 2.30/2.20
      weaponType: 'halberd',
      eyeCol: '#38e8ff',
      accentCol: '#4b7bff',
      cuts: [3.00, 3.85, 4.50, 5.00, 12.50, 20.00, 28.50, 33.00, 41.50, 46.00, 51.50, 54.50],
    }, extra || {});
  }

  function cloneBase(id, extra) {
    return Object.assign({
      kind: 'clone',
      scale: 1.0, // ARCHETYPES.clone.heightScale is already 2.18/2.20
      weaponType: 'tangdao',
      eyeCol: '#ff5c33',
      accentCol: '#ff3b1f',
      cuts: [],
      cloneId: id,
    }, extra || {});
  }

  function spiritBase(index, roleOrWeapon, extra) {
    const role = roleOrWeapon || 'shield';
    return Object.assign({
      kind: 'spirit',
      spiritRole: role,
      scale: 1.0, // Role heights (0.84x–0.92x Codex) solved directly inside RIG3D!
      weaponType: role,
      eyeCol: '#38e8ff',
      accentCol: '#26e0ff',
      cuts: [11.00, 23.00, 35.00, 46.00, 51.50, 54.50],
      spiritId: index,
    }, extra || {});
  }

  function facingBetween(fromPos, toPos) {
    const dx = toPos[0] - fromPos[0];
    const dz = toPos[2] - fromPos[2];
    return Math.atan2(-dz, dx);
  }

  /**
   * True-3D depth-sorted painter rendering for actors + optional deferred items (e.g. boulders).
   * Draws ground contact shadows first, then sorts all items back-to-front by camera z.
   */
  function renderSceneActors(C, cam, actorEntries, at, extraDeferred) {
    const CAM = root.CAM3D;
    const RIG = root.RIG3D;
    const ARENA = root.ARENA3D;
    const drawList = [];

    if (Array.isArray(extraDeferred)) {
      for (let i = 0; i < extraDeferred.length; i++) {
        const it = extraDeferred[i];
        if (it && typeof it.draw === 'function') {
          drawList.push({ depth: it.depth, draw: it.draw });
        }
      }
    }

    const states = new Map();
    for (let i = 0; i < actorEntries.length; i++) {
      const ent = actorEntries[i];
      if (!ent || typeof ent.fn !== 'function') continue;
      const st = ent.fn(at);
      if (!st || st.alpha <= 0.01 || st.dissolve >= 0.995 || st.recallFade >= 0.995) continue;
      states.set(ent.id || i, st);

      // Ground contact shadow beneath character when near ground
      if (ARENA && ARENA.drawContactShadow && st.pos[1] < 10) {
        const archMul = st.kind === 'spirit' ? 0.92 : 1.0;
        const shadowR = 0.84 * archMul * (st.scale || 1);
        const visFade = (1 - (st.dissolve || 0)) * (1 - (st.recallFade || 0)) * (st.portalEmergence != null ? st.portalEmergence : 1);
        const shadowA = 0.56 * st.alpha * visFade * Math.max(0, 1 - st.pos[1] / 10);
        if (shadowA > 0.01) {
          ARENA.drawContactShadow(C, cam, st.pos[0], st.pos[2], shadowR, shadowA);
        }
      }

      const proj = CAM.project(cam, [st.pos[0], st.pos[1] + 1.0 * (st.scale || 1), st.pos[2]]);
      if (!proj.visible && proj.z < 0.15) continue;

      const fnRef = ent.fn;
      const optsRef = ent.opts || {};
      drawList.push({
        depth: proj.z,
        draw: () => {
          if (RIG && RIG.drawActor) {
            return RIG.drawActor(C, cam, fnRef, at, optsRef);
          }
          return null;
        },
      });
    }

    drawList.sort((a, b) => b.depth - a.depth);
    for (let i = 0; i < drawList.length; i++) {
      drawList[i].draw();
    }
    return states;
  }

  root.POSES3D = {
    LIB,
    NAMES: Object.keys(LIB),
    get,
    blend,
    makeActor,
    claudeBase,
    codexBase,
    cloneBase,
    spiritBase,
    facingBetween,
    renderSceneActors,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.POSES3D;
})(typeof window !== 'undefined' ? window : globalThis);
