'use strict';
// ============================================================================
//  music.js — the score. 120 BPM, D 商调 pentatonic (D E G A C), with minor
//  colour (F, B♭) in the dark summoning section. Every section boundary is
//  derived from src/cues.js (shots + key events), and every rhythmic event is
//  quantised to the absolute beat grid, so re-timed cues re-sync on re-render.
// ============================================================================
const D = require('./dsp');
const I = require('./instruments');
const { mtof, lerp, smooth, Rng } = D;

const SCALE = [0, 2, 5, 7, 10]; // 商调: D E G A C (semitones above D)
/** scale degree → MIDI. deg 0 = `base` (default D4 = 62); negative degrees go down. */
const deg = (d, base = 62) => base + 12 * Math.floor(d / 5) + SCALE[((d % 5) + 5) % 5];

/** Derive all musical landmarks from the cue sheet. */
function timeline(C) {
  const beat = 60 / C.BPM;
  const shot = (k) => C.shots.find((s) => s.id.startsWith(`S${k}_`)) || C.shots[k - 1];
  const evs = (type) => C.events.filter((e) => e.type === type);
  const T = {
    beat, s16: beat / 4, bar: beat * 4, end: C.DURATION,
    s2: shot(2).t0, s3: shot(3).t0, s4: shot(4).t0, s5: shot(5).t0, s6: shot(6).t0, s7: shot(7).t0, s8: shot(8).t0,
  };
  T.ink = (evs('ink_drop')[0] || { t: 0.3 }).t;
  const br = evs('brush_stroke');
  T.brush = [br[0] ? br[0].t : 1.0, br[1] ? br[1].t : 1.6];
  const rz = evs('riser')[0];
  T.riser = rz ? { t: rz.t, dur: rz.dur || 2 } : { t: T.s6, dur: 2 };
  T.ult = (evs('impact_ultimate')[0] || { t: T.riser.t + T.riser.dur }).t;
  T.title = (evs('title_hit')[0] || { t: T.s8 + 0.2 }).t;
  const st2 = evs('seal_stamp').filter((e) => e.t > T.title)[0];
  T.stamp2 = st2 ? st2.t : T.title + 0.9;
  const cmds = evs('command').filter((e) => e.t >= T.s5 && e.t < T.riser.t);
  T.sFightA = cmds[0] ? cmds[0].t : T.s5 + 3;
  const settle = evs('armor_settle').filter((e) => e.t > T.sFightA)[0];
  T.sFightB = settle ? settle.t : T.sFightA + 1.4;
  T.hitstops = C.hitstops || [];
  T.inHitstop = (t) => T.hitstops.some((h) => t > h.t + 1e-6 && t < h.t + h.dur - 1e-6);
  T.ceil16 = (t) => Math.ceil(t / T.s16 - 1e-6) * T.s16;
  T.ceilBar = (t) => Math.ceil(t / T.bar - 1e-6) * T.bar;
  T.step = (t) => ((Math.round(t / T.s16) % 16) + 16) % 16;
  return T;
}

// little pitch-bend helpers for the qin (吟猱 vibrato, 上滑 slides)
const yin = (start, depth) => (t) => (t < start ? 0 : depth * Math.sin(2 * Math.PI * 5.2 * (t - start)) * smooth((t - start) / 0.3) * Math.exp(-(t - start) / 2.5));
const slide = (t0, len, semis) => (t) => semis * smooth((t - t0) / len);
const tremHits = (rng, dur, v0, v1, r0 = 14, r1 = 17) => {
  const h = []; let t = 0;
  while (t < dur) { const u = t / dur; h.push({ t, vel: lerp(v0, v1, u) * rng.range(0.8, 1) }); t += 1 / lerp(r0, r1, u) * rng.range(0.92, 1.08); }
  return h;
};

// ---------------------------------------------------------------------------
function intro(T, M, r) {
  // soft low drone that breathes in under the ink-wash opening
  M(0, I.drone(r, { notes: [50, 57], dur: T.s3 + 0.1, att: 2.0, rel: 0.6, cutoff: 800, hpf: 110, sub: 0 }), 0.1, 0, 0.4);
  // airy sul-tasto high strings
  M(0.5, I.strings(r, { notes: [62, 69], dur: T.s2 - 0.3, att: 1.3, rel: 0.6, cutoff: 1700, vib: 0.05, hpf: 200 }), 0.05, 0, 0.6);
  // guqin phrase, synced to the ink drop and the two brush strokes
  const q = (t, m, vel, x = {}) => M(t, I.pluck(r, Object.assign({ body: 'qin', freq: mtof(m), dur: 3.6, vel }, x)), 0.36, -0.1, 0.4);
  q(T.ink, 50, 0.9, { t60: 4.5, bend: yin(0.45, 0.14) });        // D3 with 吟 vibrato
  q(T.ink + 0.45, 57, 0.5, { t60: 3.5 });                         // A3
  q(T.brush[0], 55, 0.7, { bend: slide(0.12, 0.22, 2) });         // G3 ↗ A3 (上滑)
  q(T.brush[1], 60, 0.7, { bend: slide(0.12, 0.22, 2) });         // C4 ↗ D4
  M(T.brush[1] + 0.42, I.harmonic(r, { freq: mtof(74) }), 0.16, 0.25, 0.55);  // 泛音 D5
  M(T.brush[1] + 0.6, I.harmonic(r, { freq: mtof(81) }), 0.11, -0.25, 0.55);  // 泛音 A5
}

// ---------------------------------------------------------------------------
function tension(T, M, r) {
  const t0 = T.s2, t1 = T.s3, d = t1 - t0;
  M(t0, I.taiko(r, { f0: 50, vel: 0.8, decay: 0.6, slap: 0.3 }), 0.28, 0, 0.35); // deep hit on the cut
  // 琵琶轮指 tremolo: A3, joined by D4 — crescendo into the charge
  M(t0, I.pluck(r, { body: 'pipa', freq: mtof(57), dur: d + 0.5, t60: 1.2, hits: tremHits(r, d, 0.25, 0.95) }), 0.16, 0.25, 0.25);
  M(t0 + d * 0.4, I.pluck(r, { body: 'pipa', freq: mtof(62), dur: d * 0.6 + 0.5, t60: 1.2, hits: tremHits(r, d * 0.6, 0.3, 0.95) }), 0.14, 0.35, 0.25);
  // string tremolo swell
  M(t0, I.strings(r, { notes: [50, 57, 62], dur: d, att: d * 0.9, rel: 0.1, trem: 12, tremEnd: 16, tremDepth: 0.6, cutoff: 900, cutoffEnd: 3600, hpf: 110 }), 0.2, 0, 0.3);
}

// ---------------------------------------------------------------------------
//  Fight groove: taiko ensemble + shime 16ths + pipa ostinato + 古筝 tresillo
//  + spiccato low strings + 镲 on downbeats + dizi lead.
// ---------------------------------------------------------------------------
const CH_ROOT = { D: 0, A: -2, C: -1, G: -3 };
const PROG = ['D', 'A', 'D', 'C'];                         // by absolute bar index mod 4
const RIFF = [0, 0, 3, 5, 4, 3, 5, 3, 0, 0, 3, 5, 6, 5, 4, 3];
const ACC = [1, 0.5, 0.6, 0.8, 0.55, 0.6, 1, 0.5, 0.6, 0.55, 0.8, 0.6, 1, 0.6, 0.7, 0.6];
const ODAIKO = 'X..x..X...X..x..';
const CHU = '....X.......X...';
const SHIME = [1, 0.3, 0.5, 0.3, 0.8, 0.3, 0.5, 0.4, 1, 0.3, 0.5, 0.3, 0.8, 0.4, 0.6, 0.5];
const ZHENG = { 0: 0, 3: 3, 6: 5, 8: 0, 11: 3, 14: 6 };   // 3+3+2 tresillo, relative degrees

function drumKit(T, M, r, t, st, o = {}) {
  const lvl = o.lvl ?? 1;
  if (ODAIKO[st] !== '.') M(t, I.taiko(r, { f0: 60, vel: ODAIKO[st] === 'X' ? 1 : 0.6, decay: 0.36 }), 0.42 * lvl, r.range(-0.1, 0.1), 0.25);
  if (CHU[st] === 'X') M(t, I.taiko(r, { f0: 118, vel: 1, decay: 0.2, slap: 0.9 }), 0.28 * lvl, 0.15, 0.25);
  M(t, I.taiko(r, { f0: 360, vel: SHIME[st], decay: 0.05, slap: 1 }), 0.08 * lvl * (o.shime ?? 1), 0.35, 0.15);
}

function fight(T, M, r) {
  const start = T.ceil16(T.s3), end = T.s5;
  for (let t = start; t < end - 1e-6; t += T.s16) {
    const st = T.step(t), b = Math.floor((t + 1e-6) / T.bar);
    if (T.inHitstop(t)) continue; // the picture freezes — so does the band
    const root = CH_ROOT[PROG[((b % 4) + 4) % 4]];
    const fill = t >= end - T.beat - 1e-6;
    // pipa 16th ostinato
    M(t, I.pluck(r, { body: 'pipa', freq: mtof(deg(root + RIFF[st])), dur: 0.5, t60: 0.7, vel: ACC[st] }), 0.085, 0.3, 0.22);
    // guzheng tresillo an octave below
    if (ZHENG[st] !== undefined)
      M(t, I.pluck(r, { body: 'zheng', freq: mtof(deg(root + ZHENG[st] - 5)), dur: 1.4, t60: 1.6, vel: st === 0 ? 1 : 0.75 }), 0.12, -0.3, 0.3);
    // spiccato low strings in 8ths (octave jumps on the off-beats)
    if (st % 2 === 0) {
      const oct = st === 4 || st === 12 ? 12 : 0;
      M(t, I.strings(r, { notes: [deg(root, 38) + oct], dur: 0.15, att: 0.006, rel: 0.09, cutoff: 1500, vib: 0, detune: 10, hpf: 45 }), st % 8 === 0 ? 0.2 : 0.14, 0, 0.15);
    }
    // drums
    if (fill) {
      const u = (t - (end - T.beat)) / T.beat;
      M(t, I.taiko(r, { f0: 105 + 18 * u, vel: lerp(0.55, 1, u), decay: 0.18, slap: 0.9 }), 0.4, st % 2 ? 0.2 : -0.2, 0.25);
      if (ODAIKO[st] !== '.') M(t, I.taiko(r, { f0: 56, vel: 0.8, decay: 0.4 }), 0.45, 0, 0.25);
    } else drumKit(T, M, r, t, st);
  }
  // 镲 on bar downbeats (big one on the first clash)
  for (let bt = T.ceilBar(start); bt < end; bt += T.bar) M(bt, I.cymbal(r, { dur: 2.2 }), bt === T.ceilBar(start) ? 0.1 : 0.06, 0, 0.35);
  // dizi lead phrase from the clone section, on the beat grid
  const ds = Math.ceil(T.s4 / T.beat - 1e-6) * T.beat;
  const phrase = [
    [0, 1, 81, 84], [1, 0.5, 84], [1.5, 2.5, 86], [4, 0.5, 88], [4.5, 0.5, 86],
    [5, 0.5, 84], [5.5, 0.5, 81], [6, 1, 79, 81], [7, 2, 81, null, true],
  ].map(([b, len, m, grace, fall]) => ({ t: b * T.beat, dur: len * T.beat, m, grace: grace ?? undefined, fall: !!fall }))
    .filter((x) => ds + x.t < end - 0.1)
    .map((x) => Object.assign(x, { dur: Math.min(x.dur, end - 0.02 - ds - x.t) }));
  if (phrase.length) M(ds, I.dizi(r, { notes: phrase }), 0.14, -0.15, 0.4);
}

// ---------------------------------------------------------------------------
//  Summoning space: deep drone, "ah" choir (Dm → B♭ → Asus4), half-time
//  taiko, groove-lite while the spirit generals attack, metallic shimmer.
// ---------------------------------------------------------------------------
function summon(T, M, r) {
  const t0 = T.s5, t1 = T.riser.t;
  M(t0, I.drone(r, { notes: [38, 45, 50], dur: t1 - t0 + 0.2, att: 0.8, rel: 0.5, cutoff: 380, hpf: 100, sub: 0 }), 0.14, 0, 0.35);
  M(t0, I.taiko(r, { f0: 48, vel: 1, decay: 0.55, slap: 0.45 }), 0.5, 0, 0.4); // with the palm slam
  const k1 = T.ceilBar(t0 + 1.5), k2 = k1 + T.bar < t1 - 0.5 ? k1 + T.bar : t1;
  const segs = [[t0 + 0.3, k1, [50, 53, 57, 62], 38], [k1, k2, [46, 50, 53, 58], 34], [k2, t1, [45, 52, 57, 62], 33]].filter((s) => s[1] - s[0] > 0.2);
  for (const [a, b, notes] of segs) M(a, I.choir(r, { notes, dur: b - a + 0.15, att: 0.6, rel: 0.6, vowel: 'ah' }), 0.17, 0, 0.5);
  for (const [a, b, notes] of segs) M(a, I.strings(r, { notes: [notes[0] - 12, notes[0]], dur: b - a + 0.1, att: 0.5, rel: 0.5, cutoff: 900, vib: 0.05, hpf: 100 }), 0.12, 0, 0.35);
  const seg = (t) => segs.find((s) => t >= s[0] - 1e-6 && t < s[1]) || segs[segs.length - 1];
  const HALF = 'X.....x.X.......';
  for (let t = T.ceil16(t0 + 0.4); t < t1 - 1e-6; t += T.s16) {
    if (T.inHitstop(t)) continue;
    const st = T.step(t), [, , notes, bass] = seg(t);
    if (t < T.sFightA) {
      if (HALF[st] !== '.') M(t, I.taiko(r, { f0: 54, vel: HALF[st] === 'X' ? 1 : 0.65, decay: 0.4, slap: 0.5 }), 0.32, r.range(-0.1, 0.1), 0.4);
    } else if (t < T.sFightB) {
      drumKit(T, M, r, t, st, { lvl: 0.9, shime: 0.8 });
      if (st % 2 === 0) M(t, I.strings(r, { notes: [bass + (st === 4 || st === 12 ? 12 : 0)], dur: 0.15, att: 0.006, rel: 0.09, cutoff: 1400, vib: 0, hpf: 45 }), 0.2, 0, 0.15);
    } else {
      if (st === 0) M(t, I.taiko(r, { f0: 48, vel: 0.85, decay: 0.6, slap: 0.3 }), 0.42, 0, 0.4);
      if (st === 10) M(t, I.taiko(r, { f0: 52, vel: 0.55, decay: 0.5, slap: 0.3 }), 0.35, 0, 0.4);
      if (st % 2 === 0) M(t, I.strings(r, { notes: [bass], dur: 0.15, att: 0.008, rel: 0.1, cutoff: 1000, vib: 0, hpf: 80 }), 0.14, 0, 0.15);
      if (st % 4 === 0) M(t, I.pluck(r, { body: 'zheng', freq: mtof(notes[(st / 4) % notes.length] + 12), dur: 2, t60: 2.4, vel: 0.6 }), 0.1, -0.35, 0.45);
    }
  }
  // metallic shimmer — sparse high bells drifting through the indigo void
  for (let t = t0 + 0.8; t < t1 - 0.3; t += r.range(0.2, 0.45))
    M(t, I.bell(r, { freq: mtof(deg(r.int(10, 16))), vel: r.range(0.4, 1), t60: 2.4 }), 0.03, r.bi() * 0.8, 0.75);
}

// ---------------------------------------------------------------------------
//  Climax riser: rising tremolo cluster, accelerating taiko, choir crescendo,
//  pipa tremolo — all cut 120 ms before the ultimate impact (the "suck-out").
// ---------------------------------------------------------------------------
function climax(T, M, r) {
  const t0 = T.riser.t, tEnd = T.ult - 0.12, d = tEnd - t0;
  if (d <= 0.2) return;
  M(t0, I.strings(r, {
    notes: [45, 52, 57, 64], dur: d, att: d * 0.95, rel: 0.01, trem: 11, tremEnd: 22, tremDepth: 0.65,
    hpf: 100, cutoff: 900, cutoffEnd: 7000, glide: (t) => 12 * Math.pow(Math.min(1, t / d), 2.2),
  }), 0.3, 0, 0.3);
  const cd = d * 0.65;
  M(tEnd - cd, I.choir(r, { notes: [45, 52, 57, 64], dur: cd, att: cd * 0.9, rel: 0.01, vowel: 'ah', glide: (t) => 5 * Math.pow(Math.min(1, t / cd), 2) }), 0.16, 0, 0.4);
  M(t0 + d * 0.45, I.pluck(r, { body: 'pipa', freq: mtof(74), dur: d * 0.55, t60: 1.2, hits: tremHits(r, d * 0.55 - 0.01, 0.3, 1, 16, 22), mute: d * 0.55 - 0.01 }), 0.16, 0.3, 0.25);
  let t = t0, iv = T.beat, k = 0;
  while (t < tEnd - 0.02) {
    const u = (t - t0) / d;
    M(t, I.taiko(r, { f0: k % 2 ? 110 : 56, vel: lerp(0.45, 1, u), decay: k % 2 ? 0.16 : 0.3, slap: 0.7 }), 0.45, k % 2 ? 0.15 : -0.15, 0.25);
    iv = Math.max(T.s16 / 2, iv * 0.86); t += iv; k++;
  }
}

// ---------------------------------------------------------------------------
function ringout(T, M, r) {
  const t0 = T.ult, t1 = T.s7;
  M(t0 + 0.2, I.drone(r, { notes: [38, 45], dur: t1 - t0 + 0.2, att: 0.6, rel: 0.8, cutoff: 300, hpf: 90, sub: 0 }), 0.12, 0, 0.4);
  M(t0 + 0.35, I.harmonic(r, { freq: mtof(86), t60: 3.2 }), 0.05, 0.3, 0.75);
  M(t0 + 0.65, I.harmonic(r, { freq: mtof(93), t60: 2.8 }), 0.035, -0.3, 0.75);
}

// ---------------------------------------------------------------------------
function recall(T, M, r) {
  const t0 = T.s7, t1 = T.title;
  M(t0, I.drone(r, { notes: [38, 45], dur: t1 - t0, att: 0.8, rel: 0.2, cutoff: 360, hpf: 95, sub: 0 }), 0.12, 0, 0.3);
  for (let t = t0; t < t1 - 0.6; t += 1.0) { // heartbeat lub-dub
    M(t, I.taiko(r, { f0: 48, vel: 0.7, decay: 0.3, slap: 0.15 }), 0.3, 0, 0.2);
    M(t + 0.2, I.taiko(r, { f0: 46, vel: 0.45, decay: 0.3, slap: 0.1 }), 0.3, 0, 0.2);
  }
  for (const [dt, m, p] of [[0.3, 74, 0.2], [1.05, 69, -0.2], [1.6, 81, 0.1]])
    if (t0 + dt < t1 - 0.3) M(t0 + dt, I.harmonic(r, { freq: mtof(m) }), 0.09, p, 0.55);
  // reversed 镲 swell that ends exactly on the title hit
  const sw = D.reverse(I.cymbal(r, { dur: 1.2 }));
  const ln = sw.length / D.SR;
  for (let i = 0; i < sw.length; i++) sw[i] *= Math.pow(i / sw.length, 1.5);
  M(t1 - ln, sw, 0.22, 0, 0.3);
  M(t1 - T.s16 * 2, I.taiko(r, { f0: 112, vel: 0.6, decay: 0.15, slap: 0.9 }), 0.3, -0.15, 0.25);
  M(t1 - T.s16, I.taiko(r, { f0: 118, vel: 0.8, decay: 0.15, slap: 0.9 }), 0.34, 0.15, 0.25);
}

// ---------------------------------------------------------------------------
//  Title: sforzando open-fifth D chord (strings + choir + drone), 古筝 刮奏
//  glissando, dizi long tone from the red seal, gentle closing arpeggio.
// ---------------------------------------------------------------------------
function title(T, M, r) {
  const t0 = T.title, d = T.end - t0;
  const sfz = (t) => smooth(t / 0.03) * lerp(1, 0.5, smooth(t / 1.5)) * (1 - smooth((t - (d - 0.9)) / 0.85));
  M(t0, I.strings(r, { notes: [38, 45, 50, 57, 62, 64, 69], dur: d, rel: 0.02, cutoff: 3200, cutoffEnd: 1200, vib: 0.07, envFn: sfz, hpf: 90 }), 0.28, 0, 0.45);
  const swell = (t) => smooth(t / 0.4) * (1 - smooth((t - (d - 1.0)) / 0.95));
  M(t0 + 0.05, I.choir(r, { notes: [50, 57, 62, 69], dur: d - 0.05, rel: 0.02, vowel: 'ah', envFn: swell }), 0.16, 0, 0.55);
  M(t0, I.drone(r, { notes: [38, 45], dur: d - 0.6, att: 0.05, rel: 0.55, cutoff: 360, hpf: 85, sub: 0 }), 0.14, 0, 0.3);
  M(t0, I.pluck(r, { body: 'zheng', freq: mtof(38), dur: 3.8, t60: 4, vel: 1 }), 0.28, 0, 0.3);
  for (let k = 0; k <= 15; k++) // 刮奏: D3 → D6 pentatonic sweep
    M(t0 + k * 0.024, I.pluck(r, { body: 'zheng', freq: mtof(deg(k - 5)), dur: 3, t60: 2.5, vel: lerp(0.55, 0.9, k / 15) }), 0.12, lerp(-0.5, 0.5, k / 15), 0.45);
  const ds = T.stamp2 + 0.1, dl = T.end - ds - 0.5;
  if (dl > 0.6) M(ds, I.dizi(r, { notes: [{ t: 0, dur: dl, m: 86, grace: 88 }] }), 0.15, 0.1, 0.5);
  for (const [dt, m] of [[1.9, 81], [2.1, 79], [2.3, 76], [2.5, 74], [2.85, 69]])
    if (t0 + dt < T.end - 0.8) M(t0 + dt, I.pluck(r, { body: 'zheng', freq: mtof(m), dur: 2, t60: 2.2, vel: 0.55 }), 0.09, -0.3, 0.5);
}

function renderMusic(mix, C) {
  const T = timeline(C);
  const M = (t, sig, gain, pan = 0, send = 0.25) => mix.add('music', t, sig, { gain, pan, send });
  const sections = { intro, tension, fight, summon, climax, ringout, recall, title };
  for (const [name, fn] of Object.entries(sections)) fn(T, M, new Rng('music:' + name));
  return T;
}

module.exports = { renderMusic, timeline, deg };
