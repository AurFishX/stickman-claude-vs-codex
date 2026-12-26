// ============================================================================
//  stickman_v2/engine/post_gl.js — WebGL2 2-Pass Cinema Compositor
//  5-layer mipmap optical bloom, radial blur, chromatic aberration,
//  3-mode Combat Gods impact frames, 35mm anime film grain, cinema grade.
//  Global: POST_GL
// ============================================================================
'use strict';

const POST_GL = (() => {
  let gl = null;
  let progC = null;
  let progF = null;
  let fbo = null;
  let fboTex = null;
  let vao = null;
  let W = 1920;
  let H = 1080;
  const texs = {};
  const LAYER_KEYS = ['tBg', 'tGlowB', 'tFg', 'tGlowF', 'tUi'];
  const CTX_MAP = {
    tBg: 'bg',
    tGlowB: 'glowB',
    tFg: 'fg',
    tGlowF: 'glowF',
    tUi: 'ui',
  };

  const VS = `#version 300 es
  in vec2 p;
  out vec2 uv;
  void main() {
    uv = p * 0.5 + 0.5;
    gl_Position = vec4(p, 0.0, 1.0);
  }`;

  const COMMON = `
  float h21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  `;

  // --------------------------------------------------------------------------
  // Pass 1: Clean Modern Cinema Layer Compositing + Dual-Mip Optical Halation
  // --------------------------------------------------------------------------
  const FS_COMP = `#version 300 es
  precision highp float;
  in vec2 uv;
  out vec4 o;

  uniform sampler2D tBg, tGlowB, tFg, tGlowF, tUi;
  uniform vec2 res;
  uniform float glowGain, uiAlpha;

  // q is top-left origin UV (0,0 = top-left, 1,1 = bottom-right)
  vec4 S(sampler2D t, vec2 q) { return texture(t, vec2(q.x, 1.0 - q.y)); }
  vec4 SL(sampler2D t, vec2 q, float lod) { return textureLod(t, vec2(q.x, 1.0 - q.y), lod); }

  // Saturation-preserving filmic soft-shoulder bloom compression
  // Keeps bright vermilion crimson & electric cobalt-cyan vivid without clipping to flat white cotton!
  vec3 filmicBloom(vec3 g) {
    float peak = max(g.r, max(g.g, g.b));
    // Smooth saturation-preserving shoulder rolloff
    vec3 satPreserved = g / (1.0 + peak * 0.90);
    // Subtle highlight shoulder for truly incandescent cores
    vec3 perChan = g / (1.0 + g * 0.85);
    float coreMix = smoothstep(0.65, 2.80, peak) * 0.20;
    vec3 res = mix(satPreserved, perChan, coreMix);
    // Preserve rich crimson / cobalt chroma in optical halos
    float lum = dot(res, vec3(0.299, 0.587, 0.114));
    return max(vec3(0.0), mix(vec3(lum), res, 1.15));
  }

  // Blend compressed bloom onto scene with smooth highlight shoulder above 0.86 (prevents RGBA8 hard-clip whiteout)
  vec3 applyBloom(vec3 base, vec3 rawGlow) {
    vec3 b = filmicBloom(rawGlow);
    // Slightly restrain additive bloom over already-bright daylight sky while preserving full pop over dark tones
    vec3 added = base + b * (1.0 - 0.30 * clamp(base, 0.0, 1.0));
    float peak = max(added.r, max(added.g, added.b));
    if (peak > 0.86) {
      float over = peak - 0.86;
      float compressed = 0.86 + (over / (1.0 + over * 2.4)) * 0.14;
      added *= (compressed / peak);
    }
    return added;
  }

  void main() {
    vec2 q = vec2(uv.x, 1.0 - uv.y);

    // Softly compress excessive glowGain boosts (>1.0) so climax peaks stay crisp & vivid
    float gg = glowGain / (1.0 + 0.26 * max(0.0, glowGain - 1.0));

    // Clean deep obsidian base (NO vintage paper filter!)
    vec3 col = vec3(0.016, 0.020, 0.030);

    // 1. Background (3D sky, misty ink mountains, stone plateau, craters, shadows)
    vec4 bg = S(tBg, q);
    col = col * (1.0 - bg.a) + bg.rgb;

    // 2. Behind-foreground optical bloom (portals, sky starburst, domain horizon mist)
    // Reduced ~48% from raw mip sums + shifted toward tighter crisp optical halos
    vec3 gb =
      S(tGlowB, q).rgb * 0.42 +
      SL(tGlowB, q, 1.6).rgb * 0.34 +
      SL(tGlowB, q, 3.1).rgb * 0.33 +
      SL(tGlowB, q, 4.7).rgb * 0.24;
    // Whisper of horizontal anamorphic optical sheen
    gb += (SL(tGlowB, q + vec2(0.010, 0.0), 3.0).rgb + SL(tGlowB, q - vec2(0.010, 0.0), 3.0).rgb) * 0.06;
    col = applyBloom(col, gb * gg * 0.88);

    // 3. Crisp razor-sharp foreground ink silhouettes, 3D fighters, boulders & dry-brush splatters
    vec4 fg = S(tFg, q);
    col = col * (1.0 - fg.a) + fg.rgb;

    // 4. In-front dual-mip optical halation (weapon slash ribbons, sparks, lightning tethers, beams)
    // Reduced ~50% raw weights so crossing blades, tethers & beams stay razor-crisp!
    vec3 gfTight = S(tGlowF, q).rgb * 0.62 + SL(tGlowF, q, 1.3).rgb * 0.34;
    vec3 gfWide =
      SL(tGlowF, q, 2.7).rgb * 0.33 +
      SL(tGlowF, q, 4.2).rgb * 0.28 +
      SL(tGlowF, q, 5.4).rgb * 0.14;
    vec3 gfAnam = (SL(tGlowF, q + vec2(0.012, 0.0), 2.6).rgb + SL(tGlowF, q - vec2(0.012, 0.0), 2.6).rgb) * 0.06;
    vec3 gfTotal = (gfTight + gfWide + gfAnam) * gg;
    col = applyBloom(col, gfTotal);

    // 5. Crisp UI / Impact Graphic / Title overlay
    vec4 ui = S(tUi, q) * uiAlpha;
    col = col * (1.0 - ui.a) + ui.rgb;

    // Tiny edge halation kiss (suppressed over crisp UI text/title)
    col = applyBloom(col, gfWide * gg * 0.04 * (1.0 - ui.a));

    // Pack exact dark foreground silhouette + dark impact-spike mask into FBO alpha
    // so even at flash = 1.0 (e.g. f1554), fighters & ink spikes stay etched pitch-black onto white!
    float fgLuma = dot(fg.rgb, vec3(0.299, 0.587, 0.114)) / max(fg.a, 0.001);
    float fgDark = fg.a * (1.0 - smoothstep(0.22, 0.34, fgLuma));
    float uiLuma = dot(ui.rgb, vec3(0.299, 0.587, 0.114)) / max(ui.a, 0.001);
    float uiDark = ui.a * (1.0 - smoothstep(0.20, 0.32, uiLuma));
    float silMask = clamp(max(fgDark, uiDark), 0.0, 1.0);

    o = vec4(clamp(col, 0.0, 1.0), silMask);
  }`;

  // --------------------------------------------------------------------------
  // Pass 2: Radial Motion Blur, Chromatic Aberration, 3-Mode Impact Frames,
  //         Broadcast Cinema Grade, 35mm Film Grain, Vignette & Fade to Black
  // --------------------------------------------------------------------------
  const FS_FINAL = `#version 300 es
  precision highp float;
  in vec2 uv;
  out vec4 o;

  uniform sampler2D tScene;
  uniform vec2 res;
  uniform float time;
  uniform vec3 rblur;      // cx, cy (0..1 top-left), amount
  uniform float chroma, invert, flash, grain, fade, fadeWhite;
  uniform float contrast, sat, vignette, nuclearMode;
  uniform vec3 tint, hitColor;

  ${COMMON}

  vec4 S4(vec2 q) {
    return texture(tScene, clamp(vec2(q.x, 1.0 - q.y), vec2(0.0005), vec2(0.9995)));
  }

  vec3 S(vec2 q) {
    return S4(q).rgb;
  }

  void main() {
    vec2 q = vec2(uv.x, 1.0 - uv.y);
    vec2 c = rblur.xy;
    vec2 d = q - c;
    float edgeR = length((q - 0.5) * vec2(1.0, 0.85));

    // Unblurred sharp dark foreground silhouette & impact-spike mask from Pass 1 alpha
    float silMask = S4(q).a;

    // 1. Radial Motion Blur (24 jitter-dithered optical taps — zero discrete stepped ghosting!) + Edge-Weighted CA
    vec3 col;
    float ca = chroma * (0.45 + 1.15 * smoothstep(0.10, 0.72, edgeR));
    if (rblur.z > 0.0004 || ca > 0.00025) {
      vec3 acc = vec3(0.0);
      float wsum = 0.0;
      int taps = rblur.z > 0.0004 ? 24 : 1;
      float dither = taps > 1 ? (h21(gl_FragCoord.xy + vec2(fract(time * 37.3) * 113.0, 17.9)) - 0.5) / float(taps) : 0.0;
      for (int i = 0; i < 24; i++) {
        if (i >= taps) break;
        float k = taps > 1 ? clamp((float(i) + 0.5) / float(taps) + dither, 0.0, 1.0) : 0.0;
        float sc = 1.0 - rblur.z * k;
        float w = 1.0 - k * 0.62;
        vec2 base = c + d * sc;
        vec2 rUv = c + d * (sc * (1.0 + ca));
        vec2 bUv = c + d * (sc * (1.0 - ca));
        acc.r += S(rUv).r * w;
        acc.g += S(base).g * w;
        acc.b += S(bUv).b * w;
        wsum += w;
      }
      col = acc / wsum;
    } else {
      col = S(q);
    }

    // Keep pre-grade color for accurate impact-frame accent extraction
    vec3 rawCol = col;

    // 2. Modern Broadcast Cinema Color Grade (Stormy Fog Hill / Combat Gods atmosphere)
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    // Lower overall daylight brightness by ~8.5% without crushing dark midnight-indigo night shadows
    float dayWeight = smoothstep(0.26, 0.66, luma);
    col *= mix(1.0, 0.915, dayWeight);

    float luma2 = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(luma2), col, sat);
    // Slightly deeper dramatic contrast curve
    float effContrast = contrast * 1.045;
    col = (col - 0.5) * effContrast + 0.5;
    col *= tint;
    col = clamp(col, 0.0, 1.0);

    // 3. Three Punchy Combat Gods Impact-Frame Shader Modes
    float redness = clamp((rawCol.r - max(rawCol.g, rawCol.b) - 0.08) * 4.5, 0.0, 1.0);
    float cyanness = clamp((max(rawCol.g, rawCol.b) - rawCol.r - 0.08) * 4.5, 0.0, 1.0);
    float isWarmHit = step(hitColor.b + 0.15, hitColor.r);
    float isCoolHit = step(hitColor.r + 0.15, hitColor.b);
    float isDualHit = clamp(nuclearMode + (1.0 - max(isWarmHit, isCoolHit)), 0.0, 1.0);

    // Mode A & C: Brutal Inverted B&W + Vermilion / Cyan / Dual Nuclear Accent
    if (invert > 0.001) {
      float L = dot(rawCol, vec3(0.299, 0.587, 0.114));
      float bw = smoothstep(0.42, 0.48, L);
      vec3 inv = mix(vec3(0.975, 0.985, 1.0), vec3(0.02, 0.025, 0.04), bw);

      if (isDualHit > 0.5) {
        inv = mix(inv, vec3(1.0, 0.22, 0.07), redness * 0.95);
        inv = mix(inv, vec3(0.10, 0.88, 1.0), cyanness * 0.95);
      } else if (isWarmHit > 0.5) {
        inv = mix(inv, hitColor, redness * 0.96);
      } else {
        inv = mix(inv, hitColor, cyanness * 0.96);
      }
      col = mix(col, inv, clamp(invert, 0.0, 1.0));
    }

    // Mode B: Razor-Sharp Pitch-Black Silhouettes Etched onto Blinding Stark White
    // NEVER collapses into a blank solid-white frame even at flash = 1.0 (e.g. f1554)!
    float inkEtchKeep = 0.0;
    if (flash > 0.001) {
      float L2 = dot(rawCol, vec3(0.299, 0.587, 0.114));
      // Dark pixels (L < 0.28) and foreground silhouettes/spikes (silMask) stay etched pitch black!
      float darkLuma = 1.0 - smoothstep(0.23, 0.29, L2);
      // At peak nuclear flash (>0.65), blast dark night-sky background to blinding white while
      // locking foreground fighters, weapons & impact spikes (silMask) to 100% razor pitch black!
      float bgWhiteBlast = smoothstep(0.65, 1.0, flash);
      float inkMask = clamp(max(silMask, darkLuma * (1.0 - bgWhiteBlast * 0.90)), 0.0, 1.0);
      inkEtchKeep = inkMask;

      vec3 starkWhite = vec3(0.99, 0.995, 1.0);
      vec3 pitchInk = vec3(0.015, 0.018, 0.028);
      vec3 poster = mix(starkWhite, pitchInk, inkMask);

      // Preserve vivid vermilion & electric cyan energy slashes/sparks across the stark white flash
      if (isDualHit > 0.5) {
        poster = mix(poster, vec3(1.0, 0.22, 0.06), redness * 0.94);
        poster = mix(poster, vec3(0.08, 0.88, 1.0), cyanness * 0.94);
      } else if (isWarmHit > 0.5) {
        poster = mix(poster, hitColor, redness * 0.94);
      } else {
        poster = mix(poster, hitColor, cyanness * 0.94);
      }

      float flashMix = smoothstep(0.0, 0.78, flash);
      col = mix(col, poster, flashMix);
    }

    // 4. Subtle 35mm Anime Cinema Film Grain (24fps stepped, midtone-weighted)
    float grainFrame = floor(time * 24.0);
    float g1 = h21(floor(q * res) + grainFrame * 19.37) - 0.5;
    float g2 = h21(floor(q * res * 0.5) + grainFrame * 31.13 + 7.1) - 0.5;
    float gVal = g1 * 0.68 + g2 * 0.32;
    float midWeight = 0.35 + 0.65 * (1.0 - abs(dot(col, vec3(0.333)) * 2.0 - 1.0));
    col += gVal * grain * midWeight;

    // 5. Subtle Broadcast Cinema Lens Vignette
    float vg = length((q - 0.5) * vec2(1.0, 0.76));
    col *= 1.0 - vignette * smoothstep(0.42, 0.98, vg);

    // 6. Clean Fade to Pure Black (59.3–60.0s) / Fade to White (preserves etched silhouettes during impact flash!)
    col = mix(col, vec3(0.0), clamp(fade, 0.0, 1.0));
    float fw = clamp(fadeWhite, 0.0, 1.0);
    if (fw > 0.001) {
      float protectImpact = step(0.35, flash) * max(inkEtchKeep, max(redness, cyanness) * 0.92);
      col = mix(col, vec3(1.0), fw * (1.0 - protectImpact * 0.96));
    }

    o = vec4(clamp(col, 0.0, 1.0), 1.0);
  }`;

  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      throw new Error(`POST_GL shader compile error:\n${log}\n${src.split('\n').map((l, i) => `${i + 1}: ${l}`).join('\n')}`);
    }
    return s;
  }

  function createProgram(fsSrc) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fsSrc));
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(`POST_GL program link error: ${gl.getProgramInfoLog(p)}`);
    }
    return p;
  }

  function createTex(mipmapped) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmapped ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  function setUniform(p, name, ...vals) {
    const loc = gl.getUniformLocation(p, name);
    if (loc === null) return;
    if (vals.length === 1) gl.uniform1f(loc, vals[0]);
    else if (vals.length === 2) gl.uniform2f(loc, vals[0], vals[1]);
    else if (vals.length === 3) gl.uniform3f(loc, vals[0], vals[1], vals[2]);
    else gl.uniform4f(loc, vals[0], vals[1], vals[2], vals[3]);
  }

  function resolveLayerCanvas(src, texKey) {
    const ctxKey = CTX_MAP[texKey];
    if (!src) throw new Error(`POST_GL.composite missing layer container for ${texKey}`);
    // Support C ({ bg: ctx2d, ... }), C.canvases ({ bg: canvas, ... }), or { tBg: canvas, ... }
    const directCtx = src[ctxKey];
    if (directCtx && directCtx.canvas) return directCtx.canvas;
    if (directCtx && directCtx.width) return directCtx;
    if (src.canvases) {
      if (src.canvases[ctxKey]) return src.canvases[ctxKey];
      if (src.canvases[texKey]) return src.canvases[texKey];
    }
    const alt = src[texKey];
    if (alt && alt.canvas) return alt.canvas;
    if (alt && alt.width) return alt;
    throw new Error(`POST_GL.composite could not locate canvas for layer ${texKey}/${ctxKey}`);
  }

  function init(canvas) {
    if (!canvas) throw new Error('POST_GL.init requires a canvas element');
    W = canvas.width || 1920;
    H = canvas.height || 1080;

    gl = canvas.getContext('webgl2', {
      preserveDrawingBuffer: true,
      antialias: false,
      premultipliedAlpha: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('POST_GL.init failed: WebGL2 context unavailable');

    progC = createProgram(FS_COMP);
    progF = createProgram(FS_FINAL);

    vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    for (let i = 0; i < LAYER_KEYS.length; i++) {
      texs[LAYER_KEYS[i]] = createTex(true);
    }

    fboTex = createTex(false);
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

    fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
    const fbStatus = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (fbStatus !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error(`POST_GL framebuffer incomplete: 0x${fbStatus.toString(16)}`);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  function composite(C, fx, time) {
    if (!gl) throw new Error('POST_GL.composite called before POST_GL.init');
    const f = fx || {};
    const t = time ?? 0;

    gl.bindVertexArray(vao);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    // --- Pass 1: Composite 5 offscreen canvases with hardware mipmap optical bloom ---
    gl.useProgram(progC);
    for (let i = 0; i < LAYER_KEYS.length; i++) {
      const k = LAYER_KEYS[i];
      const cvs = resolveLayerCanvas(C, k);
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, texs[k]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cvs);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(gl.getUniformLocation(progC, k), i);
    }
    setUniform(progC, 'res', W, H);
    setUniform(progC, 'glowGain', f.glowGain ?? 1.15);
    setUniform(progC, 'uiAlpha', f.uiAlpha ?? 1.0);

    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, W, H);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // --- Pass 2: Radial Motion Blur, Chroma, Impact Frames, Cinema Grade & Grain ---
    gl.useProgram(progF);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.uniform1i(gl.getUniformLocation(progF, 'tScene'), 0);

    let rbX = 0.5, rbY = 0.5, rbAmt = 0.0;
    if (Array.isArray(f.rblur)) {
      rbX = f.rblur[0] ?? 0.5;
      rbY = f.rblur[1] ?? 0.5;
      rbAmt = f.rblur[2] ?? 0.0;
    } else if (typeof f.rblur === 'number') {
      rbAmt = f.rblur;
      if (Array.isArray(f.rblurCenter)) {
        rbX = f.rblurCenter[0] ?? 0.5;
        rbY = f.rblurCenter[1] ?? 0.5;
      } else if (f.rblurCenter && typeof f.rblurCenter === 'object') {
        rbX = f.rblurCenter.x ?? 0.5;
        rbY = f.rblurCenter.y ?? 0.5;
      }
    }
    rbAmt = Math.max(0, Math.min(0.32, rbAmt));

    const hc = Array.isArray(f.hitColor) ? f.hitColor : [1.0, 0.22, 0.08];
    const tn = Array.isArray(f.tint) ? f.tint : [1.0, 1.0, 1.0];
    const isNuclear = (f.impactMode === 'nuclear' || f.nuclear) ? 1.0 : 0.0;

    setUniform(progF, 'res', W, H);
    setUniform(progF, 'time', t);
    setUniform(progF, 'rblur', rbX, rbY, rbAmt);
    setUniform(progF, 'chroma', f.chroma ?? 0.0);
    setUniform(progF, 'invert', f.invert ?? 0.0);
    setUniform(progF, 'flash', f.flash ?? 0.0);
    setUniform(progF, 'hitColor', hc[0], hc[1], hc[2]);
    setUniform(progF, 'nuclearMode', isNuclear);
    setUniform(progF, 'grain', f.grain ?? 0.022);
    setUniform(progF, 'fade', f.fade ?? 0.0);
    setUniform(progF, 'fadeWhite', f.fadeWhite ?? 0.0);
    setUniform(progF, 'contrast', f.contrast ?? 1.10);
    setUniform(progF, 'sat', f.sat ?? 1.10);
    setUniform(progF, 'vignette', f.vignette ?? 0.27);
    setUniform(progF, 'tint', tn[0], tn[1], tn[2]);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  return {
    init,
    composite,
    render: composite,
  };
})();
if (typeof globalThis !== 'undefined') globalThis.POST_GL = POST_GL;
