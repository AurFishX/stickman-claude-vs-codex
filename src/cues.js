// ============================================================================
//  cues.js — 全片唯一的时间轴真相来源（画面 & 音频共用）
//  Single source of truth for timing. Loaded by the browser renderer AND by the
//  Node audio synthesizer, so picture and sound can never drift apart.
//  Times are in seconds. FPS 30, music tempo 120 BPM (1 beat = 0.5 s).
// ============================================================================
(function (root) {
  const C = {
    FPS: 30,
    W: 1920,
    H: 1080,
    DURATION: 25.0,
    BPM: 120,

    // ---- shot boundaries ---------------------------------------------------
    shots: [
      { id: 'S1_open',    t0: 0.00, t1: 2.40, note: '开卷：墨滴晕开山水，两人分立两峰' },
      { id: 'S2_close',   t0: 2.40, t1: 3.60, note: '特写：Claude 拔剑寒光 / Codex 结印' },
      { id: 'S3_clash',   t0: 3.60, t1: 5.00, note: '对冲第一击，顿帧冲击' },
      { id: 'S4_clones',  t0: 5.00, t1: 9.50, note: 'Claude 影分身合击，分身一击即散' },
      { id: 'S5_summon',  t0: 9.50, t1: 15.50, note: 'Codex 开池召唤常驻灵将，打完仍留场待命' },
      { id: 'S6_climax',  t0: 15.50, t1: 19.00, note: '终极对撞：星芒分身 vs 灵将阵' },
      { id: 'S7_recall',  t0: 19.00, t1: 21.00, note: 'Codex 显式收回灵将入池，池化作印' },
      { id: 'S8_title',   t0: 21.00, t1: 25.00, note: '标题落款' },
    ],

    // ---- sound / picture events -------------------------------------------
    // type: what happens; the audio engine maps types -> synthesized sounds.
    // strength 0..1 = how big it should feel.
    events: [
      // S1 open
      { t: 0.00, type: 'wind_start',   strength: 0.5 },
      { t: 0.30, type: 'ink_drop',     strength: 0.7 },   // 墨滴落纸 → 晕开
      { t: 1.00, type: 'brush_stroke', strength: 0.5 },   // 名字落笔 Claude Code
      { t: 1.60, type: 'brush_stroke', strength: 0.5 },   // 名字落笔 Codex
      // S2 close-ups
      { t: 2.40, type: 'sword_draw',   strength: 0.8 },   // 拔剑 "铮"
      { t: 3.00, type: 'seal_hum',     strength: 0.7 },   // Codex 结印 蓝光嗡鸣
      { t: 3.05, type: 'drum_roll',    strength: 0.8, dur: 0.55 },
      // S3 clash
      { t: 3.60, type: 'whoosh',       strength: 0.9 },   // 双方冲刺
      { t: 4.00, type: 'clash_big',    strength: 1.0 },   // 第一击 + 顿帧
      { t: 4.30, type: 'slide',        strength: 0.5 },   // 地面滑退
      // S4 Claude 影分身
      { t: 5.00, type: 'spark_chime',  strength: 0.8 },   // 朱砂星芒印
      { t: 5.40, type: 'clone_split',  strength: 0.9 },   // 一化五：分身迸出
      { t: 5.80, type: 'whoosh',       strength: 0.6 },
      { t: 6.00, type: 'clash',        strength: 0.75 },  // 分身1 斩
      { t: 6.15, type: 'clone_vanish', strength: 0.6 },   // 分身1 消散（自动回收）
      { t: 6.50, type: 'clash',        strength: 0.75 },  // 分身2
      { t: 6.65, type: 'clone_vanish', strength: 0.6 },
      { t: 7.00, type: 'clash',        strength: 0.8 },   // 分身3
      { t: 7.15, type: 'clone_vanish', strength: 0.6 },
      { t: 7.25, type: 'clash',        strength: 0.8 },   // 分身4
      { t: 7.40, type: 'clone_vanish', strength: 0.6 },
      { t: 7.50, type: 'clash',        strength: 0.85 },  // 分身5
      { t: 7.65, type: 'clone_vanish', strength: 0.6 },
      { t: 7.75, type: 'whoosh',       strength: 0.9 },
      { t: 8.00, type: 'impact_heavy', strength: 0.95 },  // 本体重斩，Codex 被击退
      { t: 8.50, type: 'caption',      strength: 0.4 },   // 字幕：影分身·即用即散
      // S5 Codex 召唤
      { t: 9.50, type: 'palm_slam',    strength: 1.0 },   // 掌击地面，开池
      { t: 9.60, type: 'portal_open',  strength: 1.0, dur: 1.0 }, // 空间池展开（世界转入靛青墨域）
      { t: 10.50, type: 'summon',      strength: 0.75 },  // 灵将1 出池
      { t: 11.00, type: 'summon',      strength: 0.75 },  // 灵将2
      { t: 11.50, type: 'summon',      strength: 0.75 },  // 灵将3
      { t: 12.00, type: 'summon',      strength: 0.8 },   // 灵将4
      { t: 12.50, type: 'command',     strength: 0.7 },   // Codex 指令（send_input）
      { t: 12.55, type: 'whoosh',      strength: 0.8 },
      { t: 12.75, type: 'clash',       strength: 0.8 },   // 灵将连攻，Claude 格挡
      { t: 13.00, type: 'clash',       strength: 0.8 },
      { t: 13.25, type: 'clash',       strength: 0.85 },
      { t: 13.50, type: 'impact_heavy',strength: 0.9 },   // Claude 被击退
      { t: 13.90, type: 'armor_settle',strength: 0.6 },   // 灵将归阵：仍然存活（甲胄落定声）
      { t: 14.50, type: 'caption',     strength: 0.4 },   // 字幕：空间召唤·常驻待命·显式回收
      { t: 14.80, type: 'command',     strength: 0.5 },   // 再下令：灵将再次举兵（仍可接收指令）
      // S6 climax
      { t: 15.50, type: 'riser',       strength: 1.0, dur: 2.0 }, // 蓄势
      { t: 15.80, type: 'clone_split', strength: 1.0 },   // 星芒八分身
      { t: 16.80, type: 'whoosh',      strength: 1.0 },   // 全员俯冲
      { t: 17.00, type: 'war_cry',     strength: 0.7 },   // 灵将阵冲锋（低沉合鸣）
      { t: 17.50, type: 'impact_ultimate', strength: 1.0 }, // 终极对撞 白闪
      { t: 17.70, type: 'clone_vanish',strength: 1.0 },   // 八分身同时消散
      // S7 recall
      { t: 19.20, type: 'seal_hum',    strength: 0.8 },   // Codex 结收印 close()
      { t: 19.40, type: 'recall',      strength: 0.7 },   // 灵将被吸回池 ×4
      { t: 19.55, type: 'recall',      strength: 0.7 },
      { t: 19.70, type: 'recall',      strength: 0.7 },
      { t: 19.85, type: 'recall',      strength: 0.8 },
      { t: 20.40, type: 'seal_stamp',  strength: 0.9 },   // 池收束为印
      // S8 title
      { t: 21.20, type: 'title_hit',   strength: 1.0 },   // 大标题落笔 + 大鼓 + 锣
      { t: 22.10, type: 'seal_stamp',  strength: 1.0 },   // 落款红印
      { t: 24.20, type: 'fade_out',    strength: 0.5 },
    ],

    // hit-stop windows (freeze frames) — renderer holds the pose during these
    hitstops: [
      { t: 4.00, dur: 0.13 },
      { t: 8.00, dur: 0.10 },
      { t: 13.50, dur: 0.08 },
      { t: 17.50, dur: 0.20 },
    ],
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = C;
  else root.CUES = C;
})(typeof window !== 'undefined' ? window : globalThis);
