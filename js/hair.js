// Tolama-tola soch: bosh terisidagi ildizlardan uslubga qarab protsedural o‘stiriladi
// (bosh, quloq, yuz, bo‘yin, yelka va gavdaga to‘qnashadi), dastalarga yig‘iladi va three.js LINE_STRIP
// (WebGL2 primitive restart) bilan Kajiya–Kay yoritishida chiziladi. Tashqi fayl kerak emas.
//
// Tezlik uchun: avval bir necha ming "yo‘naltiruvchi" tola fizika bilan o‘stiriladi, qolgan o‘n minglab
// tola ular orasidan interpolyatsiya qilinadi (Blender'dagi "children" kabi).

// Bosh suyagi ellipsoidi (base.glb koordinatalarida, metr)
export const SKULL = { c: [0, -0.088, 0.02], r: [0.083, 0.088, 0.094] };
const C = SKULL.c, R = SKULL.r;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const norm3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };

// ---------------- bosh terisi (ildizlar uchun uchburchaklar) ----------------
// silliq soch chizig‘i: 3D zichlik maydoni (models/base_field.bin) — chegarada ildizlar siyraklashadi
export const FIELD = { lo: [-0.105, -0.215, -0.125], hi: [0.105, 0.025, 0.145], n: [40, 48, 52] };
export function fieldSampler(data) {
  const [nx, ny, nz] = FIELD.n, lo = FIELD.lo, sx = nx / (FIELD.hi[0] - lo[0]), sy = ny / (FIELD.hi[1] - lo[1]), sz = nz / (FIELD.hi[2] - lo[2]);
  const at = (i, j, k) => data[(Math.min(nz - 1, Math.max(0, k)) * ny + Math.min(ny - 1, Math.max(0, j))) * nx + Math.min(nx - 1, Math.max(0, i))] / 255;
  return (x, y, z) => {
    const fx = (x - lo[0]) * sx - 0.5, fy = (y - lo[1]) * sy - 0.5, fz = (z - lo[2]) * sz - 0.5;
    const i = Math.floor(fx), j = Math.floor(fy), k = Math.floor(fz), u = fx - i, v = fy - j, w = fz - k;
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(at(i, j, k), at(i + 1, j, k), u), l(at(i, j + 1, k), at(i + 1, j + 1, k), u), v), l(l(at(i, j, k + 1), at(i + 1, j, k + 1), u), l(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), u), v), w);
  };
}

// haqiqiy bosh yuzasigacha masofa (models/base_sdf.bin, int8 × 0.5 mm) — tolalar bosh terisiga yopishib yotadi
let SDF = null;
export function sdfSampler(i8) {
  const [nx, ny, nz] = FIELD.n, lo = FIELD.lo, hi = FIELD.hi, sx = nx / (hi[0] - lo[0]), sy = ny / (hi[1] - lo[1]), sz = nz / (hi[2] - lo[2]);
  const at = (i, j, k) => i8[(k * ny + j) * nx + i] * 0.0005;
  const f = (x, y, z) => {
    const fx = (x - lo[0]) * sx - 0.5, fy = (y - lo[1]) * sy - 0.5, fz = (z - lo[2]) * sz - 0.5;
    if (fx < 0 || fy < 0 || fz < 0 || fx >= nx - 1 || fy >= ny - 1 || fz >= nz - 1) return 1;
    const i = fx | 0, j = fy | 0, k = fz | 0, u = fx - i, v = fy - j, w = fz - k;
    const c00 = at(i, j, k) + (at(i + 1, j, k) - at(i, j, k)) * u, c10 = at(i, j + 1, k) + (at(i + 1, j + 1, k) - at(i, j + 1, k)) * u;
    const c01 = at(i, j, k + 1) + (at(i + 1, j, k + 1) - at(i, j, k + 1)) * u, c11 = at(i, j + 1, k + 1) + (at(i + 1, j + 1, k + 1) - at(i, j + 1, k + 1)) * u;
    const c0 = c00 + (c10 - c00) * v, c1 = c01 + (c11 - c01) * v; return c0 + (c1 - c0) * w;
  };
  return f;
}

export function scalpFrom(geo, field, sdf) {
  const p = geo.attributes.position.array, n = geo.attributes.normal.array, T = p.length / 9;
  const cdf = new Float64Array(T); let acc = 0;
  for (let t = 0; t < T; t++) {
    const o = t * 9; const ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
    acc += 0.5 * Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx); cdf[t] = acc;
  }
  return { p, n, cdf, total: acc, T, field, sdf };
}
function sampleRoot(S, rnd, pos, nrm, skip) {
  for (let a = 0; a < 16; a++) {
    pick(S, rnd, pos, nrm); if (skip && skip(pos)) continue;
    if (!S.field || rnd() < sm(0.4, 0.72, S.field(pos[0], pos[1], pos[2]))) return;
  }
}
function pick(S, rnd, pos, nrm) {
  const x = rnd() * S.total; let lo = 0, hi = S.T - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (S.cdf[m] < x) lo = m + 1; else hi = m; }
  let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v; const o = lo * 9;
  for (let k = 0; k < 3; k++) { pos[k] = S.p[o + k] * w + S.p[o + 3 + k] * u + S.p[o + 6 + k] * v; nrm[k] = S.n[o + k] * w + S.n[o + 3 + k] * u + S.n[o + 6 + k] * v; }
  norm3(nrm);
}

// ---------------- to‘qnashuvlar ----------------
// o.side: tola qaysi tomonga yotadi (yuz oldidan o‘tkazmaslik uchun), o.fringe: peshonaga tushadigan chiroq ruxsat
function collide(v, off, o, iters = 2) {
  for (let it = 0; it < iters; it++) {
    let d;
    // bosh (haqiqiy yuza bo‘yicha), quloqlar ham shu yerda
    if (SDF) {
      d = SDF(v[0], v[1], v[2]);
      if (d < off) {
        const h = 0.002, gx = SDF(v[0] + h, v[1], v[2]) - SDF(v[0] - h, v[1], v[2]), gy = SDF(v[0], v[1] + h, v[2]) - SDF(v[0], v[1] - h, v[2]), gz = SDF(v[0], v[1], v[2] + h) - SDF(v[0], v[1], v[2] - h);
        const gl = Math.hypot(gx, gy, gz) || 1, k = (off - d) / gl; v[0] += gx * k; v[1] += gy * k; v[2] += gz * k;
      }
    } else {
      const ex = R[0] + off, ey = R[1] + off, ez = R[2] + off;
      const qx = (v[0] - C[0]) / ex, qy = (v[1] - C[1]) / ey, qz = (v[2] - C[2]) / ez; d = Math.hypot(qx, qy, qz);
      if (d < 1) { v[0] = C[0] + (qx / d) * ex; v[1] = C[1] + (qy / d) * ey; v[2] = C[2] + (qz / d) * ez; }
    }
    // yuz oldi bo‘sh qoladi (chakkadan pastda)
    if (!o.noFace && v[2] > 0.02 && v[1] < -0.105 && v[1] > -0.3 && !(o.fringe && v[1] > -0.098)) {
      const fw = (v[1] > -0.22 ? 0.074 : 0.074 - (-0.22 - v[1]) * 0.25) + off * 0.5;
      if (Math.abs(v[0]) < fw) v[0] = (v[0] === 0 ? o.side || 1 : Math.sign(v[0])) * fw;
    }
    if (v[1] > -0.15) continue;
    // bo‘yin
    if (v[1] > -0.36) {
      const dx = v[0], dz = v[2] + 0.005, r = 0.052 + off; d = Math.hypot(dx, dz);
      if (d < r && d > 1e-6) { v[0] = (dx / d) * r; v[2] = -0.005 + (dz / d) * r; }
    }
    if (v[1] > -0.23) continue;
    // yelkalar (kapsula)
    for (let s = -1; s <= 1; s += 2) {
      const ax = s * 0.04, ay = -0.3, az = 0.035, bx = s * 0.21 - ax, by = -0.372 - ay;
      let k = ((v[0] - ax) * bx + (v[1] - ay) * by) / (bx * bx + by * by); k = Math.min(1, Math.max(0, k));
      const px = ax + bx * k, py = ay + by * k, dx = v[0] - px, dy = v[1] - py, dz = v[2] - az, r = 0.056 + off; d = Math.hypot(dx, dy, dz);
      if (d < r && d > 1e-6) { v[0] = px + (dx / d) * r; v[1] = py + (dy / d) * r; v[2] = az + (dz / d) * r; }
    }
    // gavda
    if (v[1] < -0.3) {
      const rx = 0.2 + off, rz = 0.1 + off, qx2 = v[0] / rx, qz2 = (v[2] - 0.04) / rz; d = Math.hypot(qx2, qz2);
      if (d < 1 && d > 1e-6) { v[0] = (qx2 / d) * rx; v[2] = 0.04 + (qz2 / d) * rz; }
    }
  }
}

// ---------------- uslublar ----------------
const DOWN = (o) => ({
  N: o.N || 30, step: 0.006, k: 0.42, clump: o.clump ?? 0.62, part: o.part, hug: o.hug ?? 0.5,
  setup(st, root, nrm, rnd) {
    st.side = Math.abs(root[0] - o.part) < 0.004 ? (rnd() < 0.5 ? -1 : 1) : Math.sign(root[0] - o.part);
    st.front = sm(-0.02, 0.05, root[2] - C[2]);
    st.off = 0.0015 + o.volume * Math.pow(rnd(), 1.4);
    st.len = o.len * (0.92 + 0.12 * rnd());
    st.cut = o.cut + (rnd() - 0.5) * 0.012 - o.aline * st.front;
  },
  flow(p, st, F) {
    const h = (p[1] - C[1]) / R[1];
    F[0] = st.side * 1.35 * sm(-0.35, 0.85, h) * (0.22 + 0.78 * st.front); F[1] = -1; F[2] = p[2] > C[2] + 0.03 && h > -0.4 ? -0.12 : 0; norm3(F);
  },
  stop(p, st) { return p[1] < st.cut; },
});

export const STYLES = {
  long: { ...DOWN({ part: 0, volume: 0.012, len: 0.5, cut: -0.47, aline: 0, N: 30 }), count: 30000, seed: 11 },
  waves: { ...DOWN({ part: 0.004, volume: 0.02, len: 0.5, cut: -0.44, aline: 0, N: 40, clump: 0.72 }), count: 30000, seed: 23, wave: { amp: 0.016, lambda: 0.085, from: 0.22 } },
  bob: { ...DOWN({ part: 0.024, volume: 0.016, len: 0.3, cut: -0.212, aline: -0.018, N: 20, clump: 0.5 }), count: 28000, seed: 37, curl: 0.011 },
  // piksi: yon ayiriq, tepasi peshona ustidan qiya taralgan, yon va ensa kalta
  short: {
    N: 12, step: 0.004, k: 0.6, clump: 0.62, count: 34000, seed: 41, fringe: true, noFace: true, part: 0.03, hug: 0.92, lift: 0.12,
    setup(st, root, nrm, rnd) {
      const h = (root[1] - C[1]) / R[1]; st.side = root[0] < 0.03 ? -1 : 1;
      st.top = sm(0.25, 0.7, h); st.front = sm(-0.01, 0.07, root[2] - C[2]);
      st.off = 0.0018 + 0.006 * st.top * Math.pow(rnd(), 0.9);
      const swept = st.side < 0 ? st.top * (0.6 + 0.4 * st.front) : 0;
      st.len = (0.014 + 0.028 * sm(-0.6, 0.6, h) + 0.055 * swept) * (0.85 + 0.25 * rnd()) * (1 - 0.35 * (1 - st.top) * sm(0.0, 0.06, root[2] - C[2]));
    },
    flow(p, st, F) {
      const top = sm(0.2, 0.7, (p[1] - C[1]) / R[1]);
      if (st.side < 0) { F[0] = -1.0 * top; F[1] = -1 + 0.62 * top; F[2] = 0.3 * top * st.front - 0.8 * (1 - top); }
      else { F[0] = 0.8 * top; F[1] = -1 + 0.5 * top; F[2] = -0.45 - 0.55 * (1 - top); }
      norm3(F);
    },
    stop() { return false; },
  },
  ponytail: { tie: 'pony', N: 32, step: 0.008, clump: 0.6, count: 28000, seed: 53 },
  updo: { tie: 'bun', N: 32, step: 0.007, clump: 0.5, count: 28000, seed: 67 },
};

// dumcha/turmak uchun bog‘lash nuqtasi va o‘q chizig‘i
function tieInfo(kind) {
  if (kind === 'pony') {
    const T = [0, -0.07, -0.083];
    const axis = []; let p = [T[0], T[1], T[2] - 0.006], d = norm3([0, 0.32, -1]);
    for (let i = 0; i < 110; i++) {
      axis.push(p.slice()); d = norm3([d[0] * 0.93, d[1] * 0.93 - 0.07, d[2] * 0.93 - (p[1] < -0.16 ? 0.004 : 0)]);
      p = [p[0] + d[0] * 0.004, p[1] + d[1] * 0.004, p[2] + d[2] * 0.004];
      if (p[1] < -0.15 && p[2] > -0.085) p[2] = -0.085;
    }
    return { T, axis };
  }
  // turmak (bulochka): tepa-orqada
  const S = [C[0], C[1] + R[1] * 0.62, C[2] - R[2] * 0.78];
  const n = norm3([(S[0] - C[0]) / (R[0] * R[0]), (S[1] - C[1]) / (R[1] * R[1]), (S[2] - C[2]) / (R[2] * R[2])]);
  const T = [S[0] + n[0] * 0.005, S[1] + n[1] * 0.005, S[2] + n[2] * 0.005];
  const B = [S[0] + n[0] * 0.021, S[1] + n[1] * 0.021, S[2] + n[2] * 0.021];
  const U = [1, 0, 0]; const V = norm3([n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]]);
  return { T, B, n, U, V, Rm: 0.011, rho: 0.0165 };
}

function resample(src, cnt, N, out, o) {
  const L = [0]; for (let i = 1; i < cnt; i++) { const a = (i - 1) * 3, b = i * 3; L.push(L[i - 1] + Math.hypot(src[b] - src[a], src[b + 1] - src[a + 1], src[b + 2] - src[a + 2])); }
  const tot = L[cnt - 1] || 1e-6; let j = 0;
  for (let k = 0; k < N; k++) {
    const s = (tot * k) / (N - 1); while (j < cnt - 2 && L[j + 1] < s) j++;
    const f = cnt < 2 ? 0 : Math.min(1, Math.max(0, (s - L[j]) / ((L[j + 1] - L[j]) || 1e-9)));
    for (let c = 0; c < 3; c++) out[o + k * 3 + c] = src[j * 3 + c] + (cnt < 2 ? 0 : src[(j + 1) * 3 + c] - src[j * 3 + c]) * f;
  }
  return tot;
}

export function groom(S, key, opt = {}) {
  const cfg = STYLES[key] || STYLES.long; SDF = S.sdf || null;
  try { return cfg.tie ? groomTie(S, cfg, opt) : groomDown(S, cfg, opt); } finally { SDF = null; }
}

// bitta yo‘naltiruvchi tolani fizika bilan o‘stirish
function simulate(cfg, st, root, nrm, tmp) {
  const p = [root[0], root[1], root[2]], d = [0, 0, 0], F = [0, 0, 0]; let n = 0;
  const push = () => { tmp[n * 3] = p[0]; tmp[n * 3 + 1] = p[1]; tmp[n * 3 + 2] = p[2]; n++; };
  push(); cfg.flow(p, st, F); const dn = F[0] * nrm[0] + F[1] * nrm[1] + F[2] * nrm[2];
  const lift = cfg.lift ?? 0.35; d[0] = F[0] - nrm[0] * dn + nrm[0] * lift; d[1] = F[1] - nrm[1] * dn + nrm[1] * lift; d[2] = F[2] - nrm[2] * dn + nrm[2] * lift; norm3(d);
  const steps = Math.min(1300, Math.ceil(st.len / cfg.step));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps; cfg.flow(p, st, F);
    d[0] = d[0] * (1 - cfg.k) + F[0] * cfg.k; d[1] = d[1] * (1 - cfg.k) + F[1] * cfg.k; d[2] = d[2] * (1 - cfg.k) + F[2] * cfg.k; norm3(d);
    if (cfg.hug && SDF) {
      const sd = SDF(p[0], p[1], p[2]);
      if (sd < 0.02) {
        const h = 0.002, gx = SDF(p[0] + h, p[1], p[2]) - SDF(p[0] - h, p[1], p[2]), gy = SDF(p[0], p[1] + h, p[2]) - SDF(p[0], p[1] - h, p[2]), gz = SDF(p[0], p[1], p[2] + h) - SDF(p[0], p[1], p[2] - h);
        const gl = Math.hypot(gx, gy, gz) || 1, dn2 = (d[0] * gx + d[1] * gy + d[2] * gz) / gl, k2 = cfg.hug * sm(0.02, 0.004, sd);
        if (dn2 > 0) { d[0] -= (gx / gl) * dn2 * k2; d[1] -= (gy / gl) * dn2 * k2; d[2] -= (gz / gl) * dn2 * k2; norm3(d); }
      }
    }
    const px = p[0], py = p[1], pz = p[2];
    p[0] += d[0] * cfg.step; p[1] += d[1] * cfg.step; p[2] += d[2] * cfg.step;
    collide(p, 0.0012 + st.off * sm(0, 0.16, t), st);
    d[0] = p[0] - px; d[1] = p[1] - py; d[2] = p[2] - pz; norm3(d);
    push(); if (cfg.stop(p, st)) break;
  }
  return n;
}

function groomDown(S, cfg, opt) {
  const rnd = rng(cfg.seed); const count = Math.round(cfg.count * (opt.density || 1)); const N = cfg.N;
  const G = Math.max(500, Math.round(cfg.count / 11));
  const gpos = new Float32Array(G * N * 3), groot = new Float32Array(G * 3), gside = new Int8Array(G), goff = new Float32Array(G), gph = new Float32Array(G);
  const tmp = new Float32Array(1400 * 3), root = [0, 0, 0], nrm = [0, 0, 0]; let maxOff = 1e-6;
  const cell = 0.016, grid = new Map(); const hk = (ix, iy, iz) => (ix + 64) * 16384 + (iy + 64) * 128 + (iz + 64);
  for (let g = 0; g < G; g++) {
    sampleRoot(S, rnd, root, nrm); const st = { fringe: cfg.fringe, noFace: cfg.noFace }; cfg.setup(st, root, nrm, rnd);
    const n = simulate(cfg, st, root, nrm, tmp); resample(tmp, n, N, gpos, g * N * 3);
    groot.set(root, g * 3); gside[g] = st.side; goff[g] = st.off; gph[g] = (Math.atan2(root[0], root[2] - C[2]) * 0.3 + root[1] * 4 + rnd() * 0.18) / 6.283; if (st.off > maxOff) maxOff = st.off;
    const k = hk(Math.floor(root[0] / cell), Math.floor(root[1] / cell), Math.floor(root[2] / cell)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(g);
  }
  const pos = new Float32Array(count * N * 3), offs = new Float32Array(count);
  const W = cfg.wave, st = { side: 1, fringe: cfg.fringe, noFace: cfg.noFace }, V3 = [0, 0, 0], best = [0, 0, 0], bd = [0, 0, 0];
  for (let c = 0; c < count; c++) {
    sampleRoot(S, rnd, root, nrm);
    const side = cfg.part === undefined ? 1 : Math.abs(root[0] - cfg.part) < 0.002 ? (rnd() < 0.5 ? -1 : 1) : Math.sign(root[0] - cfg.part);
    bd[0] = bd[1] = bd[2] = 1e9; best[0] = best[1] = best[2] = -1;
    const cx = Math.floor(root[0] / cell), cy = Math.floor(root[1] / cell), cz = Math.floor(root[2] / cell);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      const L = grid.get(hk(cx + dx, cy + dy, cz + dz)); if (!L) continue;
      for (let li = 0; li < L.length; li++) {
        const g = L[li]; if (gside[g] !== side) continue; const e = (groot[g * 3] - root[0]) ** 2 + (groot[g * 3 + 1] - root[1]) ** 2 + (groot[g * 3 + 2] - root[2]) ** 2;
        if (e < bd[2]) {
          if (e < bd[1]) {
            bd[2] = bd[1]; best[2] = best[1];
            if (e < bd[0]) { bd[1] = bd[0]; best[1] = best[0]; bd[0] = e; best[0] = g; } else { bd[1] = e; best[1] = g; }
          } else { bd[2] = e; best[2] = g; }
        }
      }
    }
    if (best[0] < 0) { let bb = 1e9; for (let g = 0; g < G; g++) { if (gside[g] !== side) continue; const e = (groot[g * 3] - root[0]) ** 2 + (groot[g * 3 + 1] - root[1]) ** 2 + (groot[g * 3 + 2] - root[2]) ** 2; if (e < bb) { bb = e; best[0] = g; } } if (best[0] < 0) best[0] = 0; bd[0] = bb; }
    for (let j = 1; j < 3; j++) if (best[j] < 0) { best[j] = best[0]; bd[j] = bd[0]; }
    let w0 = 1 / (bd[0] + 4e-6), w1 = 1 / (bd[1] + 4e-6), w2 = 1 / (bd[2] + 4e-6); const ws = w0 + w1 + w2; w0 /= ws; w1 /= ws; w2 /= ws;
    const g0 = best[0]; st.side = gside[g0]; offs[c] = goff[g0] * (0.7 + 0.3 * rnd());
    const ls = 0.86 + 0.14 * Math.sqrt(rnd()), ph = gph[g0] * 6.283, fly = rnd() < 0.008 ? 0.002 + rnd() * 0.004 : 0, fz = rnd() * 6.28, spread = 0.25 + 0.5 * rnd();
    const o0 = g0 * N * 3, o1 = best[1] * N * 3, o2 = best[2] * N * 3, r0 = g0 * 3, r1 = best[1] * 3, r2 = best[2] * 3;
    for (let i = 0; i < N; i++) {
      const q = (c * N + i) * 3;
      if (i === 0) { pos[q] = root[0]; pos[q + 1] = root[1]; pos[q + 2] = root[2]; continue; }
      const t = i / (N - 1), tt = t * ls * (N - 1); const i0 = Math.min(N - 2, Math.floor(tt)), f = tt - i0, a = i0 * 3;
      const G0x = gpos[o0 + a] + (gpos[o0 + a + 3] - gpos[o0 + a]) * f, G0y = gpos[o0 + a + 1] + (gpos[o0 + a + 4] - gpos[o0 + a + 1]) * f, G0z = gpos[o0 + a + 2] + (gpos[o0 + a + 5] - gpos[o0 + a + 2]) * f;
      let x = root[0] + w0 * (G0x - groot[r0]) + w1 * (gpos[o1 + a] + (gpos[o1 + a + 3] - gpos[o1 + a]) * f - groot[r1]) + w2 * (gpos[o2 + a] + (gpos[o2 + a + 3] - gpos[o2 + a]) * f - groot[r2]);
      let y = root[1] + w0 * (G0y - groot[r0 + 1]) + w1 * (gpos[o1 + a + 1] + (gpos[o1 + a + 4] - gpos[o1 + a + 1]) * f - groot[r1 + 1]) + w2 * (gpos[o2 + a + 1] + (gpos[o2 + a + 4] - gpos[o2 + a + 1]) * f - groot[r2 + 1]);
      let z = root[2] + w0 * (G0z - groot[r0 + 2]) + w1 * (gpos[o1 + a + 2] + (gpos[o1 + a + 5] - gpos[o1 + a + 2]) * f - groot[r1 + 2]) + w2 * (gpos[o2 + a + 2] + (gpos[o2 + a + 5] - gpos[o2 + a + 2]) * f - groot[r2 + 2]);
      // dasta: eng yaqin yo‘naltiruvchi tolaga tortiladi
      const cl = cfg.clump * Math.pow(t, 0.7);
      x += (G0x + (root[0] - groot[r0]) * spread - x) * cl; y += (G0y + (root[1] - groot[r0 + 1]) * spread - y) * cl; z += (G0z + (root[2] - groot[r0 + 2]) * spread - z) * cl;
      if (W && t > W.from * 0.5) {
        const sl = t * ls * 0.45, amp = W.amp * sm(W.from, W.from + 0.3, t) * (0.85 + 0.3 * Math.sin(gph[g0] * 40)), arg = ph + (sl / W.lambda) * 6.283;
        const rz = z - C[2], rl = Math.hypot(x, rz) || 1, w = Math.sin(arg), w2 = Math.cos(arg) * 0.3, ux = x / rl, uz = rz / rl;
        x += ux * amp * w2 - uz * amp * w; z += uz * amp * w2 + ux * amp * w;
      }
      if (cfg.curl) { const e = sm(0.72, 1, t) * cfg.curl, rz = z - C[2] + 0.01, rl = Math.hypot(x, rz) || 1; x -= (x / rl) * e; z -= (rz / rl) * e; y += e * 0.4; }
      const fr = 0.0007 * t + fly * t * t; x += fr * Math.sin(fz + i * 1.7); y += fr * 0.5 * Math.cos(fz + i * 1.3); z += fr * Math.cos(fz + i * 1.1);
      V3[0] = x; V3[1] = y; V3[2] = z; collide(V3, 0.0012 + offs[c] * 0.5 * sm(0, 0.2, t), st, 1);
      pos[q] = V3[0]; pos[q + 1] = V3[1]; pos[q + 2] = V3[2];
    }
  }
  return build(pos, offs, maxOff, count, N, rnd);
}

// silliq turmaklarda quloq orti/ostidagi juda past ildizlar ishlatilmaydi (u yerdan tolalar bo‘yin bo‘ylab chiqib qoladi)
const skipLow = (p) => p[1] < -0.142 && Math.abs(p[0]) > 0.042 && p[2] > -0.07;

function groomTie(S, cfg, opt) {
  const rnd = rng(cfg.seed); const count = Math.round(cfg.count * (opt.density || 1)); const N = cfg.N;
  const tfr = new Float32Array(count), pos = new Float32Array(count * N * 3), keyArr = new Float32Array(count * 2), lens = new Float32Array(count), offs = new Float32Array(count);
  const tmp = new Float32Array(1024 * 3), root = [0, 0, 0], nrm = [0, 0, 0], p = [0, 0, 0], F = [0, 0, 0];
  const tie = tieInfo(cfg.tie), T = tie.T; let maxOff = 1e-6;
  for (let s = 0; s < count; s++) {
    sampleRoot(S, rnd, root, nrm, skipLow); const st = { off: 0.0012 + 0.0028 * rnd(), side: root[0] < 0 ? -1 : 1, low: false };
    let n = 0; const push = () => { tmp[n * 3] = p[0]; tmp[n * 3 + 1] = p[1]; tmp[n * 3 + 2] = p[2]; n++; };
    p[0] = root[0]; p[1] = root[1]; p[2] = root[2]; push();
    // 1) bosh terisi bo‘ylab bog‘lash nuqtasigacha (silliq taralgan)
    let sp = 0;
    for (let i = 0; i < 160; i++) {
      F[0] = T[0] - p[0]; F[1] = T[1] - p[1]; F[2] = T[2] - p[2]; const dist = Math.hypot(F[0], F[1], F[2]); if (dist < 0.012 || (st.low && sp > 0.045)) break; norm3(F);
      if (SDF && (dist > 0.03 || st.low)) { // bosh yuzasi bo‘ylab sirpanadi (ichidan o‘tmaydi)
        const sd = SDF(p[0], p[1], p[2]);
        if (sd < 0.012) {
          const h = 0.002, gx = SDF(p[0] + h, p[1], p[2]) - SDF(p[0] - h, p[1], p[2]), gy = SDF(p[0], p[1] + h, p[2]) - SDF(p[0], p[1] - h, p[2]), gz = SDF(p[0], p[1], p[2] + h) - SDF(p[0], p[1], p[2] - h);
          const gl = Math.hypot(gx, gy, gz) || 1, nx = gx / gl, ny = gy / gl, nz = gz / gl, dn = F[0] * nx + F[1] * ny + F[2] * nz;
          F[0] -= nx * dn; F[1] -= ny * dn; F[2] -= nz * dn; norm3(F);
        }
      }
      const px = p[0], py = p[1], pz = p[2];
      const stp = st.low ? 0.004 : cfg.step; p[0] += F[0] * stp; p[1] += F[1] * stp; p[2] += F[2] * stp; collide(p, st.off, st, 1); sp += Math.hypot(p[0] - px, p[1] - py, p[2] - pz); push();
    }
    // 2) dumcha yoki turmak
    const r0 = Math.sqrt(rnd()), th = rnd() * Math.PI * 2; keyArr[s * 2] = Math.cos(th) * r0; keyArr[s * 2 + 1] = Math.sin(th) * r0;
    if (st.low) { /* kalta ensa tolalari: faqat yuqoriga taralgan */ }
    else if (cfg.tie === 'pony') {
      const A = tie.axis, Ls = 0.2 + 0.16 * Math.pow(rnd(), 0.6), steps = Math.min(A.length - 2, Math.round(Ls / 0.004));
      for (let i = 0; i <= steps; i += 2) {
        const a = A[i], b = A[i + 1]; const tg = norm3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
        const B1 = norm3([1 - tg[0] * tg[0], -tg[0] * tg[1], -tg[0] * tg[2]]); const B2 = [tg[1] * B1[2] - tg[2] * B1[1], tg[2] * B1[0] - tg[0] * B1[2], tg[0] * B1[1] - tg[1] * B1[0]];
        const sl = i * 0.004; const rho = Math.max(0.004, 0.0055 + 0.02 * sm(0, 0.05, sl) + 0.006 * sm(0.05, 0.18, sl) - 0.02 * sm(0.17, 0.36, sl));
        const ang = th + sl * 2.2, rr = rho * r0, ca = Math.cos(ang), sa = Math.sin(ang);
        p[0] = a[0] + rr * (ca * B1[0] + sa * B2[0]); p[1] = a[1] + rr * (ca * B1[1] + sa * B2[1]); p[2] = a[2] + rr * (ca * B1[2] + sa * B2[2]);
        collide(p, 0.002, st, 1); push();
      }
    } else {
      const { B, n: an, U, V, Rm, rho } = tie; const Ls = 0.15 + 0.07 * rnd(), psi0 = rnd() * Math.PI * 2, rp = rho * (0.9 + 0.14 * Math.sqrt(rnd()));
      for (let sl = 0; sl <= Ls; sl += 0.005) {
        const phi = th + sl / (Rm * 1.1), psi = psi0 + sl * 48, rad = Rm + rp * Math.cos(psi), up = rp * Math.sin(psi), cp = Math.cos(phi), sp2 = Math.sin(phi);
        for (let c = 0; c < 3; c++) p[c] = B[c] + rad * (cp * U[c] + sp2 * V[c]) + up * an[c];
        push();
      }
    }
    lens[s] = resample(tmp, n, N, pos, s * N * 3); tfr[s] = st.low ? 0 : Math.min(0.95, sp / lens[s]); offs[s] = st.off; if (st.off > maxOff) maxOff = st.off;
  }
  // dumchadagi tolalarni dastalarga yig‘ish (bosh terisidagi qismi silliq qoladi)
  const cell = 0.2, grid = new Map(), cid = new Int32Array(count); let nc = 0;
  for (let s = 0; s < count; s++) {
    const k = Math.floor(keyArr[s * 2] / cell) * 1000 + Math.floor(keyArr[s * 2 + 1] / cell); let c = grid.get(k);
    if (c === undefined) { c = nc++; grid.set(k, c); } cid[s] = c;
  }
  const mean = new Float32Array(nc * N * 3), cnt = new Float32Array(nc);
  for (let s = 0; s < count; s++) { const c = cid[s]; cnt[c]++; for (let i = 0; i < N * 3; i++) mean[c * N * 3 + i] += pos[s * N * 3 + i]; }
  for (let c = 0; c < nc; c++) for (let i = 0; i < N * 3; i++) mean[c * N * 3 + i] /= cnt[c];
  const st = { side: 1 }, V3 = [0, 0, 0];
  for (let s = 0; s < count; s++) {
    const c = cid[s], o = s * N * 3, m = c * N * 3, tf = tfr[s]; const fz = rnd() * 6.28, fly = rnd() < 0.012 ? 0.003 + rnd() * 0.005 : 0;
    for (let i = 1; i < N; i++) {
      const t = i / (N - 1), q = o + i * 3, mq = m + i * 3; const cl = tf ? cfg.clump * sm(tf, tf + 0.15, t) * Math.sqrt(Math.max(0, t - tf) / (1 - tf + 1e-6)) : 0;
      const fr = 0.0005 * t + fly * Math.max(0, t - tf) ** 2;
      V3[0] = pos[q] + (mean[mq] - pos[q]) * cl + fr * Math.sin(fz + i * 1.7);
      V3[1] = pos[q + 1] + (mean[mq + 1] - pos[q + 1]) * cl + fr * 0.5 * Math.cos(fz + i * 1.3);
      V3[2] = pos[q + 2] + (mean[mq + 2] - pos[q + 2]) * cl + fr * Math.cos(fz + i * 1.1);
      if (t < tf) collide(V3, offs[s], st, 1);
      pos[q] = V3[0]; pos[q + 1] = V3[1]; pos[q + 2] = V3[2];
    }
  }
  return build(pos, offs, maxOff, count, N, rnd);
}

// float32 → float16 (IEEE half), pozitsiyalar uchun yetarli aniqlik (~0.05 mm)
const F32 = new Float32Array(1), U32 = new Uint32Array(F32.buffer);
function toHalf(src) {
  const out = new Uint16Array(src.length);
  for (let i = 0; i < src.length; i++) {
    F32[0] = src[i]; const x = U32[0], sgn = (x >>> 16) & 0x8000; let e = ((x >>> 23) & 0xff) - 112, m = x & 0x7fffff;
    if (e <= 0) out[i] = sgn | ((e > -10 ? (m | 0x800000) >> (1 - e) : 0) >> 13);
    else if (e >= 31) out[i] = sgn | 0x7c00;
    else { m += 0x1000; if (m & 0x800000) { m = 0; e++; } out[i] = e >= 31 ? sgn | 0x7c00 : sgn | (e << 10) | (m >> 13); }
  }
  return out;
}

function build(pos, offs, maxOff, count, N, rnd) {
  const nv = count * N; const tan = new Int8Array(nv * 3), info = new Uint8Array(nv * 3), index = new Uint32Array(nv + count);
  let ii = 0;
  for (let s = 0; s < count; s++) {
    const r = Math.floor(rnd() * 255), dep = Math.min(255, Math.floor(255 * Math.min(1, Math.max(0, 1 - offs[s] / maxOff)) * 0.85 + rnd() * 38));
    const o = s * N * 3;
    for (let i = 0; i < N; i++) {
      const v = s * N + i, a = Math.max(0, i - 1) * 3, b = Math.min(N - 1, i + 1) * 3;
      const tx = pos[o + b] - pos[o + a], ty = pos[o + b + 1] - pos[o + a + 1], tz = pos[o + b + 2] - pos[o + a + 2], l = Math.hypot(tx, ty, tz) || 1;
      tan[v * 3] = Math.round((tx / l) * 127); tan[v * 3 + 1] = Math.round((ty / l) * 127); tan[v * 3 + 2] = Math.round((tz / l) * 127);
      info[v * 3] = Math.round((i / (N - 1)) * 255); info[v * 3 + 1] = r; info[v * 3 + 2] = dep;
      index[ii++] = v;
    }
    index[ii++] = 0xffffffff;
  }
  return { pos: toHalf(pos), tan, info, index, count, N };
}

// ---------------- three.js obyektlari ----------------
export function hairObject(THREE, g, mat) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', g.pos instanceof Uint16Array ? new THREE.Float16BufferAttribute(g.pos, 3) : new THREE.BufferAttribute(g.pos, 3));
  geo.setAttribute('aTan', new THREE.BufferAttribute(g.tan, 3, true));
  geo.setAttribute('aInfo', new THREE.BufferAttribute(g.info, 3, true));
  geo.setIndex(new THREE.BufferAttribute(g.index, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.2, 0), 0.4);
  for (const k in geo.attributes) geo.attributes[k].onUpload(function () { this.array = null; }); // GPU'ga yuklangach CPU nusxasi bo‘shatiladi
  geo.index.onUpload(function () { this.array = null; });
  const line = new THREE.Line(geo, mat); line.frustumCulled = false; line.castShadow = true;
  return line;
}

// dumcha rezinkasi va turmak o‘zagi (tolalar orasidan bo‘shliq ko‘rinmasin)
export function extras(THREE, key, coreMat, tieMat) {
  const grp = new THREE.Group(); const cfg = STYLES[key]; if (!cfg || !cfg.tie) return grp;
  const ti = tieInfo(cfg.tie);
  if (cfg.tie === 'pony') {
    const pts = ti.axis.filter((_, i) => i % 4 === 0 && i < 64).map((a) => new THREE.Vector3(...a));
    const curve = new THREE.CatmullRomCurve3(pts); const seg = 40, rad = 10;
    const core = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, 0.011, rad, false), coreMat);
    const pa = core.geometry.attributes.position, tmp = new THREE.Vector3();
    for (let i = 0; i < pa.count; i++) { // uchiga qarab ingichkalashadi
      const ring = Math.floor(i / (rad + 1)) / seg; const c = curve.getPointAt(Math.min(1, ring));
      tmp.fromBufferAttribute(pa, i).sub(c).multiplyScalar(0.45 + 0.85 * sm(0, 0.15, ring) - 1.25 * sm(0.4, 1, ring)); pa.setXYZ(i, c.x + tmp.x, c.y + tmp.y, c.z + tmp.z);
    }
    pa.needsUpdate = true; core.geometry.computeVertexNormals(); grp.add(core);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0032, 10, 28), tieMat);
    tie.position.set(...ti.axis[3]); tie.lookAt(new THREE.Vector3(...ti.axis[8])); grp.add(tie);
  } else {
    const core = new THREE.Mesh(new THREE.SphereGeometry(ti.Rm + ti.rho * 0.86, 24, 16), coreMat);
    core.position.set(...ti.B); core.lookAt(new THREE.Vector3(ti.B[0] + ti.n[0], ti.B[1] + ti.n[1], ti.B[2] + ti.n[2])); core.scale.set(1, 1, 0.62); grp.add(core);
  }
  grp.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return grp;
}

export function hairMaterial(THREE, U) {
  return new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `
      attribute vec3 aTan; attribute vec3 aInfo; uniform vec3 uCenter;
      varying vec3 vT; varying vec3 vW; varying vec3 vN; varying vec3 vInfo;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vT = normalize(mat3(modelMatrix) * aTan);
        vec3 rel = position - uCenter; if (rel.y < 0.0) rel.y *= 0.2;
        vN = normalize(mat3(modelMatrix) * rel); vInfo = aInfo;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      #include <common>
      uniform vec3 uColor; uniform vec3 uL[3]; uniform vec3 uLC[3]; uniform vec3 uSky; uniform vec3 uGround; uniform float uSpec;
      varying vec3 vT; varying vec3 vW; varying vec3 vN; varying vec3 vInfo;
      float kk(vec3 T, vec3 H, float e) { float d = dot(T, H); return pow(sqrt(max(0.0, 1.0 - d * d)), e); }
      void main() {
        float t = vInfo.x, r = vInfo.y, dep = vInfo.z;
        vec3 T = normalize(vT), N = normalize(vN), V = normalize(cameraPosition - vW);
        vec3 base = mix(vec3(dot(uColor, vec3(0.2126, 0.7152, 0.0722))), uColor, 0.66); vec3 alb = base * (0.8 + 0.42 * r);
        alb *= mix(0.62, 1.0, smoothstep(0.0, 0.3, t));
        alb = mix(alb, alb * 1.12 + 0.004, smoothstep(0.55, 1.0, t) * 0.6);
        float ao = mix(1.0, 0.58, dep) * mix(0.62, 1.0, smoothstep(0.0, 0.22, t));
        vec3 col = mix(uGround, uSky, N.y * 0.5 + 0.5) * alb * ao * RECIPROCAL_PI * 1.6;
        for (int i = 0; i < 3; i++) {
          vec3 L = uL[i]; vec3 H = normalize(L + V); float TL = dot(T, L);
          float diff = sqrt(max(0.0, 1.0 - TL * TL));
          float occ = smoothstep(-0.4, 0.65, dot(N, L));
          float s1 = kk(normalize(T + N * 0.12), H, 180.0) * 0.12;
          float s2 = kk(normalize(T - N * 0.1), H, 30.0) * 0.12;
          float back = pow(max(0.0, dot(-V, L)), 5.0) * 0.7;
          col += uLC[i] * (alb * (diff * 0.85 + 0.15) * occ * ao * RECIPROCAL_PI * 1.5 + (s1 * mix(vec3(1.0), alb * 5.0 + 0.2, 0.45) + s2 * (alb * 3.5 + 0.03)) * occ * ao * uSpec + back * alb * occ);
        }
        gl_FragColor = vec4(col, 1.0 - smoothstep(0.8, 1.0, t) * 0.7);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    alphaToCoverage: true,
  });
}
