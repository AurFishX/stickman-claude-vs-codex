<div align="center">

# Claude Code VS Codex — 100% Pure-Code 3D Stickman Anime Fight

**用纯代码从零渲染一部 60 秒 1080p 3D 火柴人热血打斗短片：零素材、零外部音效、每一帧画面与每一声刀鸣皆由代码生成。**

[![1080p Master](https://img.shields.io/badge/Video-1080p%20%C2%B7%2030fps%20%C2%B7%2060s-ff4418?style=flat-square)](https://github.com/AurFishX/stickman-claude-vs-codex/releases/tag/v1.0.0)
[![Pure Code](https://img.shields.io/badge/Render-Canvas2D%20%2B%20WebGL2-28d8ff?style=flat-square)](#-技术架构)
[![Procedural Audio](https://img.shields.io/badge/Audio-140BPM%20Node.js%20DSP-8b5cf6?style=flat-square)](#-程序化音频引擎)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)](LICENSE)

<img src="docs/cover.jpg" alt="Claude Code VS Codex Cover" width="100%" />

</div>

---

## 🎬 完整成片演示（有声可播）

https://github.com/user-attachments/assets/a504dd59-d90c-4ca8-84b0-08d4bb9a919d

<div align="center">
  <sub>
    🔊 点击上方播放器直接观看完整 60 秒有声成片 · 下载 <b>1920×1080 无损原片（100 MB · 13.6 Mbps · 48 kHz 立体声）</b> 请前往
    <a href="https://github.com/AurFishX/stickman-claude-vs-codex/releases/tag/v1.0.0"><b>Releases v1.0.0</b></a>
  </sub>
</div>

<details>
<summary>🎞️ 展开查看轻量动图精选预览（GIF）</summary>
<br />
<div align="center">
  <img src="docs/preview.gif" alt="Claude Code VS Codex 精彩高燃片段预览" width="100%" />
</div>
</details>

---

## ⚔️ 打戏里隐藏的 Sub-Agent 机制对照

本片没有生硬的旁白与大段科普字幕，而是直接把 **Claude Code** 与 **Codex** 在多 Agent（Sub-Agent）调度与生命周期上的核心差异，融入了战斗编舞与极简 3D 空间招式提示中：

| 维度 | 🔴 Claude Code（朱红唐刀 · 影分身） | 🔵 Codex（电光青双月戟 · 空间召唤） |
| :--- | :--- | :--- |
| **核心调用方式** | 单工具一发即走：`› Agent()` | 显式创建与显式关闭：`[ spawn_agent() ]` → `[ close_agent() ]` |
| **战斗形态** | 瞬间拉起高机动影分身群，突袭斩击后**原地爆成朱红墨烟自动消散** | 撕开 `0.3s` 空间裂隙，按战局动态召出 **4 名风格各异的常驻特化单位**（`#1 盾卫`、`#2 双刃`、`#3 重锋`、`#4 电磁长狙`） |
| **生命周期** | **用完即毁（Auto-Cleanup）**：无需主身显式回收，终局八分身俯冲对撞后自动灰飞烟灭 | **持续驻场（Persistent）**：打完一套依然在线待命，可接受二次传令合击（青色电弧链路），抗过核爆后全部存活 |
| **终局收尾** | 克劳德孤身收刀而立 | Codex 抬手开启闭合传送门，以 `close_agent()` 将 4 名单位逐一敬礼收回（四枚青色菱形印记 `◆ ◆ ◆ ◆ → ◇ ◇ ◇ ◇` 依次熄灭） |

---

## 📸 精彩分镜一览

| 3 秒高燃开场与红蓝眼直切 | 首次机制交锋：`Agent()` vs `spawn_agent()` |
| :---: | :---: |
| ![Opener](docs/shot_opener.jpg) | ![Agent vs Spawn](docs/shot_agent_vs_spawn.jpg) |
| **第五幕：高空俯拍八分身朱红星芒 `Agent()`** | **终局闭环：Codex 显式调用 `close_agent()` 逐一收回四灵将** |
| ![Starburst](docs/shot_starburst.jpg) | ![Close Agent Recall](docs/shot_recall.jpg) |

---

## 🎞️ 五幕 60 秒总分镜（时间轴单一真源：`stickman_v2/cues.js`）

| 幕次 | 剧情与动作编排 | 镜头语言与特色 |
| :--- | :--- | :--- |
| **开场 3s 钩子** | 低机位英雄对峙亮明 `CLAUDE CODE` vs `CODEX` → 朱红眼 / 电光青眼直切 → 斜分屏蓄力 → **第 `2.77s` 黑白红撞击帧爆发** | 零黑屏淡入、全原速高燃节奏 |
| **Act I · 首轮交锋** | `270°` 贴地环绕拼刀 → 克劳德首出 `› Agent()` 影分身偷袭即散 → Codex 首开裂隙 `[ spawn_agent() ]` 召出 `#1 盾卫` 硬挡并常驻协同 | 第一轮清晰确立“瞬发消散 vs 常驻驻场”反差 |
| **Act II · 浮岩空战** | 砸地起岩 14 块悬浮巨石 → Codex 空中再开裂隙召出 `#2 双刃` → 克劳德空中连招回旋踢弹反 + 多波影分身突袭 | 真实 3D 浮岩与角色深度混排（Z-Sort） |
| **Act III · 军团混战** | 克劳德朱红星芒多波 `Agent()` 压制 → Codex 陆续召出 `#3 重锋`（一刀慢动作双斩）与 `#4 电磁长狙`（贯屏电磁炮）→ 5v4 全员无罚站高能混战 | 140 BPM 程序化呼吸与实时 3D 朝向追踪 |
| **Act IV · 暗夜合围** | 无缝运镜/天色/鼓点转入深靛蓝夜幕 → Codex 两次电弧传令四路联动夹击 → 克劳德紧急双诱饵脱身 → 四面合围被迫拔地升空 | 角色零停顿滑步与四向死亡合围 |
| **Act V · 核爆与回收** | `87°` 俯拍八分身星芒垂直俯冲对撞擎天蓝柱 → 真空静音帧核爆 → 诗意缓推收尾：克劳德孤身收刀，Codex 以 `[ close_agent() ]` 逐一收回 4 名常驻单位 | 4 枚青色菱形印记踩点熄灭 + 下期预告片尾 |

---

## 🛠️ 技术架构

整个 3D 动画引擎位于 `stickman_v2/`，**不依赖 Three.js / After Effects / Blender，也不依赖任何外部视频、贴图或音效采样**（仅附带 3 款 SIL OFL 开源字体）：

### 1. 纯代码 3D 动画与渲染引擎（`stickman_v2/engine/`）
- **无状态纯函数渲染**：`renderFrame(frameIdx)` 是时间 `t` 的纯函数，支持多 Chrome 无头实例（Metal GPU）完全并行渲染与任意抽帧。
- **3D 骨骼与程序化生命感**（`rig3d.js`、`poses3d.js`、`cloth3d.js`）：
  - 3D 透视投影火柴人骨骼系统，支持姿态关键帧插值、动态压扁拉伸（Squash & Stretch）、双足冲刺步态周期、`15fps` 局部“一拍二（On-Twos）”动漫抽帧质感、以及历史轨迹驱动的无状态 3D 飘带与披风。
- **作画级 3D 特效库**（`vfx3d.js`、`arena3d.js`）：
  - Catmull-Rom 刀光拖尾（`slashRibbon`）、空间裂隙（`spatialSlit`）、圆形召回传送门（`spatialPortal`）、螺旋回收青带（`recallRibbon`）、贯屏电磁光束（`railBeam`）、擎天能量柱（`skyBeam`）、水墨分身爆烟（`clonePoof`）、8 角星芒阵、黑白红/黑白青作画撞击帧（`impactGraphic`），以及 3D 空间透视技能字效（`skillCallout`）。
- **WebGL2 电影级后期合成**（`post_gl.js`）：
  - 五层 Canvas2D（`bg / glowB / fg / glowF / ui`）输入 WebGL2 着色器，完成双层 Mip Bloom 辉光、径向动态模糊、撞击色散、胶片颗粒、暗角与 BT.709 色彩分级。

### 2. 程序化音频引擎（`stickman_v2/audio/`）
- 纯 Node.js 离线数字信号合成（`48 kHz / 24-bit Stereo`），零第三方音频库与外部采样：
  - **140 BPM 五幕互动配乐**（`music.js`）：合成尺八/三味线拨弦、太鼓群、军鼓过门、暗夜低音与电子脉冲，随五幕剧情情绪自动变奏过渡。
  - **139 条帧精确战斗音效**（`sfx.js`）：拔刀、金属拼刀、影分身爆烟、空间裂隙撕裂、重盾格挡、电磁狙击、核爆前的 `-75 dBFS` 真空静音抽气与召回闭门声，全部绑定 `cues.js` 时间轴。
  - **母带处理**（`synth.js`、`dsp.js`）：FDN 混响 + 侧链闪避 + 响度归一化至 **`-14.0 LUFS`**（True Peak `≤ -1.5 dBTP`）。

---

## 🚀 一键本地复现

环境要求：**Node.js ≥ 18** + 本机已安装 **Google Chrome**（或通过 `CHROME_PATH` 指定 Chromium 路径）。`ffmpeg` 由 `ffmpeg-static` 自动内置，无需额外配置。

```bash
# 1. 安装依赖
npm install

# 2. 合成 60s 140 BPM 战斗配乐与 139 条音效（约 8 秒 -> out_stickman/audio.wav）
node stickman_v2/audio/synth.js

# 3. 并行渲染基础 1800 帧 1080p 画面（默认 6 并发 Metal GPU，M 系列芯片约 10–12 分钟）
node stickman_v2/render_stickman.js --workers 6 --no-encode

# 4. 拼接 3 秒红蓝眼直切开场（v8）与 4 秒下期预告片尾（v9），输出最终 60.37s 成片！
node stickman_v2/build_v8_hook.js
node stickman_v2/build_v9_final.js
```

快速预览 / 调试常用命令：

```bash
# 仅渲染指定帧区间（适合调某个局部动作，秒级预览）
node stickman_v2/render_stickman.js --workers 6 --frames 480-540 --no-encode

# 仅抽帧输出静态关键帧
node stickman_v2/render_stickman.js --list 198,232,705,1420,1675 --out out_stickman/stills --no-encode
```

---

## 📂 仓库目录结构

```text
stickman-claude-vs-codex/
├── stickman_v2/                 # ⭐ 核心：60s 3D 火柴人纯代码动画引擎（v1–v9）
│   ├── cues.js                  # 时间轴唯一真源（分镜、139 条音效、顿帧、慢动作）
│   ├── index.html               # 1920×1080 渲染入口
│   ├── render_stickman.js       # 多进程无头 Chrome 并行渲染 + H.264/AAC 编码
│   ├── build_v8_hook.js         # 3s 红蓝眼直切高燃开场组装器
│   ├── build_v9_final.js        # 60.37s 终版成片（含风格 3 动态片尾预告）组装器
│   ├── engine/
│   │   ├── math3d.js            # 3D 向量、缓动、关键帧插值
│   │   ├── camera3d.js          # 3D 透视相机、运镜轨道、受击震屏
│   │   ├── cloth3d.js           # 历史轨迹无状态 3D 飘带与披风物理
│   │   ├── rig3d.js / poses3d.js# 3D 骨骼绑定、武器、程序化生命律动与步态
│   │   ├── arena3d.js           # 3D 山峦天幕、裂石高台、累积弹坑与 14 块浮岩
│   │   ├── vfx3d.js             # 刀光、裂隙、传送门、电磁炮、3D 技能字效与片尾
│   │   ├── choreo_act1..5.js    # 五幕完整武打编舞与镜头调度
│   │   ├── choreo_main.js       # 总控：动作时钟（顿帧/慢动作/一拍二）与滤镜
│   │   └── post_gl.js           # WebGL2 多层 Bloom/色散/撞击帧后期管线
│   └── audio/                   # 纯代码 DSP 音频合成（synth/dsp/music/sfx）
├── src/                         # 早期 2D 水墨武打原型（25s 初代探索版）
├── storyboard_v1/ & samples/    # 创作过程中的分镜脚本、风格探索与 AI 参考实验存档
├── assets/fonts/                # SIL OFL 开源书法字体
├── docs/                        # README 封面图、精彩静帧与动图预览
└── LICENSE                      # MIT License
```

---

## 👤 关于作者

更多 AI Agent 技术拆解、纯代码创意实验与下期 **《Claude Code vs Codex Sub-Agent 底层原理深度解析》**，欢迎访问个人主页：

- 🌐 **个人主页**：[https://AurFish.com](https://AurFish.com)
- 💻 **GitHub**：[@AurFishX](https://github.com/AurFishX)
