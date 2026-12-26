// ============================================================================
//  stickman_v2/engine/cloth3d.js — Stateless 3D Ribbon & Sweeping Cape Physics
//  Global: CLOTH3D | Requires: M3, CAM3D | 100% pure function of t, cut-safe.
// ============================================================================
(function (root) {
  'use strict';

  const M3 = root.M3 || (typeof require !== 'undefined' ? require('./math3d.js') : null);
  const CAM3D = root.CAM3D || (typeof require !== 'undefined' ? require('./camera3d.js') : null);

  function latestCut(cutTimes, t) {
    if (!cutTimes || !cutTimes.length) return -Infinity;
    let best = -Infinity;
    for (let i = 0; i < cutTimes.length; i++) {
      const c = cutTimes[i];
      if (c <= t && c > best) best = c;
    }
    return best;
  }

  function sampleAnchor(anchorFn, tau) {
    const res = typeof anchorFn === 'function' ? anchorFn(tau) : anchorFn;
    if (res && !Array.isArray(res) && res.pos != null) {
      return { pos: M3.toV3(res.pos), dir: res.dir ? M3.toV3(res.dir) : null };
    }
    return { pos: M3.toV3(res), dir: null };
  }

  // Stateless history-driven 3D ribbon solver:
  // Combines clamped historical velocity trail + wind + gravity + 3D traveling flutter
  // followed by exact segment-length relaxation so cloth never stretches or smears across cuts.
  function ribbon3D(anchorFn, t, cutTimes, opts) {
    const o = opts || {};
    const n = Math.max(2, (o.n | 0) || 9);
    const seg = Math.max(0.01, o.seg != null ? o.seg : 0.13);
    const lag = Math.max(0.004, o.lag != null ? o.lag : 0.022);
    const wind = o.wind ? M3.toV3(o.wind) : [-2.4, 0.28, -0.35];
    const gravity = o.gravity != null ? o.gravity : 2.2;
    const amp = o.amp != null ? o.amp : 0.11;
    const freq = o.freq != null ? o.freq : 13.5;
    const seed = o.seed != null ? o.seed : 1;
    const groundY = o.groundY != null ? o.groundY : 0.03;
    const drag = o.drag != null ? o.drag : 1.0;

    const tMin = latestCut(cutTimes, t);
    const head = sampleAnchor(anchorFn, t);
    const p0 = head.pos;

    // Determine fallback rest drape direction when stationary or immediately after a hard cut
    const baseDirRaw = o.dir
      ? M3.toV3(o.dir)
      : (head.dir ? head.dir : [wind[0], wind[1] - gravity * 0.45, wind[2]]);
    const restDir = M3.norm(baseDirRaw, [-0.85, -0.45, -0.15]);

    // Build orthonormal flutter axes perpendicular to restDir
    const upRef = Math.abs(restDir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const sideA = M3.norm(M3.cross(restDir, upRef), [0, 0, 1]);
    const sideB = M3.norm(M3.cross(sideA, restDir), [0, 1, 0]);

    const pts = new Array(n);
    pts[0] = [p0[0], p0[1], p0[2]];

    for (let i = 1; i < n; i++) {
      const u = i / (n - 1);
      const dt = i * lag;
      const tau = t - dt;
      const clamped = tau < tMin;
      const sampleT = clamped ? tMin : tau;
      const hist = sampleAnchor(anchorFn, sampleT).pos;

      // Smoothly mix velocity trail with natural drape when cut-clamped
      const trailAge = Math.max(0, t - sampleT);
      const missingTime = Math.max(0, dt - trailAge);

      // Wind + gravity accumulated over segment index
      const uPow = Math.pow(u, 1.22);
      const wx = wind[0] * (dt * 0.55 + uPow * seg * (n - 1) * 0.24) * drag;
      const wy = (wind[1] * dt * 0.45 - gravity * (u * u) * seg * (n - 1) * 0.18) * drag;
      const wz = wind[2] * (dt * 0.55 + uPow * seg * (n - 1) * 0.24) * drag;

      // Baseline rest drape so ribbon never collapses to a point when character stands still
      const restMag = seg * i * 0.52 + missingTime * 1.4;

      // Multi-harmonic traveling S-wave flutter + subtle organic turbulence
      const phase1 = t * freq - i * 0.78 + seed * 6.28318;
      const phase2 = t * (freq * 1.68) - i * 1.35 + seed * 11.41;
      const env = Math.pow(u, 0.82) * amp;
      const fA = (Math.sin(phase1) * 0.72 + Math.sin(phase2) * 0.28 + M3.noise1(t * 4.8 - i * 0.45, seed) * 0.25) * env;
      const fB = (Math.cos(phase1 * 0.83 + 1.1) * 0.65 + M3.noise1(t * 5.3 - i * 0.5, seed + 31.7) * 0.35) * env * 0.62;

      let px = hist[0] + restDir[0] * restMag + wx + sideA[0] * fA + sideB[0] * fB;
      let py = hist[1] + restDir[1] * restMag + wy + sideA[1] * fA + sideB[1] * fB;
      let pz = hist[2] + restDir[2] * restMag + wz + sideA[2] * fA + sideB[2] * fB;

      if (py < groundY) py = groundY;
      pts[i] = [px, py, pz];
    }

    // Enforce exact segment length constraints (2 forward passes) -> silky, zero noodle-stretch
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 1; i < n; i++) {
        const prev = pts[i - 1];
        const cur = pts[i];
        let dx = cur[0] - prev[0];
        let dy = cur[1] - prev[1];
        let dz = cur[2] - prev[2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d > 1e-6) {
          const s = seg / d;
          dx *= s; dy *= s; dz *= s;
        } else {
          dx = restDir[0] * seg;
          dy = restDir[1] * seg;
          dz = restDir[2] * seg;
        }
        let nx = prev[0] + dx;
        let ny = prev[1] + dy;
        let nz = prev[2] + dz;
        if (ny < groundY) {
          ny = groundY;
          // Re-project horizontally so ground drape stays natural
          const ddy = ny - prev[1];
          const remSq = Math.max(0, seg * seg - ddy * ddy);
          const hLen = Math.hypot(dx, dz);
          if (hLen > 1e-5 && remSq > 1e-8) {
            const hs = Math.sqrt(remSq) / hLen;
            nx = prev[0] + dx * hs;
            nz = prev[2] + dz * hs;
          }
        }
        pts[i] = [nx, ny, nz];
      }
    }

    return pts;
  }

  // Smooth perspective-tapered 3D ribbon polygon with crisp ink outline & optional glow pass
  function drawRibbon3D(ctx, glowCtxOrCam, camOrPts, ptsOrOpts, maybeOpts) {
    let glowCtx, cam, pts3, opts;
    if (glowCtxOrCam && typeof glowCtxOrCam.focal === 'number') {
      glowCtx = null;
      cam = glowCtxOrCam;
      pts3 = camOrPts;
      opts = ptsOrOpts || {};
    } else {
      glowCtx = glowCtxOrCam;
      cam = camOrPts;
      pts3 = ptsOrOpts;
      opts = maybeOpts || {};
    }

    if (!ctx || !cam || !pts3 || pts3.length < 2) return;

    const proj = [];
    for (let i = 0; i < pts3.length; i++) {
      const p = CAM3D.project(cam, pts3[i]);
      if (p.visible) proj.push({ x: p.x, y: p.y, z: p.z, scale: p.scale, idx: i });
    }
    if (proj.length < 2) return;

    const n = proj.length;
    const w0 = opts.w0 != null ? opts.w0 : 0.11;
    const w1 = opts.w1 != null ? opts.w1 : 0.012;
    const alpha = opts.alpha != null ? opts.alpha : 1;
    if (alpha <= 0.01) return;

    const col0 = opts.col0 || opts.color || '#ff4418';
    const col1 = opts.col1 || '#b81d0a';
    const col2 = opts.col2 || '#ff7b3b';
    const outline = opts.outline !== undefined ? opts.outline : '#0b0c12';
    const rimCol = opts.rimCol || opts.glowCol || '#ff5e2b';
    const glowAlpha = opts.glowAlpha != null ? opts.glowAlpha : 0.55;
    const twistAmp = opts.twist != null ? opts.twist : 0.28;
    const twistPhase = opts.twistPhase != null ? opts.twistPhase : 0;
    const swallowtail = !!opts.swallowtail;

    const left = new Array(n);
    const right = new Array(n);
    const center = new Array(n);

    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const cur = proj[i];
      const prev = proj[i > 0 ? i - 1 : i];
      const next = proj[i < n - 1 ? i + 1 : i];

      let tx = next.x - prev.x;
      let ty = next.y - prev.y;
      const tl = Math.hypot(tx, ty);
      if (tl > 1e-4) {
        tx /= tl; ty /= tl;
      } else {
        tx = 1; ty = 0;
      }
      const nx = -ty;
      const ny = tx;

      // Natural silk ribbon bulge in middle & razor taper at tail
      const bulge = 1 + 0.24 * Math.sin(u * Math.PI);
      const twistMod = 1 - twistAmp * (0.5 - 0.5 * Math.cos(u * Math.PI * 2.4 + twistPhase));
      const worldW = M3.lerp(w0, w1, Math.pow(u, 0.85)) * bulge * twistMod;
      const halfPx = Math.max(0.6, worldW * cur.scale * 0.5);

      left[i] = [cur.x + nx * halfPx, cur.y + ny * halfPx];
      right[i] = [cur.x - nx * halfPx, cur.y - ny * halfPx];
      center[i] = [cur.x, cur.y];
    }

    const pStart = proj[0];
    const pEnd = proj[n - 1];
    const grad = ctx.createLinearGradient(pStart.x, pStart.y, pEnd.x, pEnd.y);
    grad.addColorStop(0, col0);
    grad.addColorStop(0.62, col1);
    grad.addColorStop(1, col2);

    ctx.save();
    ctx.globalAlpha = M3.clamp(alpha, 0, 1);
    ctx.beginPath();
    ctx.moveTo(left[0][0], left[0][1]);
    for (let i = 1; i < n; i++) {
      const px = left[i - 1][0], py = left[i - 1][1];
      const cx = left[i][0], cy = left[i][1];
      ctx.quadraticCurveTo(px, py, (px + cx) * 0.5, (py + cy) * 0.5);
    }
    ctx.lineTo(left[n - 1][0], left[n - 1][1]);

    if (swallowtail && n >= 3) {
      const notchX = M3.lerp(center[n - 1][0], center[n - 2][0], 0.55);
      const notchY = M3.lerp(center[n - 1][1], center[n - 2][1], 0.55);
      ctx.lineTo(notchX, notchY);
    }
    ctx.lineTo(right[n - 1][0], right[n - 1][1]);

    for (let i = n - 2; i >= 0; i--) {
      const px = right[i + 1][0], py = right[i + 1][1];
      const cx = right[i][0], cy = right[i][1];
      ctx.quadraticCurveTo(px, py, (px + cx) * 0.5, (py + cy) * 0.5);
    }
    ctx.lineTo(right[0][0], right[0][1]);
    ctx.closePath();

    ctx.fillStyle = grad;
    ctx.fill();

    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = M3.clamp(proj[0].scale * 0.0145, 1.2, 3.6);
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    // Crisp luminous highlight edge along the windward side
    if (opts.edgeHighlight !== false) {
      ctx.beginPath();
      ctx.moveTo(left[0][0], left[0][1]);
      for (let i = 1; i < n; i++) ctx.lineTo(left[i][0], left[i][1]);
      ctx.strokeStyle = rimCol;
      ctx.globalAlpha = M3.clamp(alpha * 0.76, 0, 1);
      ctx.lineWidth = M3.clamp(proj[0].scale * 0.010, 0.85, 2.5);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle crisp additive rim bloom pass on glowCtx (never over-bloomed)
    if (glowCtx && glowAlpha > 0.01) {
      glowCtx.save();
      glowCtx.globalCompositeOperation = 'lighter';
      glowCtx.globalAlpha = M3.clamp(alpha * glowAlpha * 0.72, 0, 0.75);
      glowCtx.strokeStyle = rimCol;
      glowCtx.lineCap = 'round';
      glowCtx.lineJoin = 'round';
      glowCtx.lineWidth = M3.clamp(proj[0].scale * w0 * 0.34, 1.1, 4.8);
      glowCtx.beginPath();
      glowCtx.moveTo(center[0][0], center[0][1]);
      for (let i = 1; i < n; i++) {
        const pm = center[i - 1], cm = center[i];
        glowCtx.quadraticCurveTo(pm[0], pm[1], (pm[0] + cm[0]) * 0.5, (pm[1] + cm[1]) * 0.5);
      }
      glowCtx.lineTo(center[n - 1][0], center[n - 1][1]);
      glowCtx.stroke();
      glowCtx.restore();
    }
  }

  // Sweeping 2-edge 3D cloak/cape mesh with billowing folds, 3D facing shading & glowing hem
  // Supports BOTH 5-arg (ctx, cam, leftPts3, rightPts3, opts) AND 6-arg (ctx, glowCtx, cam, leftPts3, rightPts3, opts)
  function drawCape3D(ctx, glowCtxOrCam, camOrLeft, leftOrRight, rightOrOpts, maybeOpts) {
    let glowCtx, cam, leftPts3, rightPts3, opts;
    if (glowCtxOrCam && typeof glowCtxOrCam.focal === 'number') {
      glowCtx = null;
      cam = glowCtxOrCam;
      leftPts3 = camOrLeft;
      rightPts3 = leftOrRight;
      opts = rightOrOpts || {};
    } else {
      glowCtx = glowCtxOrCam;
      cam = camOrLeft;
      leftPts3 = leftOrRight;
      rightPts3 = rightOrOpts;
      opts = maybeOpts || {};
    }

    if (!ctx || !cam || !leftPts3 || !rightPts3) return;
    const rows = Math.min(leftPts3.length, rightPts3.length);
    if (rows < 2) return;

    const alpha = opts.alpha != null ? opts.alpha : 1;
    if (alpha <= 0.01) return;

    const cols = Math.max(3, (opts.cols | 0) || 5);
    const outerCol = opts.outerCol || '#131d3d';
    const outerHighlight = opts.outerHighlight || '#1f2f5c';
    const outerShade = opts.outerShade || '#090e22';
    const innerCol = opts.innerCol || '#4e84c4';
    const innerShade = opts.innerShade || '#244b85';
    const innerSilver = opts.innerSilver || '#c8e4ff';
    const innerGlow = opts.innerGlow || '#5ce6ff';
    const rimCol = opts.rimCol || '#26e0ff';
    const outlineCol = opts.outline || '#070a14';
    const billow = opts.billow != null ? opts.billow : 0.18;
    const hemFlare = opts.hemFlare != null ? opts.hemFlare : 0.36;
    const t = opts.t || 0;

    // Build 3D subdivided cloth grid [rows][cols] with flared hem & billowing spine folds
    const grid3 = new Array(rows);
    const grid2 = new Array(rows);

    for (let r = 0; r < rows; r++) {
      const v = r / (rows - 1);
      const pL = M3.toV3(leftPts3[r]);
      const pR = M3.toV3(rightPts3[r]);
      const mid = M3.lerp3(pL, pR, 0.5);
      const span = M3.sub(pR, pL);
      const spanLen = M3.len(span);
      const spanDir = spanLen > 1e-5 ? M3.mul(span, 1 / spanLen) : [0, 0, 1];

      // Flared cape hem widens dramatically toward the bottom
      const flare = 1 + hemFlare * Math.pow(v, 1.35);
      const eL = M3.mad(mid, spanDir, -spanLen * 0.5 * flare);
      const eR = M3.mad(mid, spanDir, spanLen * 0.5 * flare);

      // Compute approximate cloth normal for aerodynamic billow
      const pPrev = r > 0 ? M3.lerp3(leftPts3[r - 1], rightPts3[r - 1], 0.5) : mid;
      const pNext = r < rows - 1 ? M3.lerp3(leftPts3[r + 1], rightPts3[r + 1], 0.5) : mid;
      const downDir = M3.norm(M3.sub(pNext, pPrev), [0, -1, 0]);
      const surfNorm = M3.norm(M3.cross(spanDir, downDir), [0, 0, 1]);

      grid3[r] = new Array(cols);
      grid2[r] = new Array(cols);

      for (let c = 0; c < cols; c++) {
        const s = c / (cols - 1);
        const base = M3.lerp3(eL, eR, s);
        // Sculptural cape arch + traveling anime fold wave
        const arch = Math.sin(s * Math.PI) * billow * Math.pow(v, 0.75);
        const fold = Math.sin(s * Math.PI * 3.0 + t * 9.5 - v * 4.2) * 0.045 * v;
        // Dramatic slight swallow-v hem scallop at bottom row
        const hemDip = r === rows - 1 ? (0.09 * Math.sin(s * Math.PI * 2.0) + 0.05 * Math.cos(s * Math.PI)) : 0;
        const p3 = [
          base[0] + surfNorm[0] * (arch + fold) + downDir[0] * hemDip,
          Math.max(0.03, base[1] + surfNorm[1] * (arch + fold) + downDir[1] * hemDip),
          base[2] + surfNorm[2] * (arch + fold) + downDir[2] * hemDip,
        ];
        grid3[r][c] = p3;
        grid2[r][c] = CAM3D.project(cam, p3);
      }
    }

    // Collect quads & depth-sort back-to-front so dramatic billowing folds render cleanly
    const quads = [];
    for (let r = 0; r < rows - 1; r++) {
      const vMid = (r + 0.5) / (rows - 1);
      for (let c = 0; c < cols - 1; c++) {
        const p00 = grid2[r][c], p10 = grid2[r][c + 1];
        const p11 = grid2[r + 1][c + 1], p01 = grid2[r + 1][c];
        if (!p00.visible || !p10.visible || !p11.visible || !p01.visible) continue;

        const w00 = grid3[r][c], w10 = grid3[r][c + 1], w01 = grid3[r + 1][c];
        const e1 = M3.sub(w10, w00);
        const e2 = M3.sub(w01, w00);
        const n3 = M3.norm(M3.cross(e1, e2), [0, 0, 1]);
        const center3 = M3.lerp3(w00, grid3[r + 1][c + 1], 0.5);
        const toCam = M3.norm(M3.sub(cam.pos, center3), [0, 0, 1]);
        const facing = M3.dot(n3, toCam);
        const avgZ = (p00.z + p10.z + p11.z + p01.z) * 0.25;

        // Subtle fold shade variation across strips
        const foldLight = 0.5 + 0.5 * M3.dot(n3, [0.35, 0.72, 0.60]);
        quads.push({
          p00, p10, p11, p01,
          avgZ,
          facing,
          foldLight,
          vMid,
          sMid: (c + 0.5) / (cols - 1),
        });
      }
    }

    if (!quads.length) return;
    quads.sort((a, b) => b.avgZ - a.avgZ);

    ctx.save();
    ctx.globalAlpha = M3.clamp(alpha, 0, 1);
    ctx.lineJoin = 'round';

    for (let i = 0; i < quads.length; i++) {
      const q = quads[i];
      const isInner = q.facing < 0;
      let fill;
      if (isInner) {
        // Luminous silver-sapphire inner lining when cape billows open
        fill = (q.vMid > 0.32 || q.foldLight > 0.56) ? innerCol : innerShade;
      } else {
        // Outer deep midnight-indigo fabric with sculpted 3-tone fold shading
        fill = q.foldLight > 0.68 ? outerHighlight : (q.foldLight > 0.42 ? outerCol : outerShade);
      }

      ctx.beginPath();
      ctx.moveTo(q.p00.x, q.p00.y);
      ctx.lineTo(q.p10.x, q.p10.y);
      ctx.lineTo(q.p11.x, q.p11.y);
      ctx.lineTo(q.p01.x, q.p01.y);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      // Subtle seam-sealing stroke prevents hairline subpixel gaps between quads
      ctx.strokeStyle = fill;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Luminous silver-sapphire satin sheen along inner lining folds & lower hem
      if (isInner) {
        const silverAmt = M3.clamp((q.vMid * 0.48 + q.foldLight * 0.30 - 0.18) * 0.72, 0, 0.52);
        if (silverAmt > 0.03) {
          ctx.fillStyle = innerSilver;
          ctx.globalAlpha = M3.clamp(alpha * silverAmt, 0, 0.55);
          ctx.fill();
        }
        if (q.vMid > 0.58) {
          ctx.fillStyle = innerGlow;
          ctx.globalAlpha = M3.clamp(alpha * (q.vMid - 0.55) * 0.36, 0, 0.28);
          ctx.fill();
        }
        ctx.globalAlpha = M3.clamp(alpha, 0, 1);
      }
    }

    // Crisp outer cape silhouette outline + razor-sharp electric cyan hem trim
    const topScale = grid2[0][0].scale || 400;
    const strokeW = M3.clamp(topScale * 0.014, 1.35, 3.8);

    // Draw side borders & hem
    ctx.beginPath();
    let started = false;
    for (let r = 0; r < rows; r++) {
      const p = grid2[r][0];
      if (!p.visible) continue;
      if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
    }
    for (let c = 1; c < cols; c++) {
      const p = grid2[rows - 1][c];
      if (p.visible) ctx.lineTo(p.x, p.y);
    }
    for (let r = rows - 2; r >= 0; r--) {
      const p = grid2[r][cols - 1];
      if (p.visible) ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = strokeW * 1.55;
    ctx.stroke();

    // Crisp icy-cyan hem energy trim on C.fg
    ctx.beginPath();
    let hemStart = false;
    for (let c = 0; c < cols; c++) {
      const p = grid2[rows - 1][c];
      if (!p.visible) continue;
      if (!hemStart) { ctx.moveTo(p.x, p.y); hemStart = true; } else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = strokeW * 0.95;
    ctx.globalAlpha = M3.clamp(alpha * 0.88, 0, 1);
    ctx.stroke();

    // Subtle side edge highlight lines
    ctx.beginPath();
    for (let r = 0; r < rows; r++) {
      const p = grid2[r][0];
      if (r === 0) ctx.moveTo(p.x, p.y); else if (p.visible) ctx.lineTo(p.x, p.y);
    }
    for (let r = 0; r < rows; r++) {
      const p = grid2[r][cols - 1];
      if (r === 0) ctx.moveTo(p.x, p.y); else if (p.visible) ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = strokeW * 0.55;
    ctx.globalAlpha = M3.clamp(alpha * 0.50, 0, 1);
    ctx.stroke();
    ctx.restore();

    // Controlled razor-sharp sapphire-cyan rim glow along cape hem & wind-whipped edges
    if (glowCtx && opts.glowAlpha !== 0) {
      const ga = opts.glowAlpha != null ? opts.glowAlpha : 0.45;
      glowCtx.save();
      glowCtx.globalCompositeOperation = 'lighter';
      glowCtx.globalAlpha = M3.clamp(alpha * ga * 0.68, 0, 0.65);
      glowCtx.strokeStyle = rimCol;
      glowCtx.lineCap = 'round';
      glowCtx.lineJoin = 'round';
      glowCtx.lineWidth = M3.clamp(topScale * 0.013, 1.3, 4.2);
      glowCtx.beginPath();
      let gs = false;
      for (let r = Math.floor(rows * 0.40); r < rows; r++) {
        const p = grid2[r][0];
        if (!p.visible) continue;
        if (!gs) { glowCtx.moveTo(p.x, p.y); gs = true; } else glowCtx.lineTo(p.x, p.y);
      }
      for (let c = 1; c < cols; c++) {
        const p = grid2[rows - 1][c];
        if (p.visible) glowCtx.lineTo(p.x, p.y);
      }
      for (let r = rows - 2; r >= Math.floor(rows * 0.40); r--) {
        const p = grid2[r][cols - 1];
        if (p.visible) glowCtx.lineTo(p.x, p.y);
      }
      glowCtx.stroke();
      glowCtx.restore();
    }
  }

  const CLOTH3D = {
    ribbon3D,
    drawRibbon3D,
    drawCape3D,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CLOTH3D;
  root.CLOTH3D = CLOTH3D;
})(typeof window !== 'undefined' ? window : globalThis);
