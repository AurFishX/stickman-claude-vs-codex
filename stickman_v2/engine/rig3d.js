// ============================================================================
//  stickman_v2/engine/rig3d.js — Combat Gods × Hyun's Dojo 3D IK Stickman Rig
//  Global: RIG3D | Requires: M3, CAM3D, CLOTH3D
//  4 Archetypes: 'claude', 'codex', 'clone', 'spirit' (4 Spirit weapons)
//  Tapered 3D limbs, 3-segment spine, 2-bone 3D IK, cloth, smears & eye flares
// ============================================================================
(function (root) {
  'use strict';

  const M3 = root.M3 || (typeof require !== 'undefined' ? require('./math3d.js') : null);
  const CAM3D = root.CAM3D || (typeof require !== 'undefined' ? require('./camera3d.js') : null);
  const CLOTH3D = root.CLOTH3D || (typeof require !== 'undefined' ? require('./cloth3d.js') : null);

  // --- Archetype Design Specs -----------------------------------------------
  const ARCHETYPES = {
    claude: {
      heightScale: 1.0,            // ~2.20u tall lean ~1:7.1 martial-artist build
      bulk: 1.0,
      hipHalf: 0.135,
      shHalf: 0.275,
      headR: 0.142,
      defaultWpnLen: 1.55,
      isPolearm: false,
      bodyFill: '#0b0d13',
      bodyMid: '#1d2231',
      outline: '#040509',
      rimCol: '#ff4818',
      eyeCol: '#ff4e16',
      eyeCore: '#fff5d8',
      accentCol: '#ff3c14',
      auraGain: 0.28,
    },
    codex: {
      heightScale: 2.30 / 2.20,    // ~2.30u tall regal ~1:7.2 high-contrast silhouette
      bulk: 1.05,
      hipHalf: 0.142,
      shHalf: 0.285,
      headR: 0.139,
      defaultWpnLen: 2.75,
      isPolearm: true,
      bodyFill: '#1d2a44',         // Deep matte slate-indigo core (pops in daylight & domain!)
      bodyMid: '#2f436b',
      bodyHighlight: '#eaf4ff',    // Crisp bright silver-white highlight half & chest armor
      headFill: '#eef5ff',         // Crisp silver-white head
      headMid: '#ffffff',
      headShade: '#a4bcdb',
      outline: '#0a1020',          // Crisp dark ink outline
      rimCol: '#26e0ff',           // Razor-sharp electric cyan directional rim edge
      eyeCol: '#26e0ff',
      eyeCore: '#f2ffff',
      accentCol: '#26e0ff',
      auraGain: 0.30,
    },
    clone: {
      heightScale: 2.18 / 2.20,    // ~2.18u seamless pitch-black sumi-ink phantom assassin
      bulk: 0.99,
      hipHalf: 0.132,
      shHalf: 0.268,
      headR: 0.140,
      defaultWpnLen: 1.50,
      isPolearm: false,
      bodyFill: '#06050a',         // Seamless pitch-black sumi-ink muscular body
      bodyMid: '#18090c',
      outline: '#050408',          // Seamless dark sumi-ink outline (ZERO red joint seams!)
      rimCol: '#ff4a18',           // Fierce crisp outer directional vermilion-orange rim
      eyeCol: '#ff5c1e',
      eyeCore: '#fff2cc',
      accentCol: '#ff3c14',
      auraGain: 0.34,
    },
    spirit: {
      heightScale: 2.04 / 2.20,    // Base ~2.04u (per-role 0.84x–0.92x Codex; NEVER towering!)
      bulk: 1.0,
      hipHalf: 0.140,
      shHalf: 0.275,
      headR: 0.140,
      defaultWpnLen: 2.10,
      isPolearm: true,
      bodyFill: '#0b0e16',         // Shared Codex dark gunmetal-indigo obsidian core
      bodyMid: '#1f293d',
      outline: '#03050a',
      rimCol: '#26e0ff',
      eyeCol: '#28e8ff',
      eyeCore: '#f4ffff',
      accentCol: '#26e0ff',
      auraGain: 0.24,
    },
  };

  // 4 Distinct Compact Codex Sub-Agent Specialist Specs (strictly 0.84x–0.92x Codex 2.30u!)
  const SPIRIT_ROLE_SPECS = {
    shield: {
      heightScale: 2.07 / 2.20,    // ~2.07u (0.90x Codex) — #1 Vanguard
      bulk: 1.05,
      hipHalf: 0.146,
      shHalf: 0.305,               // Broader crisp angular shoulder pauldrons
      headR: 0.140,
      defaultWpnLen: 1.85,         // Compact right-hand tactical spear
      isPolearm: true,
      backFrac: 0.28,
    },
    twinblade: {
      heightScale: 1.93 / 2.20,    // ~1.93u (0.84x Codex) — #2 Striker
      bulk: 0.88,                  // Lean agile assassin silhouette
      hipHalf: 0.128,
      shHalf: 0.245,
      headR: 0.142,
      defaultWpnLen: 1.05,         // Dual curved reverse-grip daggers (R + L!)
      isPolearm: false,
      backFrac: 0.16,
    },
    breaker: {
      heightScale: 2.12 / 2.20,    // ~2.12u (0.92x Codex) — #3 Breaker
      bulk: 1.04,
      hipHalf: 0.146,
      shHalf: 0.300,               // Crisp angular collar/shoulder armor
      headR: 0.140,
      defaultWpnLen: 2.35,         // Heavy segmented obsidian-cyan greatsword/cleaver
      isPolearm: false,
      backFrac: 0.18,
    },
    lancer: {
      heightScale: 2.02 / 2.20,    // ~2.02u (0.88x Codex) — #4 Lancer
      bulk: 0.92,                  // Sleek narrow aerodynamic build
      hipHalf: 0.130,
      shHalf: 0.252,
      headR: 0.139,
      defaultWpnLen: 2.85,         // Ultra-long slim piercing cyan rail-lance
      isPolearm: true,
      backFrac: 0.30,
    },
  };

  function inferSpiritRole(st) {
    const raw = (st && (st.spiritRole || st.weaponType)) || 'breaker';
    const r = String(raw).toLowerCase();
    if (r === 'shield' || r === 'twinblade' || r === 'breaker' || r === 'lancer') return r;
    if (r === 'poleaxe') return 'shield';
    if (r === 'spear') return 'lancer';
    if (r === 'halberd' || r === 'greatsword') return 'breaker';
    return 'breaker';
  }

  // Default neutral combat-ready pose
  const DEFAULT_POSE = {
    facing: 0,
    pelvisY: 1.06,
    pelvisPitch: 0.06,
    pelvisRoll: 0,
    hipTwist: 0,
    spinePitch: 0.08,
    spineYaw: 0,
    spineRoll: 0,
    headPitch: -0.04,
    headYaw: 0,
    headRoll: 0,
    lFoot: { x: 0.24, y: 0, z: -0.18 },
    rFoot: { x: -0.22, y: 0, z: 0.18 },
    lHand: { x: 0.34, y: 1.30, z: -0.28 },
    rHand: { x: 0.28, y: 1.24, z: 0.28 },
    wpn: { hand: 'R', pitch: 0.18, yaw: 0, roll: 0, spin: 0 },
    squash: 1.0,
    eyeFlare: 0.35,
  };

  function getArch(kind) {
    return ARCHETYPES[kind] || ARCHETYPES.claude;
  }

  function mergePose(basePose, overPose) {
    const p = Object.assign({}, DEFAULT_POSE, basePose || {}, overPose || {});
    p.lFoot = Object.assign({}, DEFAULT_POSE.lFoot, basePose && basePose.lFoot, overPose && overPose.lFoot);
    p.rFoot = Object.assign({}, DEFAULT_POSE.rFoot, basePose && basePose.rFoot, overPose && overPose.rFoot);
    p.lHand = Object.assign({}, DEFAULT_POSE.lHand, basePose && basePose.lHand, overPose && overPose.lHand);
    p.rHand = Object.assign({}, DEFAULT_POSE.rHand, basePose && basePose.rHand, overPose && overPose.rHand);
    p.wpn = Object.assign({}, DEFAULT_POSE.wpn, basePose && basePose.wpn, overPose && overPose.wpn);
    return p;
  }

  // Build local-to-world basis from yaw, pitch (lean forward +x), roll (bank around +x)
  function rotateBasis(fwd, up, right, yaw, pitch, roll) {
    let f = fwd, u = up, r = right;
    if (yaw) {
      f = M3.rotAxis(f, u, yaw);
      r = M3.rotAxis(r, u, yaw);
    }
    if (pitch) {
      // +pitch leans forward (rotates +up toward +fwd around +right by -pitch)
      f = M3.rotAxis(f, r, -pitch);
      u = M3.rotAxis(u, r, -pitch);
    }
    if (roll) {
      u = M3.rotAxis(u, f, roll);
      r = M3.rotAxis(r, f, roll);
    }
    f = M3.norm(f, fwd);
    r = M3.norm(M3.cross(f, u), right);
    u = M3.norm(M3.cross(r, f), up);
    return { fwd: f, up: u, right: r };
  }

  function localPointToWorld(origin, fwd, up, right, pt, scaleXZ, scaleY) {
    const lx = (Array.isArray(pt) ? pt[0] : (pt.x || 0)) * scaleXZ;
    const ly = (Array.isArray(pt) ? pt[1] : (pt.y || 0)) * scaleY;
    const lz = (Array.isArray(pt) ? pt[2] : (pt.z || 0)) * scaleXZ;
    return [
      origin[0] + fwd[0] * lx + up[0] * ly + right[0] * lz,
      origin[1] + fwd[1] * lx + up[1] * ly + right[1] * lz,
      origin[2] + fwd[2] * lx + up[2] * ly + right[2] * lz,
    ];
  }

  // --- Actor Track Factory --------------------------------------------------
  function actor(base, keys) {
    const b = Object.assign({
      kind: 'claude',
      spiritRole: null,
      pos: [0, 0, 0],
      pose: DEFAULT_POSE,
      alpha: 1,
      dissolve: 0,
      portalClipY: null,
      portalEmergence: 1,
      recallFade: 0,
      scale: 1,
      weaponType: 'halberd',
      cuts: [],
    }, base || {});

    const evalKeys = (keys && keys.length) ? M3.track(keys) : null;

    function fn(t) {
      const k = evalKeys ? evalKeys(t) : null;
      const pos = k && k.pos != null ? M3.toV3(k.pos) : M3.toV3(b.pos);
      const pose = mergePose(b.pose, k && k.pose ? k.pose : null);
      // Also allow top-level pose shortcuts on keyframes if provided
      if (k) {
        if (k.facing != null) pose.facing = k.facing;
        if (k.eyeFlare != null) pose.eyeFlare = k.eyeFlare;
        if (k.squash != null) pose.squash = k.squash;
      }
      return {
        kind: (k && k.kind) || b.kind,
        spiritRole: (k && k.spiritRole) || b.spiritRole,
        pos,
        pose,
        alpha: k && k.alpha != null ? k.alpha : b.alpha,
        dissolve: k && k.dissolve != null ? k.dissolve : b.dissolve,
        portalClipY: k && k.portalClipY !== undefined ? k.portalClipY : b.portalClipY,
        portalEmergence: k && k.portalEmergence != null ? k.portalEmergence : b.portalEmergence,
        recallFade: k && k.recallFade != null ? k.recallFade : b.recallFade,
        scale: k && k.scale != null ? k.scale : b.scale,
        weaponType: (k && k.weaponType) || b.weaponType,
        eyeCol: (k && k.eyeCol) || b.eyeCol,
        accentCol: (k && k.accentCol) || b.accentCol,
        cuts: (k && k.cuts) || b.cuts,
        seed: b.seed != null ? b.seed : 1,
        wind: (k && k.wind) || b.wind,
        recallTarget: (k && k.recallTarget) || b.recallTarget,
      };
    }

    fn.base = b;
    fn.cuts = b.cuts;
    return fn;
  }

  // --- Full 3D Articulated Skeleton & IK Solver -----------------------------
  function solve(st) {
    const s = st || {};
    const kind = s.kind || 'claude';
    const arch = getArch(kind);
    const spiritRole = kind === 'spirit' ? inferSpiritRole(s) : null;
    const roleSpec = spiritRole ? SPIRIT_ROLE_SPECS[spiritRole] : null;
    const pose = mergePose(null, s.pose);
    const pos = M3.toV3(s.pos, [0, 0, 0]);
    const userScale = Number.isFinite(s.scale) ? Math.max(0.05, s.scale) : 1;
    const S = (roleSpec ? roleSpec.heightScale : arch.heightScale) * userScale;
    const specHipHalf = roleSpec ? roleSpec.hipHalf : arch.hipHalf;
    const specShHalf = roleSpec ? roleSpec.shHalf : arch.shHalf;
    const specHeadR = roleSpec ? roleSpec.headR : arch.headR;
    const specBulk = roleSpec ? roleSpec.bulk : arch.bulk;

    // Squash & stretch preserving visual mass
    const sq = M3.clamp(pose.squash != null ? pose.squash : 1.0, 0.65, 1.45);
    const sqY = sq;
    const sqXZ = 1 / Math.sqrt(sq);

    // Base facing frame (+X at facing=0, -X at facing=PI)
    const facing = Number.isFinite(pose.facing) ? pose.facing : 0;
    const cf = Math.cos(facing);
    const sf = Math.sin(facing);
    const fwd = [cf, 0, -sf];
    const up = [0, 1, 0];
    const right = [sf, 0, cf];

    // Pelvis position & rotated frame
    const pelvisY = (Number.isFinite(pose.pelvisY) ? pose.pelvisY : 1.06) * S * sqY;
    const pelvis = [pos[0], pos[1] + pelvisY, pos[2]];
    const pelvB = rotateBasis(
      fwd, up, right,
      pose.hipTwist || 0,
      pose.pelvisPitch || 0,
      pose.pelvisRoll || 0
    );

    // 3-Segment Spine: pelvis -> spine -> chest -> neck -> head
    const spYaw = pose.spineYaw || 0;
    const spPitch = pose.spinePitch || 0;
    const spRoll = pose.spineRoll || 0;

    const sp1B = rotateBasis(pelvB.fwd, pelvB.up, pelvB.right, spYaw * 0.45, spPitch * 0.45, spRoll * 0.45);
    const spine = M3.mad(pelvis, sp1B.up, 0.26 * S * sqY);

    const chestB = rotateBasis(sp1B.fwd, sp1B.up, sp1B.right, spYaw * 0.55, spPitch * 0.55, spRoll * 0.55);
    const chest = M3.mad(spine, chestB.up, 0.30 * S * sqY);
    const neck = M3.mad(chest, chestB.up, 0.12 * S * sqY);

    const headB = rotateBasis(
      chestB.fwd, chestB.up, chestB.right,
      pose.headYaw || 0,
      pose.headPitch || 0,
      pose.headRoll || 0
    );
    const headR = specHeadR * S;
    const head = M3.mad(neck, headB.up, 0.168 * S * sqY);

    // Hips & Analytical 2-Bone 3D IK Legs
    const hipHalf = specHipHalf * S * sqXZ;
    const lHip = M3.mad(pelvis, pelvB.right, -hipHalf);
    const rHip = M3.mad(pelvis, pelvB.right, hipHalf);

    const thighL = 0.56 * S;
    const shinL = 0.54 * S;

    const worldFoot = !!pose.worldFoot;
    let lFootTgt = (worldFoot || pose.lFoot.world)
      ? M3.toV3(pose.lFoot)
      : localPointToWorld(pos, fwd, up, right, pose.lFoot, S * sqXZ, S * sqY);
    let rFootTgt = (worldFoot || pose.rFoot.world)
      ? M3.toV3(pose.rFoot)
      : localPointToWorld(pos, fwd, up, right, pose.rFoot, S * sqXZ, S * sqY);

    // Automatic floor contact clamp when grounded / groundLock enabled
    const groundY = pose.groundY != null ? pose.groundY : 0;
    if (pose.groundLock === true) {
      if (lFootTgt[1] < groundY) lFootTgt = [lFootTgt[0], groundY, lFootTgt[2]];
      if (rFootTgt[1] < groundY) rFootTgt = [rFootTgt[0], groundY, rFootTgt[2]];
    } else if (pose.groundLock !== false && pos[1] <= groundY + 0.05) {
      if ((pose.lFoot.y || 0) <= 0.04 && lFootTgt[1] < groundY) lFootTgt = [lFootTgt[0], groundY, lFootTgt[2]];
      if ((pose.rFoot.y || 0) <= 0.04 && rFootTgt[1] < groundY) rFootTgt = [rFootTgt[0], groundY, rFootTgt[2]];
    }

    const lKneePole = pose.lKneePole
      ? M3.norm(localPointToWorld([0, 0, 0], pelvB.fwd, pelvB.up, pelvB.right, pose.lKneePole, 1, 1), pelvB.fwd)
      : M3.norm(M3.mad(pelvB.fwd, pelvB.right, -0.24), pelvB.fwd);
    const rKneePole = pose.rKneePole
      ? M3.norm(localPointToWorld([0, 0, 0], pelvB.fwd, pelvB.up, pelvB.right, pose.rKneePole, 1, 1), pelvB.fwd)
      : M3.norm(M3.mad(pelvB.fwd, pelvB.right, 0.24), pelvB.fwd);

    const lLeg = M3.solveIK2(lHip, lFootTgt, thighL, shinL, lKneePole);
    const rLeg = M3.solveIK2(rHip, rFootTgt, thighL, shinL, rKneePole);

    // Shoulders & Analytical 2-Bone 3D IK Arms
    const shHalf = specShHalf * S * sqXZ;
    const lSh = M3.mad(chest, chestB.right, -shHalf);
    const rSh = M3.mad(chest, chestB.right, shHalf);

    const upperArmL = 0.37 * S;
    const forearmL = 0.36 * S;

    const worldHand = !!pose.worldHand;
    const lHandTgt = (worldHand || pose.lHand.world)
      ? M3.toV3(pose.lHand)
      : localPointToWorld(pos, fwd, up, right, pose.lHand, S * sqXZ, S * sqY);
    const rHandTgt = (worldHand || pose.rHand.world)
      ? M3.toV3(pose.rHand)
      : localPointToWorld(pos, fwd, up, right, pose.rHand, S * sqXZ, S * sqY);

    // Natural outward + back + slightly down elbow poles
    const lElbPole = pose.lElbPole
      ? M3.norm(localPointToWorld([0, 0, 0], chestB.fwd, chestB.up, chestB.right, pose.lElbPole, 1, 1), M3.neg(chestB.right))
      : M3.norm([
        -chestB.right[0] * 0.78 - chestB.fwd[0] * 0.45 - chestB.up[0] * 0.36,
        -chestB.right[1] * 0.78 - chestB.fwd[1] * 0.45 - chestB.up[1] * 0.36,
        -chestB.right[2] * 0.78 - chestB.fwd[2] * 0.45 - chestB.up[2] * 0.36,
      ], [-1, -0.3, 0]);

    const rElbPole = pose.rElbPole
      ? M3.norm(localPointToWorld([0, 0, 0], chestB.fwd, chestB.up, chestB.right, pose.rElbPole, 1, 1), chestB.right)
      : M3.norm([
        chestB.right[0] * 0.78 - chestB.fwd[0] * 0.45 - chestB.up[0] * 0.36,
        chestB.right[1] * 0.78 - chestB.fwd[1] * 0.45 - chestB.up[1] * 0.36,
        chestB.right[2] * 0.78 - chestB.fwd[2] * 0.45 - chestB.up[2] * 0.36,
      ], [1, -0.3, 0]);

    const lArm = M3.solveIK2(lSh, lHandTgt, upperArmL, forearmL, lElbPole);
    const rArm = M3.solveIK2(rSh, rHandTgt, upperArmL, forearmL, rElbPole);

    // --- 3D Weapon Transform ------------------------------------------------
    const wpn = pose.wpn || {};
    let wpnHand = wpn.hand || 'R';
    // #1 Shield mounts buckler on left hand, so always anchor right-hand tactical spear cleanly to 'R'
    if (spiritRole === 'shield' && wpnHand === 'BOTH') wpnHand = 'R';
    const isPole = kind === 'codex' || (roleSpec ? roleSpec.isPolearm : arch.isPolearm);

    let baseLen;
    if (roleSpec) {
      const defL = roleSpec.defaultWpnLen;
      if (spiritRole === 'twinblade') {
        baseLen = (wpn.len != null && wpn.len <= 1.35) ? wpn.len : defL;
      } else if (spiritRole === 'shield') {
        baseLen = (wpn.len != null && wpn.len >= 1.35 && wpn.len <= 2.15) ? wpn.len : defL;
      } else if (spiritRole === 'breaker') {
        baseLen = (wpn.len != null && wpn.len >= 1.95 && wpn.len <= 2.50) ? wpn.len : defL;
      } else if (spiritRole === 'lancer') {
        baseLen = (wpn.len != null && wpn.len >= 2.70) ? wpn.len : defL;
      } else {
        baseLen = wpn.len != null ? wpn.len : defL;
      }
    } else {
      baseLen = wpn.len != null ? wpn.len : arch.defaultWpnLen;
    }
    const wpnLen = Math.max(0.2, baseLen * userScale);

    // Local weapon axes: dir starts along +fwd, blade-plane up along +up, flat normal along +right
    const wPitch = (wpn.pitch || 0) + (wpn.spin || 0);
    const wYaw = wpn.yaw || 0;
    const wRoll = wpn.roll || 0;

    // Pitch + elevates weapon tip toward +up; Yaw rotates around +up; Roll twists around dir
    let wDir = M3.rotAxis(fwd, right, wPitch);
    let wUp = M3.rotAxis(up, right, wPitch);
    let wSide = right;
    if (wYaw) {
      wDir = M3.rotAxis(wDir, up, wYaw);
      wUp = M3.rotAxis(wUp, up, wYaw);
      wSide = M3.rotAxis(wSide, up, wYaw);
    }
    if (wRoll) {
      wUp = M3.rotAxis(wUp, wDir, wRoll);
      wSide = M3.rotAxis(wSide, wDir, wRoll);
    }
    wDir = M3.norm(wDir, fwd);
    wSide = M3.norm(M3.cross(wDir, wUp), right);
    wUp = M3.norm(M3.cross(wSide, wDir), up);

    let wpnBase, wpnMid, wpnTip;
    const backFrac = roleSpec ? roleSpec.backFrac : (isPole ? 0.34 : 0.17);
    const fwdFrac = 1 - backFrac;

    // Optional secondary left-hand reverse-grip dagger for #2 Twin-Blade Striker
    let lWpnBase = null, lWpnMid = null, lWpnTip = null, lWpnDir = null, lWpnUp = null, lWpnLen = 0;

    if (wpnHand === 'SHEATHED') {
      const hilt = M3.mad(M3.mad(pelvis, chestB.right, -0.18 * S), chestB.fwd, -0.06 * S);
      wDir = M3.norm(M3.mad(M3.mad(M3.neg(chestB.fwd), chestB.up, -0.42), chestB.right, -0.15), [-1, -0.4, 0]);
      wSide = M3.norm(M3.cross(wDir, chestB.up), chestB.right);
      wUp = M3.norm(M3.cross(wSide, wDir), chestB.up);
      wpnBase = M3.mad(hilt, wDir, -0.22 * wpnLen);
      wpnTip = M3.mad(hilt, wDir, 0.78 * wpnLen);
      wpnMid = M3.lerp3(wpnBase, wpnTip, 0.5);
    } else if (wpnHand === 'GROUND') {
      const gPos = wpn.pos
        ? M3.toV3(wpn.pos)
        : localPointToWorld(pos, fwd, up, right, [0.42, 0, 0.34], S, 1);
      const rawWpn = s.pose && s.pose.wpn;
      const hasExplicitPitch = rawWpn && (rawWpn.pitch != null || rawWpn.yaw != null);
      if (!hasExplicitPitch) {
        wDir = M3.norm([fwd[0] * 0.08, 0.996, fwd[2] * 0.08], [0, 1, 0]);
        wSide = right;
        wUp = M3.norm(M3.cross(wSide, wDir), fwd);
      }
      if (wDir[1] < 0) {
        // Pointed downward into stone (blade brake / stabbed upright)
        wpnTip = [gPos[0], groundY, gPos[2]];
        wpnBase = M3.mad(wpnTip, wDir, -wpnLen);
      } else {
        // Shaft butt planted upright in stone (Codex halberd stand)
        wpnBase = [gPos[0], groundY, gPos[2]];
        wpnTip = M3.mad(wpnBase, wDir, wpnLen);
      }
      wpnMid = M3.lerp3(wpnBase, wpnTip, 0.5);
    } else if (spiritRole === 'twinblade' && wpnHand !== 'NONE') {
      // #2 Twin-Blade Striker: DUAL reverse-grip curved daggers in BOTH R & L hands!
      const rFore = M3.norm(M3.sub(rArm.end, rArm.mid), fwd);
      const lFore = M3.norm(M3.sub(lArm.end, lArm.mid), fwd);
      const skyRaise = wDir[1] > 0.78;
      if (skyRaise) {
        wDir = M3.norm(M3.add(wDir, M3.mul(chestB.right, 0.24)), wDir);
        lWpnDir = M3.norm(M3.add(wDir, M3.mul(chestB.right, -0.48)), wDir);
      } else {
        wDir = M3.norm([
          -rFore[0] * 0.80 - chestB.up[0] * 0.34 + chestB.right[0] * 0.28,
          -rFore[1] * 0.80 - chestB.up[1] * 0.34 + chestB.right[1] * 0.28,
          -rFore[2] * 0.80 - chestB.up[2] * 0.34 + chestB.right[2] * 0.28,
        ], M3.neg(fwd));
        lWpnDir = M3.norm([
          -lFore[0] * 0.80 - chestB.up[0] * 0.34 - chestB.right[0] * 0.28,
          -lFore[1] * 0.80 - chestB.up[1] * 0.34 - chestB.right[1] * 0.28,
          -lFore[2] * 0.80 - chestB.up[2] * 0.34 - chestB.right[2] * 0.28,
        ], M3.neg(fwd));
        if (wpn.spin) {
          wDir = M3.rotAxis(wDir, chestB.right, wpn.spin);
          lWpnDir = M3.rotAxis(lWpnDir, chestB.right, -wpn.spin);
        }
      }
      wSide = M3.norm(M3.cross(wDir, chestB.up), chestB.right);
      wUp = M3.norm(M3.cross(wSide, wDir), chestB.up);
      const lSide = M3.norm(M3.cross(lWpnDir, chestB.up), chestB.right);
      lWpnUp = M3.norm(M3.cross(lSide, lWpnDir), chestB.up);

      wpnBase = M3.mad(rArm.end, wDir, -wpnLen * backFrac);
      wpnTip = M3.mad(rArm.end, wDir, wpnLen * fwdFrac);
      wpnMid = M3.lerp3(wpnBase, wpnTip, 0.5);

      lWpnLen = wpnLen;
      lWpnBase = M3.mad(lArm.end, lWpnDir, -lWpnLen * backFrac);
      lWpnTip = M3.mad(lArm.end, lWpnDir, lWpnLen * fwdFrac);
      lWpnMid = M3.lerp3(lWpnBase, lWpnTip, 0.5);
    } else {
      let grip;
      if (wpnHand === 'L') {
        grip = lArm.end;
      } else if (wpnHand === 'BOTH') {
        grip = M3.lerp3(lArm.end, rArm.end, isPole ? 0.52 : 0.65);
        if (wpn.useHandAxis) {
          const hd = M3.sub(rArm.end, lArm.end);
          if (M3.len(hd) > 0.12) {
            wDir = M3.norm(hd, wDir);
            wSide = M3.norm(M3.cross(wDir, up), right);
            wUp = M3.norm(M3.cross(wSide, wDir), up);
          }
        }
      } else {
        grip = rArm.end;
      }
      wpnBase = M3.mad(grip, wDir, -wpnLen * backFrac);
      wpnTip = M3.mad(grip, wDir, wpnLen * fwdFrac);
      wpnMid = M3.lerp3(wpnBase, wpnTip, 0.5);
    }

    return {
      pelvis,
      spine,
      chest,
      neck,
      head,
      lSh,
      lElb: lArm.mid,
      lHand: lArm.end,
      rSh,
      rElb: rArm.mid,
      rHand: rArm.end,
      lHip,
      lKnee: lLeg.mid,
      lFoot: lLeg.end,
      rHip,
      rKnee: rLeg.mid,
      rFoot: rLeg.end,
      wpnBase,
      wpnMid,
      wpnTip,
      fwd,
      right,
      up,
      scale: S,
      // Extended basis metadata for rendering & VFX
      headFwd: headB.fwd,
      headRight: headB.right,
      headUp: headB.up,
      chestFwd: chestB.fwd,
      chestRight: chestB.right,
      chestUp: chestB.up,
      pelvFwd: pelvB.fwd,
      pelvRight: pelvB.right,
      pelvUp: pelvB.up,
      wpnDir: wDir,
      wpnUp: wUp,
      wpnSide: wSide,
      wpnLen,
      wpnHand,
      wpnHidden: wpnHand === 'NONE',
      lWpnBase,
      lWpnMid,
      lWpnTip,
      lWpnDir,
      lWpnUp,
      lWpnLen,
      headR,
      kind,
      spiritRole,
      bulk: specBulk * userScale,
    };
  }

  // --- Sculptural Tapered 3D Limb Drawing Primitives ------------------------
  function drawTaperedLimb(ctx, glowCtx, pA, pB, rA, rB, style) {
    if (!pA.visible || !pB.visible) return;
    const dx = pB.x - pA.x;
    const dy = pB.y - pA.y;
    const segLen = Math.hypot(dx, dy);
    const raPx = Math.max(1.3, rA * pA.scale);
    const rbPx = Math.max(1.1, rB * pB.scale);

    // Foreshortened capsule (pointing straight toward/away from camera)
    if (segLen < 1.5) {
      const r = Math.max(raPx, rbPx);
      ctx.beginPath();
      ctx.arc(pA.x, pA.y, r, 0, M3.TAU);
      ctx.fillStyle = style.fill;
      ctx.fill();
      if (style.outline) {
        ctx.strokeStyle = style.outline;
        ctx.lineWidth = Math.max(1.35, r * 0.20);
        ctx.stroke();
      }
      return;
    }

    const ux = dx / segLen, uy = dy / segLen;
    const nx = -uy, ny = ux;
    const ang = Math.atan2(dy, dx);

    // Subtle athletic muscle curvature bulge along the limb mid-section
    const bulge = style.bulge != null ? style.bulge : 0.16;
    const mx = (pA.x + pB.x) * 0.5;
    const my = (pA.y + pB.y) * 0.5;
    const rMid = (raPx + rbPx) * 0.5 * (1 + bulge);

    const ax1 = pA.x + nx * raPx, ay1 = pA.y + ny * raPx;
    const ax2 = pA.x - nx * raPx, ay2 = pA.y - ny * raPx;
    const bx1 = pB.x + nx * rbPx, by1 = pB.y + ny * rbPx;
    const bx2 = pB.x - nx * rbPx, by2 = pB.y - ny * rbPx;
    const mx1 = mx + nx * rMid, my1 = my + ny * rMid;
    const mx2 = mx - nx * rMid, my2 = my - ny * rMid;

    ctx.beginPath();
    ctx.moveTo(ax1, ay1);
    ctx.quadraticCurveTo(mx1, my1, bx1, by1);
    ctx.arc(pB.x, pB.y, rbPx, ang + Math.PI * 0.5, ang - Math.PI * 0.5, true);
    ctx.quadraticCurveTo(mx2, my2, ax2, ay2);
    ctx.arc(pA.x, pA.y, raPx, ang - Math.PI * 0.5, ang + Math.PI * 0.5, true);
    ctx.closePath();

    // Stable upper-left directional screen key light (zero left-right jitter on vertical limbs!)
    const litDot = nx * (-0.55) + ny * (-0.835);
    const litSign = litDot >= 0 ? 1 : -1;
    const gx0 = litSign > 0 ? ax1 : ax2;
    const gy0 = litSign > 0 ? ay1 : ay2;
    const gx1 = litSign > 0 ? ax2 : ax1;
    const gy1 = litSign > 0 ? ay2 : ay1;

    const grad = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
    if (style.isCodexSplit) {
      // Codex: high-contrast deep slate-indigo core + crisp bright silver-white highlight half!
      grad.addColorStop(0, '#f6fbff');
      grad.addColorStop(0.25, style.highlight || '#eaf4ff');
      grad.addColorStop(0.32, '#293c63');
      grad.addColorStop(0.56, style.fill);
      grad.addColorStop(1, '#10182b');
    } else if (style.isClone) {
      // Phantom Clone: seamless pitch-black sumi-ink muscle core with subtle smoky crimson highlight (ZERO red joint seams!)
      grad.addColorStop(0, style.mid || '#18090c');
      grad.addColorStop(0.30, style.fill);
      grad.addColorStop(1, '#040307');
    } else {
      // Claude & Spirit: sculpted matte dark ink / gunmetal cel shading
      grad.addColorStop(0, style.mid || style.fill);
      grad.addColorStop(0.36, style.fill);
      grad.addColorStop(1, style.fill);
    }
    ctx.fillStyle = grad;
    ctx.fill();

    // Bold seamless core ink silhouette outline (dark ink for clones — zero wooden-puppet seams!)
    if (style.outline) {
      ctx.strokeStyle = style.outline;
      ctx.lineWidth = M3.clamp(raPx * 0.21, 1.35, 4.0);
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    // Combat Gods signature razor-sharp directional luminous rim edge
    if (style.rimCol && style.rimAlpha > 0.02) {
      const rxA = pA.x + nx * raPx * 0.93 * litSign;
      const ryA = pA.y + ny * raPx * 0.93 * litSign;
      const rxM = mx + nx * rMid * 0.93 * litSign;
      const ryM = my + ny * rMid * 0.93 * litSign;
      const rxB = pB.x + nx * rbPx * 0.93 * litSign;
      const ryB = pB.y + ny * rbPx * 0.93 * litSign;

      ctx.save();
      ctx.strokeStyle = style.rimCol;
      ctx.globalAlpha = M3.clamp((style.alpha || 1) * style.rimAlpha, 0, 1);
      ctx.lineWidth = M3.clamp(raPx * 0.15, 0.95, 2.9);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rxA, ryA);
      ctx.quadraticCurveTo(rxM, ryM, rxB, ryB);
      ctx.stroke();
      ctx.restore();

      if (glowCtx && style.glowAlpha > 0.02) {
        glowCtx.save();
        glowCtx.globalCompositeOperation = 'lighter';
        glowCtx.strokeStyle = style.rimCol;
        glowCtx.globalAlpha = M3.clamp((style.alpha || 1) * style.glowAlpha * 0.72, 0, 0.55);
        glowCtx.lineWidth = M3.clamp(raPx * 0.15, 1.0, 3.1);
        glowCtx.lineCap = 'round';
        glowCtx.beginPath();
        glowCtx.moveTo(rxA, ryA);
        glowCtx.quadraticCurveTo(rxM, ryM, rxB, ryB);
        glowCtx.stroke();
        glowCtx.restore();
      }
    }
  }

  // Sculpted tapered V-torso polygon (athletic broad chest -> crisp agile waist)
  function drawTorsoSegment(ctx, glowCtx, cam, J, style) {
    const pPelv = CAM3D.project(cam, J.pelvis);
    const pSp = CAM3D.project(cam, J.spine);
    const pCh = CAM3D.project(cam, J.chest);
    const pLSh = CAM3D.project(cam, J.lSh);
    const pRSh = CAM3D.project(cam, J.rSh);
    const pLHip = CAM3D.project(cam, J.lHip);
    const pRHip = CAM3D.project(cam, J.rHip);
    if (!pPelv.visible || !pCh.visible) return;

    const B = J.bulk;
    const sc = pCh.scale;

    // Athletic sculpted V-chest base wedge so torso has commanding martial-artist upper silhouette
    if (pLSh.visible && pRSh.visible && pLHip.visible && pRHip.visible) {
      const shSpan = Math.hypot(pRSh.x - pLSh.x, pRSh.y - pLSh.y);
      if (shSpan > 3.5) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pLSh.x, pLSh.y - 0.02 * sc * B);
        ctx.lineTo(pRSh.x, pRSh.y - 0.02 * sc * B);
        ctx.lineTo(M3.lerp(pRSh.x, pRHip.x, 0.70), M3.lerp(pRSh.y, pRHip.y, 0.70));
        ctx.lineTo(pPelv.x, pPelv.y);
        ctx.lineTo(M3.lerp(pLSh.x, pLHip.x, 0.70), M3.lerp(pLSh.y, pLHip.y, 0.70));
        ctx.closePath();
        ctx.fillStyle = style.fill;
        ctx.fill();
        if (style.outline) {
          ctx.strokeStyle = style.outline;
          ctx.lineWidth = M3.clamp(sc * 0.017, 1.35, 3.8);
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Spine core + sculpted upper chest taper (broad shoulders -> lean athletic waist)
    drawTaperedLimb(ctx, glowCtx, pPelv, pSp, 0.118 * B, 0.112 * B, style);
    drawTaperedLimb(ctx, glowCtx, pSp, pCh, 0.114 * B, 0.168 * B, Object.assign({}, style, { bulge: 0.18 }));

    // Broad athletic collarbone / shoulder bridge cleanly reading in 360° 3D
    if (pLSh.visible && pRSh.visible) {
      drawTaperedLimb(ctx, glowCtx, pLSh, pRSh, 0.092 * B, 0.092 * B, Object.assign({}, style, { bulge: 0.22 }));
    }

    // CODEX: Sleek bright silver-white (#eaf4ff) geometric chest armor accent over deep slate-indigo torso!
    if (J.kind === 'codex' && pLSh.visible && pRSh.visible) {
      const shMidX = (pLSh.x + pRSh.x) * 0.5;
      const shMidY = (pLSh.y + pRSh.y) * 0.5;
      const shDx = pRSh.x - pLSh.x;
      const shDy = pRSh.y - pLSh.y;
      const shLen = Math.hypot(shDx, shDy);
      const halfPlate = Math.max(0.065 * sc * B, shLen * 0.40);
      const ax = shLen > 2 ? shDx / shLen : 1;
      const ay = shLen > 2 ? shDy / shLen : 0;

      const pTLx = shMidX - ax * halfPlate;
      const pTLy = shMidY - ay * halfPlate - 0.03 * sc * B;
      const pTRx = shMidX + ax * halfPlate;
      const pTRy = shMidY + ay * halfPlate - 0.03 * sc * B;
      const pBLx = M3.lerp(pTLx, pSp.x, 0.62);
      const pBLy = M3.lerp(pTLy, pSp.y, 0.62);
      const pBRx = M3.lerp(pTRx, pSp.x, 0.62);
      const pBRy = M3.lerp(pTRy, pSp.y, 0.62);
      const pBotX = M3.lerp(shMidX, pSp.x, 0.94);
      const pBotY = M3.lerp(shMidY, pSp.y, 0.94);

      ctx.save();
      const cGrad = ctx.createLinearGradient(pTLx, pTLy, pBRx, pBotY);
      cGrad.addColorStop(0, '#ffffff');
      cGrad.addColorStop(0.55, '#eaf4ff');
      cGrad.addColorStop(1, '#c4daf4');

      ctx.beginPath();
      ctx.moveTo(pTLx, pTLy);
      ctx.lineTo(pTRx, pTRy);
      ctx.lineTo(pBRx, pBRy);
      ctx.lineTo(pBotX, pBotY);
      ctx.lineTo(pBLx, pBLy);
      ctx.closePath();
      ctx.fillStyle = cGrad;
      ctx.fill();
      ctx.strokeStyle = style.outline;
      ctx.lineWidth = M3.clamp(sc * 0.015, 1.25, 3.4);
      ctx.lineJoin = 'miter';
      ctx.stroke();

      // Razor-sharp electric cyan sternum accent V-line
      ctx.beginPath();
      ctx.moveTo(M3.lerp(pTLx, shMidX, 0.35), M3.lerp(pTLy, shMidY, 0.35) + 0.02 * sc);
      ctx.lineTo(pBotX, pBotY - 0.015 * sc);
      ctx.lineTo(M3.lerp(pTRx, shMidX, 0.35), M3.lerp(pTRy, shMidY, 0.35) + 0.02 * sc);
      ctx.strokeStyle = style.rimCol;
      ctx.lineWidth = M3.clamp(sc * 0.011, 1.0, 2.6);
      ctx.stroke();
      ctx.restore();
    }

    // SPIRIT SUB-AGENTS: Distinct per-role chest silhouette sharing Codex's dark gunmetal-indigo + icy-cyan motif
    if (J.kind === 'spirit' && pLSh.visible && pRSh.visible && pLHip.visible && pRHip.visible) {
      const role = J.spiritRole || 'breaker';
      const shMidX = (pLSh.x + pRSh.x) * 0.5;
      const shMidY = (pLSh.y + pRSh.y) * 0.5;

      ctx.save();
      if (role === 'twinblade') {
        // #2 Twin-Blade Striker: lean agile ninja vest + razor-thin cyan X-harness (zero bulky armor!)
        const xL0 = M3.lerp(pLSh.x, shMidX, 0.25), yL0 = M3.lerp(pLSh.y, shMidY, 0.25);
        const xR0 = M3.lerp(pRSh.x, shMidX, 0.25), yR0 = M3.lerp(pRSh.y, shMidY, 0.25);
        const xL1 = M3.lerp(pLHip.x, pPelv.x, 0.30), yL1 = M3.lerp(pLHip.y, pPelv.y, 0.30);
        const xR1 = M3.lerp(pRHip.x, pPelv.x, 0.30), yR1 = M3.lerp(pRHip.y, pPelv.y, 0.30);
        ctx.strokeStyle = style.rimCol;
        ctx.lineWidth = M3.clamp(sc * 0.011, 0.9, 2.4);
        ctx.beginPath();
        ctx.moveTo(xL0, yL0); ctx.lineTo(xR1, yR1);
        ctx.moveTo(xR0, yR0); ctx.lineTo(xL1, yL1);
        ctx.stroke();
      } else if (role === 'lancer') {
        // #4 Lancer: sleek narrow aerodynamic chest plate + crisp vertical cyan rail spine
        ctx.beginPath();
        ctx.moveTo(M3.lerp(pLSh.x, shMidX, 0.32), pLSh.y - 0.02 * sc * B);
        ctx.lineTo(M3.lerp(pRSh.x, shMidX, 0.32), pRSh.y - 0.02 * sc * B);
        ctx.lineTo(pSp.x, pSp.y + 0.05 * sc * B);
        ctx.closePath();
        ctx.fillStyle = '#141c2e';
        ctx.fill();
        ctx.strokeStyle = style.outline;
        ctx.lineWidth = M3.clamp(sc * 0.014, 1.2, 3.2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(shMidX, shMidY - 0.02 * sc);
        ctx.lineTo(pSp.x, pSp.y + 0.03 * sc);
        ctx.strokeStyle = style.rimCol;
        ctx.lineWidth = M3.clamp(sc * 0.012, 1.0, 2.6);
        ctx.stroke();
      } else {
        // #1 Shield Vanguard & #3 Breaker: crisp geometric faceted dark gunmetal V-cuirass + cyan chevron
        const plateInset = role === 'shield' ? 0.04 : 0.06;
        ctx.beginPath();
        ctx.moveTo(pLSh.x, pLSh.y - 0.045 * sc * B);
        ctx.lineTo(pRSh.x, pRSh.y - 0.045 * sc * B);
        ctx.lineTo(M3.lerp(pRSh.x, pSp.x, 0.72), M3.lerp(pRSh.y, pSp.y, 0.72));
        ctx.lineTo(pSp.x, pSp.y + plateInset * sc * B);
        ctx.lineTo(M3.lerp(pLSh.x, pSp.x, 0.72), M3.lerp(pLSh.y, pSp.y, 0.72));
        ctx.closePath();
        const sGrad = ctx.createLinearGradient(pLSh.x, pLSh.y, pRSh.x, pSp.y);
        sGrad.addColorStop(0, '#222d44');
        sGrad.addColorStop(0.45, '#121826');
        sGrad.addColorStop(1, '#090c14');
        ctx.fillStyle = sGrad;
        ctx.fill();
        ctx.strokeStyle = style.outline;
        ctx.lineWidth = M3.clamp(sc * 0.016, 1.3, 3.6);
        ctx.lineJoin = 'miter';
        ctx.stroke();

        // Crisp razor-thin cyan chest chevron sigil
        ctx.beginPath();
        ctx.moveTo(M3.lerp(pLSh.x, shMidX, 0.42), M3.lerp(pLSh.y, shMidY, 0.42) + 0.025 * sc);
        ctx.lineTo(shMidX, pSp.y - 0.015 * sc);
        ctx.lineTo(M3.lerp(pRSh.x, shMidX, 0.42), M3.lerp(pRSh.y, shMidY, 0.42) + 0.025 * sc);
        ctx.strokeStyle = style.rimCol;
        ctx.lineWidth = M3.clamp(sc * 0.012, 1.0, 2.6);
        ctx.stroke();

        if (glowCtx) {
          glowCtx.save();
          glowCtx.globalCompositeOperation = 'lighter';
          glowCtx.globalAlpha = M3.clamp((style.alpha || 1) * 0.36, 0, 0.42);
          glowCtx.strokeStyle = style.rimCol;
          glowCtx.lineWidth = M3.clamp(sc * 0.011, 0.9, 2.6);
          glowCtx.beginPath();
          glowCtx.moveTo(M3.lerp(pLSh.x, shMidX, 0.42), M3.lerp(pLSh.y, shMidY, 0.42) + 0.025 * sc);
          glowCtx.lineTo(shMidX, pSp.y - 0.015 * sc);
          glowCtx.lineTo(M3.lerp(pRSh.x, shMidX, 0.42), M3.lerp(pRSh.y, shMidY, 0.42) + 0.025 * sc);
          glowCtx.stroke();
          glowCtx.restore();
        }
      }
      ctx.restore();
    }
  }

  // Spirit Sub-Agent Role-Specific Shoulder / Collar Plates ('shield' | 'breaker' | 'lancer')
  function drawPauldron(ctx, glowCtx, cam, sh3, chestRight, chestUp, sideSign, scale, style, role) {
    const r = role || 'shield';
    if (r === 'twinblade') return;

    if (r === 'lancer') {
      // #4 Lancer: sleek narrow swept aerodynamic shoulder trim vane (compact, agile)
      const a0 = CAM3D.project(cam, M3.mad(sh3, chestUp, 0.07 * scale));
      const a1 = CAM3D.project(cam, M3.mad(M3.mad(sh3, chestRight, sideSign * 0.19 * scale), chestUp, 0.14 * scale));
      const a2 = CAM3D.project(cam, M3.mad(M3.mad(sh3, chestRight, sideSign * 0.15 * scale), chestUp, -0.02 * scale));
      const a3 = CAM3D.project(cam, M3.mad(sh3, chestUp, -0.04 * scale));
      if (!a0.visible || !a1.visible || !a2.visible || !a3.visible) return;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.lineTo(a3.x, a3.y);
      ctx.closePath();
      ctx.fillStyle = '#151e33';
      ctx.fill();
      ctx.strokeStyle = style.outline;
      ctx.lineWidth = M3.clamp(a0.scale * 0.014, 1.2, 3.0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y);
      ctx.strokeStyle = style.rimCol;
      ctx.lineWidth = M3.clamp(a0.scale * 0.010, 0.9, 2.2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (r === 'breaker') {
      // #3 Breaker: crisp angular collar-fin + sharp faceted heavy shoulder armor
      const c0 = CAM3D.project(cam, M3.mad(M3.mad(sh3, chestRight, -sideSign * 0.04 * scale), chestUp, 0.16 * scale));
      const c1 = CAM3D.project(cam, M3.mad(M3.mad(sh3, chestRight, sideSign * 0.14 * scale), chestUp, 0.19 * scale));
      const c2 = CAM3D.project(cam, M3.mad(M3.mad(sh3, chestRight, sideSign * 0.28 * scale), chestUp, 0.04 * scale));
      const c3 = CAM3D.project(cam, M3.mad(M3.mad(sh3, chestRight, sideSign * 0.21 * scale), chestUp, -0.10 * scale));
      const c4 = CAM3D.project(cam, M3.mad(sh3, chestUp, -0.06 * scale));
      if (!c0.visible || !c1.visible || !c2.visible || !c3.visible || !c4.visible) return;
      const lineW = M3.clamp(c0.scale * 0.015, 1.3, 3.4);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(c0.x, c0.y); ctx.lineTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y); ctx.lineTo(c4.x, c4.y);
      ctx.closePath();
      const bGrad = ctx.createLinearGradient(c1.x, c1.y, c3.x, c3.y);
      bGrad.addColorStop(0, '#25334d');
      bGrad.addColorStop(0.55, '#121928');
      bGrad.addColorStop(1, '#090c14');
      ctx.fillStyle = bGrad;
      ctx.fill();
      ctx.strokeStyle = style.outline;
      ctx.lineWidth = lineW;
      ctx.lineJoin = 'miter';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(c0.x, c0.y); ctx.lineTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y);
      ctx.strokeStyle = style.rimCol;
      ctx.lineWidth = M3.clamp(c0.scale * 0.010, 0.9, 2.3);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // #1 Shield Vanguard: broader crisp 2-tier geometric dark gunmetal shoulder plates
    const u0 = CAM3D.project(cam, M3.mad(sh3, chestUp, 0.10 * scale));
    const u1 = CAM3D.project(cam, M3.mad(M3.mad(sh3, chestRight, sideSign * 0.19 * scale), chestUp, 0.14 * scale));
    const u2 = CAM3D.project(cam, M3.mad(M3.mad(sh3, chestRight, sideSign * 0.30 * scale), chestUp, 0.05 * scale));
    const u3 = CAM3D.project(cam, M3.mad(M3.mad(sh3, chestRight, sideSign * 0.25 * scale), chestUp, -0.06 * scale));
    const u4 = CAM3D.project(cam, M3.mad(sh3, chestUp, -0.05 * scale));
    const l1 = CAM3D.project(cam, M3.mad(M3.mad(sh3, chestRight, sideSign * 0.25 * scale), chestUp, -0.05 * scale));
    const l2 = CAM3D.project(cam, M3.mad(M3.mad(sh3, chestRight, sideSign * 0.21 * scale), chestUp, -0.15 * scale));
    const l3 = CAM3D.project(cam, M3.mad(sh3, chestUp, -0.13 * scale));
    if (!u0.visible || !u1.visible || !u2.visible || !u3.visible || !u4.visible) return;

    const lineW = M3.clamp(u0.scale * 0.015, 1.3, 3.4);

    ctx.save();
    if (l1.visible && l2.visible && l3.visible) {
      ctx.beginPath();
      ctx.moveTo(u4.x, u4.y);
      ctx.lineTo(l1.x, l1.y);
      ctx.lineTo(l2.x, l2.y);
      ctx.lineTo(l3.x, l3.y);
      ctx.closePath();
      ctx.fillStyle = '#0c101b';
      ctx.fill();
      ctx.strokeStyle = style.outline;
      ctx.lineWidth = lineW;
      ctx.lineJoin = 'miter';
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(u0.x, u0.y);
    ctx.lineTo(u1.x, u1.y);
    ctx.lineTo(u2.x, u2.y);
    ctx.lineTo(u3.x, u3.y);
    ctx.lineTo(u4.x, u4.y);
    ctx.closePath();
    const pGrad = ctx.createLinearGradient(u1.x, u1.y, u3.x, u3.y);
    pGrad.addColorStop(0, '#243047');
    pGrad.addColorStop(0.5, '#121826');
    pGrad.addColorStop(1, '#090c14');
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.strokeStyle = style.outline;
    ctx.lineWidth = lineW;
    ctx.lineJoin = 'miter';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(u0.x, u0.y);
    ctx.lineTo(u1.x, u1.y);
    ctx.lineTo(u2.x, u2.y);
    ctx.strokeStyle = style.rimCol;
    ctx.lineWidth = M3.clamp(u0.scale * 0.010, 0.9, 2.3);
    ctx.stroke();
    ctx.restore();

    if (glowCtx) {
      glowCtx.save();
      glowCtx.globalCompositeOperation = 'lighter';
      glowCtx.globalAlpha = M3.clamp((style.alpha || 1) * 0.30, 0, 0.36);
      glowCtx.strokeStyle = style.rimCol;
      glowCtx.lineWidth = M3.clamp(u0.scale * 0.010, 0.9, 2.4);
      glowCtx.beginPath();
      glowCtx.moveTo(u0.x, u0.y);
      glowCtx.lineTo(u1.x, u1.y);
      glowCtx.lineTo(u2.x, u2.y);
      glowCtx.stroke();
      glowCtx.restore();
    }
  }

  // Dynamic sculpted foot wedge
  function drawFoot(ctx, cam, foot3, fwd, up, scale, style) {
    const heel = CAM3D.project(cam, M3.mad(foot3, fwd, -0.05 * scale));
    const toe = CAM3D.project(cam, M3.mad(foot3, fwd, 0.16 * scale));
    if (!heel.visible || !toe.visible) return;
    drawTaperedLimb(ctx, null, heel, toe, 0.044 * scale, 0.026 * scale, Object.assign({}, style, { bulge: 0.05, rimAlpha: 0.2 }));
  }

  // --- Expressive Head, Spirit Crested Helm & 3D Anime Eye-Streak Flares ----
  function drawHeadAndEyes(ctx, glowCtx, cam, J, st, style, t) {
    const pHead = CAM3D.project(cam, J.head);
    const pTop = CAM3D.project(cam, M3.mad(J.head, J.headUp, J.headR));
    if (!pHead.visible) return;

    const rPx = Math.max(2.8, J.headR * pHead.scale);
    // Project 3D head tilt angle (tracks headPitch + headRoll + spinePitch dynamically)
    const tdx = pTop.x - pHead.x;
    const tdy = pTop.y - pHead.y;
    const tLen = Math.hypot(tdx, tdy);
    const headTilt = tLen > 1e-3 ? Math.atan2(tdy, tdx) + Math.PI * 0.5 : 0;

    // Sleeker elongated athletic anime martial-artist oval (rx: 0.88, ry: 1.08)
    const rx = rPx * (J.kind === 'spirit' ? 0.90 : 0.88);
    const ry = rPx * 1.08;

    // Compute local horizontal facing sign in head-tilted screen space (for back-swept hair-crest)
    const pFwdRef = CAM3D.project(cam, M3.mad(J.head, J.headFwd, J.headR * 1.4));
    const fdx = pFwdRef.x - pHead.x;
    const fdy = pFwdRef.y - pHead.y;
    const cT = Math.cos(-headTilt), sT = Math.sin(-headTilt);
    const localFwdX = fdx * cT - fdy * sT;
    const backSign = localFwdX >= 0 ? -1 : 1;

    ctx.save();
    ctx.translate(pHead.x, pHead.y);
    ctx.rotate(headTilt);

    // 1) Codex swept-back dark hair-crest silhouette behind head crown (pops in daylight & domain!)
    if (J.kind === 'codex') {
      ctx.save();
      ctx.globalAlpha = M3.clamp(style.alpha || 1, 0, 1);
      ctx.fillStyle = '#0d162c';
      ctx.strokeStyle = '#050812';
      ctx.lineWidth = M3.clamp(rPx * 0.10, 1.0, 2.6);
      ctx.lineJoin = 'round';

      // Angular anime martial-artist swept crown spikes flowing opposite head facing
      ctx.beginPath();
      ctx.moveTo(backSign * rx * 0.10, -ry * 0.96);
      ctx.quadraticCurveTo(backSign * rx * 0.85, -ry * 1.18, backSign * rx * 1.42, -ry * 0.92);
      ctx.lineTo(backSign * rx * 1.05, -ry * 0.56);
      ctx.lineTo(backSign * rx * 1.48, -ry * 0.44);
      ctx.lineTo(backSign * rx * 0.94, -ry * 0.14);
      ctx.lineTo(backSign * rx * 1.24, ry * 0.08);
      ctx.quadraticCurveTo(backSign * rx * 0.72, ry * 0.16, backSign * rx * 0.48, -ry * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Razor-thin electric cyan glint along upper hair-crest ridge
      ctx.beginPath();
      ctx.moveTo(backSign * rx * 0.15, -ry * 0.95);
      ctx.quadraticCurveTo(backSign * rx * 0.82, -ry * 1.14, backSign * rx * 1.38, -ry * 0.91);
      ctx.strokeStyle = style.rimCol;
      ctx.lineWidth = M3.clamp(rPx * 0.075, 0.8, 2.0);
      ctx.stroke();
      ctx.restore();
    }

    // 2) Head base silhouette + sculpted directional fill
    if (J.kind === 'codex') {
      // Codex: crisp silver-white head with cool slate cel underside & bold dark ink outline
      const gCodex = ctx.createRadialGradient(-rx * 0.26, -ry * 0.32, rx * 0.10, 0, 0, ry * 1.14);
      gCodex.addColorStop(0, style.headMid || '#ffffff');
      gCodex.addColorStop(0.62, style.headFill || '#eef5ff');
      gCodex.addColorStop(0.92, style.headShade || '#a4bcdb');
      gCodex.addColorStop(1, '#7e97bd');

      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, M3.TAU);
      ctx.fillStyle = gCodex;
      ctx.fill();

      ctx.strokeStyle = style.outline;
      ctx.lineWidth = M3.clamp(rPx * 0.16, 1.4, 3.8);
      ctx.stroke();
    } else {
      // Claude, Phantom Clone & Spirit: seamless pitch-black sumi-ink / gunmetal head with dark ink outline
      const g = ctx.createRadialGradient(-rx * 0.28, -ry * 0.30, rx * 0.10, 0, 0, ry * 1.12);
      g.addColorStop(0, style.mid);
      g.addColorStop(0.56, style.fill);
      g.addColorStop(1, style.isClone ? '#030206' : style.fill);

      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, M3.TAU);
      ctx.fillStyle = g;
      ctx.fill();

      ctx.strokeStyle = style.outline;
      ctx.lineWidth = M3.clamp(rPx * 0.16, 1.4, 3.8);
      ctx.stroke();
    }

    // Crisp directional rim-light arc along upper-back edge
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.93, ry * 0.93, 0, -Math.PI * 0.85, Math.PI * 0.12);
    ctx.strokeStyle = style.rimCol;
    ctx.globalAlpha = M3.clamp((style.alpha || 1) * 0.72, 0, 1);
    ctx.lineWidth = M3.clamp(rPx * 0.085, 0.9, 2.5);
    ctx.stroke();

    // 3) Claude & Clone iconic vermilion headband wrap across upper forehead
    if (J.kind === 'claude' || J.kind === 'clone') {
      ctx.globalAlpha = M3.clamp(style.alpha || 1, 0, 1);
      ctx.beginPath();
      ctx.moveTo(-rx * 0.95, -ry * 0.34);
      ctx.quadraticCurveTo(0, -ry * 0.21, rx * 0.95, -ry * 0.34);
      ctx.lineTo(rx * 0.91, -ry * 0.13);
      ctx.quadraticCurveTo(0, -ry * 0.01, -rx * 0.91, -ry * 0.13);
      ctx.closePath();
      ctx.fillStyle = style.accentCol;
      ctx.fill();
      ctx.strokeStyle = '#080507';
      ctx.lineWidth = M3.clamp(rPx * 0.055, 0.7, 1.6);
      ctx.stroke();
    }

    // 4) Codex sleek dark midnight-indigo brow circlet + thin electric-cyan trim
    if (J.kind === 'codex') {
      ctx.globalAlpha = M3.clamp(style.alpha || 1, 0, 1);
      ctx.beginPath();
      ctx.moveTo(-rx * 0.95, -ry * 0.36);
      ctx.quadraticCurveTo(0, -ry * 0.22, rx * 0.95, -ry * 0.36);
      ctx.lineTo(rx * 0.91, -ry * 0.17);
      ctx.quadraticCurveTo(0, -ry * 0.05, -rx * 0.91, -ry * 0.17);
      ctx.closePath();
      ctx.fillStyle = '#0e1730';
      ctx.fill();
      ctx.strokeStyle = '#050914';
      ctx.lineWidth = M3.clamp(rPx * 0.05, 0.7, 1.5);
      ctx.stroke();

      // Razor-thin cyan fillet along lower edge of brow circlet
      ctx.beginPath();
      ctx.moveTo(-rx * 0.88, -ry * 0.17);
      ctx.quadraticCurveTo(0, -ry * 0.05, rx * 0.88, -ry * 0.17);
      ctx.strokeStyle = style.rimCol;
      ctx.lineWidth = M3.clamp(rPx * 0.065, 0.8, 1.9);
      ctx.stroke();
    }

    // 5) Spirit Sub-Agent Role-Specific Helmet Silhouettes & Visor Styling!
    if (J.kind === 'spirit') {
      const role = J.spiritRole || 'breaker';
      ctx.globalAlpha = M3.clamp(style.alpha || 1, 0, 1);
      const hLineW = M3.clamp(rPx * 0.10, 1.1, 2.6);

      // Deep dark armored visor recess across eye line so cyan slit/bar pops cleanly!
      ctx.beginPath();
      ctx.moveTo(-rx * 0.88, -ry * 0.20);
      ctx.lineTo(rx * 0.88, -ry * 0.20);
      ctx.lineTo(rx * 0.76, ry * 0.20);
      ctx.lineTo(0, ry * 0.28);
      ctx.lineTo(-rx * 0.76, ry * 0.20);
      ctx.closePath();
      ctx.fillStyle = '#04060c';
      ctx.fill();

      if (role === 'shield') {
        // #1 Shield Vanguard: sturdy angular flat-topped helm + flat horizontal cyan visor-brow!
        ctx.beginPath();
        ctx.moveTo(-rx * 0.98, -ry * 0.28);
        ctx.lineTo(-rx * 0.82, -ry * 0.98);
        ctx.lineTo(rx * 0.82, -ry * 0.98);
        ctx.lineTo(rx * 0.98, -ry * 0.28);
        ctx.lineTo(rx * 0.88, -ry * 0.16);
        ctx.lineTo(-rx * 0.88, -ry * 0.16);
        ctx.closePath();
        ctx.fillStyle = '#182236';
        ctx.fill();
        ctx.strokeStyle = style.outline;
        ctx.lineWidth = hLineW;
        ctx.lineJoin = 'miter';
        ctx.stroke();

        // Crisp flat horizontal cyan tactical visor-brow accent
        ctx.beginPath();
        ctx.moveTo(-rx * 0.84, -ry * 0.22);
        ctx.lineTo(rx * 0.84, -ry * 0.22);
        ctx.strokeStyle = style.rimCol;
        ctx.lineWidth = M3.clamp(rPx * 0.11, 1.2, 3.0);
        ctx.lineCap = 'round';
        ctx.stroke();
      } else if (role === 'twinblade') {
        // #2 Twin-Blade Striker: sleek aerodynamic assassin cowl with small swept cheek-wings (zero bulky horns!)
        ctx.beginPath();
        ctx.moveTo(-rx * 0.92, -ry * 0.24);
        ctx.lineTo(0, -ry * 0.12);
        ctx.lineTo(rx * 0.92, -ry * 0.24);
        ctx.lineTo(rx * 0.86, -ry * 0.50);
        ctx.lineTo(0, -ry * 0.36);
        ctx.lineTo(-rx * 0.86, -ry * 0.50);
        ctx.closePath();
        ctx.fillStyle = '#151e30';
        ctx.fill();
        ctx.strokeStyle = style.outline;
        ctx.lineWidth = hLineW * 0.85;
        ctx.stroke();

        // Compact sleek swept rear ninja cowl tab
        ctx.beginPath();
        ctx.moveTo(backSign * rx * 0.40, -ry * 0.84);
        ctx.lineTo(backSign * rx * 1.18, -ry * 0.72);
        ctx.lineTo(backSign * rx * 0.82, -ry * 0.28);
        ctx.closePath();
        ctx.fillStyle = '#121a2b';
        ctx.fill();
        ctx.strokeStyle = style.rimCol;
        ctx.lineWidth = M3.clamp(rPx * 0.055, 0.75, 1.7);
        ctx.stroke();
      } else if (role === 'lancer') {
        // #4 Lancer: sleek narrow aerodynamic helm + tall sleek narrow vertical rear head fin-crest!
        ctx.beginPath();
        ctx.moveTo(-rx * 0.92, -ry * 0.24);
        ctx.lineTo(0, -ry * 0.10);
        ctx.lineTo(rx * 0.92, -ry * 0.24);
        ctx.lineTo(rx * 0.84, -ry * 0.56);
        ctx.lineTo(0, -ry * 0.44);
        ctx.lineTo(-rx * 0.84, -ry * 0.56);
        ctx.closePath();
        ctx.fillStyle = '#162033';
        ctx.fill();
        ctx.strokeStyle = style.outline;
        ctx.lineWidth = hLineW;
        ctx.stroke();

        // Tall sleek narrow vertical rear head fin-crest (sweeps sharply up & back!)
        ctx.beginPath();
        ctx.moveTo(backSign * rx * 0.04, -ry * 0.92);
        ctx.lineTo(backSign * rx * 0.96, -ry * 2.28);
        ctx.lineTo(backSign * rx * 0.68, -ry * 0.88);
        ctx.lineTo(backSign * rx * 0.92, -ry * 0.34);
        ctx.lineTo(backSign * rx * 0.32, -ry * 0.62);
        ctx.closePath();
        ctx.fillStyle = '#131d32';
        ctx.fill();
        ctx.strokeStyle = style.outline;
        ctx.lineWidth = hLineW;
        ctx.lineJoin = 'miter';
        ctx.stroke();

        // Razor electric-cyan leading edge on vertical sniper fin
        ctx.beginPath();
        ctx.moveTo(backSign * rx * 0.06, -ry * 0.90);
        ctx.lineTo(backSign * rx * 0.96, -ry * 2.26);
        ctx.strokeStyle = style.rimCol;
        ctx.lineWidth = M3.clamp(rPx * 0.065, 0.85, 2.0);
        ctx.stroke();
      } else {
        // #3 Breaker: angular visor brow + swept twin sharp V-horn head fins!
        ctx.beginPath();
        ctx.moveTo(-rx * 0.96, -ry * 0.26);
        ctx.lineTo(0, -ry * 0.08);
        ctx.lineTo(rx * 0.96, -ry * 0.26);
        ctx.lineTo(rx * 0.92, -ry * 0.56);
        ctx.lineTo(0, -ry * 0.42);
        ctx.lineTo(-rx * 0.92, -ry * 0.56);
        ctx.closePath();
        ctx.fillStyle = '#192235';
        ctx.fill();
        ctx.strokeStyle = style.outline;
        ctx.lineWidth = hLineW;
        ctx.lineJoin = 'miter';
        ctx.stroke();

        // Swept twin sharp V-horn head fins
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(sgn * rx * 0.44, -ry * 0.60);
          ctx.lineTo(sgn * rx * 1.14, -ry * 1.04);
          ctx.lineTo(sgn * rx * 1.38, -ry * 1.94);
          ctx.lineTo(sgn * rx * 0.84, -ry * 1.24);
          ctx.lineTo(sgn * rx * 0.22, -ry * 0.88);
          ctx.closePath();
          ctx.fillStyle = '#0d121d';
          ctx.fill();
          ctx.strokeStyle = style.outline;
          ctx.lineWidth = hLineW;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(sgn * rx * 0.48, -ry * 0.62);
          ctx.lineTo(sgn * rx * 1.14, -ry * 1.04);
          ctx.lineTo(sgn * rx * 1.38, -ry * 1.94);
          ctx.strokeStyle = style.rimCol;
          ctx.lineWidth = M3.clamp(rPx * 0.065, 0.85, 2.0);
          ctx.stroke();
        }
      }
    }

    ctx.restore();

    // --- 3D Projected Anime Eye-Slit & Sharp Trailing Light Streak ----------
    const toCam = M3.norm(M3.sub(cam.pos, J.head), [0, 0, 1]);
    const faceDot = M3.dot(J.headFwd, toCam);
    const eyeFlare = M3.clamp(st.pose && st.pose.eyeFlare != null ? st.pose.eyeFlare : 0.35, 0, 1.5);

    if (faceDot > -0.22 && (eyeFlare > 0.04 || J.kind === 'spirit')) {
      const vis = M3.smooth(-0.22, 0.18, faceDot);
      const effFlare = J.kind === 'spirit' ? Math.max(0.70, eyeFlare) : eyeFlare;
      const eyeCol = st.eyeCol || style.eyeCol;
      const eyeCore = style.eyeCore;

      // Place eyes accurately on front hemisphere of the 3D head
      // Spirit Warriors ALWAYS show 2 piercing razor-sharp cyan eye slits!
      const eyeOffsets = J.kind === 'spirit'
        ? [-0.28, 0.28]
        : (Math.abs(faceDot) > 0.62 ? [-0.25, 0.25] : [M3.dot(J.headRight, toCam) >= 0 ? 0.20 : -0.20]);

      let sweepX = pFwdRef.x - pHead.x;
      let sweepY = pFwdRef.y - pHead.y;
      const sLen = Math.hypot(sweepX, sweepY);
      if (sLen > 1e-3) { sweepX /= sLen; sweepY /= sLen; } else { sweepX = 1; sweepY = 0; }
      const perpX = -sweepY, perpY = sweepX;

      // Project head-right onto screen so front-facing eyes & Spirit V-slits align cleanly
      const pRightRef = CAM3D.project(cam, M3.mad(J.head, J.headRight, J.headR));
      let rAxisX = pRightRef.x - pHead.x;
      let rAxisY = pRightRef.y - pHead.y;
      const rAxisL = Math.hypot(rAxisX, rAxisY);
      if (rAxisL > 1e-3) { rAxisX /= rAxisL; rAxisY /= rAxisL; } else { rAxisX = 1; rAxisY = 0; }
      const uAxisX = -rAxisY, uAxisY = rAxisX;

      for (let ei = 0; ei < eyeOffsets.length; ei++) {
        const off = eyeOffsets[ei];
        const eye3 = [
          J.head[0] + J.headFwd[0] * (J.headR * 0.78) + J.headRight[0] * (J.headR * off) + J.headUp[0] * (J.headR * 0.05),
          J.head[1] + J.headFwd[1] * (J.headR * 0.78) + J.headRight[1] * (J.headR * off) + J.headUp[1] * (J.headR * 0.05),
          J.head[2] + J.headFwd[2] * (J.headR * 0.78) + J.headRight[2] * (J.headR * off) + J.headUp[2] * (J.headR * 0.05),
        ];
        const pe = CAM3D.project(cam, eye3);
        if (!pe.visible) continue;

        // Determine crisp slit axis: front-facing / Spirit uses fierce angled V-slit along brow;
        // profile uses sleek forward-pointing anime eye slit along sweep vector
        const useBrowAxis = (J.kind === 'spirit') || (Math.abs(faceDot) > 0.62);
        let exDirX, exDirY;
        if (useBrowAxis) {
          // Predatory inward-downward V-brow angle (outer corner higher, bridge corner lower)
          const side = off >= 0 ? 1 : -1;
          const slant = J.kind === 'spirit'
            ? (J.spiritRole === 'shield' ? 0.0 : (J.spiritRole === 'lancer' ? 0.05 : 0.26))
            : 0.16;
          exDirX = rAxisX * side - uAxisX * slant;
          exDirY = rAxisY * side - uAxisY * slant;
          const el = Math.hypot(exDirX, exDirY) || 1;
          exDirX /= el; exDirY /= el;
        } else {
          exDirX = sweepX;
          exDirY = sweepY;
        }
        const eyDirX = -exDirY, eyDirY = exDirX;

        // Compact, razor-narrow pointed glowing anime eye-slit on C.fg (never a giant round orb!)
        const ew = rPx * (J.kind === 'spirit' ? 0.20 : (0.19 + 0.05 * effFlare));
        const eh = rPx * (J.kind === 'spirit' ? 0.042 : (0.040 + 0.018 * effFlare));

        ctx.save();
        ctx.globalAlpha = M3.clamp((style.alpha || 1) * vis, 0, 1);

        // On Codex's crisp silver-white face, paint a tight dark lash/socket frame so cyan eye pops in daylight!
        if (J.kind === 'codex') {
          ctx.beginPath();
          ctx.moveTo(pe.x - exDirX * ew * 1.18, pe.y - exDirY * ew * 1.18);
          ctx.lineTo(pe.x + eyDirX * eh * 1.65, pe.y + eyDirY * eh * 1.65);
          ctx.lineTo(pe.x + exDirX * ew * 1.24, pe.y + exDirY * ew * 1.24);
          ctx.lineTo(pe.x - eyDirX * eh * 1.45, pe.y - eyDirY * eh * 1.45);
          ctx.closePath();
          ctx.fillStyle = '#091022';
          ctx.fill();
        }

        // Sharp narrow pointed eye-slit polygon
        ctx.beginPath();
        ctx.moveTo(pe.x - exDirX * ew * 0.92, pe.y - exDirY * ew * 0.92);
        ctx.lineTo(pe.x + eyDirX * eh, pe.y + eyDirY * eh);
        ctx.lineTo(pe.x + exDirX * ew * 1.10, pe.y + exDirY * ew * 1.10);
        ctx.lineTo(pe.x - eyDirX * eh * 0.85, pe.y - eyDirY * eh * 0.85);
        ctx.closePath();
        ctx.fillStyle = eyeCore;
        ctx.fill();
        ctx.strokeStyle = eyeCol;
        ctx.lineWidth = M3.clamp(rPx * 0.055, 0.8, 1.9);
        ctx.stroke();
        ctx.restore();

        // Thin, razor-sharp trailing anime light streak on C.glowF (zero blurry face-covering orb!)
        if (glowCtx && effFlare > 0.18) {
          const pulse = 0.92 + 0.08 * Math.sin(t * 28 + ei * 1.7);
          // Trail sweeps predominantly backward along -sweep (or outward along brow on front-facing Spirit)
          let trX = useBrowAxis ? exDirX : -sweepX;
          let trY = useBrowAxis ? exDirY : -sweepY;
          if (!useBrowAxis) {
            // Subtle upward anime wind-swept eye-trail angle
            trY -= 0.14;
            const tl = Math.hypot(trX, trY) || 1;
            trX /= tl; trY /= tl;
          }
          const tpX = -trY, tpY = trX;

          const trailLen = rPx * (J.kind === 'spirit' ? (0.55 + 0.75 * effFlare) : (0.65 + 1.80 * effFlare)) * pulse;
          const frontLen = rPx * (0.20 + 0.45 * effFlare) * pulse;
          const streakW = M3.clamp(rPx * (0.022 + 0.022 * effFlare), 0.85, 2.6);

          glowCtx.save();
          glowCtx.globalCompositeOperation = 'lighter';
          glowCtx.globalAlpha = M3.clamp((style.alpha || 1) * vis * (0.32 + 0.34 * effFlare), 0, 0.68);

          // Razor-thin tapered anime eye-streak lance
          glowCtx.beginPath();
          glowCtx.moveTo(pe.x - trX * frontLen, pe.y - trY * frontLen);
          glowCtx.lineTo(pe.x + tpX * streakW, pe.y + tpY * streakW);
          glowCtx.lineTo(pe.x + trX * trailLen, pe.y + trY * trailLen);
          glowCtx.lineTo(pe.x - tpX * streakW, pe.y - tpY * streakW);
          glowCtx.closePath();
          glowCtx.fillStyle = eyeCol;
          glowCtx.fill();

          // Hot pinpoint core thread
          glowCtx.beginPath();
          glowCtx.moveTo(pe.x - trX * frontLen * 0.65, pe.y - trY * frontLen * 0.65);
          glowCtx.lineTo(pe.x + tpX * streakW * 0.42, pe.y + tpY * streakW * 0.42);
          glowCtx.lineTo(pe.x + trX * trailLen * 0.52, pe.y + trY * trailLen * 0.52);
          glowCtx.lineTo(pe.x - tpX * streakW * 0.42, pe.y - tpY * streakW * 0.42);
          glowCtx.closePath();
          glowCtx.fillStyle = eyeCore;
          glowCtx.fill();

          // Whisper-thin pinpoint glint spark only at extreme peak flare
          if (effFlare > 0.82 && J.kind !== 'spirit') {
            const crossLen = rPx * (0.22 + 0.32 * (effFlare - 0.82));
            glowCtx.globalAlpha *= 0.62;
            glowCtx.strokeStyle = eyeCore;
            glowCtx.lineWidth = M3.clamp(streakW * 0.55, 0.8, 1.5);
            glowCtx.beginPath();
            glowCtx.moveTo(pe.x - tpX * crossLen, pe.y - tpY * crossLen);
            glowCtx.lineTo(pe.x + tpX * crossLen, pe.y + tpY * crossLen);
            glowCtx.stroke();
          }
          glowCtx.restore();
        }
      }
    }
  }

  // --- Sculpted 3D Weapons (Tang Dao, Crescent Halberd, 4 Spirit Arms) ------
  function drawPoly3D(ctx, cam, pts3, fill, stroke, lineW) {
    const pts2 = [];
    for (let i = 0; i < pts3.length; i++) {
      const p = CAM3D.project(cam, pts3[i]);
      if (!p.visible) return null;
      pts2.push(p);
    }
    ctx.beginPath();
    ctx.moveTo(pts2[0].x, pts2[0].y);
    for (let i = 1; i < pts2.length; i++) ctx.lineTo(pts2[i].x, pts2[i].y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineW || 1.5;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    return pts2;
  }

  // --- #1 Shield Vanguard: 3D Beveled Hex/Kite Obsidian-Cyan Energy Buckler -
  function drawEnergyShield3D(ctx, glowCtx, cam, J, style, t) {
    const S = J.scale;
    const alpha = style.alpha != null ? style.alpha : 1;
    const beatPulse = 0.86 + 0.14 * Math.sin((t || 0) * Math.PI * 2 * (140 / 60) + 1.1);
    const lFore = M3.norm(M3.sub(J.lHand, J.lElb), J.fwd);
    // Face forward along attack line with slight outward cant so kite face reads cleanly in profile & 3/4!
    const sNormRaw = [
      J.fwd[0] * 0.72 + lFore[0] * 0.28 - J.right[0] * 0.26,
      J.fwd[1] * 0.72 + lFore[1] * 0.28 - J.right[1] * 0.26,
      J.fwd[2] * 0.72 + lFore[2] * 0.28 - J.right[2] * 0.26,
    ];
    const sNorm = M3.norm(sNormRaw, J.fwd);
    const sRight = M3.norm(M3.cross(J.up, sNorm), J.right);
    const sUp = M3.norm(M3.cross(sNorm, sRight), J.up);

    const c0 = M3.mad(J.lHand, sNorm, 0.09 * S);
    const sPt = (u, v, n) => [
      c0[0] + sRight[0] * (u * S) + sUp[0] * (v * S) + sNorm[0] * (n * S),
      c0[1] + sRight[1] * (u * S) + sUp[1] * (v * S) + sNorm[1] * (n * S),
      c0[2] + sRight[2] * (u * S) + sUp[2] * (v * S) + sNorm[2] * (n * S),
    ];

    // Sculpted 3D V-beveled hexagonal/kite buckler vertices (protruding center spine gives volume even edge-on!)
    const topC = sPt(0.00,  0.46, 0.055);
    const upL  = sPt(-0.30, 0.24, 0.00);
    const loL  = sPt(-0.24,-0.18, 0.00);
    const botC = sPt(0.00, -0.52, 0.045);
    const loR  = sPt( 0.24,-0.18, 0.00);
    const upR  = sPt( 0.30, 0.24, 0.00);
    const midC = sPt(0.00,  0.02, 0.095);

    const pC = CAM3D.project(cam, midC);
    if (!pC.visible) return;
    const sc = pC.scale;

    ctx.save();
    ctx.globalAlpha = M3.clamp(alpha, 0, 1);

    // Left & right sculpted dark obsidian bevel halves
    const outlineW = M3.clamp(sc * 0.015, 1.3, 3.6);
    const leftPts = drawPoly3D(ctx, cam, [topC, upL, loL, botC, midC], '#0a0f1d', '#03050a', outlineW);
    const rightPts = drawPoly3D(ctx, cam, [topC, midC, botC, loR, upR], '#142038', '#03050a', outlineW);
    if (!leftPts || !rightPts) { ctx.restore(); return; }

    // Faint inner geometric cyan energy cross-lines & hex lattice
    const pTop = leftPts[0], pUL = leftPts[1], pLL = leftPts[2], pBot = leftPts[3], pMid = leftPts[4];
    const pLR = rightPts[3], pUR = rightPts[4];
    const inUL = [M3.lerp(pMid.x, pUL.x, 0.72), M3.lerp(pMid.y, pUL.y, 0.72)];
    const inUR = [M3.lerp(pMid.x, pUR.x, 0.72), M3.lerp(pMid.y, pUR.y, 0.72)];
    const inLL = [M3.lerp(pMid.x, pLL.x, 0.72), M3.lerp(pMid.y, pLL.y, 0.72)];
    const inLR = [M3.lerp(pMid.x, pLR.x, 0.72), M3.lerp(pMid.y, pLR.y, 0.72)];

    ctx.strokeStyle = `rgba(38, 224, 255, ${(0.52 * beatPulse).toFixed(3)})`;
    ctx.lineWidth = M3.clamp(sc * 0.008, 0.85, 2.0);
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y); ctx.lineTo(pMid.x, pMid.y); ctx.lineTo(pBot.x, pBot.y);
    ctx.moveTo(inUL[0], inUL[1]); ctx.lineTo(pMid.x, pMid.y); ctx.lineTo(inUR[0], inUR[1]);
    ctx.moveTo(inLL[0], inLL[1]); ctx.lineTo(pMid.x, pMid.y); ctx.lineTo(inLR[0], inLR[1]);
    ctx.moveTo(inUL[0], inUL[1]); ctx.lineTo(inLL[0], inLL[1]);
    ctx.moveTo(inUR[0], inUR[1]); ctx.lineTo(inLR[0], inLR[1]);
    ctx.stroke();

    // Crisp luminous electric-cyan outer kite border on C.fg
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pUL.x, pUL.y);
    ctx.lineTo(pLL.x, pLL.y);
    ctx.lineTo(pBot.x, pBot.y);
    ctx.lineTo(pLR.x, pLR.y);
    ctx.lineTo(pUR.x, pUR.y);
    ctx.closePath();
    ctx.strokeStyle = '#26e0ff';
    ctx.lineWidth = M3.clamp(sc * 0.012, 1.1, 2.8);
    ctx.lineJoin = 'miter';
    ctx.stroke();
    ctx.restore();

    // Surgical crisp electric-cyan rim glow on C.glowF
    if (glowCtx) {
      glowCtx.save();
      glowCtx.globalCompositeOperation = 'lighter';
      glowCtx.globalAlpha = M3.clamp(alpha * 0.44 * beatPulse, 0, 0.52);
      glowCtx.strokeStyle = '#26e0ff';
      glowCtx.lineWidth = M3.clamp(sc * 0.013, 1.1, 3.0);
      glowCtx.lineJoin = 'miter';
      glowCtx.beginPath();
      glowCtx.moveTo(pTop.x, pTop.y);
      glowCtx.lineTo(pUL.x, pUL.y);
      glowCtx.lineTo(pLL.x, pLL.y);
      glowCtx.lineTo(pBot.x, pBot.y);
      glowCtx.lineTo(pLR.x, pLR.y);
      glowCtx.lineTo(pUR.x, pUR.y);
      glowCtx.closePath();
      glowCtx.moveTo(pTop.x, pTop.y);
      glowCtx.lineTo(pMid.x, pMid.y);
      glowCtx.lineTo(pBot.x, pBot.y);
      glowCtx.stroke();
      glowCtx.restore();
    }
  }

  // --- #2 Twin-Blade Striker: Curved Obsidian-Cyan Reverse-Grip Dagger ------
  function drawCurvedDagger3D(ctx, glowCtx, cam, base3, dir3, up3, len, alpha, style) {
    if (!base3 || !dir3 || !up3) return;
    const tip3 = M3.mad(base3, dir3, len);
    const pB = CAM3D.project(cam, base3);
    const pT = CAM3D.project(cam, tip3);
    if (!pB.visible && !pT.visible) return;
    const avgScale = pB.visible && pT.visible ? (pB.scale + pT.scale) * 0.5 : (pB.visible ? pB.scale : pT.scale);

    const dPt = (f, uOff) => [
      base3[0] + dir3[0] * (f * len) + up3[0] * (uOff * len),
      base3[1] + dir3[1] * (f * len) + up3[1] * (uOff * len),
      base3[2] + dir3[2] * (f * len) + up3[2] * (uOff * len),
    ];

    ctx.save();
    ctx.globalAlpha = M3.clamp(alpha, 0, 1);

    // Compact dark grip + pommel ring
    const hiltClip = CAM3D.projectClip(cam, dPt(0.0, 0), dPt(0.24, 0));
    if (hiltClip) {
      ctx.strokeStyle = '#03050a';
      ctx.lineWidth = M3.clamp(avgScale * 0.044, 2.2, 8.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hiltClip.a.x, hiltClip.a.y);
      ctx.lineTo(hiltClip.b.x, hiltClip.b.y);
      ctx.stroke();

      ctx.strokeStyle = '#1b2842';
      ctx.lineWidth = M3.clamp(avgScale * 0.024, 1.4, 5.0);
      ctx.stroke();
    }

    // Swept curved obsidian dagger blade (menacing curved kukri/tanto profile!)
    const bladePoly = [
      dPt(0.23, -0.026),
      dPt(0.55, -0.044),
      dPt(0.84, -0.015),
      dPt(1.00,  0.072),
      dPt(0.80,  0.064),
      dPt(0.52,  0.026),
      dPt(0.23,  0.032),
    ];
    const bPts = drawPoly3D(ctx, cam, bladePoly, '#0b101d', '#03050a', M3.clamp(avgScale * 0.012, 1.15, 2.8));

    // Crisp silver outer curved cutting edge + glowing electric-cyan spine vein!
    if (bPts) {
      // Bright silver-white razor cutting bevel along inner curve
      ctx.strokeStyle = '#e0eefa';
      ctx.lineWidth = M3.clamp(avgScale * 0.0085, 0.9, 2.1);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(bPts[6].x, bPts[6].y);
      ctx.lineTo(bPts[5].x, bPts[5].y);
      ctx.lineTo(bPts[4].x, bPts[4].y);
      ctx.lineTo(bPts[3].x, bPts[3].y);
      ctx.stroke();

      // Electric-cyan glowing spine edge along outer curve
      ctx.strokeStyle = '#26e0ff';
      ctx.lineWidth = M3.clamp(avgScale * 0.009, 0.9, 2.2);
      ctx.beginPath();
      ctx.moveTo(bPts[0].x, bPts[0].y);
      ctx.lineTo(bPts[1].x, bPts[1].y);
      ctx.lineTo(bPts[2].x, bPts[2].y);
      ctx.lineTo(bPts[3].x, bPts[3].y);
      ctx.stroke();

      if (glowCtx) {
        glowCtx.save();
        glowCtx.globalCompositeOperation = 'lighter';
        glowCtx.globalAlpha = M3.clamp(alpha * 0.44, 0, 0.48);
        glowCtx.strokeStyle = '#26e0ff';
        glowCtx.lineWidth = M3.clamp(avgScale * 0.011, 0.95, 2.5);
        glowCtx.lineCap = 'round';
        glowCtx.lineJoin = 'round';
        glowCtx.beginPath();
        glowCtx.moveTo(bPts[0].x, bPts[0].y);
        glowCtx.lineTo(bPts[1].x, bPts[1].y);
        glowCtx.lineTo(bPts[2].x, bPts[2].y);
        glowCtx.lineTo(bPts[3].x, bPts[3].y);
        glowCtx.stroke();
        glowCtx.restore();
      }
    }
    ctx.restore();
  }

  function drawWeapon3D(ctx, glowCtx, cam, J, st, style) {
    if (J.wpnHidden) return;
    const kind = J.kind;
    const role = J.spiritRole;
    const B = J.wpnBase;
    const T = J.wpnTip;
    const D = J.wpnDir;
    const U = J.wpnUp;
    const L = J.wpnLen;
    const alpha = style.alpha != null ? style.alpha : 1;

    // #2 Twin-Blade Striker primary right-hand curved dagger (left dagger draws via its own depth-sorted part!)
    if (kind === 'spirit' && role === 'twinblade') {
      drawCurvedDagger3D(ctx, glowCtx, cam, B, D, U, L, alpha, style);
      return;
    }

    const pB = CAM3D.project(cam, B);
    const pT = CAM3D.project(cam, T);
    if (!pB.visible && !pT.visible) return;
    const avgScale = pB.visible && pT.visible ? (pB.scale + pT.scale) * 0.5 : (pB.visible ? pB.scale : pT.scale);

    // Helper: place point at fractional length f along B->T plus blade-plane offset uOff along U
    const wPt = (f, uOff) => [
      B[0] + D[0] * (f * L) + U[0] * (uOff * L),
      B[1] + D[1] * (f * L) + U[1] * (uOff * L),
      B[2] + D[2] * (f * L) + U[2] * (uOff * L),
    ];

    ctx.save();
    ctx.globalAlpha = M3.clamp(alpha, 0, 1);

    // 1) CLAUDE & CLONE: Crisp Dark Obsidian Straight Tang Dao + Silver/Vermilion Razor Edge
    if (kind === 'claude' || kind === 'clone') {
      const guardF = 0.20;
      const hilt0 = wPt(0.0, 0);
      const hilt1 = wPt(guardF, 0);
      const pH0 = CAM3D.project(cam, hilt0);
      const pH1 = CAM3D.project(cam, hilt1);

      // Wrapped pitch-black & crimson hilt with crisp outline
      if (pH0.visible && pH1.visible) {
        ctx.strokeStyle = '#040407';
        ctx.lineWidth = M3.clamp(avgScale * 0.042, 2.6, 9.6);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pH0.x, pH0.y);
        ctx.lineTo(pH1.x, pH1.y);
        ctx.stroke();

        ctx.strokeStyle = '#1b0d0e';
        ctx.lineWidth = M3.clamp(avgScale * 0.028, 1.8, 6.4);
        ctx.stroke();

        ctx.strokeStyle = '#d93214';
        ctx.lineWidth = M3.clamp(avgScale * 0.011, 0.9, 2.6);
        ctx.stroke();
      }

      // Crisp dark obsidian Tang Dao blade core (razor-straight chiseled kissaki tip)
      const bladePts = [
        wPt(guardF, -0.023),
        wPt(0.90, -0.019),
        wPt(1.00, 0.004),
        wPt(0.92, 0.025),
        wPt(guardF, 0.024),
      ];
      drawPoly3D(ctx, cam, bladePts, '#0a0c13', '#020306', M3.clamp(avgScale * 0.012, 1.2, 3.0));

      // Subtle dark tempered-steel spine ridge along back of blade
      const sp0 = CAM3D.project(cam, wPt(guardF + 0.02, -0.012));
      const sp1 = CAM3D.project(cam, wPt(0.89, -0.009));
      if (sp0.visible && sp1.visible) {
        ctx.strokeStyle = '#272f42';
        ctx.lineWidth = M3.clamp(avgScale * 0.007, 0.8, 1.8);
        ctx.beginPath();
        ctx.moveTo(sp0.x, sp0.y);
        ctx.lineTo(sp1.x, sp1.y);
        ctx.stroke();
      }

      // Hexagonal dark obsidian Tang guard with crisp vermilion trim
      const guardPts = [
        wPt(guardF - 0.015, -0.068),
        wPt(guardF + 0.020, -0.056),
        wPt(guardF + 0.020, 0.056),
        wPt(guardF - 0.015, 0.068),
      ];
      drawPoly3D(ctx, cam, guardPts, '#151218', '#ff4a1c', M3.clamp(avgScale * 0.009, 1.0, 2.4));

      // Razor-thin bright silver cutting edge + inner vermilion hamon line (ZERO oversized glow blob!)
      const ham0 = CAM3D.project(cam, wPt(guardF + 0.01, 0.015));
      const ham1 = CAM3D.project(cam, wPt(0.91, 0.017));
      const edge0 = CAM3D.project(cam, wPt(guardF + 0.01, 0.023));
      const edge1 = CAM3D.project(cam, wPt(0.92, 0.025));
      const edgeTip = CAM3D.project(cam, wPt(1.00, 0.004));
      if (edge0.visible && edge1.visible && edgeTip.visible) {
        // Vermilion inner temper line
        if (ham0.visible && ham1.visible) {
          ctx.strokeStyle = kind === 'clone' ? '#ff5418' : '#ff4618';
          ctx.lineWidth = M3.clamp(avgScale * 0.008, 0.85, 2.0);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(ham0.x, ham0.y);
          ctx.lineTo(ham1.x, ham1.y);
          ctx.lineTo(edgeTip.x, edgeTip.y);
          ctx.stroke();
        }

        // Razor-thin gleaming silver cutting edge
        ctx.strokeStyle = kind === 'clone' ? '#ff9d5c' : '#edf4fc';
        ctx.lineWidth = M3.clamp(avgScale * 0.0085, 0.9, 2.2);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(edge0.x, edge0.y);
        ctx.lineTo(edge1.x, edge1.y);
        ctx.lineTo(edgeTip.x, edgeTip.y);
        ctx.stroke();

        // Surgical razor-thin vermilion edge glint on glowF (preserves crisp black obsidian blade!)
        if (glowCtx) {
          glowCtx.save();
          glowCtx.globalCompositeOperation = 'lighter';
          glowCtx.globalAlpha = M3.clamp(alpha * 0.44, 0, 0.50);
          glowCtx.strokeStyle = style.rimCol;
          glowCtx.lineWidth = M3.clamp(avgScale * 0.011, 1.0, 2.6);
          glowCtx.lineCap = 'round';
          glowCtx.beginPath();
          glowCtx.moveTo(edge0.x, edge0.y);
          glowCtx.lineTo(edge1.x, edge1.y);
          glowCtx.lineTo(edgeTip.x, edgeTip.y);
          glowCtx.stroke();
          glowCtx.restore();
        }
      }
      ctx.restore();
      return;
    }

    // 2) #3 BREAKER: Heavy Segmented Obsidian-Cyan Greatsword / Cleaver (len: 2.35u)
    if (kind === 'spirit' && role === 'breaker') {
      const gF = 0.21;
      const clipShaft = CAM3D.projectClip(cam, wPt(0, 0), wPt(gF, 0));
      if (clipShaft) {
        ctx.strokeStyle = '#03050a';
        ctx.lineWidth = M3.clamp(avgScale * 0.056, 3.0, 12.0);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(clipShaft.a.x, clipShaft.a.y);
        ctx.lineTo(clipShaft.b.x, clipShaft.b.y);
        ctx.stroke();

        ctx.strokeStyle = '#182236';
        ctx.lineWidth = M3.clamp(avgScale * 0.034, 1.8, 7.5);
        ctx.stroke();
      }

      // Bold flat angular anime greatsword/cleaver silhouette with 2 geometric armor-step notches along spine!
      const cleaverOuter = [
        wPt(gF,   -0.060),
        wPt(0.46, -0.058),
        wPt(0.49, -0.044), // Notch 1
        wPt(0.54, -0.056),
        wPt(0.72, -0.054),
        wPt(0.75, -0.040), // Notch 2
        wPt(0.84, -0.048),
        wPt(1.00,  0.010), // Sharp chiseled cleaver tip
        wPt(0.88,  0.068),
        wPt(gF,    0.066),
      ];
      const gsPts = drawPoly3D(ctx, cam, cleaverOuter, '#d0e2f7', '#040710', M3.clamp(avgScale * 0.015, 1.4, 3.6));

      // Dark obsidian-gunmetal inner blade slab leaving crisp bright silver bevel on cutting edge
      const cleaverCore = [
        wPt(gF,   -0.052),
        wPt(0.83, -0.040),
        wPt(0.95,  0.008),
        wPt(0.86,  0.042),
        wPt(gF,    0.044),
      ];
      drawPoly3D(ctx, cam, cleaverCore, '#0d1322', '#050812', M3.clamp(avgScale * 0.010, 1.0, 2.4));

      // Segmented angular collar crossguard
      const gsGuard = [
        wPt(gF - 0.026, -0.140),
        wPt(gF + 0.042, -0.108),
        wPt(gF + 0.028,  0.000),
        wPt(gF + 0.042,  0.108),
        wPt(gF - 0.026,  0.140),
        wPt(gF - 0.040,  0.000),
      ];
      drawPoly3D(ctx, cam, gsGuard, '#162036', '#040710', M3.clamp(avgScale * 0.013, 1.2, 3.2));

      // Glowing electric-cyan geometric fuller line + segment vents!
      const fClip = CAM3D.projectClip(cam, wPt(gF + 0.04, 0.004), wPt(0.93, 0.008));
      if (fClip) {
        ctx.strokeStyle = '#2ee4ff';
        ctx.lineWidth = M3.clamp(avgScale * 0.013, 1.1, 3.0);
        ctx.beginPath();
        ctx.moveTo(fClip.a.x, fClip.a.y);
        ctx.lineTo(fClip.b.x, fClip.b.y);
        ctx.stroke();

        // Geometric segment seam lines across blade
        for (const sf of [0.49, 0.75]) {
          const seg = CAM3D.projectClip(cam, wPt(sf, -0.036), wPt(sf - 0.02, 0.038));
          if (seg) {
            ctx.strokeStyle = '#26e0ff';
            ctx.lineWidth = M3.clamp(avgScale * 0.008, 0.85, 2.0);
            ctx.beginPath();
            ctx.moveTo(seg.a.x, seg.a.y);
            ctx.lineTo(seg.b.x, seg.b.y);
            ctx.stroke();
          }
        }

        if (glowCtx && gsPts) {
          glowCtx.save();
          glowCtx.globalCompositeOperation = 'lighter';
          glowCtx.globalAlpha = M3.clamp(alpha * 0.44, 0, 0.48);
          glowCtx.strokeStyle = '#26e0ff';
          glowCtx.lineWidth = M3.clamp(avgScale * 0.012, 1.0, 2.8);
          glowCtx.beginPath();
          glowCtx.moveTo(fClip.a.x, fClip.a.y);
          glowCtx.lineTo(fClip.b.x, fClip.b.y);
          glowCtx.moveTo(gsPts[9].x, gsPts[9].y);
          glowCtx.lineTo(gsPts[8].x, gsPts[8].y);
          glowCtx.lineTo(gsPts[7].x, gsPts[7].y);
          glowCtx.stroke();
          glowCtx.restore();
        }
      }
      ctx.restore();
      return;
    }

    // 3) #4 LANCER: Ultra-Long Slim Piercing Cyan Rail-Lance (len: 2.85u, split twin-prong rail tip!)
    if (kind === 'spirit' && role === 'lancer') {
      // Sleek slim dark-steel rail shaft
      const shaftClip = CAM3D.projectClip(cam, wPt(0.02, 0), wPt(0.68, 0));
      if (shaftClip) {
        const shaftW = M3.clamp(avgScale * 0.026, 2.0, 7.2);
        ctx.strokeStyle = '#03060d';
        ctx.lineWidth = shaftW + M3.clamp(avgScale * 0.010, 1.2, 2.6);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(shaftClip.a.x, shaftClip.a.y);
        ctx.lineTo(shaftClip.b.x, shaftClip.b.y);
        ctx.stroke();

        ctx.strokeStyle = '#152038';
        ctx.lineWidth = shaftW;
        ctx.stroke();

        ctx.strokeStyle = '#6c8ec2';
        ctx.lineWidth = M3.clamp(avgScale * 0.0065, 0.75, 1.7);
        ctx.stroke();
      }

      // Rear counterweight spike + slim vented magnetic accelerator fin collars
      drawPoly3D(ctx, cam, [wPt(0.06, -0.012), wPt(0.0, 0), wPt(0.06, 0.012)], '#b8d0ec', '#050914', 1.1);
      drawPoly3D(ctx, cam, [wPt(0.56, -0.010), wPt(0.63, -0.050), wPt(0.69, -0.018), wPt(0.66, -0.008)], '#131d33', '#040710', 1.2);
      drawPoly3D(ctx, cam, [wPt(0.56,  0.010), wPt(0.63,  0.050), wPt(0.69,  0.018), wPt(0.66,  0.008)], '#131d33', '#040710', 1.2);

      // Split twin-prong magnetic rail tip (two parallel razor-slim steel/silver rail blades flanking open cyan core!)
      const railOutlineW = M3.clamp(avgScale * 0.010, 1.0, 2.4);
      const topProng = [
        wPt(0.66, 0.008),
        wPt(0.69, 0.026),
        wPt(0.95, 0.016),
        wPt(1.00, 0.005),
        wPt(0.66, 0.005),
      ];
      const botProng = [
        wPt(0.66, -0.005),
        wPt(1.00, -0.005),
        wPt(0.95, -0.016),
        wPt(0.69, -0.026),
        wPt(0.66, -0.008),
      ];
      drawPoly3D(ctx, cam, topProng, '#dcebfa', '#060c1a', railOutlineW);
      drawPoly3D(ctx, cam, botProng, '#dcebfa', '#060c1a', railOutlineW);

      // Blazing icy-cyan electromagnetic plasma rail needle right between the twin prongs!
      const coreClip = CAM3D.projectClip(cam, wPt(0.64, 0), wPt(1.02, 0));
      if (coreClip) {
        ctx.strokeStyle = '#26e0ff';
        ctx.lineWidth = M3.clamp(avgScale * 0.013, 1.2, 3.2);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(coreClip.a.x, coreClip.a.y);
        ctx.lineTo(coreClip.b.x, coreClip.b.y);
        ctx.stroke();

        ctx.strokeStyle = '#f0ffff';
        ctx.lineWidth = M3.clamp(avgScale * 0.006, 0.8, 1.6);
        ctx.stroke();

        if (glowCtx) {
          glowCtx.save();
          glowCtx.globalCompositeOperation = 'lighter';
          glowCtx.globalAlpha = M3.clamp(alpha * 0.50, 0, 0.55);
          glowCtx.strokeStyle = '#26e0ff';
          glowCtx.lineWidth = M3.clamp(avgScale * 0.014, 1.2, 3.2);
          glowCtx.lineCap = 'round';
          glowCtx.beginPath();
          glowCtx.moveTo(coreClip.a.x, coreClip.a.y);
          glowCtx.lineTo(coreClip.b.x, coreClip.b.y);
          glowCtx.stroke();
          glowCtx.restore();
        }
      }
      ctx.restore();
      return;
    }

    // 4) #1 SHIELD VANGUARD: Compact Right-Hand Tactical Spear (len: 1.85u)
    if (kind === 'spirit' && role === 'shield') {
      const shaftClip = CAM3D.projectClip(cam, wPt(0.02, 0), wPt(0.78, 0));
      if (shaftClip) {
        const shaftW = M3.clamp(avgScale * 0.034, 2.2, 8.5);
        ctx.strokeStyle = '#03060d';
        ctx.lineWidth = shaftW + M3.clamp(avgScale * 0.011, 1.3, 2.8);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(shaftClip.a.x, shaftClip.a.y);
        ctx.lineTo(shaftClip.b.x, shaftClip.b.y);
        ctx.stroke();

        ctx.strokeStyle = '#141e33';
        ctx.lineWidth = shaftW;
        ctx.stroke();

        ctx.strokeStyle = '#5c7aa8';
        ctx.lineWidth = M3.clamp(avgScale * 0.0075, 0.8, 1.9);
        ctx.stroke();
      }

      // Tactical cross-lug collar + compact diamond silver-obsidian spearhead
      drawPoly3D(ctx, cam, [wPt(0.72, -0.052), wPt(0.76, -0.040), wPt(0.76, 0.040), wPt(0.72, 0.052)], '#192742', '#040710', 1.2);
      const spHead = [
        wPt(0.75, -0.018),
        wPt(0.82, -0.048),
        wPt(1.00,  0.000),
        wPt(0.82,  0.048),
        wPt(0.75,  0.018),
      ];
      const sPts = drawPoly3D(ctx, cam, spHead, '#dcebfa', '#050914', M3.clamp(avgScale * 0.012, 1.2, 3.0));
      drawPoly3D(ctx, cam, [wPt(0.76, -0.009), wPt(0.83, -0.022), wPt(0.95, 0), wPt(0.83, 0.022), wPt(0.76, 0.009)], '#111b30', null, 0);

      if (sPts) {
        ctx.strokeStyle = '#26e0ff';
        ctx.lineWidth = M3.clamp(avgScale * 0.008, 0.9, 2.0);
        ctx.beginPath();
        ctx.moveTo(sPts[1].x, sPts[1].y);
        ctx.lineTo(sPts[2].x, sPts[2].y);
        ctx.lineTo(sPts[3].x, sPts[3].y);
        ctx.stroke();

        if (glowCtx) {
          glowCtx.save();
          glowCtx.globalCompositeOperation = 'lighter';
          glowCtx.globalAlpha = M3.clamp(alpha * 0.40, 0, 0.45);
          glowCtx.strokeStyle = '#26e0ff';
          glowCtx.lineWidth = M3.clamp(avgScale * 0.010, 0.9, 2.4);
          glowCtx.beginPath();
          glowCtx.moveTo(sPts[1].x, sPts[1].y);
          glowCtx.lineTo(sPts[2].x, sPts[2].y);
          glowCtx.lineTo(sPts[3].x, sPts[3].y);
          glowCtx.stroke();
          glowCtx.restore();
        }
      }
      ctx.restore();
      return;
    }

    // 5) CODEX SIGNATURE TWIN-CRESCENT WAR HALBERD-SPEAR
    const shaftClip = CAM3D.projectClip(cam, wPt(0.02, 0), wPt(0.86, 0));
    if (shaftClip) {
      const shaftW = M3.clamp(avgScale * 0.036, 2.5, 10.5);
      // Bold pure-dark ink silhouette casing
      ctx.strokeStyle = '#040710';
      ctx.lineWidth = shaftW + M3.clamp(avgScale * 0.012, 1.4, 3.2);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(shaftClip.a.x, shaftClip.a.y);
      ctx.lineTo(shaftClip.b.x, shaftClip.b.y);
      ctx.stroke();

      // Solid dark-steel gunmetal core
      ctx.strokeStyle = '#18243f';
      ctx.lineWidth = shaftW;
      ctx.stroke();

      // Razor-thin metallic steel highlight spine
      ctx.strokeStyle = '#6584b5';
      ctx.lineWidth = M3.clamp(avgScale * 0.0085, 0.8, 2.1);
      ctx.stroke();
    }

    // Sharp dark-steel rear counter-spike
    drawPoly3D(ctx, cam, [wPt(0.065, -0.016), wPt(0.0, 0), wPt(0.065, 0.016)], '#b4cbe6', '#050914', 1.3);

    // Sleek metallic shaft collar bands with subtle icy-cyan glint
    for (const rf of [0.30, 0.68, 0.77]) {
      const collar = [
        wPt(rf - 0.008, -0.022),
        wPt(rf + 0.008, -0.022),
        wPt(rf + 0.008, 0.022),
        wPt(rf - 0.008, 0.022),
      ];
      drawPoly3D(ctx, cam, collar, '#1f3359', '#26e0ff', M3.clamp(avgScale * 0.006, 0.8, 1.7));
    }

    const wingScale = 1.04;
    const bladeOutlineW = M3.clamp(avgScale * 0.0135, 1.3, 3.2);

    // Towering razor-sharp silver-white central spearhead with dark-steel spine core
    const spear = [
      wPt(0.78, -0.020 * wingScale),
      wPt(0.85, -0.032 * wingScale),
      wPt(1.00, 0.0),
      wPt(0.85, 0.032 * wingScale),
      wPt(0.78, 0.020 * wingScale),
    ];
    const spPts = drawPoly3D(ctx, cam, spear, '#e6f0fc', '#080f20', bladeOutlineW);
    drawPoly3D(ctx, cam, [
      wPt(0.785, -0.009 * wingScale),
      wPt(0.85, -0.014 * wingScale),
      wPt(0.955, 0.0),
      wPt(0.85, 0.014 * wingScale),
      wPt(0.785, 0.009 * wingScale),
    ], '#1b2b4c', null, 0);

    // Primary sweeping silver-white crescent moon-blade
    const crescent = [
      wPt(0.72, 0.014),
      wPt(0.67, 0.098 * wingScale),
      wPt(0.76, 0.154 * wingScale),
      wPt(0.88, 0.132 * wingScale),
      wPt(0.93, 0.068 * wingScale),
      wPt(0.84, 0.068 * wingScale),
      wPt(0.79, 0.014),
    ];
    const crPts = drawPoly3D(ctx, cam, crescent, '#e8f2fc', '#080f20', bladeOutlineW);
    drawPoly3D(ctx, cam, [
      wPt(0.73, 0.014),
      wPt(0.71, 0.064 * wingScale),
      wPt(0.78, 0.088 * wingScale),
      wPt(0.82, 0.056 * wingScale),
      wPt(0.79, 0.014),
    ], '#182542', '#080f20', 1.0);

    // Twin sweeping silver-white counter-crescent blade
    const counterScale = 0.86;
    const fluke = [
      wPt(0.73, -0.014),
      wPt(0.68, -0.092 * counterScale),
      wPt(0.77, -0.144 * counterScale),
      wPt(0.88, -0.120 * counterScale),
      wPt(0.92, -0.064 * counterScale),
      wPt(0.83, -0.062 * counterScale),
      wPt(0.80, -0.014),
    ];
    const flPts = drawPoly3D(ctx, cam, fluke, '#dceafa', '#080f20', bladeOutlineW);
    drawPoly3D(ctx, cam, [
      wPt(0.74, -0.014),
      wPt(0.72, -0.058 * counterScale),
      wPt(0.78, -0.080 * counterScale),
      wPt(0.82, -0.050 * counterScale),
      wPt(0.795, -0.014),
    ], '#182542', '#080f20', 1.0);

    // Razor-thin icy-cyan outer cutting edge glint on C.fg + surgical non-bloated glow on C.glowF
    if (crPts && spPts) {
      ctx.strokeStyle = '#26e0ff';
      ctx.lineWidth = M3.clamp(avgScale * 0.008, 0.9, 2.1);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(crPts[1].x, crPts[1].y);
      ctx.lineTo(crPts[2].x, crPts[2].y);
      ctx.lineTo(crPts[3].x, crPts[3].y);
      ctx.lineTo(crPts[4].x, crPts[4].y);
      if (flPts) {
        ctx.moveTo(flPts[1].x, flPts[1].y);
        ctx.lineTo(flPts[2].x, flPts[2].y);
        ctx.lineTo(flPts[3].x, flPts[3].y);
        ctx.lineTo(flPts[4].x, flPts[4].y);
      }
      ctx.stroke();

      if (glowCtx) {
        glowCtx.save();
        glowCtx.globalCompositeOperation = 'lighter';
        glowCtx.globalAlpha = M3.clamp(alpha * 0.40, 0, 0.46);
        glowCtx.strokeStyle = '#26e0ff';
        glowCtx.lineWidth = M3.clamp(avgScale * 0.010, 0.9, 2.4);
        glowCtx.lineCap = 'round';
        glowCtx.lineJoin = 'round';
        glowCtx.beginPath();
        glowCtx.moveTo(crPts[1].x, crPts[1].y);
        glowCtx.lineTo(crPts[2].x, crPts[2].y);
        glowCtx.lineTo(crPts[3].x, crPts[3].y);
        glowCtx.lineTo(crPts[4].x, crPts[4].y);
        glowCtx.moveTo(spPts[1].x, spPts[1].y);
        glowCtx.lineTo(spPts[2].x, spPts[2].y);
        glowCtx.lineTo(spPts[3].x, spPts[3].y);
        if (flPts) {
          glowCtx.moveTo(flPts[1].x, flPts[1].y);
          glowCtx.lineTo(flPts[2].x, flPts[2].y);
          glowCtx.lineTo(flPts[3].x, flPts[3].y);
          glowCtx.lineTo(flPts[4].x, flPts[4].y);
        }
        glowCtx.stroke();
        glowCtx.restore();
      }
    }

    ctx.restore();
  }

  // --- Sakuga Multi-Frame Velocity Smear Ghost Strokes ----------------------
  function hasCutBetween(cuts, t0, t1) {
    if (!cuts || !cuts.length) return false;
    for (let i = 0; i < cuts.length; i++) {
      if (cuts[i] > t0 && cuts[i] <= t1) return true;
    }
    return false;
  }

  function drawVelocitySmears(C, cam, actorFn, t, J, st, style) {
    if (typeof actorFn !== 'function') return;
    const dt = 0.026;
    if (hasCutBetween(st.cuts, t - dt * 2, t)) return;

    const stPrev = actorFn(t - dt);
    if (!stPrev || (stPrev.alpha != null && stPrev.alpha < 0.1)) return;
    const Jp = solve(stPrev);

    const bodySpeed = M3.dist(J.pelvis, Jp.pelvis) / dt;
    const fg = C.fg;
    const glow = C.glowF || C.glowB;
    const alpha = style.alpha != null ? style.alpha : 1;

    // 1) Fast body dash/knockback afterimage silhouette streaks (boosted multi-frame phantom ghosts for clones!)
    const isClone = J.kind === 'clone';
    const spdThresh = isClone ? 4.5 : 5.2;
    if (bodySpeed > spdThresh) {
      const intensity = M3.clamp((bodySpeed - spdThresh) / (isClone ? 10.5 : 14.0), 0, 1) * alpha;

      const drawGhostPose = (Jg, fillAlpha, rimAlpha, strokeFill, rimStroke) => {
        const trailBones = [
          [Jg.pelvis, Jg.chest],
          [Jg.lHip, Jg.lKnee], [Jg.lKnee, Jg.lFoot],
          [Jg.rHip, Jg.rKnee], [Jg.rKnee, Jg.rFoot],
          [Jg.lSh, Jg.lElb], [Jg.lElb, Jg.lHand],
          [Jg.rSh, Jg.rElb], [Jg.rElb, Jg.rHand],
        ];
        fg.save();
        fg.globalAlpha = M3.clamp(fillAlpha, 0, 0.55);
        fg.strokeStyle = strokeFill;
        fg.lineCap = 'round';
        for (let i = 0; i < trailBones.length; i++) {
          const a = CAM3D.project(cam, trailBones[i][0]);
          const b = CAM3D.project(cam, trailBones[i][1]);
          if (!a.visible || !b.visible) continue;
          fg.lineWidth = M3.clamp(a.scale * 0.088 * Jg.bulk, 1.8, 15);
          fg.beginPath();
          fg.moveTo(a.x, a.y);
          fg.lineTo(b.x, b.y);
          fg.stroke();
        }
        const ph = CAM3D.project(cam, Jg.head);
        if (ph.visible) {
          fg.fillStyle = strokeFill;
          fg.beginPath();
          fg.arc(ph.x, ph.y, Math.max(2.2, Jg.headR * ph.scale * 0.92), 0, M3.TAU);
          fg.fill();
        }
        fg.restore();

        if (glow && rimAlpha > 0.02) {
          glow.save();
          glow.globalCompositeOperation = 'lighter';
          glow.globalAlpha = M3.clamp(rimAlpha, 0, 0.52);
          glow.strokeStyle = rimStroke;
          glow.lineCap = 'round';
          for (let i = 0; i < trailBones.length; i += 2) {
            const a = CAM3D.project(cam, trailBones[i][0]);
            const b = CAM3D.project(cam, trailBones[i][1]);
            if (!a.visible || !b.visible) continue;
            glow.lineWidth = M3.clamp(a.scale * 0.032 * Jg.bulk, 1.0, 5.2);
            glow.beginPath();
            glow.moveTo(a.x, a.y);
            glow.lineTo(b.x, b.y);
            glow.stroke();
          }
          glow.restore();
        }
      };

      // Primary afterimage ghost (t - dt)
      drawGhostPose(
        Jp,
        intensity * (isClone ? 0.36 : 0.24),
        intensity * (isClone ? 0.34 : 0.14),
        isClone ? '#08050a' : style.fill,
        style.rimCol
      );

      // Clones trail a SECOND crisp multi-frame phantom ghost (t - 2.1*dt) + razor ink-fire speed streak!
      if (isClone && !hasCutBetween(st.cuts, t - dt * 2.5, t)) {
        const stPrev2 = actorFn(t - dt * 2.1);
        if (stPrev2 && (stPrev2.alpha == null || stPrev2.alpha >= 0.15)) {
          const Jp2 = solve(stPrev2);
          drawGhostPose(Jp2, intensity * 0.20, intensity * 0.22, '#1b070a', '#ff4a18');

          const a2 = CAM3D.project(cam, Jp2.chest);
          const a1 = CAM3D.project(cam, Jp.chest);
          const b0 = CAM3D.project(cam, J.chest);
          if (a2.visible && a1.visible && b0.visible) {
            fg.save();
            fg.globalAlpha = M3.clamp(intensity * 0.32, 0, 0.40);
            fg.strokeStyle = '#070408';
            fg.lineCap = 'round';
            fg.lineWidth = M3.clamp(b0.scale * 0.085, 2.0, 12);
            fg.beginPath();
            fg.moveTo(a2.x, a2.y);
            fg.quadraticCurveTo(a1.x, a1.y, b0.x, b0.y);
            fg.stroke();
            fg.restore();
          }
        }
      }

      if (glow) {
        const aP = CAM3D.project(cam, Jp.chest);
        const bP = CAM3D.project(cam, J.chest);
        if (aP.visible && bP.visible) {
          glow.save();
          glow.globalCompositeOperation = 'lighter';
          glow.globalAlpha = intensity * (isClone ? 0.50 : 0.40);
          glow.strokeStyle = style.rimCol;
          glow.lineCap = 'round';
          glow.lineWidth = M3.clamp(bP.scale * (isClone ? 0.075 : 0.10), 2.0, 13);
          glow.beginPath();
          glow.moveTo(aP.x, aP.y);
          glow.lineTo(bP.x, bP.y);
          glow.stroke();
          glow.restore();
        }
      }
    }

    // 2) Fast strike limb smears (kicks & punches snapping through the air!)
    const limbs = [
      { cur: J.rHand, prev: Jp.rHand, mid: J.rElb, r: 0.06 },
      { cur: J.lHand, prev: Jp.lHand, mid: J.lElb, r: 0.06 },
      { cur: J.rFoot, prev: Jp.rFoot, mid: J.rKnee, r: 0.075 },
      { cur: J.lFoot, prev: Jp.lFoot, mid: J.lKnee, r: 0.075 },
    ];
    for (let i = 0; i < limbs.length; i++) {
      const lm = limbs[i];
      const spd = M3.dist(lm.cur, lm.prev) / dt;
      if (spd < 8.5) continue;
      const k = M3.clamp((spd - 8.5) / 16.0, 0, 1) * alpha;
      const pCur = CAM3D.project(cam, lm.cur);
      const pPrev = CAM3D.project(cam, lm.prev);
      const pMid = CAM3D.project(cam, lm.mid);
      if (!pCur.visible || !pPrev.visible || !pMid.visible) continue;

      // Swept calligraphic smear wedge on C.fg
      fg.save();
      fg.globalAlpha = k * 0.34;
      fg.fillStyle = style.fill;
      fg.beginPath();
      fg.moveTo(pMid.x, pMid.y);
      fg.lineTo(pPrev.x, pPrev.y);
      fg.lineTo(pCur.x, pCur.y);
      fg.closePath();
      fg.fill();
      fg.restore();

      // Blazing motion arc edge on C.glowF
      if (glow) {
        glow.save();
        glow.globalCompositeOperation = 'lighter';
        glow.globalAlpha = k * 0.65;
        glow.strokeStyle = style.rimCol;
        glow.lineCap = 'round';
        glow.lineWidth = M3.clamp(pCur.scale * lm.r, 1.8, 10);
        glow.beginPath();
        glow.moveTo(pPrev.x, pPrev.y);
        glow.lineTo(pCur.x, pCur.y);
        glow.stroke();
        glow.restore();
      }
    }
  }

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

  // --- Clone Ink-Shard Dissolve & Spirit Recall Dematerialization -----------
  function drawDissolveShards(C, cam, J, dissolve, st, t) {
    const d = M3.clamp(dissolve, 0, 1);
    if (d <= 0.02 || d >= 0.995) return;
    const fg = C.fg;
    const glow = C.glowF || C.glowB;
    const seed = toNumSeed(st.seed, 1) * 17.3;

    const anchors = [
      J.head, J.chest, J.spine, J.pelvis,
      J.lSh, J.rSh, J.lElb, J.rElb, J.lHand, J.rHand,
      J.lHip, J.rHip, J.lKnee, J.rKnee, J.lFoot, J.rFoot,
      J.wpnMid, J.wpnTip,
    ];
    const count = 34;
    const fade = Math.sin(Math.min(1, d) * Math.PI);

    fg.save();
    for (let i = 0; i < count; i++) {
      const a3 = anchors[i % anchors.length];
      const h1 = M3.hash(seed + i * 3.17) * 2 - 1;
      const h2 = M3.hash(seed + i * 7.41);
      const h3 = M3.hash(seed + i * 11.83) * 2 - 1;
      const h4 = M3.hash(seed + i * 19.29);

      const spread = Math.pow(d, 0.72) * (0.70 + h4 * 1.65);
      const p3 = [
        a3[0] + h1 * spread + Math.sin(t * 9 + i) * 0.06 * d,
        a3[1] + (0.20 + h2 * 1.25) * spread,
        a3[2] + h3 * spread,
      ];
      const p2 = CAM3D.project(cam, p3);
      const pOrigin = CAM3D.project(cam, a3);
      if (!p2.visible) continue;

      const sz = Math.max(1.8, (0.048 + h4 * 0.072) * (1 - d * 0.58) * p2.scale);
      const vdx = pOrigin.visible ? (p2.x - pOrigin.x) : Math.cos(i * 1.9);
      const vdy = pOrigin.visible ? (p2.y - pOrigin.y) : Math.sin(i * 1.9);
      const ang = (Math.hypot(vdx, vdy) > 2 ? Math.atan2(vdy, vdx) : i * 1.3) + (h1 * 0.35);

      // Razor-sharp elongated angular pitch-black ink shard with blazing vermilion rim!
      fg.save();
      fg.translate(p2.x, p2.y);
      fg.rotate(ang);
      fg.globalAlpha = M3.clamp(fade * 0.96, 0, 1);
      fg.fillStyle = (i % 4 === 0) ? '#ff4414' : '#050408';
      fg.beginPath();
      fg.moveTo(-sz * 1.45, 0);
      fg.lineTo(-sz * 0.15, -sz * 0.42);
      fg.lineTo(sz * 1.75, 0);
      fg.lineTo(sz * 0.10, sz * 0.36);
      fg.closePath();
      fg.fill();

      fg.strokeStyle = (i % 4 === 0) ? '#ffae52' : '#ff4814';
      fg.lineWidth = M3.clamp(sz * 0.16, 0.9, 2.2);
      fg.stroke();
      fg.restore();

      // Razor-sharp directional vermilion ember sliver on glowF (no blurry dots!)
      if (glow && i % 2 === 0) {
        glow.save();
        glow.globalCompositeOperation = 'lighter';
        glow.translate(p2.x, p2.y);
        glow.rotate(ang);
        glow.globalAlpha = M3.clamp(fade * 0.62, 0, 0.68);
        glow.fillStyle = i % 4 === 0 ? '#ffd88a' : '#ff4a16';
        glow.beginPath();
        glow.moveTo(-sz * 1.2, 0);
        glow.lineTo(0, -sz * 0.22);
        glow.lineTo(sz * 1.5, 0);
        glow.lineTo(0, sz * 0.22);
        glow.closePath();
        glow.fill();
        glow.restore();
      }
    }
    fg.restore();
  }

  function drawRecallDematerialize(C, cam, J, recallFade, st, t) {
    const rf = M3.clamp(recallFade, 0, 1);
    if (rf <= 0.02 || rf >= 0.995) return;
    const glow = C.glowF || C.glowB;
    const fg = C.fg;
    const target3 = st.recallTarget ? M3.toV3(st.recallTarget) : M3.mad(J.chest, [0, 1, 0], 1.8);
    const seed = toNumSeed(st.seed, 3) * 23.1;
    const anchors = [J.head, J.chest, J.pelvis, J.lSh, J.rSh, J.lHand, J.rHand, J.lFoot, J.rFoot, J.wpnMid];

    const env = Math.sin(rf * Math.PI);
    for (let i = 0; i < 16; i++) {
      const a3 = anchors[i % anchors.length];
      const u = M3.clamp(rf * 1.25 - (i % 5) * 0.06, 0, 1);
      const uTail = M3.clamp(u - 0.18, 0, 1);
      const spiralR = (1 - u) * 0.42 * env;
      const ang1 = u * 9.5 + i * 0.9 + t * 5;
      const ang0 = uTail * 9.5 + i * 0.9 + t * 5;

      const cur = M3.lerp3(a3, target3, M3.E.inCubic(u));
      cur[0] += Math.cos(ang1) * spiralR;
      cur[2] += Math.sin(ang1) * spiralR;

      const prev = M3.lerp3(a3, target3, M3.E.inCubic(uTail));
      prev[0] += Math.cos(ang0) * spiralR;
      prev[2] += Math.sin(ang0) * spiralR;

      const p0 = CAM3D.project(cam, prev);
      const p1 = CAM3D.project(cam, cur);
      if (!p0.visible || !p1.visible) continue;

      fg.save();
      fg.globalAlpha = M3.clamp(env * 0.78, 0, 1);
      fg.strokeStyle = '#0e1b38';
      fg.lineWidth = M3.clamp(p1.scale * 0.055 * (1 - u * 0.5), 1.5, 9);
      fg.lineCap = 'round';
      fg.beginPath();
      fg.moveTo(p0.x, p0.y);
      fg.lineTo(p1.x, p1.y);
      fg.stroke();
      fg.restore();

      if (glow) {
        glow.save();
        glow.globalCompositeOperation = 'lighter';
        glow.globalAlpha = M3.clamp(env * 0.90, 0, 1);
        glow.strokeStyle = M3.hash(seed + i) > 0.4 ? '#26dbff' : '#9cf8ff';
        glow.lineWidth = M3.clamp(p1.scale * 0.036, 1.2, 6.5);
        glow.lineCap = 'round';
        glow.beginPath();
        glow.moveTo(p0.x, p0.y);
        glow.lineTo(p1.x, p1.y);
        glow.stroke();
        glow.restore();
      }
    }
  }

  // Sharp angular dry-brush ink-flame wisps rising off Claude's shadow clones
  function drawCloneWisps(C, cam, J, st, t, alpha) {
    const fg = C.fg;
    const glow = C.glowF || C.glowB;
    const seed = toNumSeed(st.seed, 1) * 31.7;
    const pts = [J.head, J.lSh, J.rSh, J.chest, J.pelvis];

    for (let i = 0; i < 8; i++) {
      const base = pts[i % pts.length];
      const phase = (t * 2.6 + M3.hash(seed + i * 5.1)) % 1;
      const p3 = [
        base[0] + M3.noise1(t * 4 + i, seed) * 0.24,
        base[1] + phase * 0.72,
        base[2] + M3.noise1(t * 4 + i, seed + 9.3) * 0.24,
      ];
      const p2 = CAM3D.project(cam, p3);
      if (!p2.visible) continue;
      const wAlpha = Math.sin(phase * Math.PI) * 0.80 * alpha;
      const sz = Math.max(1.5, (0.048 * (1 - phase * 0.55)) * p2.scale);
      const tilt = M3.noise1(t * 6 + i * 3, seed) * 0.45 - Math.PI * 0.5;

      if (fg) {
        fg.save();
        fg.translate(p2.x, p2.y);
        fg.rotate(tilt);
        fg.globalAlpha = M3.clamp(wAlpha * 0.85, 0, 0.9);
        fg.fillStyle = '#060408';
        fg.strokeStyle = '#ff4814';
        fg.lineWidth = Math.max(0.85, sz * 0.18);
        fg.beginPath();
        fg.moveTo(-sz * 1.1, 0);
        fg.lineTo(0, -sz * 0.32);
        fg.lineTo(sz * 1.5, 0);
        fg.lineTo(0, sz * 0.28);
        fg.closePath();
        fg.fill();
        fg.stroke();
        fg.restore();
      }

      if (glow && i % 2 === 0) {
        glow.save();
        glow.globalCompositeOperation = 'lighter';
        glow.translate(p2.x, p2.y);
        glow.rotate(tilt);
        glow.globalAlpha = M3.clamp(wAlpha * 0.46, 0, 0.55);
        glow.fillStyle = i % 4 === 0 ? '#ff8c38' : '#ff4614';
        glow.beginPath();
        glow.moveTo(-sz * 0.9, 0);
        glow.lineTo(0, -sz * 0.18);
        glow.lineTo(sz * 1.2, 0);
        glow.lineTo(0, sz * 0.18);
        glow.closePath();
        glow.fill();
        glow.restore();
      }
    }
  }

  // --- Master Actor Renderer (3D Depth-Sorted Sub-Parts + Cloth + Weapons) --
  function drawActor(C, cam, actorFn, t, opts) {
    const o = opts || {};
    const st = typeof actorFn === 'function' ? actorFn(t) : actorFn;
    if (!st) return null;

    const J = solve(st);
    const depth = M3.dot(M3.sub(J.pelvis, cam.pos), cam.fwd);

    const rawAlpha = st.alpha != null ? st.alpha : 1;
    const dissolve = M3.clamp(st.dissolve || 0, 0, 1);
    const emergence = M3.clamp(st.portalEmergence != null ? st.portalEmergence : 1, 0, 1);
    const recallFade = M3.clamp(st.recallFade || 0, 0, 1);

    // Draw dissolve / recall bursts even as body fades out
    if (dissolve > 0.02 && dissolve < 0.995 && rawAlpha > 0.01) {
      drawDissolveShards(C, cam, J, dissolve, st, t);
    }
    if (recallFade > 0.02 && recallFade < 0.995 && rawAlpha > 0.01) {
      drawRecallDematerialize(C, cam, J, recallFade, st, t);
    }

    const bodyAlpha = rawAlpha
      * (1 - M3.smooth(0.08, 0.78, dissolve))
      * (1 - M3.smooth(0.05, 0.72, recallFade))
      * M3.smooth(0.0, 0.15, emergence);

    if (bodyAlpha <= 0.01 || depth <= cam.near) {
      return { J, depth, st };
    }

    const arch = getArch(J.kind);
    const fg = C.fg;
    const glowF = C.glowF || null;
    const glowB = C.glowB || glowF;
    const accent = st.accentCol || arch.accentCol;
    const rimCol = st.accentCol || arch.rimCol;

    const style = {
      fill: arch.bodyFill,
      mid: arch.bodyMid,
      highlight: arch.bodyHighlight,
      headFill: arch.headFill,
      headMid: arch.headMid,
      headShade: arch.headShade,
      isCodexSplit: J.kind === 'codex',
      isClone: J.kind === 'clone',
      outline: arch.outline,
      rimCol,
      accentCol: accent,
      eyeCol: st.eyeCol || arch.eyeCol,
      eyeCore: arch.eyeCore,
      rimAlpha: J.kind === 'clone' ? 0.92 : (J.kind === 'codex' ? 0.84 : 0.82),
      glowAlpha: arch.auraGain,
      alpha: bodyAlpha,
      bulge: J.kind === 'spirit' ? 0.22 : 0.16,
    };

    // Optional spatial portal clip mask (for Spirit Warrior portalEmergence / portalClipY)
    let clipped = false;
    let clippedGlow = false;
    let clipScanY = null;
    let clipActiveCut = false;
    const hasPortalClip = (st.portalClipY != null) || (emergence < 0.995);
    if (hasPortalClip) {
      const floorY = st.pos ? st.pos[1] : 0;
      const topY = floorY + 2.4 * J.scale;
      const cutWorldY = st.portalClipY != null
        ? st.portalClipY
        : M3.lerp(topY, floorY - 0.15, emergence);
      clipActiveCut = (emergence > 0.03 && emergence < 0.98) ||
        (st.portalClipY != null && floorY < st.portalClipY - 0.04 && topY > st.portalClipY + 0.04);
      const pCut = CAM3D.project(cam, [J.pelvis[0], cutWorldY, J.pelvis[2]]);
      if (pCut.visible) {
        clipScanY = pCut.y;
        const clipH = M3.clamp(pCut.y, 0, cam.H);
        fg.save();
        fg.beginPath();
        fg.rect(0, 0, cam.W, clipH);
        fg.clip();
        clipped = true;
        if (glowF) {
          glowF.save();
          glowF.beginPath();
          glowF.rect(0, 0, cam.W, clipH);
          glowF.clip();
          clippedGlow = true;
        }
      }
    }

    // Subtle controlled ambient aura halo behind actor on C.glowB (never blurs daylight silhouette)
    if (glowB && arch.auraGain > 0.1) {
      const pMid = CAM3D.project(cam, J.chest);
      if (pMid.visible) {
        const rad = M3.clamp(pMid.scale * 0.78 * J.scale, 16, 240);
        const ag = glowB.createRadialGradient(pMid.x, pMid.y, rad * 0.08, pMid.x, pMid.y, rad);
        ag.addColorStop(0, rimCol);
        ag.addColorStop(1, 'rgba(0,0,0,0)');
        glowB.save();
        glowB.globalCompositeOperation = 'lighter';
        glowB.globalAlpha = M3.clamp(bodyAlpha * (J.kind === 'clone' ? 0.16 : 0.095), 0, 0.22);
        glowB.fillStyle = ag;
        glowB.beginPath();
        glowB.arc(pMid.x, pMid.y, rad, 0, M3.TAU);
        glowB.fill();
        glowB.restore();
      }
    }

    // Multi-frame velocity smear streaks behind fast dashes & strikes
    if (o.smear !== false && typeof actorFn === 'function') {
      drawVelocitySmears(C, cam, actorFn, t, J, st, style);
    }

    // --- Evaluate Stateless 3D Cloth (Headbands, Sash, Cape, Plume) ---------
    const cuts = st.cuts || (actorFn && actorFn.cuts) || [];
    const wind = st.wind || [-2.6, 0.35, -0.45];
    const seedBase = toNumSeed(st.seed, J.kind === 'codex' ? 11 : 3);
    const clothTasks = [];

    if (CLOTH3D && o.cloth !== false) {
      const solveAt = (tau) => (typeof actorFn === 'function' ? solve(actorFn(tau)) : J);

      if (J.kind === 'claude') {
        // Twin long flowing 3D vermilion headband/scarf tails from back of head
        const anchorHeadBack = (tau) => {
          const Jt = solveAt(tau);
          return {
            pos: M3.mad(M3.mad(Jt.head, Jt.headFwd, -Jt.headR * 0.82), Jt.headUp, -Jt.headR * 0.06),
            dir: M3.norm(M3.mad(M3.neg(Jt.headFwd), [0, -0.25, 0], 1), [-1, -0.2, 0]),
          };
        };
        const tail1 = CLOTH3D.ribbon3D(anchorHeadBack, t, cuts, {
          n: 11, seg: 0.145 * J.scale, lag: 0.020, wind, gravity: 1.8, amp: 0.12, freq: 14.5, seed: seedBase + 1,
        });
        const tail2 = CLOTH3D.ribbon3D(anchorHeadBack, t, cuts, {
          n: 9, seg: 0.125 * J.scale, lag: 0.024, wind: [wind[0] * 0.92, wind[1] + 0.25, wind[2] + 0.35],
          gravity: 2.1, amp: 0.14, freq: 12.2, seed: seedBase + 5.7,
        });
        // Vermilion waist sash trailing off pelvis
        const anchorWaist = (tau) => {
          const Jt = solveAt(tau);
          return {
            pos: M3.mad(M3.mad(Jt.pelvis, Jt.pelvFwd, -0.10 * Jt.scale), Jt.pelvRight, -0.06 * Jt.scale),
            dir: M3.norm(M3.mad(M3.neg(Jt.pelvFwd), [0, -0.55, 0], 1), [-0.8, -0.6, 0]),
          };
        };
        const sash = CLOTH3D.ribbon3D(anchorWaist, t, cuts, {
          n: 8, seg: 0.115 * J.scale, lag: 0.022, wind, gravity: 2.8, amp: 0.09, freq: 11.5, seed: seedBase + 9.1,
        });

        const dT1 = M3.dot(M3.sub(tail1[2], cam.pos), cam.fwd);
        const dT2 = M3.dot(M3.sub(tail2[2], cam.pos), cam.fwd);
        const dSa = M3.dot(M3.sub(sash[2], cam.pos), cam.fwd);

        clothTasks.push({
          z: dT1,
          draw: () => CLOTH3D.drawRibbon3D(fg, glowF, cam, tail1, {
            w0: 0.115 * J.scale, w1: 0.022 * J.scale, col0: '#ff4618', col1: '#b81a08', col2: '#ff7838',
            rimCol: '#ff6629', outline: '#0b080a', alpha: bodyAlpha, glowAlpha: 0.45, swallowtail: true, twistPhase: t * 4,
          }),
        });
        clothTasks.push({
          z: dT2,
          draw: () => CLOTH3D.drawRibbon3D(fg, glowF, cam, tail2, {
            w0: 0.092 * J.scale, w1: 0.015 * J.scale, col0: '#e83412', col1: '#8e1307', col2: '#ff5c24',
            rimCol: '#ff521c', outline: '#0b080a', alpha: bodyAlpha * 0.94, glowAlpha: 0.35, twistPhase: t * 4.5 + 1.8,
          }),
        });
        clothTasks.push({
          z: dSa,
          draw: () => CLOTH3D.drawRibbon3D(fg, glowF, cam, sash, {
            w0: 0.105 * J.scale, w1: 0.025 * J.scale, col0: '#e63310', col1: '#9c1508', col2: '#ff6228',
            rimCol: '#ff5020', outline: '#0a0709', alpha: bodyAlpha * 0.95, glowAlpha: 0.32, swallowtail: true,
          }),
        });
      } else if (J.kind === 'codex') {
        // Sweeping 3D midnight-indigo cape anchored to left & right shoulders!
        const anchorLSh = (tau) => {
          const Jt = solveAt(tau);
          return {
            pos: M3.mad(M3.mad(Jt.lSh, Jt.chestFwd, -0.08 * Jt.scale), Jt.chestUp, 0.03 * Jt.scale),
            dir: M3.norm(M3.mad(M3.neg(Jt.chestFwd), [0, -0.85, 0], 1), [0.6, -0.8, 0]),
          };
        };
        const anchorRSh = (tau) => {
          const Jt = solveAt(tau);
          return {
            pos: M3.mad(M3.mad(Jt.rSh, Jt.chestFwd, -0.08 * Jt.scale), Jt.chestUp, 0.03 * Jt.scale),
            dir: M3.norm(M3.mad(M3.neg(Jt.chestFwd), [0, -0.85, 0], 1), [0.6, -0.8, 0]),
          };
        };
        const capeWind = [wind[0] * 0.85, wind[1] + 0.18, wind[2] - 0.25];
        const capeL = CLOTH3D.ribbon3D(anchorLSh, t, cuts, {
          n: 10, seg: 0.19 * J.scale, lag: 0.024, wind: capeWind, gravity: 3.1, amp: 0.11, freq: 10.2, seed: seedBase + 2.3,
        });
        const capeR = CLOTH3D.ribbon3D(anchorRSh, t, cuts, {
          n: 10, seg: 0.19 * J.scale, lag: 0.024, wind: capeWind, gravity: 3.1, amp: 0.11, freq: 10.2, seed: seedBase + 4.9,
        });
        const capeCenter = M3.lerp3(capeL[4], capeR[4], 0.5);
        const dCape = M3.dot(M3.sub(capeCenter, cam.pos), cam.fwd);

        clothTasks.push({
          z: dCape,
          draw: () => CLOTH3D.drawCape3D(fg, glowF, cam, capeL, capeR, {
            outerCol: '#121b3b', outerHighlight: '#1f305e', outerShade: '#080d20',
            innerCol: '#4f85c6', innerShade: '#244a85', innerSilver: '#d4eaff', innerGlow: '#60eaff',
            rimCol: '#26e0ff', outline: '#070b18', alpha: bodyAlpha, glowAlpha: 0.42, billow: 0.21, hemFlare: 0.43, t,
          }),
        });

        // Twin flowing high-contrast indigo-to-silver-cyan head ribbons
        const anchorCodexHead = (tau) => {
          const Jt = solveAt(tau);
          return {
            pos: M3.mad(Jt.head, Jt.headFwd, -Jt.headR * 0.84),
            dir: M3.norm(M3.mad(M3.neg(Jt.headFwd), [0, -0.25, 0], 1), [0.8, -0.2, 0]),
          };
        };
        const rib1 = CLOTH3D.ribbon3D(anchorCodexHead, t, cuts, {
          n: 9, seg: 0.125 * J.scale, lag: 0.020, wind, gravity: 1.6, amp: 0.11, freq: 14.0, seed: seedBase + 8.2,
        });
        const rib2 = CLOTH3D.ribbon3D(anchorCodexHead, t, cuts, {
          n: 8, seg: 0.105 * J.scale, lag: 0.024, wind: [wind[0], wind[1] + 0.22, wind[2] + 0.3],
          gravity: 1.9, amp: 0.12, freq: 12.6, seed: seedBase + 13.7,
        });
        clothTasks.push({
          z: M3.dot(M3.sub(rib1[2], cam.pos), cam.fwd),
          draw: () => CLOTH3D.drawRibbon3D(fg, glowF, cam, rib1, {
            w0: 0.088 * J.scale, w1: 0.013 * J.scale, col0: '#16284e', col1: '#249ad4', col2: '#d8f6ff',
            rimCol: '#26e0ff', outline: '#081022', alpha: bodyAlpha, glowAlpha: 0.36, twistPhase: t * 4.2,
          }),
        });
        clothTasks.push({
          z: M3.dot(M3.sub(rib2[2], cam.pos), cam.fwd),
          draw: () => CLOTH3D.drawRibbon3D(fg, glowF, cam, rib2, {
            w0: 0.070 * J.scale, w1: 0.011 * J.scale, col0: '#122040', col1: '#1a6da8', col2: '#a6edff',
            rimCol: '#26e0ff', outline: '#081022', alpha: bodyAlpha * 0.92, glowAlpha: 0.28, twistPhase: t * 4.7 + 2.1,
          }),
        });
      } else if (J.kind === 'clone') {
        // Dynamic flowing 3D torn crimson-ink neck streamer (~0.85u jagged fiery ink-wisp tail!)
        const anchorCloneNeck = (tau) => {
          const Jt = solveAt(tau);
          return {
            pos: M3.mad(M3.mad(Jt.neck, Jt.chestFwd, -0.07 * Jt.scale), Jt.chestUp, 0.02 * Jt.scale),
            dir: M3.norm(M3.mad(M3.neg(Jt.chestFwd), [0, -0.18, 0], 1), [-1, -0.15, 0]),
          };
        };
        const cStreamer = CLOTH3D.ribbon3D(anchorCloneNeck, t, cuts, {
          n: 8, seg: 0.112 * J.scale, lag: 0.017, wind, gravity: 1.25, amp: 0.135, freq: 17.5, seed: seedBase + 3.4,
        });
        clothTasks.push({
          z: M3.dot(M3.sub(cStreamer[2], cam.pos), cam.fwd),
          draw: () => CLOTH3D.drawRibbon3D(fg, glowF, cam, cStreamer, {
            w0: 0.106 * J.scale, w1: 0.010 * J.scale, col0: '#090508', col1: '#4a0b08', col2: '#ff4e14',
            rimCol: '#ff521c', outline: '#050408', alpha: bodyAlpha * 0.96, glowAlpha: 0.50, swallowtail: true, twistPhase: t * 6.2,
          }),
        });
      } else if (J.kind === 'spirit' && J.spiritRole === 'twinblade') {
        // #2 Twin-Blade Striker: 2 short fluttering electric-cyan cloth neck streamers (~0.72u, narrow & crisp!)
        const anchorNeckBack = (tau) => {
          const Jt = solveAt(tau);
          return {
            pos: M3.mad(M3.mad(Jt.neck, Jt.chestFwd, -0.07 * Jt.scale), Jt.chestUp, 0.02 * Jt.scale),
            dir: M3.norm(M3.mad(M3.neg(Jt.chestFwd), [0, -0.22, 0], 1), [0.8, -0.2, 0]),
          };
        };
        const strm1 = CLOTH3D.ribbon3D(anchorNeckBack, t, cuts, {
          n: 7, seg: 0.120 * J.scale, lag: 0.018, wind, gravity: 1.4, amp: 0.11, freq: 16.5, seed: seedBase + 17.2,
        });
        const strm2 = CLOTH3D.ribbon3D(anchorNeckBack, t, cuts, {
          n: 6, seg: 0.115 * J.scale, lag: 0.021, wind: [wind[0] * 0.9, wind[1] + 0.25, wind[2] + 0.32],
          gravity: 1.6, amp: 0.12, freq: 14.8, seed: seedBase + 23.9,
        });
        clothTasks.push({
          z: M3.dot(M3.sub(strm1[2], cam.pos), cam.fwd),
          draw: () => CLOTH3D.drawRibbon3D(fg, glowF, cam, strm1, {
            w0: 0.064 * J.scale, w1: 0.008 * J.scale, col0: '#164572', col1: '#24c8f5', col2: '#cbfaff',
            rimCol: '#38e8ff', outline: '#050d1e', alpha: bodyAlpha, glowAlpha: 0.36, swallowtail: true, twistPhase: t * 5.2,
          }),
        });
        clothTasks.push({
          z: M3.dot(M3.sub(strm2[2], cam.pos), cam.fwd),
          draw: () => CLOTH3D.drawRibbon3D(fg, glowF, cam, strm2, {
            w0: 0.052 * J.scale, w1: 0.007 * J.scale, col0: '#11345c', col1: '#1ea0d8', col2: '#9cf4ff',
            rimCol: '#26e0ff', outline: '#050d1e', alpha: bodyAlpha * 0.92, glowAlpha: 0.28, twistPhase: t * 5.6 + 1.9,
          }),
        });
      }
    }

    // --- True 3D Depth-Sorted Body Part Queue (Painter's Order!) ------------
    const B = J.bulk;
    const parts = clothTasks.slice();

    const addLimbPart = (a3, b3, rA, rB, extraStyle) => {
      const mid3 = M3.lerp3(a3, b3, 0.5);
      const z = M3.dot(M3.sub(mid3, cam.pos), cam.fwd);
      const stLimb = extraStyle ? Object.assign({}, style, extraStyle) : style;
      parts.push({
        z,
        draw: () => {
          const pA = CAM3D.project(cam, a3);
          const pB = CAM3D.project(cam, b3);
          drawTaperedLimb(fg, glowF, pA, pB, rA * B, rB * B, stLimb);
        },
      });
    };

    // Legs (athletic sculpted thighs tapering cleanly to bold martial-artist calves & feet!)
    addLimbPart(J.lHip, J.lKnee, 0.102, 0.074);
    addLimbPart(J.lKnee, J.lFoot, 0.074, 0.046, { bulge: 0.21 });
    addLimbPart(J.rHip, J.rKnee, 0.102, 0.074);
    addLimbPart(J.rKnee, J.rFoot, 0.074, 0.046, { bulge: 0.21 });

    // Sculpted feet
    parts.push({
      z: M3.dot(M3.sub(J.lFoot, cam.pos), cam.fwd),
      draw: () => drawFoot(fg, cam, J.lFoot, J.fwd, J.up, B, style),
    });
    parts.push({
      z: M3.dot(M3.sub(J.rFoot, cam.pos), cam.fwd),
      draw: () => drawFoot(fg, cam, J.rFoot, J.fwd, J.up, B, style),
    });

    // Arms (sculpted deltoid taper -> elbow -> bold forearm silhouette!)
    addLimbPart(J.lSh, J.lElb, 0.084, 0.061);
    addLimbPart(J.lElb, J.lHand, 0.062, 0.042, { bulge: 0.19 });
    addLimbPart(J.rSh, J.rElb, 0.084, 0.061);
    addLimbPart(J.rElb, J.rHand, 0.062, 0.042, { bulge: 0.19 });

    // Sleek lean athletic neck supporting the refined ~1:7.2 head
    addLimbPart(J.chest, J.neck, 0.060, 0.049, { bulge: 0.04, rimAlpha: 0.32 });

    // Torso (pelvis -> spine -> chest + shoulders + Codex/Spirit armor)
    parts.push({
      z: M3.dot(M3.sub(J.spine, cam.pos), cam.fwd),
      draw: () => drawTorsoSegment(fg, glowF, cam, J, style),
    });

    // Spirit Sub-Agent role-specific shoulder/collar plates (skipped for lean Twin-Blade!)
    if (J.kind === 'spirit' && J.spiritRole !== 'twinblade') {
      parts.push({
        z: M3.dot(M3.sub(J.lSh, cam.pos), cam.fwd) - 0.03,
        draw: () => drawPauldron(fg, glowF, cam, J.lSh, J.chestRight, J.chestUp, -1, J.scale, style, J.spiritRole),
      });
      parts.push({
        z: M3.dot(M3.sub(J.rSh, cam.pos), cam.fwd) - 0.03,
        draw: () => drawPauldron(fg, glowF, cam, J.rSh, J.chestRight, J.chestUp, 1, J.scale, style, J.spiritRole),
      });
    }

    // #1 Shield Vanguard: left-hand mounted 3D obsidian-cyan energy buckler shield!
    if (J.kind === 'spirit' && J.spiritRole === 'shield' && !J.wpnHidden) {
      const shCenter = M3.mad(J.lHand, J.fwd, 0.09 * J.scale);
      parts.push({
        z: M3.dot(M3.sub(shCenter, cam.pos), cam.fwd) - 0.04,
        draw: () => drawEnergyShield3D(fg, glowF, cam, J, style, t),
      });
    }

    // #2 Twin-Blade Striker: left-hand curved reverse-grip dagger!
    if (J.kind === 'spirit' && J.spiritRole === 'twinblade' && !J.wpnHidden && J.lWpnBase) {
      parts.push({
        z: M3.dot(M3.sub(J.lWpnMid, cam.pos), cam.fwd),
        draw: () => drawCurvedDagger3D(fg, glowF, cam, J.lWpnBase, J.lWpnDir, J.lWpnUp, J.lWpnLen, bodyAlpha, style),
      });
    }

    // Primary weapon (depth-sorted cleanly by its grip/center depth relative to torso & arms!)
    if (!J.wpnHidden) {
      const wAnchor3 = M3.lerp3(J.wpnBase, J.wpnTip, 0.42);
      parts.push({
        z: M3.dot(M3.sub(wAnchor3, cam.pos), cam.fwd),
        draw: () => drawWeapon3D(fg, glowF, cam, J, st, style),
      });
    }

    // Expressive oval head + headband/helm + blazing anime eye-streak flare
    parts.push({
      z: M3.dot(M3.sub(J.head, cam.pos), cam.fwd),
      draw: () => drawHeadAndEyes(fg, glowF, cam, J, st, style, t),
    });

    // Sort farthest -> nearest (Painter's algorithm) and draw!
    parts.sort((a, b) => b.z - a.z);

    fg.save();
    fg.globalAlpha = M3.clamp(bodyAlpha, 0, 1);
    for (let i = 0; i < parts.length; i++) {
      parts[i].draw();
    }
    fg.restore();

    // Clone fiery ink wisps
    if (J.kind === 'clone' && bodyAlpha > 0.15) {
      drawCloneWisps(C, cam, J, st, t, bodyAlpha);
    }

    // Active Spirit Sub-Agent subtle razor-thin electric-cyan poise sparks (140 BPM stepped micro-arcs!)
    if (J.kind === 'spirit' && bodyAlpha > 0.25 && recallFade < 0.12 && glowF) {
      const spSeed = toNumSeed(st.seed, 7) * 19.3;
      const stepIdx = Math.floor((t || 0) * 14);
      const anchors = [J.wpnTip, J.lSh, J.rSh, J.lHand, J.chest];
      glowF.save();
      glowF.globalCompositeOperation = 'lighter';
      for (let si = 0; si < 2; si++) {
        const h = M3.hash(spSeed + stepIdx * 7.13 + si * 31.7);
        if (h < 0.35) continue; // Crisp intermittent electric snap
        const a3 = anchors[(stepIdx + si * 2) % anchors.length];
        if (!a3) continue;
        const p0 = CAM3D.project(cam, a3);
        if (!p0.visible) continue;
        const lenPx = M3.clamp(p0.scale * (0.11 + 0.08 * h) * J.scale, 4, 28);
        const ang = M3.hash(spSeed + stepIdx * 11.9 + si * 5.3) * M3.TAU;
        const midX = p0.x + Math.cos(ang + 0.45) * lenPx * 0.52;
        const midY = p0.y + Math.sin(ang + 0.45) * lenPx * 0.52;
        const endX = p0.x + Math.cos(ang) * lenPx;
        const endY = p0.y + Math.sin(ang) * lenPx;
        glowF.globalAlpha = M3.clamp(bodyAlpha * (0.28 + 0.30 * h), 0, 0.52);
        glowF.strokeStyle = si === 0 ? '#26e0ff' : '#d8fcff';
        glowF.lineWidth = M3.clamp(p0.scale * 0.007, 0.9, 2.0);
        glowF.lineCap = 'round';
        glowF.beginPath();
        glowF.moveTo(p0.x, p0.y);
        glowF.lineTo(midX, midY);
        glowF.lineTo(endX, endY);
        glowF.stroke();
      }
      glowF.restore();
    }

    if (clipped) {
      fg.restore();
      if (clippedGlow) glowF.restore();
      // Blazing cyan spatial emergence scanline rim right at portal cutline!
      if (glowF && clipScanY != null && clipActiveCut) {
        const pMid = CAM3D.project(cam, J.pelvis);
        const halfW = M3.clamp((pMid.scale || 300) * 0.55 * J.scale, 30, 320);
        glowF.save();
        glowF.globalCompositeOperation = 'lighter';
        glowF.globalAlpha = 0.85;
        glowF.strokeStyle = '#38ebff';
        glowF.lineWidth = 4.5;
        glowF.beginPath();
        glowF.moveTo(pMid.x - halfW, clipScanY);
        glowF.lineTo(pMid.x + halfW, clipScanY);
        glowF.stroke();
        glowF.strokeStyle = '#ffffff';
        glowF.lineWidth = 1.8;
        glowF.stroke();
        glowF.restore();
      }
    }

    return { J, depth, st };
  }

  // --- Depth-Sorted Multi-Actor Collector -----------------------------------
  // Flexibly supports:
  //   collectRenderables(list, cam, t, opts)
  //   collectRenderables(list, t, cam, opts)
  //   collectRenderables(list, t)  (uses -pos.z default depth, re-sortable via .drawAll(C, cam))
  function collectRenderables(list, arg2, arg3, arg4) {
    let cam = null, t = 0, opts = {};
    if (arg2 && typeof arg2 === 'object' && typeof arg2.focal === 'number') {
      cam = arg2;
      t = typeof arg3 === 'number' ? arg3 : 0;
      opts = arg4 || {};
    } else if (typeof arg2 === 'number') {
      t = arg2;
      if (arg3 && typeof arg3 === 'object' && typeof arg3.focal === 'number') {
        cam = arg3;
        opts = arg4 || {};
      } else {
        opts = arg3 || {};
      }
    }

    const entries = [];
    const items = list || [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item) continue;

      if (typeof item === 'function') {
        const st = item(t);
        if (!st) continue;
        const J = solve(st);
        const depth = cam
          ? M3.dot(M3.sub(J.pelvis, cam.pos), cam.fwd)
          : -J.pelvis[2];
        entries.push({
          depth,
          pos: J.pelvis,
          st,
          J,
          actorFn: item,
          draw: (C, drawCam) => drawActor(C, drawCam || cam, item, t, opts),
        });
      } else if (typeof item.draw === 'function') {
        const pos = item.pos ? M3.toV3(item.pos) : [0, 0, 0];
        const depth = item.depth != null
          ? item.depth
          : (cam ? M3.dot(M3.sub(pos, cam.pos), cam.fwd) : -pos[2]);
        entries.push({
          depth,
          pos,
          draw: (C, drawCam) => item.draw(C, drawCam || cam, t),
        });
      } else if (typeof item.fn === 'function') {
        const st = item.fn(t);
        if (!st) continue;
        const J = solve(st);
        const depth = cam
          ? M3.dot(M3.sub(J.pelvis, cam.pos), cam.fwd)
          : -J.pelvis[2];
        const itemOpts = Object.assign({}, opts, item.opts || {});
        entries.push({
          depth,
          pos: J.pelvis,
          st,
          J,
          actorFn: item.fn,
          draw: (C, drawCam) => drawActor(C, drawCam || cam, item.fn, t, itemOpts),
        });
      }
    }

    // Painter's order: farthest (largest depth) drawn first!
    entries.sort((a, b) => b.depth - a.depth);

    // Convenience batch renderer that re-sorts cleanly if a different cam is passed at draw time
    entries.drawAll = entries.render = function drawAll(C, drawCam) {
      const activeCam = drawCam || cam;
      if (activeCam && !cam) {
        for (let i = 0; i < entries.length; i++) {
          if (entries[i].pos) {
            entries[i].depth = M3.dot(M3.sub(entries[i].pos, activeCam.pos), activeCam.fwd);
          }
        }
        entries.sort((a, b) => b.depth - a.depth);
      }
      for (let i = 0; i < entries.length; i++) {
        entries[i].draw(C, activeCam);
      }
    };

    return entries;
  }

  // --- S02 Dramatic Sakuga Macro Eye / Weapon Close-Up Helper ---------------
  function drawCloseUpEye(C, side, t, progress) {
    const p = M3.clamp(progress != null ? progress : 0.5, 0, 1);
    const isClaude = side === 'claude' || side === 'red';
    const W = 1920, H = 1080;
    const fg = C.fg;
    const glow = C.glowF || C.glowB;
    const bg = C.bg;

    const snap = M3.E.outExpo(M3.clamp(p * 1.45, 0, 1));
    const microX = M3.noise1(t * 24, isClaude ? 3.1 : 9.7) * 8 * (1 - p * 0.4);
    const microY = M3.noise1(t * 27, isClaude ? 7.4 : 15.2) * 6 * (1 - p * 0.4);

    // Moody dramatic backdrop gradient
    if (bg) {
      bg.save();
      const bGrad = bg.createLinearGradient(0, 0, W, H);
      if (isClaude) {
        bGrad.addColorStop(0, '#090609');
        bGrad.addColorStop(0.55, '#1e0b0d');
        bGrad.addColorStop(1, '#3b100b');
      } else {
        bGrad.addColorStop(0, '#070c1a');
        bGrad.addColorStop(0.55, '#0f1c38');
        bGrad.addColorStop(1, '#16385c');
      }
      bg.fillStyle = bGrad;
      bg.fillRect(0, 0, W, H);
      bg.restore();
    }

    // Sweeping dramatic diagonal head & brow silhouette across 1920×1080
    fg.save();
    fg.translate(W * 0.5 + microX, H * 0.5 + microY);
    fg.rotate(isClaude ? -0.14 : 0.14);

    // Sculpted close-up head silhouette
    fg.beginPath();
    if (isClaude) {
      fg.ellipse(-180 + snap * 90, 90, 820, 660, 0.08, 0, M3.TAU);
      fg.fillStyle = '#090a0f';
      fg.fill();
      // Vermilion headband slash cutting diagonally across top brow
      fg.beginPath();
      fg.moveTo(-1100, -240);
      fg.quadraticCurveTo(-80, -140, 980, -290);
      fg.lineTo(980, -110);
      fg.quadraticCurveTo(-80, 10, -1100, -90);
      fg.closePath();
      fg.fillStyle = '#d92f10';
      fg.fill();
      fg.strokeStyle = '#ff6830';
      fg.lineWidth = 6;
      fg.stroke();
    } else {
      fg.ellipse(180 - snap * 90, 90, 820, 660, -0.08, 0, M3.TAU);
      const cGrad = fg.createLinearGradient(-500, -400, 700, 500);
      cGrad.addColorStop(0, '#edf3fc');
      cGrad.addColorStop(0.55, '#b6c7e2');
      cGrad.addColorStop(1, '#203056');
      fg.fillStyle = cGrad;
      fg.fill();
      fg.strokeStyle = '#14203d';
      fg.lineWidth = 10;
      fg.stroke();
      // Deep shadow band over Codex's eye for razor contrast
      fg.beginPath();
      fg.moveTo(-1050, -190);
      fg.quadraticCurveTo(100, -110, 1100, -240);
      fg.lineTo(1100, 110);
      fg.quadraticCurveTo(100, 160, -1050, 90);
      fg.closePath();
      fg.fillStyle = 'rgba(12, 20, 44, 0.86)';
      fg.fill();
    }

    // Razor-sharp narrow anime eye snapping open!
    const eyeX = isClaude ? 110 : -110;
    const eyeY = 20;
    const openH = (8 + 34 * snap);
    const eyeW = 185 + 55 * snap;

    fg.beginPath();
    if (isClaude) {
      fg.moveTo(eyeX - eyeW, eyeY - 14);
      fg.quadraticCurveTo(eyeX - 20, eyeY - openH * 1.10, eyeX + eyeW, eyeY - 4);
      fg.quadraticCurveTo(eyeX + 10, eyeY + openH * 0.90, eyeX - eyeW, eyeY - 14);
    } else {
      fg.moveTo(eyeX + eyeW, eyeY - 14);
      fg.quadraticCurveTo(eyeX + 20, eyeY - openH * 1.10, eyeX - eyeW, eyeY - 4);
      fg.quadraticCurveTo(eyeX - 10, eyeY + openH * 0.90, eyeX + eyeW, eyeY - 14);
    }
    fg.closePath();
    fg.fillStyle = isClaude ? '#fff3d4' : '#f2ffff';
    fg.fill();
    fg.strokeStyle = isClaude ? '#ff4614' : '#26e0ff';
    fg.lineWidth = 8;
    fg.stroke();

    // Foreground weapon steel edge flash (crisp obsidian tang dao / dark-steel & silver crescent halberd)
    const sweep = M3.E.outExpo(M3.clamp((p - 0.12) / 0.72, 0, 1));
    fg.beginPath();
    if (isClaude) {
      const bx = M3.lerp(-1250, -140, sweep);
      fg.moveTo(bx, 560);
      fg.lineTo(bx + 1500, 80);
      fg.lineTo(bx + 1560, 165);
      fg.lineTo(bx + 40, 640);
      fg.closePath();
      fg.fillStyle = '#0a0c13';
      fg.fill();
      fg.strokeStyle = '#e8f1fb';
      fg.lineWidth = 6;
      fg.stroke();
      fg.beginPath();
      fg.moveTo(bx + 15, 578);
      fg.lineTo(bx + 1515, 98);
      fg.strokeStyle = '#ff4818';
      fg.lineWidth = 5;
      fg.stroke();
    } else {
      const bx = M3.lerp(1250, 140, sweep);
      fg.moveTo(bx, 540);
      fg.quadraticCurveTo(bx - 640, 220, bx - 1420, 110);
      fg.lineTo(bx - 1340, 230);
      fg.quadraticCurveTo(bx - 560, 360, bx + 40, 630);
      fg.closePath();
      fg.fillStyle = '#e2eefc';
      fg.fill();
      fg.strokeStyle = '#091022';
      fg.lineWidth = 10;
      fg.stroke();
      fg.beginPath();
      fg.moveTo(bx, 540);
      fg.quadraticCurveTo(bx - 640, 220, bx - 1420, 110);
      fg.strokeStyle = '#26e0ff';
      fg.lineWidth = 6;
      fg.stroke();
    }
    fg.restore();

    // Crisp razor-thin sakuga eye lance + electric sparks / fiery embers on C.glowF
    if (glow) {
      glow.save();
      glow.globalCompositeOperation = 'lighter';
      glow.translate(W * 0.5 + microX, H * 0.5 + microY);
      glow.rotate(isClaude ? -0.14 : 0.14);

      const ex = isClaude ? 110 : -110;
      const ey = 20;
      const lance = (480 + 640 * snap);
      const col = isClaude ? '#ff4a18' : '#26e0ff';
      const core = isClaude ? '#fff4d4' : '#f0ffff';

      // Sleek razor-thin horizontal eye streak
      glow.globalAlpha = 0.72;
      glow.fillStyle = col;
      glow.beginPath();
      glow.moveTo(ex - lance, ey);
      glow.lineTo(ex, ey - 18 * snap - 4);
      glow.lineTo(ex + lance, ey);
      glow.lineTo(ex, ey + 18 * snap + 4);
      glow.closePath();
      glow.fill();

      glow.fillStyle = core;
      glow.beginPath();
      glow.moveTo(ex - lance * 0.65, ey);
      glow.lineTo(ex, ey - 7 * snap - 2);
      glow.lineTo(ex + lance * 0.65, ey);
      glow.lineTo(ex, ey + 7 * snap + 2);
      glow.closePath();
      glow.fill();

      // Codex electric lightning arcs / Claude drifting ember sparks
      if (!isClaude) {
        glow.strokeStyle = '#5cf0ff';
        glow.lineWidth = 4.5;
        for (let b = 0; b < 5; b++) {
          let lx = ex + (b - 2) * 55;
          let ly = ey;
          const dirX = (b % 2 === 0 ? -1 : 1) * (140 + b * 45);
          const dirY = (b - 2) * 75;
          glow.beginPath();
          glow.moveTo(lx, ly);
          for (let s = 1; s <= 6; s++) {
            const u = s / 6;
            const jx = M3.noise1(t * 36 + b * 7 + s * 2.3, 19) * 55;
            const jy = M3.noise1(t * 39 + b * 11 + s * 3.1, 47) * 48;
            glow.lineTo(lx + dirX * u + jx, ly + dirY * u + jy);
          }
          glow.stroke();
        }
      } else {
        for (let i = 0; i < 18; i++) {
          const h1 = M3.hash(i * 13.7 + 1) * 2 - 1;
          const h2 = M3.hash(i * 29.3 + 4) * 2 - 1;
          const sx = ex + h1 * 880 + p * 220;
          const sy = ey + h2 * 420 - p * 140;
          const sr = 2.5 + M3.hash(i * 7.1) * 7.5;
          glow.globalAlpha = 0.75;
          glow.fillStyle = i % 3 === 0 ? '#ffe099' : '#ff4d18';
          glow.beginPath();
          glow.arc(sx, sy, sr, 0, M3.TAU);
          glow.fill();
        }
      }
      glow.restore();
    }
  }

  const RIG3D = {
    ARCHETYPES,
    SPIRIT_ROLE_SPECS,
    DEFAULT_POSE,
    actor,
    solve,
    drawActor,
    collectRenderables,
    drawCloseUpEye,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RIG3D;
  root.RIG3D = RIG3D;
})(typeof window !== 'undefined' ? window : globalThis);
