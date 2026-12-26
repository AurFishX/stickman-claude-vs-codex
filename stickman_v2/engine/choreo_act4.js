// ============================================================================
//  stickman_v2/engine/choreo_act4.js — ACT IV (v3): Zero-Idle Concurrent
//  4-Vector Pincer -> OTS Persistence Showcase -> 4-Way Converging Death-Rush!
//  Shots: S09_squad_relay (35.0–40.8s), S10_persistence (40.8–46.0s)
//  ALL 4 Codex Specialists (#1 Shield, #2 Twin-Blade, #3 Breaker, #4 Lancer)
//  fight concurrently with ZERO turn-based waiting and ZERO inverted legs!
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
  // 4 PERSISTENT SPECIALIST ANCHORS & CONVERGING RUSH TARGETS (0.84–0.92x Codex)
  // Exact 35.00s handoff -> Non-overlapping OTS Diamond -> Exact 46.00s Rush End!
  // --------------------------------------------------------------------------
  const SPIRIT_ANCHORS = [
    { id: 'sp1', role: 'shield',    weapon: 'shield',    startPos: [2.4, 0.0, -1.8], anchor: [3.4, 0.0, -1.7], rushEnd: [-5.8, 0.0, -0.9], startPose: 'shield_block', readyPose: 'shield_block',        tLock: 41.90, seed: 4101 },
    { id: 'sp2', role: 'twinblade', weapon: 'twinblade', startPos: [2.9, 0.0,  2.2], anchor: [3.6, 0.0,  1.8], rushEnd: [-6.2, 0.0,  2.1], startPose: 'twin_flurry',  readyPose: 'twin_flurry',         tLock: 41.90, seed: 4102 },
    { id: 'sp3', role: 'breaker',   weapon: 'breaker',   startPos: [5.8, 0.0, -2.5], anchor: [5.8, 0.0, -3.5], rushEnd: [-6.4, 0.0, -2.4], startPose: 'spirit_guard', readyPose: 'spirit_ready_unison', tLock: 42.15, seed: 4103 },
    { id: 'sp4', role: 'lancer',    weapon: 'lancer',    startPos: [6.5, 0.0,  1.8], anchor: [6.4, 0.0,  3.6], rushEnd: [-2.4, 0.0,  1.9], startPose: 'lancer_snipe', readyPose: 'lancer_snipe',        tLock: 42.15, seed: 4104 },
  ];

  // --------------------------------------------------------------------------
  // CODEX (Dynamic Commander: Tactical Advance -> OTS Diamond -> Command Rush!)
  // --------------------------------------------------------------------------
  const codexFn = POSES3D.makeActor(POSES3D.codexBase({
    cuts: [35.00, 40.80],
  }), [
    // Exact 35.00s handoff from Act III
    { t: 35.00, pos: [4.8, 0.0,  0.0], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.92 },
    // 35.10 Sharp palm pulse shifts battlefield into midnight-indigo tactical night!
    { t: 35.12, pos: [4.8, 0.0,  0.0], pose: 'codex_quick_flick', facing: Math.PI, eyeFlare: 1.00, e: 'snap' },
    // 35.40 COMMAND TETHER #1 — launches all 4 specialists concurrently!
    { t: 35.40, pos: [4.7, 0.0,  0.0], pose: 'command_point',     facing: Math.PI, eyeFlare: 1.00, e: 'whip' },
    // Advances dynamically behind his pressing squad (never frozen!)
    { t: 37.20, pos: [3.9, 0.0, -0.2], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.96, e: 'inOutCubic' },
    { t: 38.95, pos: [3.4, 0.0, -0.1], pose: 'command_point',     facing: Math.PI, eyeFlare: 0.98, e: 'outQuad' },
    { t: 40.78, pos: [4.7, 0.0,  0.0], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.92, e: 'inOutCubic' },

    // S10 OTS Persistence Showcase: Taller regal commander dead-center [5.0, 0, 0]!
    { t: 40.80, pos: [4.8, 0.0,  0.0], pose: 'stand_calm',        facing: Math.PI, eyeFlare: 0.90,
      wpn: { hand: 'L', pitch: 1.38, yaw: 0.0, roll: 0.06, len: 2.60 } },
    { t: 42.10, pos: [5.0, 0.0,  0.0], pose: 'stand_calm',        facing: Math.PI, eyeFlare: 0.94,
      wpn: { hand: 'L', pitch: 1.38, yaw: 0.0, roll: 0.06, len: 2.60 }, e: 'outCubic' },
    { t: 43.22, pos: [5.0, 0.0,  0.0], pose: 'guard_codex',       facing: Math.PI, eyeFlare: 0.98, e: 'inOutCubic' },
    // 43.50 COMMAND TETHER #2 -> Strides briskly forward commanding 4-way converging death-rush!
    { t: 43.50, pos: [5.0, 0.0,  0.0], pose: 'command_point',     facing: Math.PI, eyeFlare: 1.00, e: 'whip' },
    { t: 44.55, pos: [4.3, 0.0,  0.0], pose: 'command_point',     facing: Math.PI, eyeFlare: 1.00, e: 'inOutQuad' },
    // Exact 46.00s handoff to Act V at [3.2, 0, 0]!
    { t: 46.00, pos: [3.2, 0.0,  0.0], pose: 'command_point',     facing: Math.PI, eyeFlare: 1.00, e: 'outCubic' },
  ]);

  // --------------------------------------------------------------------------
  // CLAUDE (Pinned -> Juggled -> Shield-Bashed -> 2-Decoy Blade-Brake ->
  //         OTS Solitary -> Parries Closing 4-Way Cage -> Forced Skyward!)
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
    // 37.00 Relay 2: #2 Twin-Blade blitz uppercuts Claude airborne!
    { t: 37.00, pos: [-4.3, 0.15, 0.22], pose: 'recoil_hit',   facing: -0.25, eyeFlare: 0.90, e: 'snap' },
    // Dodges grazing 37.45 Lancer mid-air suppression bolt at apex
    { t: 37.45, pos: [-3.9, 1.55, 0.25], pose: 'recoil_hit',   facing: -0.10, eyeFlare: 0.88, arcY: 0.32, e: 'outCubic' },
    // 37.85 Relay 3: #1 Shield bounds mid-air smashing Claude with hexagonal buckler!
    { t: 37.85, pos: [-3.4, 0.72, 0.18], pose: 'guard_block',  facing: 0.18, eyeFlare: 0.96, squash: 0.82, e: 'snap' },
    // 38.40 Emergency: Claude lands crouched, pops 2 decoy clones in front of #3 Breaker, vaults back!
    { t: 38.36, pos: [-3.3, 0.0,  0.20], pose: 'seal_onehand', facing: 0.06, eyeFlare: 1.00, e: 'outQuad' },
    { t: 38.72, pos: [-4.6, 0.55, 0.26], pose: 'air_leap',     facing: 0.04, eyeFlare: 1.00, arcY: 0.55, e: 'outExpo' },
    // 38.80 Breaker slam shockwave launches Claude into sparking katana blade-brake!
    { t: 39.15, pos: [-6.1, 0.35, 0.30], pose: 'skid_brake',   facing: 0.04, eyeFlare: 0.95, e: 'outExpo' },
    { t: 39.55, pos: [-7.2, 0.0,  0.32], pose: 'blade_brake',  facing: 0.04, eyeFlare: 0.98, e: 'outCubic' },
    { t: 39.95, pos: [-8.1, 0.0,  0.34], pose: 'blade_brake',  facing: 0.04, eyeFlare: 1.00, e: 'outQuart' },
    { t: 40.68, pos: [-8.6, 0.0,  0.35], pose: 'blade_brake',  facing: 0.04, eyeFlare: 0.92, e: 'outQuad' },

    // S10 OTS Foreground: Solitary Claude panting (ZERO clones!), then cornered by 4-way converging cage!
    { t: 40.80, pos: [-8.6, 0.0,  0.35], pose: 'crouch_coil',  facing: 0.04, eyeFlare: 0.88 },
    { t: 42.35, pos: [-8.6, 0.0,  0.35], pose: 'guard_claude', facing: 0.04, eyeFlare: 0.94, e: 'inOutCubic' },
    { t: 43.80, pos: [-8.5, 0.0,  0.35], pose: 'guard_claude', facing: 0.04, eyeFlare: 1.00, e: 'outQuad' },
    // 44.35 #4 Lancer's railBeam scorches Claude's rear escape -> Claude snaps guard forward!
    { t: 44.40, pos: [-8.2, 0.0,  0.30], pose: 'guard_block',  facing: 0.08, eyeFlare: 1.00, e: 'snap' },
    { t: 45.05, pos: [-7.8, 0.0,  0.22], pose: 'windup_slash', facing: 0.12, eyeFlare: 1.00, e: 'outQuad' },
    // 45.55 Parries #1 Shield's crushing frontal slam as #2 & #3 snap shut on left & right jaws!
    { t: 45.55, pos: [-7.3, 0.0,  0.12], pose: 'slash_horiz',  facing: 0.14, eyeFlare: 1.00, squash: 0.92, e: 'whip' },
    // 45.85 – 46.00 Back-steps into explosive compressed coil — ONLY ESCAPE IS STRAIGHT UP INTO THE SKY!
    { t: 45.85, pos: [-8.5, 0.0,  0.32], pose: 'crouch_coil',  facing: 0.04, eyeFlare: 1.00, squash: 0.74, e: 'outExpo' },
    { t: 46.00, pos: [-8.6, 0.0,  0.35], pose: 'crouch_coil',  facing: 0.04, eyeFlare: 1.00, squash: 0.72, e: 'inQuad' },
  ]);

  // --------------------------------------------------------------------------
  // 2 EMERGENCY PHANTOM-ASSASSIN DECOY CLONES (Pop 38.40 / 38.52 -> Shatter 38.98!)
  // Tight coiled split -> explosive forward leaping intercept -> cross-blade brace
  // absorbing #3 Breaker's lethal 38.80 greatsword slam -> knockback smoke shatter!
  // --------------------------------------------------------------------------
  const DECOY_SPECS = [
    {
      id: 'decoy1', seed: 4840,
      tPop: 38.40, tHit: 38.80, tPoof: 38.98,
      spawnPos: [-3.35, 0.0,  0.16],
      lungePos: [-3.04, 0.24, -0.08],
      slashPos: [-2.88, 0.34, -0.22],
      guardPos: [-2.96, 0.0,  -0.25],
      blowPos:  [-4.25, 0.78, -0.82],
      bracePose: 'clash_lock',
    },
    {
      id: 'decoy2', seed: 4852,
      tPop: 38.52, tHit: 38.80, tPoof: 39.04,
      spawnPos: [-3.48, 0.0,  0.40],
      lungePos: [-3.18, 0.28, 0.54],
      slashPos: [-3.06, 0.22, 0.56],
      guardPos: [-3.12, 0.0,  0.58],
      blowPos:  [-4.40, 0.86, 1.12],
      bracePose: 'guard_block',
    },
  ];

  const DECOY_ACTORS = DECOY_SPECS.map((d, idx) => {
    const face = POSES3D.facingBetween(d.guardPos, [-1.5, 0.0, 0.1]);
    const midSwingT = idx === 0 ? 38.68 : 38.70;
    const fn = POSES3D.makeActor(POSES3D.cloneBase(d.id, { cuts: [d.tPop] }), [
      { t: d.tPop - 0.02,  pos: d.spawnPos, pose: 'crouch_coil',      facing: face, alpha: 0.0,  dissolve: 0.0, squash: 0.76 },
      // Tight coiled split right out of Claude's seal_onehand!
      { t: d.tPop,         pos: d.spawnPos, pose: 'crouch_coil',      facing: face, alpha: 0.94, dissolve: 0.0, squash: 0.76, eyeFlare: 1.0, cut: true },
      // Explosive forward lunge leaping into #3 Breaker's descending greatsword!
      { t: d.tPop + 0.14,  pos: d.lungePos, pose: idx === 0 ? 'dash_lean' : 'windup_slash', facing: face, alpha: 0.96, dissolve: 0.0, squash: 1.14, arcY: 0.16, eyeFlare: 1.0, e: 'outExpo' },
      // Fierce rising counter-slash intercept!
      { t: midSwingT,      pos: d.slashPos, pose: idx === 0 ? 'slash_upper' : 'windup_slash', facing: face, alpha: 0.98, dissolve: 0.0, squash: 1.08, arcY: 0.14, eyeFlare: 1.0, e: 'whip' },
      // 38.80 Dramatic cross-blade brace absorbing the lethal slam!
      { t: d.tHit,         pos: d.guardPos, pose: d.bracePose,        facing: face, alpha: 0.98, dissolve: 0.0, squash: 0.80, eyeFlare: 1.0, e: 'snap' },
      // 38.98 Flung violently backward shattering into billowing vermilion ink smoke!
      { t: d.tPoof,        pos: d.blowPos,  pose: 'knockback_tumble', facing: face, alpha: 0.88, dissolve: 0.52, eyeFlare: 0.85, e: 'outExpo' },
      { t: d.tPoof + 0.18, pos: d.blowPos,  pose: 'knockback_tumble', facing: face, alpha: 0.00, dissolve: 1.00, eyeFlare: 0.0,  e: 'outQuad' },
    ]);
    return { id: d.id, spec: d, fn };
  });

  // --------------------------------------------------------------------------
  // 4 DISTINCT PERSISTENT CODEX SPECIALISTS — ZERO IDLE CONCURRENT COMBAT!
  // Every specialist moves immediately at 35.40s AND explodes forward at 43.85s!
  // Strict anatomical guarantee: upright grounded/low-bound poses (ZERO inverted legs!)
  // --------------------------------------------------------------------------
  function buildSpecialist(idx) {
    const sp = SPIRIT_ANCHORS[idx];
    const sPos = sp.startPos;
    const anc = sp.anchor;
    const rushEnd = sp.rushEnd;
    let keys;

    if (idx === 0) {
      // #1 SHIELD VANGUARD:
      // 35.45 Immediately sprints low-left cutting off Claude -> bounds mid-air to meet Claude at 37.85 apex ->
      // sweeps aggressively past smoke -> 41.90 OTS diamond -> 43.85 HEAD-ON BUCKLER CHARGE clashing Claude at 45.55!
      keys = [
        { t: 35.00, pos: sPos,              pose: 'shield_block',  facing: Math.PI,        eyeFlare: 0.90 },
        { t: 35.44, pos: sPos,              pose: 'shield_block',  facing: Math.PI - 0.12, eyeFlare: 1.00, e: 'snap' },
        // IMMEDIATELY charging front-left lane while #4 Lancer fires!
        { t: 36.20, pos: [ 0.4, 0.0, -1.6], pose: 'spirit_charge', facing: Math.PI - 0.18, eyeFlare: 1.00, e: 'inQuad' },
        { t: 37.05, pos: [-1.4, 0.0, -1.2], pose: 'shield_block',  facing: Math.PI - 0.34, eyeFlare: 1.00, e: 'outQuad' },
        // Mid-air upright intercept bound to slam juggled Claude at apex!
        { t: 37.55, pos: [-2.0, 0.55, -0.7], pose: 'shield_block', facing: Math.PI - 0.30, arcY: 0.45, eyeFlare: 1.00, e: 'inQuad' },
        { t: 37.85, pos: [-2.5, 0.35, -0.22], pose: 'shield_bash', facing: Math.PI - 0.24, eyeFlare: 1.00, e: 'whip' },
        // Sweeps dynamically past decoy smoke (zero idling during Breaker slam!)
        { t: 38.65, pos: [-1.8, 0.0, -1.15], pose: 'spirit_charge', facing: Math.PI - 0.16, eyeFlare: 0.98, e: 'outCubic' },
        { t: 39.55, pos: [-3.4, 0.0, -1.65], pose: 'shield_bash',  facing: Math.PI + 0.12, eyeFlare: 0.96, e: 'outQuad' },
        { t: 40.80, pos: [-1.9, 0.0, -1.45], pose: 'shield_block', facing: Math.PI,        eyeFlare: 0.94, e: 'inOutCubic' },
        // Upright power-bound cleanly back into OTS diamond anchor [3.4, 0, -1.7]!
        { t: 41.38, pos: M3.lerp3([-1.9, 0.0, -1.45], anc, 0.54), pose: 'shield_block', facing: Math.PI,
          arcY: 1.32, eyeFlare: 0.96, e: 'inOutQuad' },
        { t: 41.90, pos: anc, pose: 'shield_block', facing: Math.PI, squash: 0.88, eyeFlare: 1.00, e: 'slam' },
        { t: 42.18, pos: anc, pose: 'shield_block', facing: Math.PI, squash: 1.00, eyeFlare: 0.95, e: 'outCubic' },
        // Crisp OTS formation hold -> 43.50 Command Tether #2 -> 43.85 HEAD-ON BUCKLER DEATH-RUSH!
        { t: 43.48, pos: anc, pose: 'shield_block', facing: Math.PI, eyeFlare: 0.96 },
        { t: 43.78, pos: anc, pose: 'shield_block', facing: Math.PI - 0.08, squash: 0.84, eyeFlare: 1.00, e: 'snap' },
        { t: 44.65, pos: [-1.4, 0.0, -1.35], pose: 'spirit_charge', facing: Math.PI - 0.12, eyeFlare: 1.00, e: 'inQuad' },
        { t: 45.55, pos: [-5.7, 0.0, -0.88], pose: 'shield_bash',   facing: Math.PI - 0.16, eyeFlare: 1.00, e: 'whip' },
        { t: 46.00, pos: rushEnd,            pose: 'shield_bash',   facing: Math.PI - 0.16, eyeFlare: 1.00, e: 'outQuad' },
      ];
    } else if (idx === 1) {
      // #2 TWIN-BLADE STRIKER:
      // 35.45 Immediately streaks wide-right along curved flank arc -> 37.00 twin_launch juggle ->
      // carves fast pressure arc past smoke -> 41.90 OTS diamond -> 43.85 LOW-RIGHT JAW SNAP-SHUT!
      keys = [
        { t: 35.00, pos: sPos,              pose: 'twin_flurry',  facing: Math.PI,        eyeFlare: 0.90 },
        { t: 35.44, pos: sPos,              pose: 'twin_flurry',  facing: Math.PI + 0.18, eyeFlare: 1.00, e: 'snap' },
        // ALREADY sprinting wide right while #4 Lancer's railBeam fires!
        { t: 36.15, pos: [ 0.2, 0.0,  3.1], pose: 'dash_lean',    facing: Math.PI + 0.30, eyeFlare: 1.00, e: 'outQuad' },
        { t: 36.68, pos: [-2.6, 0.0,  1.6], pose: 'twin_flurry',  facing: Math.PI + 0.48, eyeFlare: 1.00, e: 'inQuad' },
        // 37.00 Explosive dual-dagger upward launch juggle!
        { t: 37.00, pos: [-3.5, 0.14, 0.65], pose: 'twin_launch', facing: Math.PI + 0.38, eyeFlare: 1.00, e: 'whip' },
        // Sweeps aggressively past drop zone & decoy smoke (zero waiting!)
        { t: 37.80, pos: [-2.2, 0.0,  2.15], pose: 'dash_lean',   facing: Math.PI + 0.24, eyeFlare: 0.98, e: 'outCubic' },
        { t: 38.80, pos: [-1.3, 0.0,  2.20], pose: 'twin_flurry', facing: Math.PI + 0.42, eyeFlare: 1.00, e: 'inOutSine' },
        { t: 39.55, pos: [-3.3, 0.0,  1.75], pose: 'twin_flurry', facing: Math.PI + 0.28, eyeFlare: 0.96, e: 'outQuad' },
        { t: 40.80, pos: [-1.8, 0.0,  1.85], pose: 'twin_flurry', facing: Math.PI,        eyeFlare: 0.94, e: 'inOutCubic' },
        // Agile upright bound cleanly into OTS diamond anchor [3.6, 0, 1.8]!
        { t: 41.38, pos: M3.lerp3([-1.8, 0.0, 1.85], anc, 0.54), pose: 'twin_flurry', facing: Math.PI,
          arcY: 1.42, eyeFlare: 0.96, e: 'inOutQuad' },
        { t: 41.90, pos: anc, pose: 'twin_flurry', facing: Math.PI, squash: 0.88, eyeFlare: 1.00, e: 'slam' },
        { t: 42.18, pos: anc, pose: 'twin_flurry', facing: Math.PI, squash: 1.00, eyeFlare: 0.95, e: 'outCubic' },
        // Crisp OTS hold -> 43.50 Command Tether #2 -> 43.85 STREAKING RIGHT-FLANK DEATH-RUSH!
        { t: 43.48, pos: anc, pose: 'twin_flurry', facing: Math.PI, eyeFlare: 0.96 },
        { t: 43.78, pos: anc, pose: 'twin_flurry', facing: Math.PI + 0.14, squash: 0.84, eyeFlare: 1.00, e: 'snap' },
        { t: 44.75, pos: [-1.5, 0.0,  2.55], pose: 'dash_lean',   facing: Math.PI + 0.26, eyeFlare: 1.00, e: 'inQuad' },
        { t: 45.65, pos: [-5.6, 0.0,  2.25], pose: 'twin_flurry', facing: Math.PI + 0.42, eyeFlare: 1.00, e: 'outExpo' },
        { t: 46.00, pos: rushEnd,            pose: 'twin_flurry', facing: Math.PI + 0.48, eyeFlare: 1.00, e: 'whip' },
      ];
    } else if (idx === 2) {
      // #3 BREAKER:
      // 35.45 Immediately strides heavily into mid-arena winding up -> ALREADY bounding under drop zone at 37.85 ->
      // 38.80 DEVASTATING breaker_cleave obliterating 2 decoys -> 42.15 OTS diamond -> 43.85 LEFT-FLANK OVERHEAD JAW!
      keys = [
        { t: 35.00, pos: sPos,              pose: 'spirit_guard',        facing: Math.PI,        eyeFlare: 0.90 },
        { t: 35.44, pos: sPos,              pose: 'spirit_ready_unison', facing: Math.PI - 0.15, eyeFlare: 1.00, e: 'snap' },
        // ALREADY advancing heavily into mid-arena while #4 fires and #2 sprints!
        { t: 36.45, pos: [ 2.8, 0.0, -2.0], pose: 'spirit_charge',       facing: Math.PI - 0.22, eyeFlare: 1.00, e: 'inQuad' },
        { t: 37.55, pos: [ 0.2, 0.0, -1.3], pose: 'spirit_charge',       facing: Math.PI - 0.34, eyeFlare: 1.00, e: 'outQuad' },
        // ALREADY bounding upright under Claude's drop zone raising heavy greatsword!
        { t: 38.45, pos: [-1.7, 1.08, -0.4], pose: 'spirit_ready_unison', facing: Math.PI - 0.20,
          arcY: 0.45, eyeFlare: 1.00, e: 'outCubic' },
        // 38.80 RELAY FINISHER: Crushing greatsword cleave obliterating BOTH decoys!
        { t: 38.80, pos: [-2.4, 0.0,  0.10], pose: 'breaker_cleave',     facing: Math.PI - 0.08, eyeFlare: 1.00, e: 'slam' },
        { t: 39.55, pos: [-2.2, 0.0, -0.20], pose: 'breaker_cleave',     facing: Math.PI,        eyeFlare: 0.96, e: 'outQuad' },
        { t: 41.05, pos: [-0.8, 0.0, -1.20], pose: 'spirit_guard',       facing: Math.PI,        eyeFlare: 0.94, e: 'inOutCubic' },
        // Heavy upright bound cleanly into OTS rear-left diamond flank [5.8, 0, -3.5]!
        { t: 41.62, pos: M3.lerp3([-0.8, 0.0, -1.20], anc, 0.54), pose: 'spirit_guard', facing: Math.PI,
          arcY: 1.48, eyeFlare: 0.96, e: 'inOutQuad' },
        { t: 42.15, pos: anc, pose: 'spirit_guard', facing: Math.PI, squash: 0.86, eyeFlare: 1.00, e: 'slam' },
        { t: 42.42, pos: anc, pose: 'spirit_guard', facing: Math.PI, squash: 1.00, eyeFlare: 0.95, e: 'outCubic' },
        // Crisp OTS hold -> 43.50 Command Tether #2 -> 43.85 HARD LEFT-FLANK OVERHEAD DEATH-RUSH!
        { t: 43.48, pos: anc, pose: 'spirit_guard',        facing: Math.PI,        eyeFlare: 0.96 },
        { t: 43.78, pos: anc, pose: 'spirit_ready_unison', facing: Math.PI - 0.14, squash: 0.84, eyeFlare: 1.00, e: 'snap' },
        { t: 44.75, pos: [ 0.2, 0.0, -3.15], pose: 'spirit_charge',       facing: Math.PI - 0.22, eyeFlare: 1.00, e: 'inQuad' },
        { t: 45.45, pos: [-4.8, 0.65, -2.75], pose: 'spirit_ready_unison', facing: Math.PI - 0.36, arcY: 0.55, eyeFlare: 1.00, e: 'outCubic' },
        { t: 45.92, pos: rushEnd,            pose: 'breaker_cleave',      facing: Math.PI - 0.44, eyeFlare: 1.00, e: 'slam' },
        { t: 46.00, pos: rushEnd,            pose: 'breaker_cleave',      facing: Math.PI - 0.44, eyeFlare: 1.00, e: 'linear' },
      ];
    } else {
      // #4 LANCER:
      // 36.15 Center railBeam -> IMMEDIATELY strafes wide firing 37.45 mid-air covering railBeam ->
      // flanks aggressively -> 42.15 OTS diamond -> 43.85 SPRINT FORWARD + 44.35 REAR-LOCKING RAIL-BEAM!
      keys = [
        { t: 35.00, pos: sPos,              pose: 'lancer_snipe',  facing: Math.PI,        eyeFlare: 0.92 },
        { t: 35.50, pos: [ 5.8, 0.0,  1.4], pose: 'lancer_snipe',  facing: Math.PI + 0.10, eyeFlare: 1.00, e: 'outCubic' },
        // 36.15 RELAY 1: Supersonic cyan rail-lance shot pinning Claude!
        { t: 36.15, pos: [ 5.8, 0.0,  1.4], pose: 'lancer_snipe',  facing: Math.PI + 0.10, squash: 1.08, eyeFlare: 1.00, e: 'snap' },
        // IMMEDIATELY strafes wide-right firing 37.45 covering mid-air suppression bolt!
        { t: 36.85, pos: [ 4.0, 0.0,  2.9], pose: 'spirit_charge', facing: Math.PI + 0.24, eyeFlare: 1.00, e: 'outQuad' },
        { t: 37.45, pos: [ 2.6, 0.0,  2.7], pose: 'lancer_snipe',  facing: Math.PI + 0.30, squash: 1.06, eyeFlare: 1.00, e: 'snap' },
        { t: 38.60, pos: [ 1.6, 0.0,  2.5], pose: 'spirit_charge', facing: Math.PI + 0.24, eyeFlare: 0.98, e: 'inOutQuad' },
        { t: 39.65, pos: [ 2.4, 0.0,  2.6], pose: 'lancer_snipe',  facing: Math.PI + 0.20, eyeFlare: 0.96, e: 'outCubic' },
        { t: 41.05, pos: [ 3.8, 0.0,  3.1], pose: 'lancer_snipe',  facing: Math.PI + 0.14, eyeFlare: 0.94, e: 'outQuad' },
        // Upright bound cleanly into OTS rear-right diamond flank [6.4, 0, 3.6]!
        { t: 41.62, pos: M3.lerp3([3.8, 0.0, 3.1], anc, 0.56), pose: 'lancer_snipe', facing: Math.PI,
          arcY: 1.25, eyeFlare: 0.96, e: 'inOutQuad' },
        { t: 42.15, pos: anc, pose: 'lancer_snipe', facing: Math.PI, squash: 0.88, eyeFlare: 1.00, e: 'slam' },
        { t: 42.42, pos: anc, pose: 'lancer_snipe', facing: Math.PI, squash: 1.00, eyeFlare: 0.95, e: 'outCubic' },
        // Crisp OTS hold -> 43.50 Command Tether #2 -> 43.85 FORWARD SPRINT + 44.35 REAR-PINNING RAIL-BEAM!
        { t: 43.48, pos: anc, pose: 'lancer_snipe', facing: Math.PI, eyeFlare: 0.96 },
        { t: 43.78, pos: anc, pose: 'lancer_snipe', facing: Math.PI + 0.14, squash: 0.86, eyeFlare: 1.00, e: 'snap' },
        { t: 44.35, pos: [ 2.8, 0.0,  2.9], pose: 'lancer_snipe',  facing: Math.PI + 0.22, squash: 1.08, eyeFlare: 1.00, e: 'outExpo' },
        { t: 45.25, pos: [-0.2, 0.0,  2.3], pose: 'spirit_charge', facing: Math.PI + 0.20, eyeFlare: 1.00, e: 'inQuad' },
        { t: 46.00, pos: rushEnd,           pose: 'lancer_snipe',  facing: Math.PI + 0.24, eyeFlare: 1.00, e: 'outCubic' },
      ];
    }

    // Deliberately omit `scale` on keys so POSES3D.makeActor inherits exact 0.84–0.92x Codex scaling!
    return {
      id: sp.id,
      spec: sp,
      fn: POSES3D.makeActor(
        POSES3D.spiritBase(idx, sp.weapon, { cuts: [35.00, 40.80] }),
        keys
      ),
    };
  }

  const SPIRIT_ACTORS = [0, 1, 2, 3].map(buildSpecialist);

  // --------------------------------------------------------------------------
  // CAMERA CHOREOGRAPHY:
  // Concurrent Pincer Orbit -> Pass-1 Verified OTS (40.8–43.8s) ->
  // Urgent Low-Angle 4-Vector Death-Cage Rush Tracking (43.8–46.0s)!
  // --------------------------------------------------------------------------
  function buildCamera(t, at, trauma) {
    let cam;
    if (t < 35.95) {
      // S09 Opening: Exact seamless camera continuation from Act III 35.00s [-0.9, 2.00, 12.2] -> hero push onto Codex!
      const u = M3.E.inOutCubic(M3.inv(35.00, 35.95, t));
      cam = CAM3D.make({
        pos: M3.lerp3([-0.9, 2.00, 12.2], [0.6, 1.78, 9.2], u),
        target: M3.lerp3([2.2, 1.38, 0.0], [4.6, 1.48, 0.0], u),
        fov: M3.lerp(45, 42, u),
        roll: M3.lerp(-0.02, 0.05, u),
      });
    } else if (t < 36.75) {
      // Relay 1 (#4 Lancer railBeam + #1/#2/#3 already sprinting in background!): Whip-track along beam!
      const u = M3.E.outExpo(M3.inv(35.95, 36.75, t));
      cam = CAM3D.make({
        pos: M3.lerp3([2.4, 1.55, 7.6], [-2.2, 1.38, 7.8], u),
        target: M3.lerp3([1.8, 1.35, 0.8], [-4.5, 1.25, 0.25], u),
        fov: M3.lerp(44, 42, u),
        roll: M3.lerp(0.06, -0.10, u),
      });
    } else if (t < 38.95) {
      // Overlapping 4-Vector Pincer Battle Orbit (Twin-Blade + Lancer beam + Shield mid-air slam + Breaker cleave!)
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
      // 38.98 Smoke Burst & Iconic Sparking Blade-Brake Skid Tracking smoothly into OTS!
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
    } else if (t < 43.80) {
      // S10 PART 1 (40.80 – 43.80s): PASS-1 VERIFIED OTS PERSISTENCE SHOWCASE!
      // Solitary Claude foreground-left (ZERO clones!), 5 completely non-overlapping silhouettes
      // across the plateau locking diamond formation and receiving Command Tether #2 at 43.50s!
      const u = M3.E.inOutSine(M3.inv(40.80, 43.80, t));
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
    } else {
      // S10 PART 2 (43.80 – 46.00s): URGENT LOW-ANGLE 4-WAY CONVERGING DEATH-CAGE TRACKING RUSH!
      // Swings smoothly from OTS wide around Claude watching all 4 cyan trails close the jaws around him!
      const u = M3.E.inOutCubic(M3.inv(43.80, 46.00, t));
      const rushU = M3.E.outCubic(u);
      cam = CAM3D.make({
        pos: [
          M3.lerp(-10.55, -7.25, rushU),
          M3.lerp(1.76, 1.24, u) + Math.sin(u * Math.PI) * 0.25,
          M3.lerp(2.35, 7.85, rushU),
        ],
        target: [
          M3.lerp(4.6, -7.15, M3.E.outQuart(u)),
          M3.lerp(1.48, 1.15, u),
          M3.lerp(0.05, 0.12, u),
        ],
        fov: M3.lerp(39, 50, u),
        roll: M3.lerp(-0.025, -0.13, M3.E.inQuad(u)),
      });
    }
    return CAM3D.shake(cam, t, trauma, 44);
  }

  // --------------------------------------------------------------------------
  // GLOWING CYAN GROUND ANCHOR RINGS DURING S10 OTS LOCK (41.75 – 44.30s)
  // --------------------------------------------------------------------------
  function drawAnchorRings(C, cam, t) {
    if (t < 41.75 || t > 44.45) return;
    const glowB = C.glowB;
    if (!glowB) return;

    const fadeOut = 1 - M3.smooth(43.85, 44.40, t);
    if (fadeOut <= 0.01) return;

    glowB.save();
    glowB.globalCompositeOperation = 'lighter';
    for (let i = 0; i < SPIRIT_ANCHORS.length; i++) {
      const sp = SPIRIT_ANCHORS[i];
      if (t < sp.tLock - 0.10) continue;
      const a = M3.smooth(sp.tLock - 0.10, sp.tLock + 0.22, t) * fadeOut;
      const pulse = 0.68 + 0.32 * Math.sin(t * 4.6 + i * 1.3);
      const boost = t >= 43.50 ? 1.52 : 1.0;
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
  // HELPER: FIRE #4 LANCER RAIL-BEAM WITH SAFE FALLBACK
  // --------------------------------------------------------------------------
  function fireLancerRail(C, cam, at, t, t0, dur, to3, width, seed) {
    const lSt = SPIRIT_ACTORS[3].fn(at);
    const lJ = RIG3D && RIG3D.solve ? RIG3D.solve(lSt) : null;
    const from3 = lJ && lJ.wpnTip ? lJ.wpnTip : [lSt.pos[0] - 1.5, 1.38, lSt.pos[2]];
    if (VFX3D && VFX3D.railBeam) {
      VFX3D.railBeam(C, cam, from3, to3, t, t0, dur, { width, seed });
    } else if (VFX3D && VFX3D.commandTether) {
      VFX3D.commandTether(C, cam, from3, to3, t, t0, dur * 0.85, {
        color: '#28e0ff', coreColor: '#ffffff', width: width * 2.0, jitter: 0.06, seed,
      });
    }
    VFX3D.burstSparks(C, cam, to3, t, t0, {
      color: '#28e0ff', coreColor: '#ffffff', count: Math.round(34 * width), speed: 13.5, dur: dur, seed: seed + 1,
    });
    VFX3D.shockRing(C, cam, to3, [1, 0, 0], t, t0, {
      color: '#38e8ff', r0: 0.20, r1: 3.4 * width, dur: dur * 0.82, width: 9 * width,
    });
  }

  // --------------------------------------------------------------------------
  // ACT IV RENDER DISPATCH
  // --------------------------------------------------------------------------
  function render(ctx) {
    const { t, at, C, craters, trauma, fx } = ctx;

    // Seamless continuous sky transition from Act III's 0.30 -> brooding midnight-indigo night (35.00 -> 36.05s)
    const domainMix = M3.lerp(0.30, 1.00, M3.smooth(35.00, 36.05, t));
    const env = {
      domainMix,
      storm: 0.72 + 0.20 * (domainMix - 0.30),
      flashAmt: 0,
    };
    const cam = buildCamera(t, at, trauma);

    // 1. Sky, Mountains, Battle-Scarred Plateau & Persistent Craters
    ARENA3D.drawSkyAndMountains(C, cam, at, env);
    ARENA3D.drawPlateau(C, cam, at, env, craters);

    // 2. Crisp Cyan Anchor Rings under all 4 Diamond Slots during S10 OTS Lock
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

    // 4. Blazing Weapon Slash Ribbons during BOTH S09 Concurrent Pincer AND S10 4-Way Death-Rush!
    if ((t >= 35.80 && t <= 39.65) || (t >= 43.85 && t <= 46.00)) {
      VFX3D.slashRibbon(C, cam, claudeFn, at, {
        color: '#ff3b1f', coreColor: '#fff5e0', dur: 0.14, samples: 11, widthScale: 1.08, alpha: 0.88,
      });
      // All 4 specialists leave blazing cyan weapon trails as they rush concurrently!
      for (let i = 0; i < SPIRIT_ACTORS.length; i++) {
        VFX3D.slashRibbon(C, cam, SPIRIT_ACTORS[i].fn, at, {
          color: '#28e0ff', coreColor: '#e8ffff', dur: 0.15, samples: 11,
          widthScale: i === 2 ? 1.32 : 1.12, alpha: 0.86, seed: 420 + i,
        });
      }
    }

    // Fiery vermilion slash ribbons on BOTH leaping interceptor decoy clones (38.44 – 39.00s)!
    if (t >= 38.44 && t <= 39.02) {
      for (let i = 0; i < DECOY_ACTORS.length; i++) {
        const da = DECOY_ACTORS[i];
        if (at >= da.spec.tPop + 0.03 && at <= da.spec.tPoof + 0.04) {
          VFX3D.slashRibbon(C, cam, da.fn, at, {
            color: '#ff3b1f', coreColor: '#fff5e0', dur: 0.14, samples: 10, widthScale: 1.14, alpha: 0.92, seed: da.spec.seed,
          });
        }
      }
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

    // 6. RELAY 1 (36.15s): #4 LANCER CENTER RAIL-BEAM PINNING CLAUDE!
    if (t >= 36.12 && t <= 36.75) {
      const to3 = [-4.75, 1.26, 0.28];
      focusWorld = to3;
      fireLancerRail(C, cam, at, t, 36.15, 0.50, to3, 1.05, 3615);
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

    // 7b. CONCURRENT COVERING RAIL-BEAM (37.45s): #4 LANCER MID-AIR SUPPRESSION BOLT!
    if (t >= 37.42 && t <= 37.98) {
      const toMid = [-4.35, 1.95, 0.12];
      fireLancerRail(C, cam, at, t, 37.45, 0.44, toMid, 0.78, 3745);
    }

    // 8. RELAY 3 (37.85s): #1 SHIELD MID-AIR INTERCEPT BUCKLER BASH!
    if (t >= 37.82 && t < 38.55) {
      const bashPos = [-2.95, 1.22, 0.05];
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
      if (t >= sp.tLock && t < sp.tLock + 0.62) {
        VFX3D.shockRing(C, cam, [sp.anchor[0], 0.08, sp.anchor[2]], [0, 1, 0], t, sp.tLock, {
          color: '#28e0ff', r0: 0.30, r1: 3.4, dur: 0.50, width: 9,
        });
        VFX3D.burstSparks(C, cam, [sp.anchor[0], 0.15, sp.anchor[2]], t, sp.tLock, {
          color: '#38e8ff', coreColor: '#e8ffff', count: 16, speed: 7.2, dur: 0.40, seed: sp.seed + 50,
        });
      }
    }

    // 12. COMMAND TETHER #2 (43.50s) -> 43.85 EXPLOSIVE 4-WAY CONVERGING DEATH-RUSH!
    if (t >= 43.48 && t <= 44.32) {
      const cJ2 = RIG3D && RIG3D.solve ? RIG3D.solve(codexFn(at)) : null;
      const handFrom = cJ2 && cJ2.rHand ? cJ2.rHand : [4.15, 1.66, -0.14];
      focusWorld = [4.8, 1.55, 0.0];
      for (let i = 0; i < SPIRIT_ACTORS.length; i++) {
        const spSt = SPIRIT_ACTORS[i].fn(at);
        const spJ2 = RIG3D && RIG3D.solve ? RIG3D.solve(spSt) : null;
        const chestTo = spJ2 && spJ2.chest ? spJ2.chest : [spSt.pos[0], 1.45, spSt.pos[2]];
        VFX3D.commandTether(C, cam, handFrom, chestTo, t, 43.50, 0.72, {
          color: '#28e0ff', coreColor: '#ffffff', width: 1.45, jitter: 0.38, seed: 4350 + i * 11,
        });
      }
      VFX3D.shockRing(C, cam, handFrom, [-1, 0, 0], t, 43.50, {
        color: '#ffffff', r0: 0.15, r1: 3.0, dur: 0.45, width: 9,
      });
      fx.glowGain += 0.32 * M3.pulse(t, 43.50, 0.05, 0.65);
    }

    // 43.85 SONIC DASH LAUNCH: 4 simultaneous takeoff shockwaves from diamond anchors!
    if (t >= 43.82 && t < 44.45) {
      for (let i = 0; i < SPIRIT_ANCHORS.length; i++) {
        const anc = SPIRIT_ANCHORS[i].anchor;
        VFX3D.shockRing(C, cam, [anc[0], 0.85, anc[2]], [-1, 0, 0], t, 43.85, {
          color: '#28e0ff', r0: 0.25, r1: 3.4, dur: 0.44, width: 9,
        });
        VFX3D.burstSparks(C, cam, [anc[0], 0.25, anc[2]], t, 43.85, {
          color: '#38e8ff', coreColor: '#e8ffff', count: 16, speed: 10.5, dur: 0.40, seed: 4385 + i * 7,
        });
      }
    }

    // 44.35 #4 LANCER REAR-PINNING RAIL-BEAM (cuts off Claude's backward escape lane!)
    if (t >= 44.32 && t <= 44.95) {
      const pinPos = [-9.35, 1.15, 0.36];
      focusWorld = [-8.2, 1.25, 0.30];
      fireLancerRail(C, cam, at, t, 44.35, 0.50, pinPos, 1.0, 4435);
    }

    // 44.85 – 46.00 Urgent Kinetic Speed Lines + 45.55 FRONTAL CLASH SPARKS FORCING CLAUDE SKYWARD!
    if (t >= 44.60 && t <= 46.00) {
      const cPos = claudeFn(at).pos;
      focusWorld = [cPos[0], 1.15, cPos[2]];
      const sp = CAM3D.project(cam, focusWorld);
      VFX3D.speedLines(C, sp, {
        color: '#28e0ff', alpha: 0.22 * M3.win(t, 44.60, 46.00, 0.25, 0.06), count: 44, innerR: 420, t, seed: 4520,
      });
      fx.rblur = Math.max(fx.rblur, 0.055 * M3.inv(44.60, 45.85, t));
    }

    if (t >= 45.52 && t <= 46.00) {
      const clashPos = [-6.55, 1.18, -0.35];
      focusWorld = clashPos;
      VFX3D.burstSparks(C, cam, clashPos, t, 45.55, {
        color: '#ff421c', coreColor: '#ffffff', count: 42, speed: 14.5, dur: 0.46, seed: 4555,
      });
      VFX3D.burstSparks(C, cam, clashPos, t, 45.55, {
        color: '#28e0ff', coreColor: '#ffffff', count: 32, speed: 13.0, dur: 0.44, seed: 4556,
      });
      VFX3D.shockRing(C, cam, clashPos, [0.85, 0.15, 0.50], t, 45.55, {
        color: '#ffffff', r0: 0.25, r1: 4.8, dur: 0.42, width: 12,
      });
    }

    // Diegetic 3D Skill Callout: Lightweight Claude emergency decoy Agent() flash escaping 4-role pincer!
    if (VFX3D.skillCallout && t >= 38.36 && t <= 39.02) {
      VFX3D.skillCallout(C, cam, [-6.65, 3.75, 0.15], t, 38.36, {
        label: 'Agent', suffix: '()', style: 'claude', dur: 0.62, outDur: 0.18, size: 29,
        drift: [-0.24, 0.20, 0.0], seed: 3836,
      });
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
