// main.js — page bootstrap: layer canvases, frame rendering entry point used by render.js
'use strict';
const MAIN = (() => {
  const W = CUES.W, H = CUES.H;
  const L = {};
  let out;
  function mk(id) { const c = document.createElement('canvas'); c.width = W; c.height = H; c.id = id; return c; }
  async function init() {
    for (const k of ['tBg', 'tGlowB', 'tFg', 'tGlowF', 'tUi']) L[k] = mk(k);
    L.ctx = {}; for (const k in L) if (k !== 'ctx') L.ctx[k] = L[k].getContext('2d');
    out = mk('out'); document.body.appendChild(out);
    POST.init(out);
    await document.fonts.load('100px "MaShanZheng"', '影分身空间召唤大战');
    await document.fonts.load('100px "ZhiMangXing"', '影分身');
    await document.fonts.load('100px "LiuJianMaoCao"', '大战');
    BG.init();
    if (typeof SHOTS !== 'undefined' && SHOTS.init) SHOTS.init();
    window.READY = true;
  }
  function clearAll() { for (const k of ['tBg', 'tGlowB', 'tFg', 'tGlowF', 'tUi']) { const c = L.ctx[k]; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; } }
  function renderFrame(f) {
    const t = f / CUES.FPS;
    clearAll();
    const fx = (window.SCENE_OVERRIDE || SHOTS.render)(t, L.ctx, L) || {};
    POST.render(L, fx, t);
    return true;
  }
  return { init, renderFrame, L };
})();
window.addEventListener('load', () => MAIN.init().catch((e) => { window.INIT_ERROR = String(e.stack || e); console.error(e); }));
