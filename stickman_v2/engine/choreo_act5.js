// ============================================================================
//  stickman_v2/engine/choreo_act5.js — ACT V (v2): 90° Bird's-Eye Dive Climax,
//  Nuclear Vaporization, 4-Specialist Explicit Recall & Clean Smash Title
//  Shots: S11_star_dive (46–51.5s), S12_cataclysm (51.5–54.5s),
//         S13_recall (54.5–57.8s), S14_title (57.8–60.0s)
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
  // CLAUDE (Act V: Skyward Rocket -> 90° Starburst Dive -> Solitary Landing!)
  // --------------------------------------------------------------------------
  const claudeFn = POSES3D.makeActor(POSES3D.claudeBase({
    cuts: [46.00, 51.50, 54.50],
  }), [
    // S11 Skyward Launch (seamless 46.00s handoff from Act IV 4-Way Death Cage!) -> Apex Starburst -> Vertical Dive!
    { t: 46.00, pos: [-8.6,  0.0,  0.35], pose: 'crouch_coil',    facing: 0.04, eyeFlare: 1.00, squash: 0.72 },
    { t: 46.22, pos: [-6.0,  6.5,  0.22], pose: 'air_leap',       facing: 0.0,  eyeFlare: 1.00, e: 'outExpo' },
    { t: 46.95, pos: [ 0.0, 18.8,  0.00], pose: 'star_dive_apex', facing: 0.0, eyeFlare: 1.00, arcY: 2.2, e: 'outCubic' },
    // Hovering at center of colossal 8-point vermilion starburst as 8 clones lock in!
    { t: 49.35, pos: [ 0.0, 18.6,  0.00], pose: 'star_dive_apex', facing: 0.0, eyeFlare: 1.00, e: 'inOutSine' },
    // 49.40 VERTICAL METEOR DIVE STRAIGHT INTO COBALT SKY BEAM!
    { t: 50.60, pos: [ 0.0,  8.8,  0.00], pose: 'air_dive_slash', facing: 0.0, eyeFlare: 1.00, e: 'inQuad' },
    { t: 51.40, pos: [ 0.0,  3.0,  0.00], pose: 'air_dive_slash', facing: 0.0, eyeFlare: 1.00, e: 'inExpo' },

    // S14 Nuclear Collision (51.80) -> Slow-mo blast arc -> Solitary landing far left!
    { t: 51.50, pos: [ 0.0,  2.8,  0.00], pose: 'air_dive_slash', facing: 0.0, eyeFlare: 1.00, cut: true },
    { t: 51.80, pos: [ 0.0,  2.2,  0.00], pose: 'slash_down',     facing: 0.0, eyeFlare: 1.00, e: 'slam',
      wpn: { hand: 'R', pitch: -1.35, yaw: 0.0, roll: 0.0, len: 1.98 } },
    // Slow-mo blast (at 51.80..52.23 during wall t 52.08..53.60) throws Claude cleanly back while all 8 clones vaporize!
    { t: 52.12, pos: [-3.8,  3.6,  0.22], pose: 'air_flip',       facing: 0.0, eyeFlare: 0.92, arcY: 1.3, e: 'outCubic' },
    { t: 53.65, pos: [-7.5,  0.0,  0.38], pose: 'skid_brake',     facing: 0.0, eyeFlare: 0.80, e: 'outQuart' },
    { t: 54.45, pos: [-8.2,  0.0,  0.40], pose: 'stand_calm',     facing: 0.0, eyeFlare: 0.45, e: 'outCubic' },

    // S15 & S16 Solitary Claude far left, calm in the wind, ZERO clones anywhere!
    { t: 54.50, pos: [-8.2,  0.0,  0.40], pose: 'stand_calm',     facing: 0.0, eyeFlare: 0.35 },
    { t: 60.00, pos: [-8.2,  0.0,  0.40], pose: 'stand_calm',     facing: 0.0, eyeFlare: 0.25, e: 'linear' },
  ]);

  // --------------------------------------------------------------------------
  // CODEX (Act V: Channels Sky Beam -> Holds Firm -> Poetic Closing Recall Seal!)
  // --------------------------------------------------------------------------
  const codexFn = POSES3D.makeActor(POSES3D.codexBase({
    cuts: [46.00, 51.50, 54.50],
  }), [
    // S11 Seamless 46.00s handoff from Act IV [3.2,0,0] -> strides cleanly to [0,0,0] by 47.40s -> Sky Beam!
    { t: 46.00, pos: [3.2, 0.0, 0.0], pose: 'command_point',   facing: Math.PI, eyeFlare: 1.00 },
    { t: 46.38, pos: [2.5, 0.0, 0.0], pose: 'guard_codex',     facing: Math.PI, eyeFlare: 1.00,
      poseOverrides: { headPitch: -0.58 }, e: 'outQuad' },
    { t: 47.40, pos: [0.0, 0.0, 0.0], pose: 'guard_codex',     facing: Math.PI, eyeFlare: 1.00, e: 'inOutCubic' },
    { t: 48.60, pos: [0.0, 0.0, 0.0], pose: 'sky_thrust_beam', facing: Math.PI, eyeFlare: 1.00, e: 'whip' },
    { t: 51.48, pos: [0.0, 0.0, 0.0], pose: 'sky_thrust_beam', facing: Math.PI, eyeFlare: 1.00, e: 'linear' },

    // S14 Nuclear Collision -> Braces and glides back smoothly with all 4 Spirits intact!
    { t: 51.50, pos: [0.0, 0.0, 0.0], pose: 'sky_thrust_beam', facing: Math.PI, eyeFlare: 1.00, cut: true },
    { t: 51.80, pos: [0.0, 0.0, 0.0], pose: 'sky_thrust_beam', facing: Math.PI, eyeFlare: 1.00, squash: 0.84, e: 'snap' },
    { t: 52.85, pos: [3.6, 0.0, 0.0], pose: 'skid_brake',      facing: Math.PI, eyeFlare: 0.90,
      wpn: { hand: 'BOTH', pitch: 0.55, yaw: 0.15, roll: 0.0, len: 2.62 }, e: 'outExpo' },
    { t: 54.45, pos: [4.8, 0.0, 0.0], pose: 'stand_calm',      facing: Math.PI, eyeFlare: 0.72,
      wpn: { hand: 'L', pitch: 1.40, yaw: 0.0, roll: 0.06, len: 2.60 }, e: 'outCubic' },

    // S15 Calm Closing Recall Seal -> Portal Snaps Shut -> Regal Stillness!
    { t: 54.50, pos: [4.8, 0.0, 0.0], pose: 'stand_calm',        facing: Math.PI, eyeFlare: 0.65,
      wpn: { hand: 'L', pitch: 1.40, yaw: 0.0, roll: 0.06, len: 2.60 } },
    { t: 55.20, pos: [4.8, 0.0, 0.0], pose: 'seal_recall_close', facing: Math.PI, eyeFlare: 0.95, e: 'inOutCubic' },
    { t: 57.10, pos: [4.8, 0.0, 0.0], pose: 'seal_recall_close', facing: Math.PI, eyeFlare: 0.95, e: 'linear' },
    // 57.15 Portal snaps shut -> serene lowered hand
    { t: 57.45, pos: [4.8, 0.0, 0.0], pose: 'stand_calm',        facing: Math.PI, eyeFlare: 0.42,
      wpn: { hand: 'L', pitch: 1.42, yaw: 0.0, roll: 0.06, len: 2.60 }, e: 'outCubic' },
    { t: 60.00, pos: [4.8, 0.0, 0.0], pose: 'stand_calm',        facing: Math.PI, eyeFlare: 0.30,
      wpn: { hand: 'L', pitch: 1.42, yaw: 0.0, roll: 0.06, len: 2.60 }, e: 'linear' },
  ]);

  // --------------------------------------------------------------------------
  // 8 RADIAL STARBURST PHANTOM-ASSASSIN CLONES (S11 Meteor Dive -> S12 Vaporization!)
  // Living poised predators with per-clone phase stagger, mid-plunge blade torsion,
  // and staggered 3D plunging V-cone / meteor dome (NEVER copy-pasted statues!)
  // --------------------------------------------------------------------------
  const CLIMAX_CLONES = [];
  const CONE_Y_PRE  = [4.1, 6.6, 4.9, 7.4, 4.4, 6.9, 5.3, 7.8];
  const CONE_Y_HIT  = [2.3, 3.8, 2.8, 4.3, 2.5, 4.0, 3.1, 4.6];
  const CONE_R_PRE  = [2.6, 4.3, 3.1, 4.7, 2.8, 4.5, 3.3, 4.9];
  const CONE_R_HIT  = [1.9, 3.2, 2.3, 3.6, 2.0, 3.4, 2.5, 3.8];

  for (let k = 0; k < 8; k++) {
    const ang = (k / 8) * Math.PI * 2 + Math.PI / 8;
    const tPop = k < 4 ? 47.20 + k * 0.05 : 47.45 + (k - 4) * 0.05;
    const stagger = (k % 4) * 0.075; // Organic predator lock-on phase stagger across the 8 clones
    const isOuterTier = k % 2 === 1;
    const rPop  = isOuterTier ? 4.4 : 3.4;
    const rApex = isOuterTier ? 5.6 : 4.4;
    const yApex = isOuterTier ? 19.6 : 17.8;
    const rMid  = isOuterTier ? 4.8 : 3.4;
    const yMid  = isOuterTier ? 11.4 : 8.8;
    const rTors = M3.lerp(rMid, CONE_R_PRE[k], 0.55);
    const yTors = M3.lerp(yMid, CONE_Y_PRE[k], 0.52);
    const rPre  = CONE_R_PRE[k];
    const yPre  = CONE_Y_PRE[k];
    const rHit  = CONE_R_HIT[k];
    const yHit  = CONE_Y_HIT[k];
    const rBlow = isOuterTier ? 10.2 : 8.4; // Blown radially outward during 52.08–52.75 slow-mo vaporization!
    const popPos  = [Math.cos(ang) * rPop,  yApex - 0.65, Math.sin(ang) * rPop];
    const apexPos = [Math.cos(ang) * rApex, yApex,        Math.sin(ang) * rApex];
    const hoverPos = [Math.cos(ang + 0.06) * (rApex + 0.25), yApex + (isOuterTier ? 0.42 : -0.28), Math.sin(ang + 0.06) * (rApex + 0.25)];
    const diveMid = [Math.cos(ang) * rMid,  yMid,  Math.sin(ang) * rMid];
    const torsPos = [Math.cos(ang) * rTors, yTors, Math.sin(ang) * rTors];
    const prePos  = [Math.cos(ang) * rPre,  yPre,  Math.sin(ang) * rPre];
    const hitPos  = [Math.cos(ang) * rHit,  yHit,  Math.sin(ang) * rHit];
    const blowPos = [Math.cos(ang) * rBlow, 5.4 + (k % 3) * 1.15, Math.sin(ang) * rBlow];
    const face = POSES3D.facingBetween(apexPos, [0, 0, 0]);

    const fn = POSES3D.makeActor(POSES3D.cloneBase('star_' + k, { cuts: [tPop, 51.50] }), [
      { t: tPop - 0.02,      pos: popPos,   pose: 'air_flip',       facing: face, alpha: 0.0,  dissolve: 0, squash: 0.76 },
      // Explosive tucked phantom pop out of the vermilion starburst ring!
      { t: tPop,             pos: popPos,   pose: 'air_flip',       facing: face, alpha: 0.94, dissolve: 0, squash: 0.76, eyeFlare: 1.0, cut: true },
      // +0.24s Snaps cleanly into coiled hunter windup_slash!
      { t: tPop + 0.24,      pos: apexPos,  pose: 'windup_slash',   facing: face, alpha: 0.96, dissolve: 0, squash: 0.92, eyeFlare: 1.0, e: 'outBack' },
      // Per-clone staggered predatory hover tension (8 living hunters, NOT identical frozen statues!)
      { t: 48.35 + stagger,  pos: hoverPos, pose: isOuterTier ? 'windup_slash' : 'crouch_coil', facing: face + (isOuterTier ? 0.14 : -0.14), alpha: 0.98, dissolve: 0, squash: 0.88, eyeFlare: 1.0, e: 'inOutSine' },
      // Twists wide into fierce poised star_dive_apex locking blades onto Codex below!
      { t: 48.95 + stagger,  pos: apexPos,  pose: 'star_dive_apex', facing: face, alpha: 0.98, dissolve: 0, squash: 1.10, eyeFlare: 1.0, e: 'whip' },
      { t: 49.35,            pos: apexPos,  pose: 'star_dive_apex', facing: face, alpha: 1.00, dissolve: 0, squash: 1.14, eyeFlare: 1.0, e: 'outQuad' },
      // 49.40 – 51.40 Dynamic plunging dive with mid-plunge windup_slash torsion at 50.95s!
      { t: 50.40,            pos: diveMid,  pose: 'air_dive_slash', facing: face, alpha: 1.00, dissolve: 0, squash: 1.16, eyeFlare: 1.0, e: 'inQuad' },
      { t: 50.95,            pos: torsPos,  pose: 'windup_slash',   facing: face + (k % 2 === 0 ? 0.22 : -0.22), alpha: 1.00, dissolve: 0, squash: 1.06, eyeFlare: 1.0, e: 'inOutQuad' },
      { t: 51.40,            pos: prePos,   pose: 'air_dive_slash', facing: face, alpha: 1.00, dissolve: 0, squash: 1.18, eyeFlare: 1.0, e: 'inExpo' },
      // S12 Wide Cut (51.50): Plunging organic 3D meteor cone converging on real Claude -> 51.80 impact -> 0.28x slow-mo vaporization!
      { t: 51.50,            pos: prePos,   pose: 'air_dive_slash', facing: face, alpha: 1.00, dissolve: 0, squash: 1.18, eyeFlare: 1.0, cut: true },
      { t: 51.80,            pos: hitPos,   pose: 'slash_down',     facing: face, alpha: 1.00, dissolve: 0.0, squash: 1.14, eyeFlare: 1.0, e: 'slam' },
      { t: 51.98,            pos: M3.lerp3(hitPos, blowPos, 0.55), pose: 'knockback_tumble', facing: face, alpha: 0.92, dissolve: 0.38, e: 'outExpo' },
      { t: 52.22,            pos: blowPos,  pose: 'knockback_tumble', facing: face, alpha: 0.00, dissolve: 1.00, e: 'outQuad' },
    ]);

    CLIMAX_CLONES.push({
      id: 'star_' + k,
      idx: k,
      ang,
      tPop,
      apexPos,
      hitPos,
      blowPos,
      fn,
      seed: 5100 + k * 19,
    });
  }

  // --------------------------------------------------------------------------
  // CODEX'S 4 DISTINCT PERSISTENT SPECIALISTS (0.84–0.92x Codex height!)
  // #1 Shield, #2 Twin-Blade, #3 Breaker, #4 Lancer:
  // Exact 46.00s handoff from Act IV 4-Way Converging Cage -> Skid & Look Up ->
  // Bound into 4-Point Diamond Beam Resonance -> Survive Blast -> Anti-Stiffness
  // Live Attentive Poise -> Sequential Manual Recall into Closing Portal!
  // --------------------------------------------------------------------------
  const RECALL_PORTAL_POS = [5.6, 1.95, -1.85];

  const SPIRIT_ACT5_SPECS = [
    { id: 'sp1', role: 'shield',    weapon: 'shield',
      act4Pos: [-5.8, 0, -0.9], skidPos: [-6.3, 0, -0.95], beamPos: [-2.6, 0, -2.2], settlePos: [2.4, 0, -2.0], standPos: [3.1, 0, -2.2],
      act4Pose: 'shield_bash',    act4Face: Math.PI - 0.16, beamPose: 'shield_block',    standPose: 'shield_block', tRecall: 55.60, seed: 5501 },
    { id: 'sp2', role: 'twinblade', weapon: 'twinblade',
      act4Pos: [-6.2, 0,  2.1], skidPos: [-6.7, 0,  1.80], beamPos: [-2.6, 0,  2.2], settlePos: [3.1, 0,  2.2], standPos: [3.8, 0,  2.4],
      act4Pose: 'twin_flurry',    act4Face: Math.PI + 0.48, beamPose: 'sky_thrust_beam', standPose: 'twin_flurry',  tRecall: 55.95, seed: 5502 },
    { id: 'sp3', role: 'breaker',   weapon: 'breaker',
      act4Pos: [-6.4, 0, -2.4], skidPos: [-6.8, 0, -2.10], beamPos: [ 2.6, 0, -2.2], settlePos: [5.5, 0, -2.4], standPos: [6.4, 0, -2.6],
      act4Pose: 'breaker_cleave', act4Face: Math.PI - 0.44, beamPose: 'sky_thrust_beam', standPose: 'spirit_guard', tRecall: 56.30, seed: 5503 },
    { id: 'sp4', role: 'lancer',    weapon: 'lancer',
      act4Pos: [-2.4, 0,  1.9], skidPos: [-2.7, 0,  1.85], beamPos: [ 2.6, 0,  2.2], settlePos: [6.2, 0,  1.9], standPos: [7.1, 0,  2.0],
      act4Pose: 'lancer_snipe',   act4Face: Math.PI + 0.24, beamPose: 'sky_thrust_beam', standPose: 'lancer_snipe', tRecall: 56.65, seed: 5504 },
  ];

  const SPIRIT_ACT5_ACTORS = SPIRIT_ACT5_SPECS.map((sp, idx) => {
    const faceBeam = POSES3D.facingBetween(sp.beamPos, [0, 0, 0]);
    const faceRetreat = POSES3D.facingBetween(sp.skidPos, sp.beamPos);
    const facePortal = POSES3D.facingBetween(sp.standPos, RECALL_PORTAL_POS);
    const alertShiftPose = idx === 2 ? 'spirit_ready_unison' : sp.standPose;
    // Deliberately omit `scale` on keys so POSES3D.makeActor preserves exact 0.84–0.92x Codex scaling!
    const fn = POSES3D.makeActor(POSES3D.spiritBase(idx, sp.weapon, { cuts: [46.00, 51.50, 54.50] }), [
      // S11 Seamless 46.00s handoff from Act IV 4-Way Death Cage -> Skid halt craning skyward!
      { t: 46.00, pos: sp.act4Pos, pose: sp.act4Pose,  facing: sp.act4Face, alpha: 1.0, eyeFlare: 1.0 },
      { t: 46.26, pos: sp.skidPos, pose: sp.standPose, facing: sp.act4Face, alpha: 1.0, squash: 0.88, eyeFlare: 1.0,
        poseOverrides: { headPitch: -0.62, spinePitch: -0.10 }, e: 'outExpo' },
      // Athletic upright bound cleanly back to 4-point diamond beam resonance by 47.55s! (ZERO inverted legs!)
      { t: 46.92, pos: M3.lerp3(sp.skidPos, sp.beamPos, 0.52), pose: 'spirit_charge', facing: faceRetreat,
        arcY: 1.15 + idx * 0.12, alpha: 1.0, eyeFlare: 1.0, e: 'inOutQuad' },
      { t: 47.55, pos: sp.beamPos, pose: sp.standPose, facing: faceBeam, alpha: 1.0, squash: 0.90, eyeFlare: 1.0, e: 'slam' },
      { t: 47.82, pos: sp.beamPos, pose: sp.standPose, facing: faceBeam, alpha: 1.0, squash: 1.00, eyeFlare: 1.0, e: 'outCubic' },
      // 48.60 4-Point Diamond Beam Resonance (#1 Shield holds barrier; #2/#3/#4 thrust skyward!)
      { t: 48.60, pos: sp.beamPos, pose: sp.beamPose,  facing: faceBeam, alpha: 1.0, eyeFlare: 1.0, e: 'whip' },
      { t: 51.48, pos: sp.beamPos, pose: sp.beamPose,  facing: faceBeam, alpha: 1.0, eyeFlare: 1.0, e: 'linear' },

      // S12 Survive nuclear shockwave intact -> grounded skid-settle back around taller Codex!
      { t: 51.50, pos: sp.beamPos,   pose: sp.beamPose,  facing: faceBeam, alpha: 1.0, cut: true },
      { t: 51.80, pos: sp.beamPos,   pose: sp.beamPose,  facing: faceBeam, alpha: 1.0, squash: 0.84, e: 'snap' },
      { t: 52.85, pos: sp.settlePos, pose: 'skid_brake', facing: Math.PI,  alpha: 1.0, squash: 0.90, e: 'outExpo' },
      { t: 53.55, pos: sp.standPos,  pose: sp.standPose, facing: Math.PI,  alpha: 1.0, squash: 0.92, e: 'outCubic' },
      { t: 54.48, pos: sp.standPos,  pose: sp.standPose, facing: Math.PI,  alpha: 1.0, squash: 1.00, eyeFlare: 0.90, e: 'outQuad' },

      // S13 Anti-Stiffness Live Attentive Poise -> Crisp Turn-to-Portal Salute -> Helical Recall!
      { t: 54.50, pos: sp.standPos,  pose: sp.standPose,    facing: Math.PI, alpha: 1.0, recallFade: 0.0, eyeFlare: 0.88 },
      // Subtle grounded weight-shift & vigilant weapon poise as Codex raises closing seal (55.20s)
      { t: 55.22, pos: [sp.standPos[0] + (idx % 2 === 0 ? -0.06 : 0.06), 0, sp.standPos[2]],
        pose: alertShiftPose, facing: Math.PI + (idx % 2 === 0 ? -0.08 : 0.08), alpha: 1.0, recallFade: 0.0, eyeFlare: 0.92, e: 'inOutSine' },
      { t: sp.tRecall - 0.18, pos: sp.standPos, pose: sp.standPose, facing: M3.lerp(Math.PI, facePortal, 0.35),
        alpha: 1.0, recallFade: 0.0, eyeFlare: 0.94, e: 'inOutCubic' },
      // Crisp knightly salute turning toward Codex's portal right on recall cue!
      { t: sp.tRecall,        pos: sp.standPos, pose: 'spirit_salute_recall', facing: facePortal, alpha: 1.0, recallFade: 0.0, eyeFlare: 1.0, e: 'outCubic' },
      // Smoothly dematerializes into 3D helical cyan-ink ribbon pulled straight into Codex's closing portal!
      { t: sp.tRecall + 0.58, pos: M3.lerp3(sp.standPos, RECALL_PORTAL_POS, 0.25),
        pose: 'spirit_salute_recall', facing: facePortal, alpha: 0.0, recallFade: 1.0, e: 'inCubic' },
    ]);
    return { id: sp.id, spec: sp, fn };
  });

  // --------------------------------------------------------------------------
  // CAMERA CHOREOGRAPHY (90° Top-Down Dive POV -> Nuclear Wide -> Poetic Dolly-In!)
  // --------------------------------------------------------------------------
  function buildCamera(t, at, trauma) {
    let cam;
    if (t < 46.75) {
      // S11 Unbroken Launch Take: Seamlessly rockets upward from Act IV's 46.00s closing-cage camera straight into the 90° zenith!
      const u = M3.E.inOutCubic(M3.inv(46.00, 46.75, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-7.25, 1.24, 7.85], [0.0, 26.8, 2.2], u),
        target: M3.lerp3([-7.15, 1.15, 0.12], [0.0, 2.0, 0.0], u),
        fov: M3.lerp(50, 58, u),
        roll: M3.lerp(-0.13, 0.0, u),
      });
    } else if (t < 49.40) {
      // S13 VERTIGINOUS ~87° TOP-DOWN BIRD'S-EYE STARBURST POV!
      // Looking straight down through Claude & 8 radial clones toward Codex + 4 Spirits firing sky beam!
      const u = M3.inv(46.75, 49.40, t);
      const orbit = u * 0.48;
      const zOff = M3.lerp(2.2, 1.35, u);
      cam = CAM3D.make({
        pos: [Math.sin(orbit) * zOff, M3.lerp(26.8, 25.4, u), Math.cos(orbit) * zOff],
        target: [0.0, 0.0, 0.0],
        fov: M3.lerp(58, 54, u),
        roll: u * 0.16,
      });
    } else if (t < 51.50) {
      // S13 VERTICAL METEOR DIVE CHASE POV! Plunging straight down behind Claude's 8-starburst blades!
      const u = M3.inv(49.40, 51.50, t);
      const diveE = M3.E.inQuad(u);
      const yCam = M3.lerp(25.4, 9.4, diveE);
      const spiral = 0.48 + u * 0.95;
      const rOff = M3.lerp(1.35, 0.85, u);
      cam = CAM3D.make({
        pos: [Math.sin(spiral) * rOff, yCam, Math.cos(spiral) * rOff],
        target: [0.0, 0.0, 0.0],
        fov: M3.lerp(54, 46, u),
        roll: 0.16 + u * 0.36,
      });
    } else if (t < 54.50) {
      // S14 NUCLEAR CATACLYSM WIDE CINEMA VISTA! Full arena shockwave & 8-clone slow-mo vaporization!
      const u = M3.E.outCubic(M3.inv(51.50, 54.50, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-1.4, 2.75, 21.8], [-2.2, 2.25, 19.6], u),
        target: M3.lerp3([0.0, 2.95, 0.0], [-0.4, 1.65, 0.0], u),
        fov: M3.lerp(54, 48, u),
        roll: M3.lerp(-0.06, 0.0, u),
      });
    } else {
      // S15 & S16 POETIC LOW-ANGLE 3D DOLLY-IN (Solitary Claude left vs Codex recalling 4 Spirits right!)
      const u = M3.E.inOutSine(M3.inv(54.50, 57.85, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-1.6, 1.85, 18.2], [0.8, 1.58, 12.6], u),
        target: M3.lerp3([-0.4, 1.55, 0.0], [1.4, 1.52, -0.3], u),
        fov: M3.lerp(45, 38, u),
        roll: M3.lerp(0.0, 0.02, u),
      });
    }
    return CAM3D.shake(cam, t, trauma, 55);
  }

  // --------------------------------------------------------------------------
  // ACT V RENDER DISPATCH
  // --------------------------------------------------------------------------
  function render(ctx) {
    const { t, at, C, craters, trauma, fx } = ctx;

    // S16 Clean Pure Title Screen (t >= 58.00s): ZERO S15 actors or glow bleed behind "Claude Code VS Codex"!
    if (t >= 58.00) {
      const endMax = (typeof window !== 'undefined' && window.END_CARD_MAX_T) ? window.END_CARD_MAX_T : 60.00;
      const fadeStart = endMax - 0.58;
      VFX3D.titleSmash(C, t, { t0: 57.80, teaser: true, repoName: 'stickman-claude-vs-codex' });
      if (t >= fadeStart) {
        fx.fade = Math.max(fx.fade, M3.E.inCubic(M3.inv(fadeStart, endMax, t)));
      }
      return { cam: null, env: { domainMix: 0, storm: 0, flashAmt: 0 }, focusScreenPt: { x: 960, y: 540 } };
    }

    // Sky domain stays deep midnight-indigo through climax, softening poetically during S15 recall!
    const domainMix = t < 54.50 ? 1.0 : M3.lerp(1.0, 0.28, M3.smooth(54.50, 57.60, t));
    const storm = t < 54.50 ? 0.92 : M3.lerp(0.85, 0.22, M3.smooth(54.50, 57.60, t));
    const env = { domainMix, storm, flashAmt: 0 };
    const cam = buildCamera(t, at, trauma);

    // 1. World Sky, Mountains & Battle-Scarred Plateau (all 4 accumulated craters!)
    ARENA3D.drawSkyAndMountains(C, cam, at, env);
    ARENA3D.drawPlateau(C, cam, at, env, craters);

    // 2. Background Glow Layer: Colossal Sky Starburst Sigil (46.80 – 51.60s)
    if (t >= 46.78 && t <= 51.65) {
      const diveU = M3.E.inQuad(M3.inv(49.40, 51.50, t));
      const sigY = M3.lerp(18.6, 3.6, diveU);
      const sigR = M3.lerp(10.6, 6.2, diveU);
      VFX3D.starburstSigil(C, cam, [0.0, sigY, 0.0], [0, 1, 0], t, 46.80, {
        radius: sigR,
        spin: 1.45,
        dur: 4.80,
        fadeIn: 0.28,
        fadeOut: 0.20,
        color: '#ff3410',
        coreColor: '#fff5de',
        alpha: 0.98,
        layer: 'glowB',
      });
      fx.glowGain += 0.14 * M3.win(t, 46.80, 51.60, 0.25, 0.15);
    }

    // 3. S15 Codex's Single Closing Spatial Portal (opens 55.20 -> SNAPS SHUT 57.15!)
    if (t >= 55.18 && t <= 57.45) {
      VFX3D.spatialPortal(C, cam, RECALL_PORTAL_POS, [-0.35, 0.0, 0.94], t, 55.20, 57.15, {
        openDur: 0.32,
        closeDur: 0.22,
        radius: 2.85,
        spin: -1.35,
        alpha: 0.98,
        seed: 5520,
      });
    }

    // 4. Depth-Sorted Actors: Real Claude + Codex + 4 Persistent Spirits + 8 Starburst Clones!
    const actors = [
      { id: 'claude', fn: claudeFn },
      { id: 'codex',  fn: codexFn  },
    ];
    for (let i = 0; i < SPIRIT_ACT5_ACTORS.length; i++) {
      actors.push({ id: SPIRIT_ACT5_ACTORS[i].id, fn: SPIRIT_ACT5_ACTORS[i].fn });
    }
    if (at >= 47.15 && at <= 52.80) {
      for (let k = 0; k < CLIMAX_CLONES.length; k++) {
        actors.push({ id: CLIMAX_CLONES[k].id, fn: CLIMAX_CLONES[k].fn });
      }
    }
    POSES3D.renderSceneActors(C, cam, actors, at);

    // 5. COLOSSAL SKY-PIERCING COBALT-CYAN ENERGY BEAM (48.60 – 52.05s)!
    // In S13 top-down POV stays cleanly below dive camera; in S14 wide cut towers past y=56 straight into the storm sky!
    if (t >= 48.58 && t <= 52.10) {
      const topY = t < 51.50 ? Math.min(18.0, Math.max(4.8, cam.pos[1] - 3.2)) : 56.0;
      VFX3D.skyBeam(C, cam, [0.0, 0.15, 0.0], [0.0, topY, 0.0], t, 48.60, 3.45, {
        chargeDur: 0.42,
        fadeOut: 0.28,
        radius: 2.55,
        color: '#28e0ff',
        outerColor: '#1e64ff',
        coreColor: '#ffffff',
        alpha: 0.98,
        seed: 4860,
      });
      // Rising concentric shockwave rings along the beam column!
      const ringPhase = (t - 48.60) % 0.42;
      const ringT0 = t - ringPhase;
      const ringY = 0.5 + (ringPhase / 0.42) * 11.0;
      VFX3D.shockRing(C, cam, [0.0, ringY, 0.0], [0, 1, 0], t, ringT0, {
        color: '#38e8ff', r0: 2.2, r1: 6.4, dur: 0.42, width: 10,
      });
      // 4-Point Diamond Resonance Links from #1 Shield/#2 Twin-Blade/#3 Breaker/#4 Lancer into Codex's central beam!
      if (t <= 51.55 && VFX3D && VFX3D.commandTether) {
        const beamHub = [0.0, 1.85, 0.0];
        for (let i = 0; i < SPIRIT_ACT5_ACTORS.length; i++) {
          const spSt = SPIRIT_ACT5_ACTORS[i].fn(at);
          const spJ = RIG3D && RIG3D.solve ? RIG3D.solve(spSt) : null;
          const spFrom = spJ && spJ.chest ? spJ.chest : [spSt.pos[0], 1.45, spSt.pos[2]];
          VFX3D.commandTether(C, cam, spFrom, beamHub, t, 48.60, 2.95, {
            color: '#28e0ff', coreColor: '#ffffff', width: 1.05, jitter: 0.24, alpha: 0.85, seed: 4860 + i * 13,
          });
        }
      }
      fx.glowGain += 0.16 * M3.win(t, 48.60, 52.05, 0.30, 0.20);
    }

    // 6. S13 Clone Pop Bursts, Vertical Dive Slash Ribbons, Speed Lines & 51.35 Vacuum Breath!
    let focusWorld = [0.0, 2.6, 0.0];

    if (t >= 47.18 && t <= 51.92) {
      for (let k = 0; k < CLIMAX_CLONES.length; k++) {
        const cl = CLIMAX_CLONES[k];
        if (t >= cl.tPop && t < cl.tPop + 0.45) {
          VFX3D.shockRing(C, cam, cl.apexPos, [0, 1, 0], t, cl.tPop, {
            color: '#ff421c', r0: 0.2, r1: 2.4, dur: 0.38, width: 7,
          });
        }
        // Continuous fiery slash ribbons on ALL 8 diving clones across 49.35 – 51.90s!
        if (t >= 49.35 && t <= 51.90 && at >= 49.35 && at <= 51.90) {
          VFX3D.slashRibbon(C, cam, cl.fn, at, {
            color: '#ff3814', coreColor: '#fff5de', dur: 0.16, samples: 11, widthScale: 1.18, alpha: 0.88, seed: cl.seed,
          });
        }
      }
    }

    if (t >= 49.40 && t < 51.50) {
      VFX3D.slashRibbon(C, cam, claudeFn, at, {
        color: '#ff2e10', coreColor: '#ffffff', dur: 0.20, samples: 14, widthScale: 1.4, alpha: 0.96,
      });
      const sp = CAM3D.project(cam, [0, 0, 0]);
      VFX3D.speedLines(C, sp, {
        color: '#ff421c', alpha: 0.20 * M3.win(t, 49.40, 51.35, 0.15, 0.08), count: 46, innerR: 480, t, seed: 4940,
      });
      // Crisp subtle dive zoom blur so Claude + all 8 vermilion clones stay razor-sharp!
      fx.rblur = Math.max(fx.rblur, 0.045 * M3.win(t, 49.40, 51.35, 0.15, 0.06));
    }

    // 51.35 Silence Drop Vacuum Breath: Contracting white ring right at collision apex!
    if (t >= 51.32 && t < 51.80) {
      VFX3D.shockRing(C, cam, [0.0, 2.8, 0.0], [0, 1, 0], t, 51.35, {
        color: '#ffffff', r0: 7.5, r1: 0.35, dur: 0.45, width: 12,
      });
      fx.contrast += 0.20 * M3.inv(51.35, 51.80, t);
    }

    // 7. S14 NUCLEAR COLLISION (51.80) & ALL 8 CLONES VAPORIZING IN SLOW-MO (52.35)!
    if (t >= 51.80 && t < 54.40) {
      focusWorld = [0.0, 2.4, 0.0];
      // Multi-layered dual-color colossal shockwave domes!
      VFX3D.shockRing(C, cam, [0.0, 0.15, 0.0], [0, 1, 0], t, 51.80, {
        color: '#ff3814', r0: 0.8, r1: 24.0, dur: 1.85, width: 28,
      });
      VFX3D.shockRing(C, cam, [0.0, 0.55, 0.0], [0, 1, 0], t, 51.85, {
        color: '#28e0ff', r0: 0.6, r1: 21.5, dur: 1.75, width: 22,
      });
      VFX3D.shockRing(C, cam, [0.0, 2.20, 0.0], [0.1, 0.25, 0.96], t, 51.80, {
        color: '#ffffff', r0: 0.5, r1: 16.5, dur: 1.25, width: 20,
      });
      VFX3D.burstSparks(C, cam, [0.0, 2.1, 0.0], t, 51.80, {
        color: '#ff3814', coreColor: '#ffffff', count: 68, speed: 22.0, dur: 1.95, seed: 5180,
      });
      VFX3D.burstSparks(C, cam, [0.0, 2.1, 0.0], t, 51.82, {
        color: '#28e0ff', coreColor: '#ffffff', count: 68, speed: 20.5, dur: 1.95, seed: 5181,
      });

      // 52.35 ALL 8 VERMILION CLONES VISIBLY VAPORIZE SIMULTANEOUSLY IN SLOW-MO!
      if (t >= 52.28 && t < 53.65) {
        for (let k = 0; k < CLIMAX_CLONES.length; k++) {
          const cl = CLIMAX_CLONES[k];
          const poofPos = M3.lerp3(cl.hitPos, cl.blowPos, 0.65);
          VFX3D.clonePoof(C, cam, poofPos, t, 52.30 + (k % 4) * 0.04, {
            scale: 1.45,
            dur: 0.95,
            color: '#ff3c14',
            seed: cl.seed + 90,
          });
        }
      }
      fx.glowGain += 0.65 * M3.pulse(t, 51.80, 0.06, 1.65);
    }

    // 8. S15 EXPLICIT SEQUENTIAL SPIRIT RECALL VIA 3D HELICAL CYAN-INK RIBBONS!
    if (t >= 55.20 && t < 57.85) {
      focusWorld = [4.8, 1.75, -0.5];

      // Closing seal activation pulse at Codex's raised hand (55.20)
      if (t < 55.75) {
        VFX3D.shockRing(C, cam, [4.25, 1.92, -0.18], [0, 0.2, 0.98], t, 55.20, {
          color: '#38e8ff', r0: 0.15, r1: 2.6, dur: 0.48, width: 8,
        });
      }

      // 4 Sequential Helical Cyan-Ink Recall Ribbons (#1 Shield -> #2 Twin-Blade -> #3 Breaker -> #4 Lancer)!
      for (let i = 0; i < SPIRIT_ACT5_SPECS.length; i++) {
        const sp = SPIRIT_ACT5_SPECS[i];
        if (t >= sp.tRecall && t < sp.tRecall + 0.92) {
          const spSt = SPIRIT_ACT5_ACTORS[i].fn(at);
          const spJ = RIG3D && RIG3D.solve ? RIG3D.solve(spSt) : null;
          const fromPos = spJ && spJ.chest ? spJ.chest : [sp.standPos[0], 1.48, sp.standPos[2]];
          VFX3D.recallRibbon(C, cam, fromPos, RECALL_PORTAL_POS, t, sp.tRecall, 0.85, {
            turns: 2.5,
            amp: 1.25,
            width: 1.25,
            color: '#28e0ff',
            alpha: 0.98,
            seed: sp.seed,
          });
          VFX3D.burstSparks(C, cam, fromPos, t, sp.tRecall, {
            color: '#38e8ff', coreColor: '#e8ffff', count: 16, speed: 6.5, dur: 0.52, seed: sp.seed + 40,
          });
        }
      }

      // 57.15 PORTAL SNAPS SHUT — crisp implosion flash!
      if (t >= 57.12 && t < 57.75) {
        VFX3D.shockRing(C, cam, RECALL_PORTAL_POS, [-0.35, 0, 0.94], t, 57.15, {
          color: '#38e8ff', r0: 0.15, r1: 4.8, dur: 0.45, width: 12,
        });
        VFX3D.burstSparks(C, cam, RECALL_PORTAL_POS, t, 57.15, {
          color: '#38e8ff', coreColor: '#ffffff', count: 38, speed: 12.0, dur: 0.55, seed: 5715,
        });
        fx.glowGain += 0.35 * M3.pulse(t, 57.15, 0.02, 0.35);
      }
    }

    // Diegetic 3D Skill Callouts: Climax zenith Agent() callback + Poetic Codex close_agent() reclaiming all 4 units!
    if (VFX3D.skillCallout) {
      if (t >= 47.05 && t <= 48.04) {
        VFX3D.skillCallout(C, cam, [-5.65, 16.50, -3.20], t, 47.05, {
          label: 'Agent', suffix: '()', style: 'claude', dur: 0.96, size: 35,
          drift: [-0.22, -0.18, -0.10], seed: 4705,
        });
      }
      if (t >= 55.20 && t <= 57.24) {
        VFX3D.skillCallout(C, cam, [4.85, 4.72, -0.35], t, 55.20, {
          label: 'close_agent', suffix: '()', style: 'codex', dur: 2.02, size: 32,
          drift: [0.0, 0.04, 0.0], anchor3: [4.85, 3.65, -0.45],
          pipTimes: [55.45, 55.85, 56.25, 56.65], seed: 5520,
        });
      }
    }

    // 9. S16 RAZOR-SHARP CLEAN TITLE SMASH WIPE (57.80 – 58.00s transition; >=58.00s handled cleanly above)
    if (t >= 57.80) {
      // Mask out S15 foreground glow behind the sweeping obsidian katana wipe so ZERO actor glow bleeds through!
      if (C.glowF) {
        const wipeE = M3.E.outExpo(M3.clamp((t - 57.80) / 0.20, 0, 1));
        const cutX = M3.lerp(-280, 1920 + 380, wipeE);
        C.glowF.save();
        C.glowF.globalCompositeOperation = 'destination-out';
        C.glowF.fillStyle = '#000000';
        C.glowF.beginPath();
        C.glowF.moveTo(0, 0);
        C.glowF.lineTo(cutX + 180, 0);
        C.glowF.lineTo(cutX - 180, 1080);
        C.glowF.lineTo(0, 1080);
        C.glowF.closePath();
        C.glowF.fill();
        C.glowF.restore();
      }
      VFX3D.titleSmash(C, t, { t0: 57.80 });
    }

    const focusScreenPt = CAM3D.project(cam, focusWorld);
    return { cam, env, focusScreenPt };
  }

  root.CHOREO_ACT5 = {
    render,
    claudeFn,
    codexFn,
    CLIMAX_CLONES,
    SPIRIT_ACT5_ACTORS,
  };
})(typeof window !== 'undefined' ? window : globalThis);
