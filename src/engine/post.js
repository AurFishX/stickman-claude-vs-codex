// post.js — WebGL2 compositor: layers -> xuan-paper ink look, bloom, impact frames, radial blur
'use strict';
const POST = (() => {
  let gl, progC, progF, fbo, fboTex, texs = {}, vao, W, H;
  const VS = `#version 300 es
  in vec2 p; out vec2 uv; void main(){ uv = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }`;

  const COMMON = `
  float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*vn(p); p*=2.03; a*=.5; } return v; }
  `;

  // pass 1: composite layers on paper
  const FS_C = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o;
  uniform sampler2D tBg, tGlowB, tFg, tGlowF, tUi; uniform vec2 res; uniform float time;
  uniform vec4 reveal; // cx, cy (px, top-left origin), radius, enabled
  uniform float inkBleed, paperDark, uiAlpha, glowGain;
  ${COMMON}
  vec4 S(sampler2D t, vec2 q){ return texture(t, vec2(q.x, 1.-q.y)); }
  vec4 SL(sampler2D t, vec2 q, float l){ return textureLod(t, vec2(q.x, 1.-q.y), l); }
  void main(){
    vec2 px = uv*res; vec2 q = vec2(uv.x, 1.-uv.y); // q: top-left origin uv
    vec2 qpx = q*res;
    // paper
    float fib = fbm(qpx*vec2(0.012,0.05)) * .6 + fbm(qpx*0.35)*.4;
    float speck = smoothstep(.985,1.,h21(floor(qpx*0.7)));
    vec3 paper = vec3(0.937,0.902,0.832) * (0.955 + 0.07*fib) - speck*0.05;
    float vg = length((q-.5)*vec2(1.,.8)); paper *= 1. - paperDark*0.55*smoothstep(.3,.95,vg);
    vec3 col = paper;
    // ink displacement for organic edges
    vec2 dsp = (vec2(vn(qpx*0.045+3.1), vn(qpx*0.045+8.7))-.5) * 2.2 / res;
    // background layer with reveal mask
    vec4 bg = S(tBg, q + dsp*0.6);
    float m = 1.;
    float rim = 0.;
    if (reveal.w > 0.5) {
      float d = length(qpx - reveal.xy);
      float n = fbm(qpx*0.006)*0.55 + fbm(qpx*0.03)*0.2;
      float e = d + (n-0.4)*reveal.z*0.55;
      m = 1. - smoothstep(reveal.z*0.9, reveal.z, e);
      rim = exp(-abs(e - reveal.z*0.93)/(5.+reveal.z*0.012)) * (1.-smoothstep(900.,2000.,reveal.z)) * (0.5+0.5*vn(qpx*0.05));
    }
    bg *= m;
    col = col*(1.-bg.a) + bg.rgb;
    col *= 1. - rim*0.16;
    // glow behind fg (bloom from mips)
    vec3 gb = (S(tGlowB,q).rgb*0.55 + SL(tGlowB,q,2.).rgb*0.7 + SL(tGlowB,q,4.).rgb*0.9 + SL(tGlowB,q,6.).rgb*1.1) * m;
    col += gb * 0.9 * glowGain;
    // fg ink with bleed halo
    vec4 fg = S(tFg, q + dsp) * m;
    vec4 fgb = SL(tFg, q, 2.5) * m;
    float bleed = fgb.a * inkBleed * (0.5 + 0.5*vn(qpx*0.08));
    vec3 bleedCol = fgb.a > 0.001 ? fgb.rgb/fgb.a : vec3(0.);
    col = mix(col, bleedCol, clamp(bleed - fg.a, 0., 1.) * 0.35);
    col = col*(1.-fg.a) + fg.rgb;
    // paper absorbs ink: modulate by fibres
    float inkAmt = 1. - dot(col, vec3(.333))/0.9;
    col *= 1. - 0.06*clamp(inkAmt,0.,1.)*(fib-0.5);
    col *= 0.975 + 0.05*fib; // paper grain everywhere (also through opaque washes)
    // glow in front (sparks, slashes, sigils)
    vec3 gf = (S(tGlowF,q).rgb*0.9 + SL(tGlowF,q,1.5).rgb*0.6 + SL(tGlowF,q,3.5).rgb*0.8 + SL(tGlowF,q,5.5).rgb*1.0) * glowGain * m;
    col += gf;
    // ui overlay (text/calligraphy)
    vec4 ui = S(tUi, q + dsp*0.5) * uiAlpha;
    col = col*(1.-ui.a) + ui.rgb;
    o = vec4(col,1.);
  }`;

  // pass 2: camera FX + grade
  const FS_F = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o;
  uniform sampler2D tScene; uniform vec2 res; uniform float time;
  uniform vec3 rblur; // cx, cy (0..1, top-left), amount
  uniform float chroma, invert, flash, grain, fade, fadeWhite, contrast, sat, hitRed;
  uniform vec3 tint;
  ${COMMON}
  vec3 S(vec2 q){ return texture(tScene, vec2(q.x,1.-q.y)).rgb; }
  void main(){
    vec2 q = vec2(uv.x, 1.-uv.y);
    vec3 col;
    vec2 c = rblur.xy; vec2 d = q - c;
    if (rblur.z > 0.0005 || chroma > 0.0005) {
      vec3 acc = vec3(0.); float wsum = 0.;
      for (int i=0;i<12;i++){
        float k = float(i)/11.;
        float sc = 1. - rblur.z*k;
        float w = 1. - k*0.6;
        vec2 base = c + d*sc;
        acc.r += S(c + d*(sc*(1.+chroma))).r * w;
        acc.g += S(base).g * w;
        acc.b += S(c + d*(sc*(1.-chroma))).b * w;
        wsum += w;
      }
      col = acc / wsum;
    } else col = S(q);
    // grade
    float l = dot(col, vec3(.299,.587,.114));
    col = mix(vec3(l), col, sat);
    col = (col - 0.5) * contrast + 0.5;
    col *= tint;
    // impact frame: harsh inverted ink (black <-> white) with vermilion accents kept
    if (invert > 0.) {
      float L = dot(col, vec3(.299,.587,.114));
      float bw = smoothstep(0.48, 0.52, L);
      vec3 inv = vec3(1.-bw) * vec3(0.96,0.93,0.86);
      float redness = clamp((col.r - max(col.g,col.b) - 0.12)*3.5, 0., 1.);
      inv = mix(inv, vec3(0.85,0.18,0.1), redness*hitRed);
      col = mix(col, inv, invert);
    }
    if (flash > 0.) { // stark posterised impact frame (black ink on white)
      float L2 = dot(col, vec3(.299,.587,.114));
      float bw2 = smoothstep(0.40, 0.44, L2);
      vec3 pc = mix(vec3(0.04,0.035,0.03), vec3(0.97,0.95,0.9), bw2);
      float red2 = clamp((col.r - max(col.g,col.b) - 0.12)*3.5, 0., 1.);
      pc = mix(pc, vec3(0.86,0.16,0.08), red2*hitRed);
      col = mix(col, pc, flash);
    }
    // grain + vignette
    float g = h21(floor(q*res) + floor(time*15.)*17.13) - 0.5;
    col += g * grain;
    float vg = length((q-.5)*vec2(1.,.75));
    col *= 1. - 0.18*smoothstep(.45,1.,vg);
    col = mix(col, vec3(0.05,0.045,0.04), fade);
    col = mix(col, vec3(0.937,0.902,0.832), fadeWhite);
    o = vec4(clamp(col,0.,1.),1.);
  }`;

  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => i + 1 + ': ' + l).join('\n')); return s; }
  function prog(fs) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
  function mkTex(mip) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }

  function init(canvas) {
    W = canvas.width; H = canvas.height;
    gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false });
    progC = prog(FS_C); progF = prog(FS_F);
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['tBg', 'tGlowB', 'tFg', 'tGlowF', 'tUi']) texs[k] = mkTex(true);
    fboTex = mkTex(false); gl.bindTexture(gl.TEXTURE_2D, fboTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  function u(p, name, ...v) { const l = gl.getUniformLocation(p, name); if (l === null) return; if (v.length === 1) gl.uniform1f(l, v[0]); else if (v.length === 2) gl.uniform2f(l, ...v); else if (v.length === 3) gl.uniform3f(l, ...v); else gl.uniform4f(l, ...v); }

  // layers: {tBg, tGlowB, tFg, tGlowF, tUi} canvases ; fx: params
  function render(layers, fx, time) {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    let unit = 0;
    gl.useProgram(progC);
    for (const k of ['tBg', 'tGlowB', 'tFg', 'tGlowF', 'tUi']) {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texs[k]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layers[k]);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(gl.getUniformLocation(progC, k), unit); unit++;
    }
    u(progC, 'res', W, H); u(progC, 'time', time);
    const rv = fx.reveal || [0, 0, 0, 0]; u(progC, 'reveal', rv[0], rv[1], rv[2], rv[3]);
    u(progC, 'inkBleed', fx.inkBleed ?? 0.6); u(progC, 'paperDark', fx.paperDark ?? 0.35); u(progC, 'uiAlpha', fx.uiAlpha ?? 1); u(progC, 'glowGain', fx.glowGain ?? 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.useProgram(progF);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fboTex); gl.uniform1i(gl.getUniformLocation(progF, 'tScene'), 0);
    u(progF, 'res', W, H); u(progF, 'time', time);
    const rb = fx.rblur || [0.5, 0.5, 0]; u(progF, 'rblur', rb[0], rb[1], rb[2]);
    u(progF, 'chroma', fx.chroma || 0); u(progF, 'invert', fx.invert || 0); u(progF, 'flash', fx.flash || 0); u(progF, 'hitRed', fx.hitRed ?? 1);
    u(progF, 'grain', fx.grain ?? 0.035); u(progF, 'fade', fx.fade || 0); u(progF, 'fadeWhite', fx.fadeWhite || 0);
    u(progF, 'contrast', fx.contrast ?? 1.05); u(progF, 'sat', fx.sat ?? 1); const tn = fx.tint || [1, 1, 1]; u(progF, 'tint', tn[0], tn[1], tn[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  return { init, render };
})();
