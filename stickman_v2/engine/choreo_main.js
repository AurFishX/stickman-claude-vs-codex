// ============================================================================
//  stickman_v2/engine/choreo_main.js — Master 60s Choreography Director
//  Global: CHOREO | Orchestrates Acts I–V, Hitstops, Slow-Mo, On-Twos,
//  Persistent Battlefield Craters, Trauma Shake & WebGL2 Impact/Post-FX!
// ============================================================================
(function (root) {
  'use strict';

  const CUES = root.CUES;
  const M3 = root.M3;
  const VFX3D = root.VFX3D;

  // --------------------------------------------------------------------------
  // PERSISTENT BATTLEFIELD CRATERS (Accumulate Permanently Across All 60s!)
  // --------------------------------------------------------------------------
  const ALL_CRATERS = [
    { x:  1.2, z: 0.4, r: 3.4, t0: 11.20, seed: 101 }, // Act II: Codex + #1 Shield slam
    { x:  1.6, z: 0.0, r: 3.8, t0: 21.40, seed: 202 }, // Act II: Aerial plunge crash
    { x: -3.2, z: 0.2, r: 3.4, t0: 38.80, seed: 303 }, // Act IV: #3 Breaker 4-role relay slam
    { x:  0.0, z: 0.0, r: 8.2, t0: 51.80, seed: 505 }, // Act V: Nuclear climax mega-crater!
  ];

  function activeCraters(t) {
    const out = [];
    for (let i = 0; i < ALL_CRATERS.length; i++) {
      if (t >= ALL_CRATERS[i].t0) out.push(ALL_CRATERS[i]);
    }
    return out;
  }

  // --------------------------------------------------------------------------
  // PEAK RAPID-STRIKE WINDOWS FOR SUBTLE 15FPS ANIME "ON-TWOS" STEPPING (v3)
  // --------------------------------------------------------------------------
  const ON_TWOS_WINDOWS = [
    [ 4.36,  6.18], // S03 270° Orbit Flurry
    [ 8.20, 10.10], // S04 First Sub-Agent Exchange (#1 Shield & Codex CQC)
    [23.50, 26.80], // S07 Clone Wave Blitz (#3 Breaker debut)
    [30.80, 34.20], // S08 3v4 Multi-Agent Team Brawl
    [36.00, 38.70], // S09 Concurrent 4-Vector Squad Pincer
    [43.85, 45.95], // S10 4-Way Converging Death-Rush!
  ];

  function inOnTwosWindow(t) {
    for (let i = 0; i < ON_TWOS_WINDOWS.length; i++) {
      if (t >= ON_TWOS_WINDOWS[i][0] && t <= ON_TWOS_WINDOWS[i][1]) return true;
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // ACTION CLOCK: Non-Drifting Hitstop Freeze + Slow-Mo Dilation + On-Twos!
  // Keeps every Act & shot boundary locked sample-accurately to cues.js!
  // --------------------------------------------------------------------------
  function getActiveHitstop(t) {
    const hs = CUES && CUES.hitstops ? CUES.hitstops : [];
    for (let i = 0; i < hs.length; i++) {
      const h = hs[i];
      if (t >= h.t && t < h.t + h.dur) {
        return {
          t: h.t,
          dur: h.dur,
          impact: h.impact || 'flash',
          progress: M3.clamp((t - h.t) / Math.max(1e-4, h.dur), 0, 1),
          index: i,
        };
      }
    }
    return null;
  }

  // Pre-pair hitstops with any immediately following slow-mo so catch-up is silk-smooth
  function actionTime(t) {
    const hs = CUES && CUES.hitstops ? CUES.hitstops : [];
    const sm = CUES && CUES.slowmos ? CUES.slowmos : [];

    // 1. Check active Hitstop Freeze (pose freezes dead at h.t!)
    for (let i = 0; i < hs.length; i++) {
      const h = hs[i];
      if (t >= h.t && t < h.t + h.dur) {
        return h.t;
      }
    }

    // 2. Check Slow-Mo Dilation windows (and gentle catch-up tail)
    let at = t;
    for (let i = 0; i < sm.length; i++) {
      const s = sm[i];
      // Find paired hitstop ending right at s.t0 (if any)
      let startAt = s.t0;
      for (let j = 0; j < hs.length; j++) {
        if (Math.abs((hs[j].t + hs[j].dur) - s.t0) < 0.06) {
          startAt = hs[j].t;
          break;
        }
      }
      const endAt = startAt + (s.t1 - s.t0) * s.rate;
      const catchEnd = s.t1 + 0.55;

      if (t >= s.t0 && t <= s.t1) {
        at = startAt + (t - s.t0) * s.rate;
        return at;
      }
      if (t > s.t1 && t < catchEnd) {
        const u = M3.smooth(s.t1, catchEnd, t);
        const linearSlow = endAt + (t - s.t1);
        at = M3.lerp(linearSlow, t, u);
        return at;
      }
    }

    // 3. Standalone Hitstop micro-catchup (for hitstops without paired slow-mo)
    for (let i = 0; i < hs.length; i++) {
      const h = hs[i];
      const hEnd = h.t + h.dur;
      const recEnd = hEnd + 0.16;
      if (t >= hEnd && t < recEnd) {
        const u = M3.E.outQuad((t - hEnd) / (recEnd - hEnd));
        at = M3.lerp(h.t, recEnd, u);
        return at;
      }
    }

    // 4. Subtle 15fps anime "on-twos" stepping during peak rapid-strike bursts
    // (Quantizes pose motion while preserving crisp 30fps camera sweeps!)
    if (inOnTwosWindow(at)) {
      const stepped = Math.floor(at * 15) / 15;
      at = M3.lerp(at, stepped, 0.72);
    }

    return at;
  }

  // --------------------------------------------------------------------------
  // TRAUMA & IMPACT ENERGY EVALUATOR (Driven Directly by cues.js Events!)
  // --------------------------------------------------------------------------
  const TRAUMA_WEIGHTS = {
    impact_nuclear:  { mag: 1.45, decay: 1.65 },
    impact_heavy:    { mag: 1.10, decay: 0.75 },
    spatial_blast:   { mag: 1.05, decay: 0.65 },
    crater_slam:     { mag: 1.00, decay: 0.72 },
    clash_big:       { mag: 0.86, decay: 0.45 },
    palm_slam:       { mag: 0.90, decay: 0.68 },
    portal_tear:     { mag: 0.55, decay: 0.90 },
    portal_shut:     { mag: 0.68, decay: 0.35 },
    title_boom:      { mag: 0.78, decay: 0.42 },
    title_slash:     { mag: 0.48, decay: 0.28 },
    punch_crunch:    { mag: 0.68, decay: 0.34 },
    kick_hit:        { mag: 0.64, decay: 0.32 },
    clash:           { mag: 0.48, decay: 0.24 },
    command_zap:     { mag: 0.46, decay: 0.36 },
    summon_step:     { mag: 0.42, decay: 0.32 },
    armor_lock:      { mag: 0.36, decay: 0.28 },
    sonic_dash:      { mag: 0.40, decay: 0.30 },
    rock_kick:       { mag: 0.32, decay: 0.22 },
    clone_pop:       { mag: 0.22, decay: 0.18 },
    clone_poof:      { mag: 0.28, decay: 0.22 },
    blade_brake:     { mag: 0.35, decay: 0.45 },
    beam_charge:     { mag: 0.38, decay: 2.60 },
    slit_open:       { mag: 0.42, decay: 0.26 },
    shield_clang:    { mag: 0.78, decay: 0.36 },
    rail_shot:       { mag: 0.82, decay: 0.38 },
  };

  function evalTrauma(t) {
    const events = CUES && CUES.events ? CUES.events : [];
    let sum = 0;
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      const dt = t - ev.t;
      if (dt < 0 || dt > 3.0) continue;
      const spec = TRAUMA_WEIGHTS[ev.type];
      if (!spec) continue;
      const dur = ev.dur ? Math.max(spec.decay, ev.dur) : spec.decay;
      if (dt > dur) continue;
      const env = Math.pow(1 - dt / dur, 2.1);
      sum += spec.mag * (ev.strength != null ? ev.strength : 1) * env;
    }
    return M3.clamp(sum, 0, 1.50);
  }

  function getShot(t) {
    const shots = CUES && CUES.shots ? CUES.shots : [];
    for (let i = 0; i < shots.length; i++) {
      if (t >= shots[i].t0 && t < shots[i].t1) return shots[i];
    }
    return shots.length ? shots[shots.length - 1] : { id: 'S14_title', act: 5, t0: 57.8, t1: 60.0 };
  }

  // --------------------------------------------------------------------------
  // MASTER FRAME RENDERER: CHOREO.render(t, C) -> POST_GL FX Object
  // --------------------------------------------------------------------------
  function render(t, C) {
    const maxT = (typeof window !== 'undefined' && window.END_CARD_MAX_T) ? window.END_CARD_MAX_T : (CUES ? CUES.DURATION : 60.0);
    const clampedT = M3.clamp(t, 0, maxT);
    const shot = getShot(clampedT);
    const hitstop = getActiveHitstop(clampedT);
    const at = actionTime(clampedT);
    const craters = activeCraters(clampedT);
    const trauma = evalTrauma(clampedT);

    // Base Cinema Post-FX State (Acts may boost glowGain, rblur, contrast, fade)
    const fx = {
      rblur: 0.0,
      rblurCenter: [0.5, 0.5],
      chroma: M3.clamp(trauma * trauma * 0.011, 0, 0.022),
      invert: 0.0,
      flash: 0.0,
      hitColor: [1.0, 0.22, 0.08],
      impactMode: null,
      grain: 0.020,
      fade: 0.0,
      fadeWhite: 0.0,
      contrast: 1.07,
      sat: 1.10,
      tint: [1.0, 1.0, 1.0],
      glowGain: 1.18,
      vignette: 0.26,
      uiAlpha: 1.0,
    };

    // Subtle Act-wide cinema color grading
    if (shot.act === 1) {
      fx.tint = [1.01, 1.00, 0.98];
      fx.vignette = 0.28;
      // Subtle opening fade-in from black (0.00 – 0.35s)
      if (clampedT < 0.35) fx.fade = 1.0 - M3.E.outCubic(clampedT / 0.35);
    } else if (shot.act === 2) {
      fx.tint = [1.02, 0.99, 0.97];
      fx.contrast = 1.09;
      fx.sat = 1.12;
    } else if (shot.act === 3) {
      fx.tint = [1.04, 0.98, 0.95];
      fx.contrast = 1.11;
      fx.sat = 1.15;
      fx.glowGain = 1.28;
    } else if (shot.act === 4) {
      const dm = M3.smooth(35.00, 36.20, clampedT);
      fx.tint = [M3.lerp(1.01, 0.93, dm), M3.lerp(1.00, 0.97, dm), M3.lerp(0.99, 1.08, dm)];
      fx.contrast = 1.12;
      fx.sat = 1.14;
      fx.glowGain = 1.32;
      fx.vignette = 0.30;
    } else {
      const calm = M3.smooth(54.50, 57.60, clampedT);
      fx.tint = [M3.lerp(0.96, 1.01, calm), M3.lerp(0.98, 1.00, calm), M3.lerp(1.07, 1.01, calm)];
      fx.contrast = M3.lerp(1.13, 1.08, calm);
      fx.sat = M3.lerp(1.15, 1.06, calm);
      fx.glowGain = M3.lerp(1.20, 1.16, calm);
      fx.vignette = M3.lerp(0.30, 0.24, calm);
    }

    // Dispatch to Active Act Choreography Module
    const actMap = {
      1: root.CHOREO_ACT1,
      2: root.CHOREO_ACT2,
      3: root.CHOREO_ACT3,
      4: root.CHOREO_ACT4,
      5: root.CHOREO_ACT5,
    };
    const actMod = actMap[shot.act] || root.CHOREO_ACT1;
    const res = actMod && typeof actMod.render === 'function'
      ? actMod.render({ t: clampedT, at, shot, C, craters, trauma, hitstop, fx })
      : { cam: null, env: null, focusScreenPt: { x: 960, y: 540 } };

    // Anchor radial motion blur onto the live 3D focal collision point!
    const fPt = (res && res.focusScreenPt && Number.isFinite(res.focusScreenPt.x))
      ? res.focusScreenPt
      : { x: 960, y: 540 };
    fx.rblurCenter = [
      M3.clamp(fPt.x / 1920, 0.15, 0.85),
      M3.clamp(1.0 - fPt.y / 1080, 0.15, 0.85), // Flip Y for WebGL UV space!
    ];

    // Add subtle radial blur punch on big impacts (respecting S06 & S11 clarity caps!)
    if (shot.id === 'S06_aerial_squad') {
      if (trauma > 0.55) {
        fx.rblur = Math.max(fx.rblur, M3.clamp((trauma - 0.50) * 0.05, 0, 0.025));
      }
      fx.rblur = Math.min(fx.rblur, 0.025);
    } else if (shot.id === 'S11_star_dive') {
      if (trauma > 0.55) {
        fx.rblur = Math.max(fx.rblur, M3.clamp((trauma - 0.50) * 0.08, 0, 0.055));
      }
      fx.rblur = Math.min(fx.rblur, 0.055);
    } else if (trauma > 0.55) {
      fx.rblur = Math.max(fx.rblur, M3.clamp((trauma - 0.50) * 0.11, 0, 0.10));
    }

    // ------------------------------------------------------------------------
    // GRAPHIC ANIME IMPACT FRAMES DURING HITSTOP WINDOWS (Combat Gods Style!)
    // ------------------------------------------------------------------------
    if (hitstop) {
      const p = hitstop.progress;
      const mode = hitstop.impact;
      const seed = 700 + hitstop.index * 37;

      if (mode === 'bw_red') {
        // 1f crisp black-on-white graphic poster -> high-contrast B&W + Vermilion graphic impact!
        fx.hitColor = [1.0, 0.20, 0.06];
        if (p < 0.22) {
          fx.flash = 0.68;
          fx.invert = 0.0;
        } else if (p < 0.80) {
          fx.invert = 0.96;
          fx.contrast = 1.45;
          fx.chroma = 0.018;
        } else {
          fx.invert = 0.35;
          fx.chroma = 0.014;
        }
        fx.rblur = Math.min(Math.max(fx.rblur, 0.08), 0.12);
        if (VFX3D && VFX3D.impactGraphic) {
          VFX3D.impactGraphic(C, res.cam, fPt, 'bw_red', p, seed);
        }
      } else if (mode === 'bw_cyan') {
        // 1f crisp black-on-white graphic poster -> high-contrast B&W + Electric Cyan graphic impact!
        fx.hitColor = [0.10, 0.88, 1.0];
        if (p < 0.22) {
          fx.flash = 0.68;
          fx.invert = 0.0;
        } else if (p < 0.80) {
          fx.invert = 0.96;
          fx.contrast = 1.45;
          fx.chroma = 0.018;
        } else {
          fx.invert = 0.35;
          fx.chroma = 0.014;
        }
        fx.rblur = Math.min(Math.max(fx.rblur, 0.08), 0.12);
        if (VFX3D && VFX3D.impactGraphic) {
          VFX3D.impactGraphic(C, res.cam, fPt, 'bw_cyan', p, seed);
        }
      } else if (mode === 'flash') {
        // Crisp sakuga punch flash (S08 Clone 3 overhead axe-kick!)
        fx.hitColor = [1.0, 0.32, 0.12];
        fx.flash = 0.62 * (1 - p);
        fx.chroma = 0.016;
        fx.rblur = Math.min(Math.max(fx.rblur, 0.08), 0.12);
        if (VFX3D && VFX3D.impactGraphic) {
          VFX3D.impactGraphic(C, res.cam, fPt, 'flash', p, seed);
        }
      } else if (mode === 'nuclear') {
        // NUCLEAR CLIMAX (51.80–52.08s = f1554..f1562, 9 crisp Combat Gods impact frames!):
        // ZERO empty whiteout! f1554 opens with bold razor-black radial clash spikes & silhouettes
        // on stark white (flash=0.70 < 0.72 whiteout knee, fadeWhite=0), alternating cleanly with
        // inverted dual-color vermilion/cyan ink impact frames across all 9 frames!
        fx.impactMode = 'nuclear';
        const nFrame = Math.floor((clampedT - hitstop.t) * (CUES ? CUES.FPS : 30) + 1e-4);
        fx.fadeWhite = 0.0;

        if (nFrame === 0) {
          // f1554 (51.800s): Stark White Graphic Frame + Bold Razor-Black Spikes & Clash Silhouettes!
          fx.flash = 0.70;
          fx.invert = 0.0;
          fx.hitColor = [1.0, 0.22, 0.08];
          fx.contrast = 1.50;
          fx.chroma = 0.018;
          fx.rblur = 0.06;
        } else if (nFrame === 1) {
          // f1555 (51.833s): Inverted Obsidian/White + Blazing Vermilion Impact!
          fx.flash = 0.0;
          fx.invert = 1.0;
          fx.hitColor = [1.0, 0.22, 0.08];
          fx.contrast = 1.55;
          fx.chroma = 0.022;
          fx.rblur = 0.10;
        } else if (nFrame === 2) {
          // f1556 (51.867s): Stark Black-on-White + Electric Cyan Clash!
          fx.flash = 0.68;
          fx.invert = 0.0;
          fx.hitColor = [0.10, 0.88, 1.0];
          fx.contrast = 1.52;
          fx.chroma = 0.020;
          fx.rblur = 0.08;
        } else if (nFrame === 3) {
          // f1557 (51.900s): Inverted Obsidian/White + Electric Cyan Impact!
          fx.flash = 0.0;
          fx.invert = 1.0;
          fx.hitColor = [0.10, 0.88, 1.0];
          fx.contrast = 1.55;
          fx.chroma = 0.022;
          fx.rblur = 0.10;
        } else if (nFrame === 4) {
          // f1558 (51.933s): Stark Black-on-White + Dual Vermilion/Cyan Fractures!
          fx.flash = 0.66;
          fx.invert = 0.0;
          fx.hitColor = [1.0, 0.22, 0.08];
          fx.contrast = 1.50;
          fx.chroma = 0.020;
          fx.rblur = 0.08;
        } else if (nFrame === 5) {
          // f1559 (51.967s): Deep Inverted Dual-Color Nuclear Peak!
          fx.flash = 0.0;
          fx.invert = 0.96;
          fx.hitColor = [1.0, 0.22, 0.08];
          fx.contrast = 1.52;
          fx.chroma = 0.022;
          fx.rblur = 0.10;
        } else {
          // f1560..f1562 (52.000–52.067s): High-Contrast Aftershock Freeze releasing into 0.28x slow-mo!
          const tail = M3.clamp((nFrame - 6) / 3, 0, 1);
          fx.flash = 0.0;
          fx.invert = M3.lerp(0.50, 0.18, tail);
          fx.hitColor = (nFrame % 2 === 0) ? [1.0, 0.24, 0.08] : [0.10, 0.88, 1.0];
          fx.contrast = M3.lerp(1.38, 1.24, tail);
          fx.chroma = 0.018;
          fx.rblur = 0.08;
        }

        // ALWAYS draw bold Combat Gods radial clash spikes & graphic silhouettes on EVERY nuclear frame (incl. f1554)!
        if (VFX3D && VFX3D.impactGraphic) {
          VFX3D.impactGraphic(C, res.cam, fPt, 'nuclear', p, seed + nFrame * 13);
        }
      }
    }

    // Clamp post-FX cleanly into POST_GL safe ranges
    fx.rblur = M3.clamp(fx.rblur, 0, 0.13);
    fx.chroma = M3.clamp(fx.chroma, 0, 0.025);
    fx.invert = M3.clamp(fx.invert, 0, 1);
    fx.flash = M3.clamp(fx.flash, 0, 1);
    fx.fade = M3.clamp(fx.fade, 0, 1);
    fx.fadeWhite = M3.clamp(fx.fadeWhite, 0, 1);

    return fx;
  }

  root.CHOREO = {
    actionTime,
    activeCraters,
    evalTrauma,
    getShot,
    getActiveHitstop,
    render,
  };
})(typeof window !== 'undefined' ? window : globalThis);
