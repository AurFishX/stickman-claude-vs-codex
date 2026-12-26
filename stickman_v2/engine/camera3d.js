// ============================================================================
//  stickman_v2/engine/camera3d.js — 3D Cinema Camera, Projection & Impact Shake
//  Global: CAM3D | Requires: M3 | Right-handed (+X right, +Y up, +Z toward viewer)
// ============================================================================
(function (root) {
  'use strict';

  const M3 = root.M3 || (typeof require !== 'undefined' ? require('./math3d.js') : null);

  const W = 1920;
  const H = 1080;
  const NEAR = 0.15;

  function make(opts) {
    const o = opts || {};
    const pos = M3.toV3(o.pos, [0, 2.2, 16]);
    const target = M3.toV3(o.target, [0, 1.2, 0]);
    const fov = M3.clamp(o.fov != null ? o.fov : 42, 8, 145);
    const roll = Number.isFinite(o.roll) ? o.roll : 0;
    const width = o.W || W;
    const height = o.H || H;

    // Camera forward vector (points from pos -> target)
    const diff = M3.sub(target, pos);
    const dist = M3.len(diff);
    const fwd = dist > 1e-6 ? M3.mul(diff, 1 / dist) : [0, 0, -1];

    // Safe world-up fallback for 90° vertical dive POV shots (e.g., S13)
    let worldUp = o.up ? M3.norm(o.up, [0, 1, 0]) : [0, 1, 0];
    if (Math.abs(M3.dot(fwd, worldUp)) > 0.992) {
      worldUp = fwd[1] < 0 ? [0, 0, -1] : [0, 0, 1];
    }

    // Right-handed basis: right = norm(fwd x worldUp), up = norm(right x fwd)
    let right = M3.norm(M3.cross(fwd, worldUp), [1, 0, 0]);
    let up = M3.norm(M3.cross(right, fwd), [0, 1, 0]);

    // Apply camera Dutch roll around forward axis
    if (Math.abs(roll) > 1e-7) {
      const cr = Math.cos(roll);
      const sr = Math.sin(roll);
      const rNew = [
        right[0] * cr + up[0] * sr,
        right[1] * cr + up[1] * sr,
        right[2] * cr + up[2] * sr,
      ];
      const uNew = [
        up[0] * cr - right[0] * sr,
        up[1] * cr - right[1] * sr,
        up[2] * cr - right[2] * sr,
      ];
      right = rNew;
      up = uNew;
    }

    const focal = (height * 0.5) / Math.tan(fov * 0.5 * M3.DEG);

    let cam = {
      pos,
      target,
      fov,
      roll,
      right,
      up,
      fwd,
      focal,
      dist: Math.max(dist, 0.01),
      W: width,
      H: height,
      cx: width * 0.5,
      cy: height * 0.5,
      near: NEAR,
    };

    if (o.shake && typeof o.shake === 'object' && o.shake.trauma > 0) {
      cam = shake(cam, o.shake.t || 0, o.shake.trauma, o.shake.seed || 1);
    }
    return cam;
  }

  function project(cam, p3) {
    const px = Array.isArray(p3) ? p3[0] : (p3 && p3.x || 0);
    const py = Array.isArray(p3) ? p3[1] : (p3 && p3.y || 0);
    const pz = Array.isArray(p3) ? p3[2] : (p3 && p3.z || 0);

    const dx = px - cam.pos[0];
    const dy = py - cam.pos[1];
    const dz = pz - cam.pos[2];

    const cx = dx * cam.right[0] + dy * cam.right[1] + dz * cam.right[2];
    const cy = dx * cam.up[0] + dy * cam.up[1] + dz * cam.up[2];
    const cz = dx * cam.fwd[0] + dy * cam.fwd[1] + dz * cam.fwd[2];

    const visible = Number.isFinite(cz) && cz > NEAR;
    const safeZ = cz > NEAR ? cz : NEAR;
    const scale = cam.focal / safeZ;

    return {
      x: cam.cx + cx * scale,
      y: cam.cy - cy * scale,
      z: cz,
      scale,
      visible,
    };
  }

  // Near-plane segment clipper for clean 3D lines/blades passing near lens
  function projectClip(cam, a3, b3, nearPlane) {
    const np = nearPlane != null ? nearPlane : NEAR + 0.05;
    const a = M3.toV3(a3);
    const b = M3.toV3(b3);
    const za = M3.dot(M3.sub(a, cam.pos), cam.fwd);
    const zb = M3.dot(M3.sub(b, cam.pos), cam.fwd);
    if (za <= np && zb <= np) return null;
    let pA = a, pB = b;
    if (za <= np) {
      const u = (np - za) / (zb - za);
      pA = M3.lerp3(a, b, M3.clamp(u, 0, 1));
    } else if (zb <= np) {
      const u = (np - zb) / (za - zb);
      pB = M3.lerp3(b, a, M3.clamp(u, 0, 1));
    }
    return { a: project(cam, pA), b: project(cam, pB) };
  }

  // High-frequency rotational + translational impact shake (pure function of t)
  function shake(cam, t, trauma, seed) {
    const tr = M3.clamp(trauma || 0, 0, 1.8);
    if (tr <= 1e-4) return cam;

    const s = seed != null ? seed : 1;
    const mag = tr * tr; // Nonlinear punch: heavy trauma feels seismic, tail settles cleanly

    // Multi-octave high-frequency impact vibration + secondary punch rattle
    const nx = M3.noise1(t * 31.0, s + 1.1) * 0.65 + M3.noise1(t * 14.5, s + 7.3) * 0.35;
    const ny = M3.noise1(t * 33.7, s + 13.7) * 0.65 + M3.noise1(t * 15.8, s + 23.1) * 0.35;
    const nz = M3.noise1(t * 27.3, s + 31.9) * 0.60 + M3.noise1(t * 11.9, s + 41.3) * 0.40;
    const nr = M3.noise1(t * 29.1, s + 53.7) * 0.70 + M3.noise1(t * 13.1, s + 67.1) * 0.30;

    // Distance-scaled translational jolt so close-ups don't clip and wides stay punchy
    const distScale = M3.clamp(cam.dist * 0.045, 0.12, 1.15);
    const tx = nx * 0.48 * mag * distScale;
    const ty = ny * 0.42 * mag * distScale;
    const tz = nz * 0.22 * mag * distScale;

    const pos = [
      cam.pos[0] + cam.right[0] * tx + cam.up[0] * ty + cam.fwd[0] * tz,
      cam.pos[1] + cam.right[1] * tx + cam.up[1] * ty + cam.fwd[1] * tz,
      cam.pos[2] + cam.right[2] * tx + cam.up[2] * ty + cam.fwd[2] * tz,
    ];

    // Rotational target kick (pitch/yaw) + Dutch roll snap
    const angScale = cam.dist * 0.032 * mag;
    const target = [
      cam.target[0] + cam.right[0] * (nx * angScale) + cam.up[0] * (ny * angScale),
      cam.target[1] + cam.right[1] * (nx * angScale) + cam.up[1] * (ny * angScale),
      cam.target[2] + cam.right[2] * (nx * angScale) + cam.up[2] * (ny * angScale),
    ];

    const roll = cam.roll + nr * 0.068 * mag;

    return make({
      pos,
      target,
      fov: cam.fov,
      roll,
      W: cam.W,
      H: cam.H,
    });
  }

  function lerpCam(a, b, u) {
    const t = M3.clamp(u, 0, 1);
    const pos = M3.lerp3(a.pos, b.pos, t);
    const target = M3.lerp3(a.target, b.target, t);
    const fov = M3.lerp(a.fov != null ? a.fov : 42, b.fov != null ? b.fov : 42, t);
    const roll = M3.lerp(a.roll || 0, b.roll || 0, t);
    return make({ pos, target, fov, roll, W: a.W || W, H: a.H || H });
  }

  function evalTrack(keys, t) {
    if (!keys || !keys.length) return make({});

    // Stable sort copy (preserves duplicate-timestamp hard-cut ordering)
    const sorted = keys
      .map((k, idx) => ({ k, idx }))
      .sort((A, B) => (A.k.t - B.k.t) || (A.idx - B.idx))
      .map(x => x.k);

    const n = sorted.length;
    if (n === 1 || t <= sorted[0].t) {
      let i0 = 0;
      while (i0 + 1 < n && sorted[i0 + 1].t <= t) i0++;
      const k = sorted[i0];
      return make({
        pos: k.pos,
        target: k.target,
        fov: k.fov != null ? k.fov : 42,
        roll: k.roll || 0,
      });
    }
    if (t >= sorted[n - 1].t) {
      const k = sorted[n - 1];
      return make({
        pos: k.pos,
        target: k.target,
        fov: k.fov != null ? k.fov : 42,
        roll: k.roll || 0,
      });
    }

    let lo = 0, hi = n - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid].t <= t) lo = mid;
      else hi = mid;
    }
    while (lo + 1 < n && sorted[lo + 1].t <= t) lo++;
    const i1 = Math.min(lo + 1, n - 1);
    const k0 = sorted[lo];
    const k1 = sorted[i1];
    const dt = k1.t - k0.t;

    if (dt <= 1e-9 || lo === i1) {
      return make({
        pos: k1.pos,
        target: k1.target,
        fov: k1.fov != null ? k1.fov : 42,
        roll: k1.roll || 0,
      });
    }

    const easeOnStart = sorted[0].e != null && sorted[n - 1].e == null;
    const eSpec = easeOnStart ? k0.e : k1.e;
    const easeFn = M3.resolveEase(eSpec, M3.E.inOutCubic);
    const u = easeFn(M3.clamp((t - k0.t) / dt, 0, 1));

    const pos = M3.lerp3(k0.pos, k1.pos, u);
    const target = M3.lerp3(k0.target, k1.target, u);
    const fov = M3.lerp(k0.fov != null ? k0.fov : 42, k1.fov != null ? k1.fov : 42, u);
    const roll = M3.lerp(k0.roll || 0, k1.roll || 0, u);

    return make({ pos, target, fov, roll });
  }

  const CAM3D = {
    W,
    H,
    NEAR,
    make,
    project,
    projectClip,
    shake,
    lerpCam,
    evalTrack,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CAM3D;
  root.CAM3D = CAM3D;
})(typeof window !== 'undefined' ? window : globalThis);
