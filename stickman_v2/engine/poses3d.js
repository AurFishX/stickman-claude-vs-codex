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
      // Fierce low-crouching anime shinobi sprint (~58 deg forward dash lean, blade trailing sparks!)
      pelvisY: 0.72, pelvisPitch: 0.68, hipTwist: 0.30,
      spinePitch: 0.72, spineYaw: -0.26, spineRoll: 0.12,
      headPitch: -0.62, headYaw: 0.26,
      lFoot: { x:  0.58, y: 0.08, z: -0.18 },
      rFoot: { x: -0.70, y: 0.34, z:  0.20 },
      lHand: { x:  0.74, y: 1.06, z: -0.24 },
      rHand: { x: -0.56, y: 1.02, z:  0.34 },
      wpn: { hand: 'R', pitch: -0.18, yaw: -2.88, roll: 0.10, len: 1.78, spin: 0 },
      squash: 1.16, eyeFlare: 0.95,
    }),

    air_leap: makePose({
      // Fierce forward-diving shinobi vault: dynamic tucked front knee + whipped trailing leg!
      pelvisY: 1.02, pelvisPitch: 0.50, hipTwist: -0.34,
      spinePitch: 0.44, spineYaw: -0.26, spineRoll: 0.14,
      headPitch: -0.42, headYaw: 0.26,
      lFoot: { x:  0.42, y: 0.46, z: -0.22 },
      rFoot: { x: -0.64, y: 0.14, z:  0.24 },
      lHand: { x:  0.62, y: 1.54, z: -0.26 },
      rHand: { x: -0.38, y: 1.42, z:  0.36 },
      wpn: { hand: 'R', pitch: 0.45, yaw: -2.25, roll: 0.24, len: 1.78, spin: 0 },
      squash: 1.12, eyeFlare: 0.88,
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
  function toNumSeed(v, fallback) {
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string' && v.length > 0) {
      let h = 2166136261 >>> 0;
      for (let i = 0; i < v.length; i++) {
        h ^= v.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
      return (h % 9973) + 1;
    }
    return fallback != null ? fallback : 1;
  }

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
        seed: toNumSeed(
          base.seed != null ? base.seed : (base.spiritId != null ? base.spiritId + 17 : (base.cloneId != null ? base.cloneId : 1)),
          1
        ),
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

  function clamp(x, a, b) {
    return x < a ? a : (x > b ? b : x);
  }

  function wrapPi(a) {
    let d = (a + Math.PI) % (Math.PI * 2);
    if (d < 0) d += Math.PI * 2;
    return d - Math.PI;
  }

  function clonePosePreserve(p) {
    const src = p || {};
    const out = Object.assign({}, src);
    out.lFoot = src.lFoot ? Object.assign({}, src.lFoot) : { x: -0.18, y: 0.0, z: -0.18 };
    out.rFoot = src.rFoot ? Object.assign({}, src.rFoot) : { x:  0.20, y: 0.0, z:  0.18 };
    out.lHand = src.lHand ? Object.assign({}, src.lHand) : { x:  0.14, y: 1.12, z: -0.32 };
    out.rHand = src.rHand ? Object.assign({}, src.rHand) : { x:  0.26, y: 1.10, z:  0.32 };
    out.wpn   = src.wpn   ? Object.assign({}, src.wpn)   : { hand: 'R', pitch: 0, yaw: 0, roll: 0, len: 1.75, spin: 0 };
    return out;
  }

  function inferSpiritRole(st) {
    const raw = (st && (st.spiritRole || st.weaponType)) || 'breaker';
    const r = String(raw).toLowerCase();
    if (r === 'shield' || r === 'twinblade' || r === 'breaker' || r === 'lancer') return r;
    if (r === 'poleaxe') return 'shield';
    if (r === 'spear') return 'lancer';
    return 'breaker';
  }

  function hasCutInRange(cuts, tA, tB) {
    if (!cuts || !cuts.length) return false;
    for (let i = 0; i < cuts.length; i++) {
      if (cuts[i] > tA && cuts[i] <= tB) return true;
    }
    return false;
  }

  function estimateSpeedXZ(actorFn, tau, cuts) {
    if (typeof actorFn !== 'function') return 0;
    const h = 0.02;
    const cBack = hasCutInRange(cuts, tau - h, tau);
    const cFwd  = hasCutInRange(cuts, tau, tau + h);
    let stA, stB, dt;
    if (!cBack && !cFwd) {
      stA = actorFn(tau - h);
      stB = actorFn(tau + h);
      dt = h * 2;
    } else if (!cFwd) {
      stA = actorFn(tau);
      stB = actorFn(tau + h);
      dt = h;
    } else if (!cBack) {
      stA = actorFn(tau - h);
      stB = actorFn(tau);
      dt = h;
    } else {
      return 0;
    }
    if (!stA || !stB || !stA.pos || !stB.pos) return 0;
    if ((stA.alpha != null && stA.alpha <= 0.01) || (stB.alpha != null && stB.alpha <= 0.01)) return 0;
    return Math.hypot(stB.pos[0] - stA.pos[0], stB.pos[2] - stA.pos[2]) / dt;
  }

  /**
   * 140 BPM Role-Distinct Procedural Combat Life + High-Speed Bipedal Sprint Stride
   * (100% deterministic pure function of t; freezes dead-solid on hitstop).
   */
  const W_BEAT_140 = Math.PI * 2 * (140 / 60);

  function applyCombatLife(st, t, opts) {
    if (!st || !st.pose) return st;
    const o = opts || {};
    if (o.noLife) return st;

    const kind = st.kind || 'claude';
    const baseAmt = o.lifeAmt != null ? o.lifeAmt : (kind === 'clone' ? 0.35 : 1.0);

    const p0 = st.pose;
    const posY = st.pos ? (st.pos[1] || 0) : 0;
    const airMul = posY > 2.0 ? 0.18 : (posY > 0.65 ? lerp(1.0, 0.18, (posY - 0.65) / 1.35) : 1.0);
    const flipMul = Math.abs(p0.pelvisPitch || 0) > 0.75 ? 0.18 : 1.0;
    const fadeMul = ((st.recallFade || 0) > 0.1 || (st.dissolve || 0) > 0.1) ? 0.18 : 1.0;
    const amt = baseAmt * Math.min(airMul, flipMul, fadeMul);

    const speedXZ = o.speedXZ != null ? o.speedXZ : (o.speed != null ? o.speed : 0);
    const pelvP = p0.pelvisPitch || 0;
    const isSkidOrBrake = pelvP < 0
      || (p0.wpn && p0.wpn.hand === 'BOTH' && (p0.wpn.pitch || 0) < -0.75);
    const isShieldOrSnipe = (kind === 'spirit' && inferSpiritRole(st) === 'shield' && p0.lHand && p0.lHand.x > 0.76)
      || (p0.wpn && p0.wpn.hand === 'BOTH' && Math.abs(p0.wpn.pitch || 0) < 0.12 && (p0.wpn.len || 0) >= 2.75 && p0.lHand && p0.lHand.x > 0.78);
    const isMidSlash = Math.abs(p0.hipTwist || 0) > 0.58
      || Math.abs(p0.spineYaw || 0) > 0.58
      || (p0.rHand && p0.rHand.y < 0.72 && p0.wpn && (p0.wpn.pitch || 0) < -0.70)
      || (p0.rHand && p0.rHand.y < 0.25)
      || (p0.lHand && p0.lHand.y < 0.25);

    const canSprint = o.noSprint !== true
      && speedXZ > 2.4
      && posY < 0.55
      && pelvP > 0.25 && pelvP < 0.90
      && !isSkidOrBrake && !isShieldOrSnipe && !isMidSlash
      && (st.recallFade || 0) < 0.20;

    if (amt <= 1e-4 && !canSprint) return st;

    const time = Number.isFinite(t) ? t : 0;
    const seed = toNumSeed(st.seed, kind === 'codex' ? 11 : (kind === 'claude' ? 3 : 7));
    const phi = o.phase != null ? o.phase : (seed * 1.61803398875);

    const wBeat = W_BEAT_140;
    const s1 = Math.sin(wBeat * time + phi);
    const c1 = Math.cos(wBeat * time + phi);
    const sHalf = Math.sin(wBeat * 0.5 * time + phi * 0.73);
    const cHalf = Math.cos(wBeat * 0.5 * time + phi * 0.73);
    const s2 = Math.sin(wBeat * 2.0 * time + phi);
    const c2 = Math.cos(wBeat * 2.0 * time + phi);

    const p = clonePosePreserve(p0);
    const pos = st.pos ? [st.pos[0], st.pos[1], st.pos[2]] : [0, 0, 0];
    const wpnGrounded = p.wpn && p.wpn.hand === 'GROUND';

    let swayAmp = 0.032;

    if (amt > 1e-4) {
      if (kind === 'spirit') {
        const role = inferSpiritRole(st);
        if (role === 'shield') {
          // #1 Shield Vanguard: heavy grounded martial brace + pulsing hexagonal buckler
          p.pelvisY    += s1 * 0.034 * amt;
          p.lHand.x    += c1 * 0.045 * amt;
          p.lHand.y    += s1 * 0.022 * amt;
          p.rHand.y    += s1 * 0.018 * amt;
          p.spinePitch += 0.030 * s1 * amt;
          p.pelvisRoll += 0.024 * sHalf * amt;
          p.hipTwist   += 0.034 * sHalf * amt;
          if (!wpnGrounded) p.wpn.pitch += 0.022 * c1 * amt;
          swayAmp = 0.032;
        } else if (role === 'twinblade') {
          // #2 Twin-Blade Striker: crisp double-time agile assassin bounce + opposing dagger sway
          p.pelvisY    += s2 * 0.040 * amt;
          p.lHand.y    += s1 * 0.048 * amt;
          p.rHand.y    -= s1 * 0.048 * amt;
          p.lHand.x    += c2 * 0.028 * amt;
          p.rHand.x    -= c2 * 0.028 * amt;
          p.hipTwist   += 0.090 * s1 * amt;
          p.spineYaw   += 0.042 * c1 * amt;
          p.pelvisRoll += 0.038 * s1 * amt;
          p.spinePitch += 0.024 * c2 * amt;
          swayAmp = 0.055;
        } else if (role === 'breaker') {
          // #3 Breaker: weighty powerhouse shoulder-sway + heavy greatsword heft
          p.pelvisY    += s1 * 0.036 * amt;
          p.spineRoll  += 0.045 * sHalf * amt;
          p.pelvisRoll += 0.028 * sHalf * amt;
          p.hipTwist   += 0.042 * cHalf * amt;
          p.rHand.y    += s1 * 0.024 * amt;
          p.lHand.y    += s1 * 0.020 * amt;
          if (!wpnGrounded) p.wpn.pitch += 0.055 * c1 * amt;
          swayAmp = 0.038;
        } else {
          // #4 Lancer: taut focused sniper breathing + subtle rail-lance micro-aim tracking
          p.pelvisY    += s1 * 0.026 * amt;
          p.spineYaw   += 0.050 * sHalf * amt;
          p.hipTwist   += 0.026 * sHalf * amt;
          p.pelvisRoll += 0.016 * cHalf * amt;
          p.lHand.x    += c1 * 0.020 * amt;
          if (!wpnGrounded) {
            p.wpn.pitch += 0.030 * s1 * amt;
            p.wpn.yaw   += 0.024 * cHalf * amt;
          }
          swayAmp = 0.026;
        }
      } else if (kind === 'codex') {
        // Codex: regal commander poise + calm shoulder breath + rock-steady halberd
        p.pelvisY    += sHalf * 0.022 * amt;
        p.spinePitch += 0.016 * sHalf * amt;
        p.pelvisRoll += 0.014 * cHalf * amt;
        p.rHand.y    += sHalf * 0.016 * amt;
        p.lHand.y    += sHalf * 0.012 * amt;
        if (!wpnGrounded) p.wpn.pitch += 0.014 * cHalf * amt;
        swayAmp = 0.022;
      } else {
        // Claude (1.0x) & Phantom Clones (0.35x idle): coiled feline martial-artist spring
        p.pelvisY    += s1 * 0.032 * amt;
        p.spinePitch += 0.024 * s1 * amt;
        p.hipTwist   += 0.042 * sHalf * amt;
        p.pelvisRoll += 0.026 * sHalf * amt;
        p.rHand.y    += s1 * 0.028 * amt;
        p.lHand.y    -= c1 * 0.024 * amt;
        p.lHand.x    += s1 * 0.020 * amt;
        if (!wpnGrounded) p.wpn.pitch += 0.028 * c1 * amt;
        swayAmp = kind === 'clone' ? 0.020 : 0.042;
      }
    }

    // Explosive Procedural Bipedal Sprinting Stride Cycle (zero sliding figurines!)
    if (canSprint) {
      const dissolveKeep = 1 - clamp((st.dissolve || 0) * 1.4, 0, 1);
      const runBlend = clamp((speedXZ - 2.4) / 4.5, 0, 1) * dissolveKeep;
      if (runBlend > 0.01) {
        const omega = 17.5 + clamp(speedXZ, 0, 16) * 0.45;
        const ph = time * omega + seed * 1.9;
        const sRun = Math.sin(ph);
        const cRun = Math.cos(ph);

        p.lFoot.x = lerp(p.lFoot.x,  sRun * 0.68, runBlend * 0.88);
        p.lFoot.y = lerp(p.lFoot.y, Math.max(0,  cRun) * 0.42, runBlend * 0.88);
        p.rFoot.x = lerp(p.rFoot.x, -sRun * 0.68, runBlend * 0.88);
        p.rFoot.y = lerp(p.rFoot.y, Math.max(0, -cRun) * 0.42, runBlend * 0.88);
        p.pelvisY += Math.abs(cRun) * 0.085 * runBlend;
        p.hipTwist += sRun * 0.34 * runBlend;
        p.spineYaw -= sRun * 0.24 * runBlend;
        if (!p.wpn || p.wpn.hand !== 'BOTH') {
          p.lHand.x += -sRun * 0.26 * runBlend;
          p.lHand.y += Math.max(0, -cRun) * 0.14 * runBlend;
        }
      }
    }

    // Subtle grounded micro-footwork lateral weight shift (<= 0.055u) with planted-foot compensation
    const grounded = posY <= 0.12
      && (st.portalEmergence == null || st.portalEmergence >= 0.92)
      && (st.recallFade || 0) <= 0.06
      && (st.dissolve || 0) <= 0.06;
    const speedFade = clamp(1 - (speedXZ - 0.8) / 2.2, 0, 1);
    if (grounded && o.lateralSway !== false && speedFade > 0.02 && amt > 1e-4) {
      const facing = Number.isFinite(p.facing) ? p.facing : 0;
      const lat = Math.sin(wBeat * 0.5 * time + phi * 1.31) * swayAmp * amt * speedFade;
      const rx = Math.sin(facing);
      const rz = Math.cos(facing);
      pos[0] += rx * lat;
      pos[2] += rz * lat;
      // Counter-shift local feet slightly so boots stay rooted in stone while hips transfer weight!
      p.lFoot.z -= lat * 0.55;
      p.rFoot.z -= lat * 0.55;
    }

    // Keep pelvis safely above floor & give subtle rhythmic eye-glint pulse
    p.pelvisY = Math.max(0.32, p.pelvisY);
    if (p.eyeFlare != null && p.eyeFlare > 0.12) {
      p.eyeFlare = clamp(p.eyeFlare + 0.04 * (0.5 + 0.5 * s2) * amt, 0, 1.4);
    }

    return Object.assign({}, st, { pos, pose: p });
  }

  /**
   * Real-time 3D Auto Look-At & Facing Tracking (pure deterministic function).
   * Smoothly biases facing, spineYaw, headYaw, and vertical headPitch toward targetPos.
   */
  function applyAutoTrack(st, targetPos, ent) {
    if (!st || !st.pose || !targetPos) return st;
    const p0 = st.pose;
    // Preserve dignified recall salute / sky-beam upward channel / heavy knockback tumbles
    if ((st.recallFade || 0) > 0.08 || (st.dissolve || 0) > 0.08) return st;
    if (p0.wpn && p0.wpn.pitch > 1.30 && (p0.headPitch || 0) < -0.45) return st;

    const dx = targetPos[0] - st.pos[0];
    const dz = targetPos[2] - st.pos[2];
    const distXZ = Math.hypot(dx, dz);
    if (distXZ < 0.20) return st;

    const p = clonePosePreserve(p0);
    const desiredFacing = Math.atan2(-dz, dx);
    const baseFacing = Number.isFinite(p.facing) ? p.facing : 0;
    const dYaw0 = wrapPi(desiredFacing - baseFacing);

    // Detect knockback / mid-flip / extreme mid-combo spin torque so we never fight big strikes
    const isKnockOrFlip = Math.abs(p.pelvisPitch || 0) > 0.65 || Math.abs(p.pelvisRoll || 0) > 0.40;
    const isHeavySpin = Math.abs(p.hipTwist || 0) > 0.62 || Math.abs(p.spineYaw || 0) > 0.58;

    const allowAutoFace = (ent && ent.autoFace !== undefined) ? !!ent.autoFace : true;
    const autoFaceStr = (ent && ent.autoFaceStrength != null) ? ent.autoFaceStrength : 0.45;
    if (allowAutoFace && !isKnockOrFlip && !isHeavySpin && Math.abs(dYaw0) > 0.08) {
      // Smooth continuous falloff near exact 180 deg behind avoids sudden sign-flip discontinuity
      const contMul = clamp((Math.PI - Math.abs(dYaw0)) / 0.25, 0, 1);
      p.facing = wrapPi(baseFacing + dYaw0 * autoFaceStr * contMul);
    }

    const dYaw = wrapPi(desiredFacing - p.facing);
    const lookMul = isKnockOrFlip ? 0.25 : 1.0;

    // Subtle torso & razor-locked head yaw toward target
    const goalSpine = clamp(dYaw * 0.35, -0.26, 0.26);
    const spineWeight = isHeavySpin ? 0.15 : 0.45;
    p.spineYaw = clamp(lerp(p.spineYaw || 0, (p.spineYaw || 0) * 0.55 + goalSpine, spineWeight * lookMul), -0.88, 0.88);

    const remHeadYaw = clamp(dYaw - goalSpine * 0.55, -0.62, 0.62);
    p.headYaw = clamp(lerp(p.headYaw || 0, remHeadYaw, 0.78 * lookMul), -0.78, 0.78);

    // Vertical 3D look-at pitch (RIG3D: negative headPitch looks UP, positive headPitch looks DOWN!)
    const myEyeY = st.pos[1] + 1.72 * (st.scale || 1);
    const tgtAimY = targetPos[1] + 1.35;
    const dy = tgtAimY - myEyeY;
    const elev = Math.atan2(dy, distXZ);
    const pitchAdj = clamp(-elev, -0.42, 0.42);
    p.headPitch = clamp((p.headPitch || 0) + pitchAdj * 0.78 * lookMul, -0.84, 0.74);

    return Object.assign({}, st, { pose: p });
  }

  /**
   * Handy stateless choreographer helper for live tactical circling/strafing around an opponent.
   */
  function tacticalStrafe(basePos, targetPos, t, opts) {
    const o = opts || {};
    const amp = o.amp != null ? o.amp : 0.35;
    const freq = o.freq != null ? o.freq : 1.8;
    const seed = o.seed != null ? o.seed : 1;
    const radialAmp = o.radialAmp != null ? o.radialAmp : amp * 0.28;
    const bobY = o.bobY != null ? o.bobY : 0;
    const time = Number.isFinite(t) ? t : 0;

    const bx = basePos ? basePos[0] : 0;
    const by = basePos ? basePos[1] : 0;
    const bz = basePos ? basePos[2] : 0;
    const tx = targetPos ? targetPos[0] : bx + 1;
    const tz = targetPos ? targetPos[2] : bz;

    let fx = tx - bx;
    let fz = tz - bz;
    const fl = Math.hypot(fx, fz);
    if (fl > 1e-4) { fx /= fl; fz /= fl; } else { fx = 1; fz = 0; }
    const sx = -fz;
    const sz = fx;

    const ph = time * freq + seed * 2.3999632;
    const lat = (Math.sin(ph) * 0.78 + Math.sin(ph * 1.93 + seed * 1.37) * 0.22) * amp;
    const rad = Math.cos(ph * 0.85 + seed * 1.71) * radialAmp;
    const yOff = bobY ? Math.abs(Math.sin(ph)) * bobY : 0;

    return [
      bx + sx * lat + fx * rad,
      by + yOff,
      bz + sz * lat + fz * rad,
    ];
  }

  /**
   * 5-Stage Martial-Arts Phantom Clone Attack Factory (100% pure deterministic actorFn).
   * Stages: coiled emergence -> explosive launch -> high-speed curved approach (live sprint
   * or aerial flip!) -> exaggerated windup anticipation -> full-body strike -> shatter!
   */
  function makeCloneAttack(spec) {
    const s = spec || {};
    const tSpawn  = s.tSpawn  != null ? s.tSpawn  : 0;
    const tStrike = s.tStrike != null ? s.tStrike : (tSpawn + 0.65);
    const tPoof   = s.tPoof   != null ? s.tPoof   : (tStrike + 0.16);
    const dur = Math.max(0.08, tStrike - tSpawn);

    const spawnPos  = s.spawnPos  ? [s.spawnPos[0],  s.spawnPos[1],  s.spawnPos[2]]  : [0, 0, 0];
    const strikePos = s.strikePos ? [s.strikePos[0], s.strikePos[1], s.strikePos[2]] : [spawnPos[0] + 4.5, spawnPos[1], spawnPos[2]];

    const dx0 = strikePos[0] - spawnPos[0];
    const dz0 = strikePos[2] - spawnPos[2];
    const dXZ = Math.hypot(dx0, dz0);
    const dirX = dXZ > 1e-4 ? dx0 / dXZ : 1;
    const dirZ = dXZ > 1e-4 ? dz0 / dXZ : 0;

    const isAir = s.approach === 'air' || s.approach === 'dive' || spawnPos[1] > 0.65 || (s.arcY || 0) > 0.8;
    const numSeed = toNumSeed(s.seed != null ? s.seed : s.id, 13);
    const curveSide = (Math.floor(numSeed) % 2 === 0 ? 1 : -1) * Math.min(1.1, dXZ * 0.16);

    const midPos = s.midPos
      ? [s.midPos[0], s.midPos[1], s.midPos[2]]
      : [
          lerp(spawnPos[0], strikePos[0], 0.52) - dirZ * curveSide,
          lerp(spawnPos[1], strikePos[1], 0.52) + (isAir ? Math.max(0.8, s.arcY || 1.1) : 0),
          lerp(spawnPos[2], strikePos[2], 0.52) + dirX * curveSide,
        ];

    const endPos = s.endPos
      ? [s.endPos[0], s.endPos[1], s.endPos[2]]
      : [
          strikePos[0] + dirX * 0.90,
          strikePos[1],
          strikePos[2] + dirZ * 0.90,
        ];

    const lerp3Local = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
    const fLaunch = Math.hypot(midPos[0] - spawnPos[0], midPos[2] - spawnPos[2]) > 0.05
      ? facingBetween(spawnPos, midPos)
      : facingBetween(spawnPos, strikePos);
    const fHit = Math.hypot(strikePos[0] - midPos[0], strikePos[2] - midPos[2]) > 0.05
      ? facingBetween(midPos, strikePos)
      : fLaunch;

    const poseHit = s.poseHit || (isAir ? 'clone_drop_slash' : 'slash_horiz');
    const arcY = s.arcY != null ? s.arcY : (isAir ? 1.0 : 0);
    const cuts = Array.isArray(s.cuts) ? s.cuts.slice() : [];
    if (cuts.indexOf(tSpawn) < 0) cuts.push(tSpawn);

    const launchPos = lerp3Local(spawnPos, midPos, 0.28);
    const windupPos = lerp3Local(midPos, strikePos, 0.68);
    const poofPos   = lerp3Local(strikePos, endPos, 0.65);

    const keys = [
      { t: tSpawn - 0.001, pos: spawnPos, pose: isAir ? 'air_flip' : 'crouch_coil', facing: fLaunch, alpha: 0, dissolve: 0 },
      // 1) Coiled explosive emergence
      { t: tSpawn, cut: true, pos: spawnPos, pose: isAir ? 'air_flip' : 'crouch_coil', facing: fLaunch, alpha: 1, dissolve: 0, squash: 0.78, eyeFlare: 0.95 },
      // 2) Explosive launch
      { t: tSpawn + 0.16 * dur, pos: launchPos, pose: isAir ? 'air_leap' : 'dash_lean', facing: fLaunch, alpha: 1, squash: 1.12, arcY: isAir ? arcY * 0.45 : 0, e: 'outQuad' },
      // 3) High-speed curved approach (live bipedal sprint stride if grounded, aerial flip if airborne!)
      { t: tSpawn + 0.52 * dur, pos: midPos, pose: isAir ? 'air_flip' : 'dash_lean', facing: fHit, alpha: 1, squash: 1.14, arcY: isAir ? arcY * 0.55 : 0, e: 'linear' },
      // 4) Exaggerated anime anticipation windup
      { t: tSpawn + 0.78 * dur, pos: windupPos, pose: 'windup_slash', facing: fHit, alpha: 1, squash: 0.84, eyeFlare: 1.0, e: 'inQuad' },
      // 5) Explosive full-body strike follow-through -> momentum shatter!
      { t: tStrike, pos: strikePos, pose: poseHit, facing: fHit, alpha: 1, dissolve: 0, squash: 1.18, eyeFlare: 1.0, e: 'outExpo' },
      { t: tPoof, pos: poofPos, pose: poseHit, facing: fHit, alpha: 0.85, dissolve: 0.55, squash: 1.04, eyeFlare: 0.9, e: 'outQuad' },
      { t: tPoof + 0.14, pos: endPos, pose: poseHit, facing: fHit, alpha: 0, dissolve: 1.0, squash: 1.0, eyeFlare: 0.0, e: 'linear' },
    ];

    const base = cloneBase(s.id != null ? s.id : 1, {
      seed: numSeed,
      cuts,
    });
    return makeActor(base, keys);
  }

  /**
   * True-3D depth-sorted painter rendering for actors + optional deferred items (e.g. boulders).
   * Integrates 140 BPM procedural Combat Life + Real-Time 3D Auto Look-At cleanly via stateless
   * wrapped actorFn(tau) so cloth ribbons, velocity smears, and weapons stay 100% synchronized.
   * Backward-compatible with 4-, 5-, and 6-argument calls.
   */
  function renderSceneActors(C, cam, actorEntries, at, extraDeferred, sceneOpts) {
    const CAM = root.CAM3D;
    const RIG = root.RIG3D;
    const ARENA = root.ARENA3D;
    const sOpts = sceneOpts || {};
    const drawList = [];

    if (Array.isArray(extraDeferred)) {
      for (let i = 0; i < extraDeferred.length; i++) {
        const it = extraDeferred[i];
        if (it && typeof it.draw === 'function') {
          drawList.push({ depth: it.depth, draw: it.draw });
        }
      }
    }

    // Pass 1: Pre-evaluate base states & world positions for real-time cross-actor target lookup
    const entries = Array.isArray(actorEntries) ? actorEntries : [];
    const baseStates = new Array(entries.length);
    const entryById = new Map();
    let claudeEntry = null;

    for (let i = 0; i < entries.length; i++) {
      const ent = entries[i];
      if (!ent || typeof ent.fn !== 'function') continue;
      const st = ent.fn(at);
      baseStates[i] = st;
      if (ent.id != null) entryById.set(ent.id, ent);
      if (!claudeEntry && st && st.kind === 'claude') claudeEntry = ent;
    }

    const resolveTargetFn = (ent, baseSt) => {
      if (sOpts.noTrack || ent.noTrack === true) return null;
      let spec = ent.trackTarget;
      if (spec === undefined && baseSt && baseSt.kind === 'spirit') {
        spec = sOpts.defaultSpiritTarget !== undefined ? sOpts.defaultSpiritTarget : 'claude';
      }
      if (!spec) return null;
      if (Array.isArray(spec)) return () => spec;
      if (typeof spec === 'function') return spec;
      if (typeof spec === 'string') {
        const tgtEnt = entryById.get(spec) || (spec === 'claude' ? claudeEntry : null);
        if (!tgtEnt || tgtEnt === ent) return null;
        return (tau) => {
          const ts = tgtEnt.fn(tau);
          return ts && ts.pos ? ts.pos : null;
        };
      }
      return null;
    };

    const states = new Map();
    for (let i = 0; i < entries.length; i++) {
      const ent = entries[i];
      const baseSt = baseStates[i];
      if (!ent || !baseSt || baseSt.alpha <= 0.01 || baseSt.dissolve >= 0.995 || baseSt.recallFade >= 0.995) continue;

      const actorCuts = ent.fn.cuts || baseSt.cuts || [];
      const baseLifeOpts = {
        noLife: !!(sOpts.noLife || ent.noLife),
        noSprint: !!(sOpts.noSprint || ent.noSprint),
        lifeAmt: ent.lifeAmt != null ? ent.lifeAmt : sOpts.lifeAmt,
        phase: ent.lifePhase,
        lateralSway: ent.lateralSway,
      };
      const targetResolver = resolveTargetFn(ent, baseSt);

      // Lightweight stateless wrapper so cloth ribbons, velocity smears, stride & weapons stay 100% synced!
      const wrappedFn = (tau) => {
        const raw = (tau === at) ? baseSt : ent.fn(tau);
        if (!raw) return raw;
        const speedXZ = estimateSpeedXZ(ent.fn, tau, actorCuts);
        let out = applyCombatLife(raw, tau, Object.assign({ speedXZ }, baseLifeOpts));
        if (targetResolver) {
          const tgtPos = targetResolver(tau);
          if (tgtPos) out = applyAutoTrack(out, tgtPos, ent);
        }
        return out;
      };
      wrappedFn.cuts = actorCuts;
      wrappedFn.base = ent.fn.base;

      const liveSt = wrappedFn(at);
      states.set(ent.id || i, liveSt);

      // Ground contact shadow beneath character when near ground
      if (ARENA && ARENA.drawContactShadow && liveSt.pos[1] < 10) {
        const archMul = liveSt.kind === 'spirit' ? 0.92 : 1.0;
        const shadowR = 0.84 * archMul * (liveSt.scale || 1);
        const visFade = (1 - (liveSt.dissolve || 0)) * (1 - (liveSt.recallFade || 0)) * (liveSt.portalEmergence != null ? liveSt.portalEmergence : 1);
        const shadowA = 0.56 * liveSt.alpha * visFade * Math.max(0, 1 - liveSt.pos[1] / 10);
        if (shadowA > 0.01) {
          ARENA.drawContactShadow(C, cam, liveSt.pos[0], liveSt.pos[2], shadowR, shadowA);
        }
      }

      const proj = CAM.project(cam, [liveSt.pos[0], liveSt.pos[1] + 1.0 * (liveSt.scale || 1), liveSt.pos[2]]);
      if (!proj.visible && proj.z < 0.15) continue;

      const optsRef = ent.opts || {};
      drawList.push({
        depth: proj.z,
        draw: () => {
          if (RIG && RIG.drawActor) {
            return RIG.drawActor(C, cam, wrappedFn, at, optsRef);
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
    makeCloneAttack,
    claudeBase,
    codexBase,
    cloneBase,
    spiritBase,
    facingBetween,
    applyCombatLife,
    applyAutoTrack,
    tacticalStrafe,
    renderSceneActors,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.POSES3D;
})(typeof window !== 'undefined' ? window : globalThis);
