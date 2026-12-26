// ============================================================================
//  stickman_v2/cues.js — Single Source of Truth for the 60s 3D Stickman Fight (v2)
//  「Claude Code vs Codex」 — Dynamic Multi-Agent Tactical Battle Edition
//  60.0s · 1920×1080 · 30 fps (1800 frames) · 140 BPM
//  Loaded by BOTH headless-Chrome renderer AND Node audio synthesizer.
// ============================================================================
(function (root) {
  const BPM = 140;
  const BEAT = 60 / BPM; // 0.4285714s

  const C = {
    FPS: 30,
    W: 1920,
    H: 1080,
    DURATION: 60.0,
    BPM,
    BEAT,

    // 4 Persistent Codex Sub-Agent Archetypes (0.84–0.92x Codex height; distinct silhouettes)
    SPIRIT_ROLES: [
      { id: 'sp1', role: 'shield',    weapon: 'shield',    scale: 0.90, label: '盾卫 Vanguard' },
      { id: 'sp2', role: 'twinblade', weapon: 'twinblade', scale: 0.84, label: '双刃 Striker' },
      { id: 'sp3', role: 'breaker',   weapon: 'breaker',   scale: 0.92, label: '重锋 Breaker' },
      { id: 'sp4', role: 'lancer',    weapon: 'lancer',    scale: 0.88, label: '长狙 Lancer' },
    ],

    // 5 Acts, 14 Cinematic 3D Shots (Sub-Agent combat starts at 6.4s and drives the entire film!)
    shots: [
      // ACT I (0.0 – 11.0s): Fast Opener & First Tactical Sub-Agent Exchange
      { id: 'S01_establish',     act: 1, t0:  0.00, t1:  1.80, note: '极速 3D 高原俯冲开场，Claude 与 Codex 纵深对峙' },
      { id: 'S02_eyes',          act: 1, t0:  1.80, t1:  3.30, note: '三连快切：赤瞳拔刀 -> 冰瞳结电 -> 斜向刀锋分屏' },
      { id: 'S03_first_exchange',act: 1, t0:  3.30, t1:  6.20, note: '超音速突进第一击 + 贴地 270° 3D 环绕高速对拼' },
      { id: 'S04_first_deploy',  act: 1, t0:  6.20, t1: 11.00, note: '双机制首次亮牌：Claude 甩 1 分身踢完即散 -> Codex 0.3s 极速划缝召 #1 盾卫硬挡驻场' },

      // ACT II (11.0 – 23.0s): Aerial Debris-Hop 2vN Multi-Agent Relay Chase
      { id: 'S05_crater_lift',   act: 2, t0: 11.00, t1: 13.30, note: 'Codex 携 #1 盾卫合力轰地砸坑，掀起 14 块 3D 浮空巨石' },
      { id: 'S06_aerial_squad',  act: 2, t0: 13.30, t1: 23.00, note: 'Codex 凌空划缝召 #2 双刃夹击 vs Claude 踩石点射分身空中接力，烟雾绕后劈落对手' },

      // ACT III (23.0 – 35.0s): Clone Wave Blitz × Full 4-Unit Squad Completion & 3v4 Brawl
      { id: 'S07_clone_waves',   act: 3, t0: 23.00, t1: 29.00, note: 'Claude 星芒分波狂攻(2->3)咔咔连干 -> Codex 反手极速划缝召 #3 重锋一刀双斩分身' },
      { id: 'S08_lancer_brawl',  act: 3, t0: 29.00, t1: 35.00, note: 'Codex 侧指开缝召 #4 长狙雷枪封路 -> 3 影分身 vs 4 灵将首次全面混战' },

      // ACT IV (35.0 – 46.0s): 4-Role Squad Relay Combo & Second-Command Persistence Reveal
      { id: 'S09_squad_relay',   act: 4, t0: 35.00, t1: 40.80, note: '深蓝夜域电光指令 #1：长狙定身->双刃挑飞->盾卫撞击->重锋砸地；Claude 甩 2 替身炸烟刀刹脱身' },
      { id: 'S10_persistence',   act: 4, t0: 40.80, t1: 46.00, note: '过肩大纵深高光：Claude 孤身喘息，对面 4 异形灵将未消散齐步列阵并响应二次电光调度' },

      // ACT V (46.0 – 60.0s): 90° Starburst Dive Climax, Explicit Manual Recall & Clean Title
      { id: 'S11_star_dive',     act: 5, t0: 46.00, t1: 51.50, note: '90° 高空垂直俯冲 POV：Claude 携 8 星芒分身流星锥俯冲 vs Codex+4 灵将四象雷柱' },
      { id: 'S12_cataclysm',     act: 5, t0: 51.50, t1: 54.50, note: '核爆 9 帧手绘冲击帧 + 0.28x 慢放：8 分身同时汽化 Claude 独落左侧，Codex 4 灵将全员健在' },
      { id: 'S13_recall',        act: 5, t0: 54.50, t1: 57.80, note: '低机位诗意缓推：Claude 孤立收刀；Codex 轻抬单手将 #1盾卫/#2双刃/#3重锋/#4长狙逐一收回裂隙' },
      { id: 'S14_title',         act: 5, t0: 57.80, t1: 60.00, note: '利落红青刀光斩屏切出极简标题「Claude Code VS Codex」' },
    ],

    // Master Sound + Visual Impact Event Timeline (115+ sample-accurate cues)
    events: [
      // --- ACT I: Fast Tension -> Clash -> First Sub-Agent Exchange (0.0 – 11.0s) ---
      { t:  0.00, type: 'wind_amb',        strength: 0.70, dur: 1.8 },
      { t:  0.40, type: 'sub_swell',       strength: 0.55, dur: 1.4 },
      { t:  1.80, type: 'cut_snap',        strength: 0.80 },
      { t:  1.90, type: 'sword_draw',      strength: 0.90 },
      { t:  1.98, type: 'eye_flare',       strength: 0.75, side: 'claude' },
      { t:  2.35, type: 'cut_snap',        strength: 0.80 },
      { t:  2.45, type: 'electric_seal',   strength: 0.85 },
      { t:  2.52, type: 'eye_flare',       strength: 0.75, side: 'codex' },
      { t:  2.85, type: 'drum_fill',       strength: 0.92, dur: 0.45 },
      { t:  3.30, type: 'sonic_dash',      strength: 1.00 },
      { t:  3.85, type: 'whoosh_heavy',    strength: 0.95 },
      { t:  4.20, type: 'clash_big',       strength: 1.00 }, // First huge blade collision (bw_red hitstop!)
      { t:  4.62, type: 'clash',           strength: 0.80 }, // 270° ground-skimming orbit flurry
      { t:  5.02, type: 'clash',           strength: 0.85 },
      { t:  5.45, type: 'clash',           strength: 0.85 },
      { t:  5.88, type: 'clash_big',       strength: 0.90 },
      // First Sub-Agent Exchange!
      { t:  6.40, type: 'clone_pop',       strength: 0.88 }, // Claude quick-pops Clone #1 mid-spin!
      { t:  6.72, type: 'whoosh',          strength: 0.80 },
      { t:  6.90, type: 'kick_hit',        strength: 0.90 }, // Clone #1 sneak flank kick hits Codex!
      { t:  7.05, type: 'clone_poof',      strength: 0.82 }, // Clone #1 IMMEDIATELY shatters in vermilion smoke!
      { t:  7.32, type: 'sonic_dash',      strength: 0.88 }, // Real Claude charges the opening
      { t:  7.50, type: 'slit_open',       strength: 0.95 }, // Codex 0.3s snappy spatial slit #1!
      { t:  7.75, type: 'shield_clang',    strength: 1.00 }, // #1 Shield Vanguard steps out & hard-blocks Claude (bw_cyan hitstop!)
      { t:  8.45, type: 'whoosh_heavy',    strength: 0.85 },
      { t:  8.65, type: 'punch_crunch',    strength: 0.88 }, // #1 Shield bash-counter knocks Claude back
      { t:  9.35, type: 'clash',           strength: 0.85 }, // Claude parries Codex + #1 Shield combo
      { t:  9.85, type: 'clash',           strength: 0.85 },
      { t: 10.35, type: 'armor_lock',      strength: 0.72 }, // #1 Shield steps cleanly back beside Codex (PERSISTENT!)

      // --- ACT II: Aerial Debris-Hop Multi-Agent Relay (11.0 – 23.0s) ---
      { t: 10.90, type: 'whoosh_heavy',    strength: 0.90 },
      { t: 11.20, type: 'crater_slam',     strength: 1.00 }, // Codex + #1 Shield ground crater slam (bw_cyan hitstop!)
      { t: 11.45, type: 'debris_rise',     strength: 0.82 }, // 14 boulders lift in slow-mo!
      { t: 12.65, type: 'rock_kick',       strength: 0.75 }, // Both leap onto floating rocks
      { t: 13.15, type: 'rock_kick',       strength: 0.75 },
      { t: 13.45, type: 'slit_open',       strength: 0.95 }, // Codex mid-air 0.3s snappy spatial slit #2 -> #2 Twin-Blade!
      { t: 13.85, type: 'whoosh',          strength: 0.85 }, // #2 Twin-Blade darts across boulders!
      { t: 14.15, type: 'clash',           strength: 0.85 }, // Claude parries #2 Twin-Blade mid-air
      { t: 14.28, type: 'clone_pop',       strength: 0.80 }, // Concurrent Clone A2 keeps #1 Shield actively fighting!
      { t: 14.55, type: 'clone_pop',       strength: 0.88 }, // Claude pops aerial Clone A off rock kick!
      { t: 14.62, type: 'rock_kick',       strength: 0.78 },
      { t: 14.80, type: 'shield_clang',    strength: 0.84 }, // #1 Shield intercepts Clone A2 mid-boulder!
      { t: 14.94, type: 'clone_poof',      strength: 0.76 },
      { t: 15.10, type: 'clash',           strength: 0.90 }, // Clone A trades flurry with #2 Twin-Blade
      { t: 15.25, type: 'clone_poof',      strength: 0.82 }, // Clone A bursts into smoke blinding Twin-Blade!
      { t: 15.75, type: 'rock_kick',       strength: 0.80 },
      { t: 16.05, type: 'clone_pop',       strength: 0.90 }, // Claude chain-pops aerial Clone B & Clone C!
      { t: 16.25, type: 'clone_pop',       strength: 0.88 },
      { t: 16.85, type: 'rock_kick',       strength: 0.72 }, // Real Claude springs off upper Boulder B8!
      { t: 16.90, type: 'shield_clang',    strength: 0.92 }, // Clone B slams into #1 Shield's mid-air buckler!
      { t: 17.05, type: 'clone_poof',      strength: 0.82 }, // Clone B shatters on shield!
      { t: 17.42, type: 'clash',           strength: 0.90 }, // Real Claude mid-air spinning counter-parry vs #2 Twin-Blade!
      { t: 17.65, type: 'clash',           strength: 0.90 }, // Clone C intercepts Codex mid-air!
      { t: 17.80, type: 'clone_poof',      strength: 0.82 }, // Clone C shatters in embers!
      { t: 18.02, type: 'clone_pop',       strength: 0.82 }, // Concurrent Clone D keeps #1 Shield engaged!
      { t: 18.30, type: 'sonic_dash',      strength: 0.92 }, // Real Claude launches diagonal mid-air dive plunge through ink smoke!
      { t: 18.62, type: 'shield_clang',    strength: 0.84 }, // #1 Shield smashes Clone D aside!
      { t: 18.78, type: 'clone_poof',      strength: 0.76 },
      { t: 19.20, type: 'clash',           strength: 0.92 }, // Claude cross-slashes past #2 Twin-Blade!
      { t: 19.95, type: 'whoosh_heavy',    strength: 0.95 },
      { t: 20.40, type: 'impact_heavy',    strength: 1.00 }, // Claude overhead aerial cleave spikes Codex down (bw_red hitstop!)
      { t: 21.40, type: 'crater_slam',     strength: 0.80 }, // Boulders & fighters crash back to plateau!
      { t: 22.15, type: 'skid',            strength: 0.75 },

      // --- ACT III: Claude Wave Blitz × Codex Completes 4-Unit Squad (23.0 – 35.0s) ---
      { t: 23.15, type: 'star_chime',      strength: 0.95 }, // 8-point vermilion starburst flashes behind Claude!
      { t: 23.60, type: 'clone_pop',       strength: 0.90 }, // Wave 1: Clone 1 & 2
      { t: 23.80, type: 'clone_pop',       strength: 0.88 },
      { t: 24.30, type: 'clash',           strength: 0.85 }, // Clone 1 hits #1 Shield
      { t: 24.45, type: 'clone_poof',      strength: 0.78 },
      { t: 24.78, type: 'kick_hit',        strength: 0.90 }, // Clone 2 aerial kick clips #2 Twin-Blade!
      { t: 24.92, type: 'clone_poof',      strength: 0.78 },
      { t: 25.10, type: 'clone_pop',       strength: 0.92 }, // Wave 2: Clones 3, 4, 5 triple swarm blitz!
      { t: 25.25, type: 'clone_pop',       strength: 0.90 },
      { t: 25.40, type: 'clone_pop',       strength: 0.90 },
      { t: 25.95, type: 'clash',           strength: 0.88 }, // Clone 3 presses Codex
      { t: 26.10, type: 'clone_poof',      strength: 0.80 },
      { t: 26.40, type: 'slit_open',       strength: 0.98 }, // Codex snappy backhand spatial slit #3 -> #3 Breaker!
      { t: 26.85, type: 'impact_heavy',    strength: 1.00 }, // #3 Breaker horizontally cleaves Clones 4 & 5 in ONE swing (bw_cyan hitstop!)
      { t: 27.02, type: 'clone_poof',      strength: 0.92 }, // Dual clone shatter in slow-mo!
      { t: 27.38, type: 'shield_clang',    strength: 0.84 }, // Concurrent #1 Shield blocks flank clone during follow-through!
      { t: 27.52, type: 'clone_poof',      strength: 0.78 },
      { t: 27.95, type: 'skid',            strength: 0.70 },
      { t: 28.45, type: 'clash',           strength: 0.85 }, // Real Claude tests #3 Breaker's greatsword while #1/#2 flank!
      { t: 29.25, type: 'slit_open',       strength: 0.98 }, // Codex snappy finger-flick slit #4 -> #4 Lancer!
      { t: 29.75, type: 'rail_shot',       strength: 1.00 }, // #4 Lancer supersonic piercing rail-lance beam!
      { t: 30.55, type: 'clone_pop',       strength: 0.92 }, // 5v4 TEAM BRAWL: Claude pops rapid staggered clones!
      { t: 30.70, type: 'clone_pop',       strength: 0.90 },
      { t: 30.85, type: 'clone_pop',       strength: 0.90 },
      { t: 31.10, type: 'clone_pop',       strength: 0.86 }, // Extra concurrent clone for #3 Breaker
      { t: 31.35, type: 'clash',           strength: 0.88 }, // Team clash 1 (#2 Twin-Blade vs Clone)
      { t: 31.55, type: 'clone_pop',       strength: 0.86 }, // Extra concurrent clone for #4 Lancer
      { t: 31.65, type: 'clash',           strength: 0.88 }, // Concurrent #3 Breaker cleave
      { t: 31.85, type: 'clone_poof',      strength: 0.82 },
      { t: 32.05, type: 'clone_poof',      strength: 0.80 },
      { t: 32.35, type: 'shield_clang',    strength: 0.92 }, // Team clash 2 (#1 Shield + #4 Lancer vs Clone)
      { t: 32.75, type: 'clone_poof',      strength: 0.82 },
      { t: 32.95, type: 'rail_shot',       strength: 0.88 }, // Covering #4 Lancer rail-lance burst in brawl!
      { t: 33.15, type: 'clone_poof',      strength: 0.80 },
      { t: 33.40, type: 'clash_big',       strength: 0.95 }, // Team clash 3 (#3 Breaker + Codex vs Clone + Claude)
      { t: 33.80, type: 'clone_poof',      strength: 0.85 },
      { t: 34.55, type: 'skid',            strength: 0.74 }, // Smooth decelerating formation slide across 34.1–35.0s!
      { t: 34.70, type: 'sub_swell',       strength: 0.65, dur: 0.42 }, // Rising dark sub-swell bridging smoothly into Act IV!

      // --- ACT IV: Concurrent 4-Role Pincer -> Second Command -> 4-Way Converging Rush (35.0 – 46.0s) ---
      { t: 35.10, type: 'palm_slam',       strength: 0.85 }, // Tactical domain shift into deep indigo night
      { t: 35.40, type: 'command_zap',     strength: 0.98 }, // Codex Command Tether #1 to all 4 specialists!
      { t: 36.15, type: 'rail_shot',       strength: 0.95 }, // Relay 1: #4 Lancer piercing rail-pin while #1/#2/#3 sprint!
      { t: 36.75, type: 'whoosh',          strength: 0.85 },
      { t: 37.00, type: 'clash',           strength: 0.92 }, // Relay 2: #2 Twin-Blade blitz uppercut juggle!
      { t: 37.45, type: 'rail_shot',       strength: 0.82 }, // Concurrent #4 Lancer mid-air suppression bolt!
      { t: 37.85, type: 'shield_clang',    strength: 0.96 }, // Relay 3: #1 Shield heavy buckler intercept slam!
      { t: 38.40, type: 'clone_pop',       strength: 0.92 }, // Emergency: Claude pops 2 decoy clones!
      { t: 38.52, type: 'clone_pop',       strength: 0.88 },
      { t: 38.80, type: 'impact_heavy',    strength: 1.00 }, // Relay 4: #3 Breaker greatsword slams decoys (bw_cyan hitstop!)
      { t: 38.98, type: 'clone_poof',      strength: 0.92 }, // Both decoys burst into ink smoke covering Claude's escape!
      { t: 39.55, type: 'skid',            strength: 0.88 },
      { t: 39.90, type: 'blade_brake',     strength: 0.88 }, // Claude plants katana carving sparks into stone!
      // Persistence Lock -> Command #2 -> 4-Way Converging Death-Rush Forcing Claude Skyward!
      { t: 41.90, type: 'armor_lock',      strength: 0.80 }, // #1 Shield & #2 Twin-Blade slide-lock into formation!
      { t: 42.15, type: 'armor_lock',      strength: 0.82 }, // #3 Breaker & #4 Lancer lock into diamond flank!
      { t: 43.50, type: 'command_zap',     strength: 1.00 }, // Codex Command Tether #2 — RE-TASKING PERSISTENT SQUAD!
      { t: 43.85, type: 'sonic_dash',      strength: 0.96 }, // ALL 4 SPECIALISTS EXPLODE FORWARD IN 4-VECTOR RUSH!
      { t: 44.35, type: 'rail_shot',       strength: 0.92 }, // #4 Lancer pins Claude's rear escape lane!
      { t: 44.85, type: 'whoosh_heavy',    strength: 0.94 }, // #1 Shield / #2 Twin-Blade / #3 Breaker closing jaws!
      { t: 45.55, type: 'clash',           strength: 0.92 }, // Claude parries closing pinch -> forced skyward at 46.0s!

      // --- ACT V: 90° Starburst Climax, Nuclear Contrast & Explicit Manual Recall (46.0 – 60.0s) ---
      { t: 46.10, type: 'sonic_dash',      strength: 0.95 }, // Claude launches skyward!
      { t: 46.80, type: 'star_chime',      strength: 1.00 }, // Colossal 8-point sky starburst!
      { t: 47.20, type: 'clone_pop',       strength: 0.95 }, // 8 radial clones lock into starburst ring
      { t: 47.45, type: 'clone_pop',       strength: 0.95 },
      { t: 47.70, type: 'riser',           strength: 1.00, dur: 3.6 },
      { t: 48.60, type: 'beam_charge',     strength: 1.00, dur: 2.6 }, // Codex + 4 specialists 4-point resonance sky-beam!
      { t: 49.40, type: 'whoosh_heavy',    strength: 1.00 }, // 8-clone vertical meteor dive!
      { t: 51.35, type: 'silence_drop',    strength: 1.00, dur: 0.45 }, // Razor vacuum breath before nuclear clash!
      { t: 51.80, type: 'impact_nuclear',  strength: 1.00 }, // THE NUCLEAR COLLISION (9-frame Combat Gods impact!)
      { t: 52.35, type: 'clone_poof',      strength: 1.00 }, // All 8 clones vaporize simultaneously in slow-mo!
      { t: 54.60, type: 'wind_amb',        strength: 0.50, dur: 3.0 },
      { t: 55.20, type: 'electric_seal',   strength: 0.85 }, // Codex calm single-hand closing recall seal
      { t: 55.60, type: 'recall_swoosh',   strength: 0.80 }, // #1 Shield recalled
      { t: 55.95, type: 'recall_swoosh',   strength: 0.80 }, // #2 Twin-Blade recalled
      { t: 56.30, type: 'recall_swoosh',   strength: 0.85 }, // #3 Breaker recalled
      { t: 56.65, type: 'recall_swoosh',   strength: 0.90 }, // #4 Lancer recalled
      { t: 57.15, type: 'portal_shut',     strength: 1.00 }, // Recall rift snaps shut!
      { t: 57.85, type: 'title_slash',     strength: 1.00 }, // Clean diagonal katana wipe
      { t: 58.05, type: 'title_boom',      strength: 1.00 }, // Final taiko + sub boom
      { t: 59.30, type: 'fade_out',        strength: 0.60 },
    ],

    // Exact Hit-Stop Freeze Windows (7 Combat Gods impact frames across all 5 Acts!)
    hitstops: [
      { t:  4.20, dur: 0.14, impact: 'bw_red'  }, // Act I: Opening collision
      { t:  7.75, dur: 0.14, impact: 'bw_cyan' }, // Act I: #1 Shield surprise slit-block CLANG!
      { t: 11.20, dur: 0.13, impact: 'bw_cyan' }, // Act II: Crater slam lifting 14 boulders
      { t: 20.40, dur: 0.15, impact: 'bw_red'  }, // Act II: Real Claude aerial smoke-ambush cleave!
      { t: 26.85, dur: 0.15, impact: 'bw_cyan' }, // Act III: #3 Breaker cleaves 2 clones in one swing!
      { t: 38.80, dur: 0.14, impact: 'bw_cyan' }, // Act IV: 4-role relay finisher shatters 2 decoys!
      { t: 51.80, dur: 0.28, impact: 'nuclear' }, // Act V: NUCLEAR CLIMAX (9 alternating graphic impact frames!)
    ],

    // Time-dilation slow-motion segments (action clock speed multiplier)
    slowmos: [
      { t0: 11.33, t1: 12.05, rate: 0.45 }, // Crater boulders rising in slow-mo
      { t0: 27.00, t1: 27.60, rate: 0.42 }, // #3 Breaker dual-clone shatter slow-mo!
      { t0: 52.08, t1: 53.60, rate: 0.28 }, // Nuclear climax 8-clone vaporization slow-mo!
    ],
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = C;
  else root.CUES = C;
})(typeof window !== 'undefined' ? window : globalThis);
