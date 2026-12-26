// test scene: pose sheet + landscape
window.SCENE_OVERRIDE = function (t, C, L) {
  const cam = { x: 0, y: -160, zoom: 1.0, rot: 0 };
  BG.draw(C.tBg, cam, t);
  const ctx = C.tFg; BG.camT(ctx, cam, 1);
  const names = Object.keys(RIG.P);
  names.forEach((n, i) => {
    const col = i % 8, row = Math.floor(i / 8);
    const kind = n.startsWith('spear') ? 'codex' : (row === 2 ? 'soldier' : (i % 2 ? 'claude' : 'codex'));
    const x = -840 + col * 240, y = -300 + row * 260;
    const fn = (tt) => ({ kind, x, y, dir: 1, scale: 0.85, pose: RIG.pose(n, { torso: RIG.P[n].torso + Math.sin(tt * 2) * 2 }) });
    RIG.drawFigure(ctx, fn, t, { rimCtx: C.tGlowB, rim: [90, 200, 255], rimA: row === 2 ? 0.8 : 0 });
    ctx.fillStyle = '#c33'; ctx.font = '20px sans-serif'; ctx.fillText(n, x - 30, y + 30);
  });
  return {};
};
