// ============================================================================
//  stickman_v2/engine/main.js — 1920×1080 Canvas Bootstrap & Frame Renderer
//  Global: MAIN
// ============================================================================
'use strict';

const MAIN = (() => {
  const W = (typeof CUES !== 'undefined' && CUES.W) ? CUES.W : 1920;
  const H = (typeof CUES !== 'undefined' && CUES.H) ? CUES.H : 1080;
  const LAYER_NAMES = ['bg', 'glowB', 'fg', 'glowF', 'ui'];

  const C = {
    W,
    H,
    canvases: {},
  };
  let outCanvas = null;
  let initialized = false;

  function makeCanvas(id) {
    const cvs = document.createElement('canvas');
    cvs.width = W;
    cvs.height = H;
    if (id) cvs.id = id;
    return cvs;
  }

  function clearAll() {
    for (let i = 0; i < LAYER_NAMES.length; i++) {
      const ctx = C[LAYER_NAMES[i]];
      if (!ctx) continue;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = 1.0;
      ctx.globalCompositeOperation = 'source-over';
      ctx.filter = 'none';
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'rgba(0,0,0,0)';
      ctx.lineDashOffset = 0;
      ctx.setLineDash([]);
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'miter';
    }
  }

  async function init() {
    if (initialized) return true;

    // 1. Create 5 offscreen 1920x1080 Canvas2D render layers
    for (let i = 0; i < LAYER_NAMES.length; i++) {
      const name = LAYER_NAMES[i];
      const cvs = makeCanvas(`layer_${name}`);
      const ctx = cvs.getContext('2d', { alpha: true });
      if (!ctx) throw new Error(`MAIN.init failed to acquire 2D context for layer "${name}"`);
      C[name] = ctx;
      C.canvases[name] = cvs;
    }
    // Convenience aliases matching WebGL2 uniform names
    C.canvases.tBg = C.canvases.bg;
    C.canvases.tGlowB = C.canvases.glowB;
    C.canvases.tFg = C.canvases.fg;
    C.canvases.tGlowF = C.canvases.glowF;
    C.canvases.tUi = C.canvases.ui;

    // 2. Create output WebGL2 display canvas#out
    const existing = document.getElementById('out');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    outCanvas = makeCanvas('out');
    document.body.appendChild(outCanvas);

    // 3. Initialize WebGL2 cinema compositor
    if (typeof POST_GL === 'undefined' || !POST_GL.init) {
      throw new Error('MAIN.init: POST_GL module is not loaded');
    }
    POST_GL.init(outCanvas);

    // 4. Wait for fonts cleanly (never hang if an optional font face is missing)
    if (document.fonts) {
      try {
        await Promise.allSettled([
          document.fonts.load('96px "MaShanZheng"', '影分身空间召唤'),
          document.fonts.load('96px "ZhiMangXing"', '决战'),
          document.fonts.load('96px "LiuJianMaoCao"', '破'),
          document.fonts.ready,
        ]);
      } catch (_) {
        // Proceed with fallback system typography if font API rejects
      }
    }

    // 5. Invoke optional module init hooks
    if (typeof CHOREO !== 'undefined' && typeof CHOREO.init === 'function') {
      await CHOREO.init(C);
    }

    initialized = true;
    window.READY = true;
    return true;
  }

  function renderFrame(frameIdx) {
    if (!initialized) {
      throw new Error('MAIN.renderFrame called before MAIN.init completed');
    }
    const fps = (typeof CUES !== 'undefined' && CUES.FPS) ? CUES.FPS : 30;
    const t = frameIdx / fps;

    clearAll();

    let fx = {};
    if (typeof window.SCENE_OVERRIDE === 'function') {
      fx = window.SCENE_OVERRIDE(t, C) || {};
    } else if (typeof CHOREO !== 'undefined' && typeof CHOREO.render === 'function') {
      fx = CHOREO.render(t, C) || {};
    } else {
      throw new Error('MAIN.renderFrame: CHOREO.render is not defined');
    }

    POST_GL.composite(C, fx, t);
    return true;
  }

  return {
    init,
    renderFrame,
    clearAll,
    C,
    get outCanvas() { return outCanvas; },
  };
})();
if (typeof globalThis !== 'undefined') globalThis.MAIN = MAIN;

if (typeof window !== 'undefined') {
  window.addEventListener('load', () => {
    MAIN.init().catch((err) => {
      window.INIT_ERROR = String(err && err.stack ? err.stack : err);
      console.error('[MAIN.init]', err);
    });
  });
}
