# `stickman_v2` Multi-Agent Architecture Contract

All modules live under `stickman_v2/` and load as plain global IIFEs in `index.html` in exact dependency order (matching the proven zero-bundler headless-Chrome renderer):

```html
<script src="cues.js"></script>
<script src="engine/math3d.js"></script>
<script src="engine/camera3d.js"></script>
<script src="engine/cloth3d.js"></script>
<script src="engine/rig3d.js"></script>
<script src="engine/arena3d.js"></script>
<script src="engine/vfx3d.js"></script>
<script src="engine/poses3d.js"></script>
<script src="engine/choreo_act1.js"></script>
<script src="engine/choreo_act2.js"></script>
<script src="engine/choreo_act3.js"></script>
<script src="engine/choreo_act4.js"></script>
<script src="engine/choreo_act5.js"></script>
<script src="engine/choreo_main.js"></script>
<script src="engine/post_gl.js"></script>
<script src="engine/main.js"></script>
```

## 1. World Coordinate System (Right-Handed 3D)
- `+X` = Right across the battle plateau (Claude starts around `x = -7`, Codex starts around `x = +7`).
- `+Y` = **UP** (ground plane is `y = 0`; jumping goes to `y > 0`, aerial starburst climax at `y = 14..22`).
- `+Z` = Toward default audience camera (`z = +16..+24` is front; `-Z` is deep into background).
- **Character Height**:
  - **Claude Code**: `2.20` world units (lean athletic martial artist, obsidian + vermilion rim + long crimson scarf + straight tang dao).
  - **Codex**: `2.30` world units (tallest regal protagonist commander, slate-indigo + silver-white chest armor + midnight-indigo cape + twin-crescent halberd).
  - **Claude Shadow Clones**: `2.18` world units (pitch-black dry-brush sumi-ink + blazing vermilion outline, shatter immediately after striking).
  - **Codex's 4 Persistent Sub-Agents (`spirit`)**: STRICTLY SMALLER than Codex (`0.84× – 0.92×` of Codex's `2.30u` height = `1.93u – 2.12u`, NEVER towering over Codex!), sharing Codex's deep indigo-obsidian + icy-cyan palette with 4 distinct specialist silhouettes (`spiritRole` or `weaponType`):
    1. `'shield'` (#1 盾卫 Vanguard, `~2.07u` / `0.90×` Codex): broader angular shoulder plates, horizontal visor brow, **left-arm hexagonal/kite cyan-rimmed obsidian energy buckler shield**, right-hand compact tactical spear (`len: 1.85`).
    2. `'twinblade'` (#2 双刃 Striker, `~1.93u` / `0.84×` Codex): lean agile build, **2 short fluttering electric-cyan cloth streamers** from neck, **dual reverse-grip curved cyan-edged daggers** (both R & L hands!).
    3. `'breaker'` (#3 重锋 Breaker, `~2.12u` / `0.92×` Codex): twin swept angular V-horn head crest, angular collar plates, **heavy segmented obsidian-cyan greatsword/cleaver** (`len: 2.35`).
    4. `'lancer'` (#4 长狙 Lancer, `~2.02u` / `0.88×` Codex): tall narrow vertical rear fin-crest, sleek silhouette, **ultra-long slim piercing cyan rail-lance** (`len: 2.85`).

## 2. Shared Layer Context (`C` passed to renderers)
`MAIN` owns 5 offscreen 1920×1080 Canvas2D layers composited in WebGL2 (`POST_GL`):
- `C.bg` (`tBg`): 3D sky gradient, lineless misty ink mountains, 3D stone plateau ground, cracks, craters, shadows.
- `C.glowB` (`tGlowB`): Additive bloom behind foreground (portal glows, ground anchor runes, sky starburst, ambient rim aura).
- `C.fg` (`tFg`): Z-sorted 3D actors (Claude, Codex, Clones, Spirit Warriors), floating boulders, solid weapons, dark ink splatters.
- `C.glowF` (`tGlowF`): Additive bloom in front (blazing weapon slash ribbons, sparks, eye flares, command tether rays, lightning arcs, shockwave cores, speed lines).
- `C.ui` (`tUi`): Crisp 2D screen-space impact graphic overlays (split-screen slash divider, S16 final title card).

## 3. Module Interfaces

### `M3` (`engine/math3d.js`)
- `v3(x,y,z)`, `add(a,b)`, `sub(a,b)`, `mul(a,s)`, `dot(a,b)`, `cross(a,b)`, `len(a)`, `norm(a)`, `lerp3(a,b,t)`, `dist(a,b)`
- `rotX(v,a)`, `rotY(v,a)`, `rotZ(v,a)`, `rotAxis(v, axis, a)`
- `clamp(x,a,b)`, `lerp(a,b,t)`, `smooth(a,b,x)`, `inv(a,b,x)`
- `E`: easing functions (`linear`, `inQuad`, `outQuad`, `inOutQuad`, `inCubic`, `outCubic`, `inOutCubic`, `outQuart`, `outExpo`, `inExpo`, `outBack`, `snap`, `whip` = explosive anticipation-to-snap curve!)
- `hash(n)`, `rng(seed)`, `noise1(x,seed)`, `noise2(x,y,seed)`, `pulse(t,t0,a,d)`, `win(t,a,b,fa,fb)`
- `track(keys)` (interpolates scalar/object keyframes `{t, v, e}`), `track3(keys)` (interpolates 3D vector keyframes)
- `solveIK2(root, target, l1, l2, poleDir)` -> `{ mid, end }` (exact analytical 2-bone 3D IK with pole vector!)

### `CAM3D` (`engine/camera3d.js`)
- `make({ pos, target, fov, roll, shake })` -> camera view object `cam` with precomputed basis `right`, `up`, `fwd`, `focal`, `W=1920`, `H=1080`.
- `project(cam, p3)` -> `{ x, y, z, scale, visible }` where `z` is camera-space depth (`> 0.1` visible), `scale = focal / z` (pixels per world unit!).
- `shake(cam, t, trauma, seed)` -> perturbed cam.
- `lerpCam(a, b, u)` -> smooth camera interpolation.
- `evalTrack(keys, t)` -> `{ pos, target, fov, roll }` from shot camera keyframes.

### `CLOTH3D` (`engine/cloth3d.js`)
- Stateless history-driven 3D ribbon/cape solver (100% pure function of `t`!).
- `ribbon3D(anchorFn, t, cutTimes, opts)` -> array of 3D points `[p0, p1, ..., pn]` (`opts`: `{ n, seg, lag, wind, gravity, amp, freq, seed }`).
- `drawRibbon3D(ctx, glowCtx, cam, pts3, opts)` -> draws smooth perspective-tapered 3D ribbon with optional glowing rim & shading!
- `drawCape3D(ctx, cam, leftPts3, rightPts3, opts)` -> draws sweeping 2-edge 3D cloak polygon (for Codex!).

### `RIG3D` (`engine/rig3d.js`)
- Character Pose Schema (`pose`):
  - `facing`: yaw angle in radians (`0` = facing `+X` right, `Math.PI` = facing `-X` left; any 3D angle supported!).
  - `pelvisY`: height offset of hip above foot ground (default `1.06`), `pelvisPitch`, `pelvisRoll`, `hipTwist`.
  - `spinePitch`, `spineYaw`, `spineRoll` (3-segment curved spine!).
  - `headPitch`, `headYaw`, `headRoll`.
  - `lFoot`, `rFoot`: `{ x, y, z }` in character-local space (or `worldFoot: true`) solved via `M3.solveIK2` with forward knee pole!
  - `lHand`, `rHand`: `{ x, y, z }` in character-local space solved via `M3.solveIK2` with outward/backward elbow pole!
  - `wpn`: `{ hand: 'R'|'L'|'BOTH'|'SHEATHED'|'GROUND', pitch, yaw, roll, len, spin }` — exact 3D weapon orientation!
  - `squash`: squash/stretch factor (`1.0` default, `<1` coiled anticipation, `>1` explosive lunge).
  - `eyeFlare`: `0..1` glowing anime eye streak intensity!
- `actor(base, keys)` -> `fn(t)` returning `{ kind, pos:[x,y,z], pose, alpha, dissolve, portalClipY, scale, weaponType, eyeCol, accentCol, cuts }` (`base.cuts` records hard teleport cuts so cloth/trails never smear across cuts!).
- `solve(st)` -> 3D joint map `J`: `{ pelvis, spine, chest, neck, head, lSh, lElb, lHand, rSh, rElb, rHand, lHip, lKnee, lFoot, rHip, rKnee, rFoot, wpnBase, wpnTip, wpnMid, fwd, right, up, scale }`.
- `drawActor(C, cam, actorFn, t, opts)` -> renders tapered *Combat Gods*-style 3D stickman + 3D scarf/cape + weapon + multi-frame velocity smear + eye flare, returning `{ J, depth }` for Z-sorting!
- `collectRenderables(actorFns, t)` -> helper returning depth-sorted draw callbacks so all characters, clones, and spirit warriors interleave in TRUE 3D depth order!

### `ARENA3D` (`engine/arena3d.js`)
- `drawSkyAndMountains(C, cam, t, env)` (`env`: `{ domainMix: 0..1, storm: 0..1, flashAmt: 0..1 }`).
- `drawPlateau(C, cam, t, env, craters)` (`craters`: array of `{ x, z, r, t0, seed }` persistent ground impact craters!).
- `drawBoulders(C, cam, t, boulders)` (returns Z-sorted 3D floating/flying rock chunks for Act II debris-hop!).
- `drawContactShadow(C, cam, x, z, radius, alpha)` (grounds every character solidly in 3D space!).

### `VFX3D` (`engine/vfx3d.js`)
- `slashRibbon(C, cam, actorFn, t, opts)` — history-sampled 3D curved weapon smear ribbon (hot white core + fiery vermilion or electric cyan edge + ink scatter!).
- `shockRing(C, cam, pos3, normal3, t, t0, opts)` — tilted 3D shockwave ring!
- `burstSparks(C, cam, pos3, t, t0, opts)` — 3D directional spark & ink-droplet explosion!
- `starburstSigil(C, cam, pos3, normal3, t, t0, opts)` — Claude's iconic spinning 8-pointed vermilion starburst ring!
- `clonePoof(C, cam, pos3, t, t0, opts)` — vermilion ink smoke + ember shatter burst when a clone vanishes!
- `spatialPortal(C, cam, pos3, normal3, t, t0, tClose, opts)` — Codex's spinning glowing cyan-indigo geometric dimensional rift (used for Act V poetic closing recall!).
- `spatialSlit(C, cam, pos3, normal3, t, t0, opts)` — Codex's ultra-snappy (`0.28–0.45s` total dur) razor-sharp vertical/diagonal dimensional tear crack for mid-combat instant Sub-Agent deployment with ZERO long ceremonial windup! (`opts`: `{ dur, openDur, closeDur, height, width, tilt, color, alpha, seed }`).
- `railBeam(C, cam, from3, to3, t, t0, dur, opts)` — #4 Lancer's supersonic piercing electric-cyan rail-lance laser spear streak + spiraling micro shock-rings + dark ink edges (`opts`: `{ width, color, coreColor, alpha, seed }`).
- `commandTether(C, cam, from3, to3, t, t0, dur, opts)` — glowing cyan lightning arc connecting Codex's hand to his 4 Spirit Specialists!
- `skyBeam(C, cam, base3, top3, t, t0, dur, opts)` — colossal cobalt-cyan energy pillar!
- `recallRibbon(C, cam, from3, to3, t, t0, dur, opts)` — 3D helical black-cyan ink ribbon pulling a Spirit Warrior into the closing portal!
- `impactGraphic(C, cam, screenPt, style, progress, seed)` — full-screen *Combat Gods* B&W/red/cyan graphic ink-spike impact frame on `C.ui`!
- `speedLines(C, screenCenter, opts)` & `focusLines(C, screenCenter, opts)`.
- `titleSmash(C, t)` — S16 clean, badass ink-and-energy slash title `Claude Code VS Codex` (`57.8–60.0s`)!

### `POSES3D` (`engine/poses3d.js`)
- Named library of 35+ expressive 3D martial-arts poses + helper `POSES3D.get(name, overrides)` so all 5 Act files share crisp, anatomical, zero-stiffness combat choreography!

### `CHOREO` (`engine/choreo_main.js`)
- `actionTime(t)` — maps wall-clock `t` through `CUES.hitstops` and `CUES.slowmos` into anime action-clock `at` (plus selective 15fps "on-twos" stepping during peak strike bursts!).
- `render(t, C)` — dispatches to active Act (`CHOREO_ACT1..5`), returns post-FX parameters `{ rblur, chroma, invert, flash, hitColor, grain, fade, contrast, sat, tint, glowGain, vignette }`.

### `POST_GL` (`engine/post_gl.js`)
- WebGL2 2-pass compositor matching `tBg, tGlowB, tFg, tGlowF, tUi` -> dual-mip optical halation bloom, radial motion blur, chromatic aberration, 3-mode impact frame shader (`bw_red`, `bw_cyan`, `nuclear`), subtle 35mm anime film grain, cinema color grade, vignette!

### `MAIN` (`engine/main.js`)
- Initializes 1920×1080 canvases + `POST_GL`, awaits `document.fonts.ready`, sets `window.READY = true`, exposes `MAIN.renderFrame(frameIndex)` (renders exact `t = frameIndex / CUES.FPS`).
