// ============================================================================
//  stickman_v2/cues.js — Single Source of Truth for the 60s 3D Stickman Fight
//  「Claude Code vs Codex」 — 60.0s · 1920×1080 · 30 fps (1800 frames) · 140 BPM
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

    // 5 Acts, 16 Cinematic 3D Shots
    shots: [
      // ACT I: Cold Tension & First 360° Orbit Clash (0.0 – 8.0s)
      { id: 'S01_establish',  act: 1, t0:  0.00, t1:  3.00, note: '高空 3D 环绕俯冲古战台，Claude 与 Codex 远近纵深对峙' },
      { id: 'S02_eyes',       act: 1, t0:  3.00, t1:  5.00, note: '极速三连切：赤瞳拔刀 -> 冰瞳结电 -> 刀锋斜切对峙' },
      { id: 'S03_orbit_clash',act: 1, t0:  5.00, t1:  8.00, note: '音爆对冲第一击 + 贴地 270° 3D 狂飙环绕快刀连拼' },

      // ACT II: Combat Gods Pure Martial Arts & Debris-Hop Chase (8.0 – 20.0s)
      { id: 'S04_cqc_juggle', act: 2, t0:  8.00, t1: 12.50, note: '近身拳脚刀戟连招：腾空回旋踢 + 勾刀翻越 + 砸地裂坑' },
      { id: 'S05_debris_hop', act: 2, t0: 12.50, t1: 16.50, note: '碎石悬空 3D 踏石追逐战，高速瞬步折返空中互斩' },
      { id: 'S06_counter',    act: 2, t0: 16.50, t1: 20.00, note: 'Codex 戟叉锁刀近距离苍青气爆轰飞 Claude，插刀刹停' },

      // ACT III: Claude's Signature Skill — Ephemeral Shadow Clones Blitz (20.0 – 33.0s)
      { id: 'S07_star_seal',  act: 3, t0: 20.00, t1: 22.00, note: 'Claude 结印，身后八角朱砂星芒印骤然绽放旋转' },
      { id: 'S08_clone_blitz',act: 3, t0: 22.00, t1: 28.50, note: '影分身狂风多路围杀（1->3->5连爆）：每道分身砍完立刻原地化朱砂火星消散' },
      { id: 'S09_real_drop',  act: 3, t0: 28.50, t1: 33.00, note: '最后一道分身炸烟盲区，Claude 本体高空极速俯斩把 Codex 轰入石坑，全场已无分身' },

      // ACT IV: Codex's Signature Skill — Persistent Spatial Spirit Warriors (33.0 – 46.0s)
      { id: 'S10_rift_open',  act: 4, t0: 33.00, t1: 36.50, note: 'Codex 掌击撕开 4 道 3D 靛青空间裂隙，天空切入深靛墨域' },
      { id: 'S11_spirit_rush',act: 4, t0: 36.50, t1: 41.50, note: '4 名巨型青瞳灵将踏出空间裂隙，Codex 指尖传令四路合击轰退 Claude' },
      { id: 'S12_persistent', act: 4, t0: 41.50, t1: 46.00, note: '过肩大纵深揭示：4 名灵将打完不消散，整齐归位立阵；Codex 二次传令，4 将齐声举兵' },

      // ACT V: Nuclear Climax, Explicit Recall & Clean Smash Title (46.0 – 60.0s)
      { id: 'S13_star_dive',  act: 5, t0: 46.00, t1: 51.50, note: '90° 高空垂直俯冲 POV：Claude 率 8 道朱砂星芒分身齐坠 vs Codex+4 灵将冲天苍青雷柱' },
      { id: 'S14_cataclysm',  act: 5, t0: 51.50, t1: 54.50, note: '核爆级多帧手绘冲击帧 + 极速慢放冲击波：8 分身瞬间全数汽化，Claude 独落左侧' },
      { id: 'S15_recall',     act: 5, t0: 54.50, t1: 57.80, note: '低机位诗意缓推：Claude 孤身而立；Codex 结收印将 4 灵将逐一化青墨光带吸回闭合空间门' },
      { id: 'S16_title',      act: 5, t0: 57.80, t1: 60.00, note: '一笔狂墨红青横斩切出极简终极标题「Claude Code VS Codex」' },
    ],

    // Master Sound + Visual Impact Event Timeline (90+ sample-accurate cues)
    events: [
      // --- ACT I ---
      { t:  0.00, type: 'wind_amb',       strength: 0.7, dur: 3.0 },
      { t:  0.60, type: 'sub_swell',      strength: 0.5, dur: 2.2 },
      { t:  3.00, type: 'cut_snap',       strength: 0.8 },
      { t:  3.10, type: 'sword_draw',     strength: 0.9 },
      { t:  3.18, type: 'eye_flare',      strength: 0.7, side: 'claude' },
      { t:  3.85, type: 'cut_snap',       strength: 0.8 },
      { t:  3.95, type: 'electric_seal',  strength: 0.85 },
      { t:  4.00, type: 'eye_flare',      strength: 0.7, side: 'codex' },
      { t:  4.50, type: 'drum_fill',      strength: 0.9, dur: 0.50 },
      { t:  5.00, type: 'sonic_dash',     strength: 1.0 },
      { t:  5.45, type: 'whoosh_heavy',   strength: 0.95 },
      { t:  5.80, type: 'clash_big',      strength: 1.0 },   // First huge collision + impact frame
      { t:  6.20, type: 'clash',          strength: 0.75 },  // 270° orbit flurry
      { t:  6.48, type: 'clash',          strength: 0.80 },
      { t:  6.74, type: 'clash',          strength: 0.85 },
      { t:  7.00, type: 'clash',          strength: 0.85 },
      { t:  7.25, type: 'clash_big',      strength: 0.90 },
      { t:  7.50, type: 'skid',           strength: 0.70 },

      // --- ACT II ---
      { t:  8.15, type: 'whoosh',         strength: 0.75 },
      { t:  8.50, type: 'kick_hit',       strength: 0.85 },  // Spinning heel kick
      { t:  8.90, type: 'clash',          strength: 0.80 },
      { t:  9.30, type: 'whoosh',         strength: 0.80 },
      { t:  9.65, type: 'punch_crunch',   strength: 0.90 },  // Aerial juggle blow
      { t: 10.20, type: 'clash',          strength: 0.85 },
      { t: 10.70, type: 'whoosh_heavy',   strength: 0.90 },
      { t: 11.20, type: 'crater_slam',    strength: 1.00 },  // Codex halberd ground crater slam!
      { t: 11.45, type: 'debris_rise',    strength: 0.75 },
      { t: 12.60, type: 'rock_kick',      strength: 0.70 },  // Debris-hop 3D chase
      { t: 13.05, type: 'sonic_dash',     strength: 0.80 },
      { t: 13.40, type: 'clash',          strength: 0.85 },
      { t: 13.85, type: 'rock_kick',      strength: 0.75 },
      { t: 14.25, type: 'whoosh',         strength: 0.85 },
      { t: 14.60, type: 'clash',          strength: 0.90 },
      { t: 15.10, type: 'rock_kick',      strength: 0.80 },
      { t: 15.50, type: 'clash_big',      strength: 0.90 },
      { t: 16.05, type: 'whoosh_heavy',   strength: 0.95 },
      { t: 16.65, type: 'clash',          strength: 0.90 },  // Codex locks Claude's blade
      { t: 17.10, type: 'electric_charge',strength: 0.85, dur: 0.45 },
      { t: 17.60, type: 'spatial_blast',  strength: 1.00 },  // Point-blank cyan spatial blast!
      { t: 18.20, type: 'skid',           strength: 0.85 },
      { t: 18.80, type: 'blade_brake',    strength: 0.80 },  // Claude plants blade into stone

      // --- ACT III: Claude Shadow Clones Blitz ---
      { t: 20.10, type: 'star_chime',     strength: 0.95 },  // 8-point vermilion starburst ignites
      { t: 20.80, type: 'riser',          strength: 0.80, dur: 1.1 },
      { t: 22.00, type: 'clone_pop',      strength: 0.85 },  // Clone 1 spawns
      { t: 22.50, type: 'whoosh',         strength: 0.80 },
      { t: 22.85, type: 'clash',          strength: 0.85 },  // Clone 1 strike
      { t: 23.02, type: 'clone_poof',     strength: 0.75 },  // Clone 1 vanishes in sparks!
      { t: 23.35, type: 'clone_pop',      strength: 0.90 },  // Clones 2 & 3 double burst
      { t: 23.50, type: 'clone_pop',      strength: 0.85 },
      { t: 24.05, type: 'clash',          strength: 0.85 },  // Clone 2 slashed mid-air
      { t: 24.20, type: 'clone_poof',     strength: 0.80 },
      { t: 24.55, type: 'kick_hit',       strength: 0.90 },  // Clone 3 aerial axe-kick!
      { t: 24.72, type: 'clone_poof',     strength: 0.80 },
      { t: 25.10, type: 'clone_pop',      strength: 0.95 },  // Clones 4,5,6,7 omnidirectional swarm!
      { t: 25.25, type: 'clone_pop',      strength: 0.90 },
      { t: 25.40, type: 'clone_pop',      strength: 0.90 },
      { t: 25.85, type: 'clash',          strength: 0.85 },
      { t: 26.00, type: 'clone_poof',     strength: 0.75 },
      { t: 26.35, type: 'punch_crunch',   strength: 0.85 },
      { t: 26.50, type: 'clone_poof',     strength: 0.75 },
      { t: 26.90, type: 'clash',          strength: 0.90 },
      { t: 27.05, type: 'clone_poof',     strength: 0.80 },
      { t: 27.55, type: 'clash',          strength: 0.90 },
      { t: 27.72, type: 'clone_poof',     strength: 0.85 },
      { t: 28.60, type: 'sonic_dash',     strength: 0.95 },  // Real Claude drops from blindspot!
      { t: 29.40, type: 'whoosh_heavy',   strength: 1.00 },
      { t: 30.20, type: 'impact_heavy',   strength: 1.00 },  // Colossal vermilion finisher crater!
      { t: 30.80, type: 'crater_slam',    strength: 0.85 },

      // --- ACT IV: Codex Persistent Spatial Summons ---
      { t: 33.10, type: 'skid',           strength: 0.50 },
      { t: 33.60, type: 'blade_brake',    strength: 0.75 },  // Halberd planted upright
      { t: 34.10, type: 'palm_slam',      strength: 1.00 },  // Palm hits ground -> indigo domain!
      { t: 34.30, type: 'portal_tear',    strength: 1.00, dur: 1.8 },
      { t: 35.10, type: 'summon_step',    strength: 0.80 },  // Spirit 1 emerges
      { t: 35.40, type: 'summon_step',    strength: 0.80 },  // Spirit 2 emerges
      { t: 35.70, type: 'summon_step',    strength: 0.85 },  // Spirit 3 emerges
      { t: 36.00, type: 'summon_step',    strength: 0.90 },  // Spirit 4 emerges
      { t: 36.80, type: 'command_zap',    strength: 0.95 },  // Codex command tether #1!
      { t: 37.20, type: 'whoosh_heavy',   strength: 0.85 },
      { t: 37.65, type: 'clash',          strength: 0.85 },  // Spirit 1 low sweep
      { t: 38.20, type: 'clash',          strength: 0.90 },  // Spirit 2 plunging thrust
      { t: 38.75, type: 'clash',          strength: 0.90 },  // Spirit 3 flank slash
      { t: 39.30, type: 'clash_big',      strength: 0.95 },  // Spirit 4 pincer
      { t: 39.95, type: 'impact_heavy',   strength: 1.00 },  // Guard-break heavy knockback!
      { t: 40.40, type: 'skid',           strength: 0.90 },
      { t: 42.10, type: 'armor_lock',     strength: 0.75 },  // All 4 spirits return & lock stance!
      { t: 42.35, type: 'armor_lock',     strength: 0.75 },
      { t: 43.90, type: 'command_zap',    strength: 0.95 },  // Codex SECOND command tether!
      { t: 44.30, type: 'war_hum',        strength: 0.85, dur: 1.2 }, // All 4 spirits snap into attack unison!

      // --- ACT V: Nuclear Climax & Explicit Recall ---
      { t: 46.10, type: 'sonic_dash',     strength: 0.95 },  // Claude launches skyward!
      { t: 46.80, type: 'star_chime',     strength: 1.00 },  // Colossal 8-point sky starburst!
      { t: 47.20, type: 'clone_pop',      strength: 0.95 },  // 8 clones lock into starburst ring
      { t: 47.45, type: 'clone_pop',      strength: 0.95 },
      { t: 47.70, type: 'riser',          strength: 1.00, dur: 3.6 },
      { t: 48.60, type: 'beam_charge',    strength: 1.00, dur: 2.6 }, // Codex + 4 Spirits sky-piercing beam!
      { t: 49.40, type: 'whoosh_heavy',   strength: 1.00 },  // 8-clone meteor vertical dive!
      { t: 51.35, type: 'silence_drop',   strength: 1.00, dur: 0.45 }, // Brief vacuum breath before nuclear hit!
      { t: 51.80, type: 'impact_nuclear', strength: 1.00 },  // THE NUCLEAR COLLISION!
      { t: 52.35, type: 'clone_poof',     strength: 1.00 },  // All 8 clones vaporize in shockwave!
      { t: 54.60, type: 'wind_amb',       strength: 0.50, dur: 3.0 },
      { t: 55.20, type: 'electric_seal',  strength: 0.85 },  // Codex closing hand seal
      { t: 55.60, type: 'recall_swoosh',  strength: 0.80 },  // Spirit 1 recalled
      { t: 55.95, type: 'recall_swoosh',  strength: 0.80 },  // Spirit 2 recalled
      { t: 56.30, type: 'recall_swoosh',  strength: 0.85 },  // Spirit 3 recalled
      { t: 56.65, type: 'recall_swoosh',  strength: 0.90 },  // Spirit 4 recalled
      { t: 57.15, type: 'portal_shut',    strength: 1.00 },  // Spatial rift snaps shut!
      { t: 57.85, type: 'title_slash',    strength: 1.00 },  // Clean final ink/energy slash wipe
      { t: 58.05, type: 'title_boom',     strength: 1.00 },  // Final taiko + sub boom
      { t: 59.30, type: 'fade_out',       strength: 0.60 },
    ],

    // Exact Hit-Stop Freeze Windows (world action clock pauses; camera micro-shakes!)
    hitstops: [
      { t:  5.80, dur: 0.16, impact: 'bw_red'  }, // First clash
      { t: 11.20, dur: 0.13, impact: 'bw_cyan' }, // Crater slam
      { t: 17.60, dur: 0.16, impact: 'bw_cyan' }, // Spatial blast
      { t: 24.55, dur: 0.10, impact: 'flash'   }, // Clone axe kick
      { t: 30.20, dur: 0.20, impact: 'bw_red'  }, // Real Claude finisher!
      { t: 39.95, dur: 0.15, impact: 'bw_cyan' }, // Spirit 4-way guard break
      { t: 51.80, dur: 0.28, impact: 'nuclear' }, // NUCLEAR CLIMAX (1f white + 4f B&W/red/cyan + 3f freeze)!
    ],

    // Time-dilation slow-motion segments (action clock speed multiplier)
    slowmos: [
      { t0: 11.33, t1: 12.10, rate: 0.45 }, // Crater boulders lifting in slow-mo
      { t0: 30.40, t1: 31.30, rate: 0.40 }, // Finisher shockwave aftermath
      { t0: 52.08, t1: 53.60, rate: 0.28 }, // Nuclear climax 8-clone vaporization slow-mo!
    ],
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = C;
  else root.CUES = C;
})(typeof window !== 'undefined' ? window : globalThis);
