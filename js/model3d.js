// Realistik 3D model: yuz — Microsoft Rocketbox (MIT), soch — brauzerda protsedural o‘stiriladigan o‘n minglab tola (js/hair.js).
// Aylantiriladi; soch turmagi, soch/teri rangi va makiyaj shader orqali o‘zgaradi.
// three.js CDN'dan (index.html dagi importmap orqali) yuklanadi. WebGL bo‘lmasa — null qaytadi va sayt SVG modelga o‘tadi.
import { scalpFrom, groom, hairObject, hairMaterial, extras, STYLES, SKULL, FIELD, fieldSampler, sdfSampler } from './hair.js';

export const SKIN_TONES = [
  { id: '', uz: 'Tabiiy', ru: 'Натуральный', tint: [1, 1, 1], hex: '#e9c2a6' },
  { id: 'porcelain', uz: 'Oqish', ru: 'Светлый', tint: [1.1, 1.05, 1.04], hex: '#f6dccb' },
  { id: 'olive', uz: 'Bug‘doyrang', ru: 'Оливковый', tint: [0.9, 0.84, 0.74], hex: '#c99d78' },
  { id: 'tan', uz: 'Qoramtir', ru: 'Смуглый', tint: [0.76, 0.62, 0.52], hex: '#a7765a' },
  { id: 'deep', uz: 'To‘q', ru: 'Тёмный', tint: [0.56, 0.43, 0.36], hex: '#76513f' },
];
export const HAIR_COLORS = [
  { hex: '', uz: 'Asl rangi', ru: 'Свой цвет' },
  { hex: '#1f1512', uz: 'Qora', ru: 'Чёрный' }, { hex: '#3b2419', uz: 'To‘q kashtan', ru: 'Тёмный каштан' },
  { hex: '#8a4a2b', uz: 'Mis', ru: 'Медный' }, { hex: '#a87a52', uz: 'Karamel', ru: 'Карамель' },
  { hex: '#d6bd92', uz: 'Oltin sariq', ru: 'Золотистый' }, { hex: '#e9dcc6', uz: 'Platina', ru: 'Платина' },
  { hex: '#6b2236', uz: 'Olcha', ru: 'Вишня' }, { hex: '#b77a8f', uz: 'Pushti', ru: 'Розовый' },
];
const NATURAL_HAIR = '#5b3925'; // modelning o‘z sochi (to‘q kashtan)
const BASE_HAIR_L = 0.0232; // base_head.jpg dagi soch qismining o‘rtacha chiziqli yorqinligi

const BASE = 'models/';
const hex3 = (h, THREE) => { const c = new THREE.Color(h || '#000000'); c.convertSRGBToLinear(); return c; };

export async function createViewer(opts = {}) {
  const probe = document.createElement('canvas');
  if (!probe.getContext('webgl2')) return null;
  let THREE, GLTFLoader, OrbitControls, RoomEnvironment;
  try {
    THREE = await import('three');
    ({ GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'));
    ({ OrbitControls } = await import('three/addons/controls/OrbitControls.js'));
    ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
  } catch (e) { return null; }

  const small = Math.min(screen.width, screen.height) < 700;
  const density = opts.density || (small ? 0.72 : 1);
  const canvas = document.createElement('canvas'); canvas.className = 'm3-canvas';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.32;
  const cam = new THREE.PerspectiveCamera(24, 1, 0.05, 20);
  const sky = new THREE.Color(0xfff4f6), ground = new THREE.Color(0xd9b8c0);
  scene.add(new THREE.HemisphereLight(sky, ground, 1.0));
  const LIGHTS = [[[1.2, 1.6, 2.4], 0xffffff, 2.5], [[-1.8, 1.2, -1.6], 0xffd9e4, 1.6], [[-1.5, 0.2, 1.5], 0xffefe8, 0.6]];
  const lights = LIGHTS.map(([p, c, i]) => { const l = new THREE.DirectionalLight(c, i); l.position.set(...p).normalize().multiplyScalar(2); scene.add(l); return l; });
  const key = lights[0]; key.target.position.set(0, -0.18, 0); scene.add(key.target); key.position.add(key.target.position);
  key.castShadow = true; key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -0.26, right: 0.26, top: 0.26, bottom: -0.26, near: 0.5, far: 3.5 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.0015; key.shadow.radius = 3;
  const pivot = new THREE.Group(); scene.add(pivot);
  const target = new THREE.Vector3(0, -0.15, 0);
  cam.position.set(0, -0.13, 1.05); cam.lookAt(target);
  const controls = new OrbitControls(cam, canvas);
  controls.target.copy(target); controls.enablePan = false; controls.enableZoom = false; controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minPolarAngle = Math.PI / 2 - 0.25; controls.maxPolarAngle = Math.PI / 2 + 0.18; controls.rotateSpeed = 0.7;
  let lastUser = 0; controls.addEventListener('start', () => { lastUser = performance.now(); canvas.classList.add('grab'); });
  controls.addEventListener('end', () => { lastUser = performance.now(); canvas.classList.remove('grab'); });

  // umumiy uniformlar — qiymatlar silliq o‘zgaradi
  const U = {
    uLip: { value: new THREE.Color() }, uLipA: { value: 0 }, uEye: { value: new THREE.Color() }, uEyeA: { value: 0 },
    uBlush: { value: new THREE.Color() }, uBlushA: { value: 0 }, uBrow: { value: new THREE.Color() }, uBrowA: { value: 0 },
    uLiner: { value: 0 }, uSkin: { value: new THREE.Vector3(1, 1, 1) }, uGlow: { value: 0 },
    uHair: { value: hex3(NATURAL_HAIR, THREE) }, uHairL: { value: BASE_HAIR_L }, uTie: { value: 0 },
  };
  const HU = {
    uColor: U.uHair, uCenter: { value: new THREE.Vector3(...SKULL.c) }, uSpec: { value: 1 },
    uL: { value: LIGHTS.map(([p]) => new THREE.Vector3(...p).normalize()) },
    uLC: { value: LIGHTS.map(([, c, i]) => new THREE.Color(c).multiplyScalar(i)) },
    uSky: { value: sky.clone().multiplyScalar(1.0) }, uGround: { value: ground.clone().multiplyScalar(1.0) },
  };
  const goal = { uLipA: 0, uEyeA: 0, uBlushA: 0, uBrowA: 0, uLiner: 0, uGlow: 0 };
  const goalCol = { uLip: new THREE.Color(), uEye: new THREE.Color(), uBlush: new THREE.Color(), uBrow: new THREE.Color(), uHair: hex3(NATURAL_HAIR, THREE) };
  const goalSkin = new THREE.Vector3(1, 1, 1);

  const tl = new THREE.TextureLoader();
  const loadTex = (url, srgb) => new Promise((res, rej) => tl.load(url, (t) => { t.flipY = true; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; res(t); }, undefined, rej));
  let baseP = null, jobId = 0; const jobs = new Map();
  function loadBase() {
    if (baseP) return baseP;
    baseP = (async () => {
      const p = BASE + 'base';
      const [sdf, field, gltf, head, norm, body, lash, mA, mB, mC] = await Promise.all([
        fetch(p + '_sdf.bin').then((r) => { if (!r.ok) throw new Error('sdf'); return r.arrayBuffer(); }).then((b) => new Int8Array(b)),
        fetch(p + '_field.bin').then((r) => { if (!r.ok) throw new Error('field'); return r.arrayBuffer(); }).then((b) => new Uint8Array(b)),
        new GLTFLoader().loadAsync(p + '.glb'), loadTex(p + '_head.jpg', true), loadTex(p + '_norm.jpg', false), loadTex(p + '_body.jpg', true),
        loadTex(p + '_lash.webp', true), loadTex(p + '_a.png', false), loadTex(p + '_b.png', false), loadTex(p + '_c.png', false),
      ]);
      const ftex = new THREE.Data3DTexture(field, ...FIELD.n); ftex.format = THREE.RedFormat; ftex.type = THREE.UnsignedByteType;
      ftex.minFilter = ftex.magFilter = THREE.LinearFilter; ftex.unpackAlignment = 1; ftex.needsUpdate = true;
      const FU = { uField: { value: ftex }, uFLo: { value: new THREE.Vector3(...FIELD.lo) }, uFSize: { value: new THREE.Vector3(FIELD.hi[0] - FIELD.lo[0], FIELD.hi[1] - FIELD.lo[1], FIELD.hi[2] - FIELD.lo[2]) }, uSkinBase: { value: new THREE.Color(0.54, 0.275, 0.153) } };
      const headMat = new THREE.MeshPhysicalMaterial({ map: head, normalMap: norm, roughness: 0.56, metalness: 0, specularIntensity: 0.55, sheen: 0.35, sheenRoughness: 0.55, sheenColor: new THREE.Color(0xffc9b8) });
      headMat.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U, FU, { mA: { value: mA }, mB: { value: mB }, mC: { value: mC } });
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          varying vec3 vLocal; uniform highp sampler3D uField; uniform vec3 uFLo; uniform vec3 uFSize; uniform vec3 uSkinBase;
          uniform sampler2D mA; uniform sampler2D mB; uniform sampler2D mC;
          uniform vec3 uLip; uniform float uLipA; uniform vec3 uEye; uniform float uEyeA; uniform vec3 uBlush; uniform float uBlushA;
          uniform vec3 uBrow; uniform float uBrowA; uniform float uLiner; uniform vec3 uSkin; uniform float uGlow;
          uniform vec3 uHair; uniform float uHairL; uniform float uTie;`)
          .replace('#include <map_fragment>', `#include <map_fragment>
          float hmG = 0.0;
          {
            vec3 a = texture2D(mA, vMapUv).rgb; vec3 b = texture2D(mB, vMapUv).rgb; float ln = texture2D(mC, vMapUv).r;
            vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
            c = mix(c, c * uSkin, b.r);
            c *= 1.0 + 0.10 * uGlow * b.r;
            // bosh terisi soch rangida; soch chizig‘i 3D zichlik maydoni bo‘yicha yumshoq o‘tadi
            float hf = texture(uField, (vLocal - uFLo) / uFSize).r;
            float nz = fract(sin(dot(floor(vLocal * 900.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
            float hm = smoothstep(0.46, 0.6, hf + (nz - 0.5) * 0.06);
            hm *= 1.0 - uTie * smoothstep(-0.13, -0.148, vLocal.y) * smoothstep(0.032, 0.046, abs(vLocal.x)) * smoothstep(-0.085, -0.066, vLocal.z); hmG = hm;
            vec3 hc = uHair * 0.62 * mix(1.0, clamp(pow(l / max(uHairL, 0.004), 0.6), 0.35, 1.8), smoothstep(0.5, 0.9, b.g) * hm * (1.0 - smoothstep(0.05, 0.12, l)));
            c = mix(c, min(hc, vec3(1.0)), hm);
            c = mix(c, uBrow * (0.55 + 1.6 * l), b.b * uBrowA * 0.92);
            c = mix(c, c * mix(vec3(1.0), uEye * 1.7, 0.7), a.g * uEyeA * 0.85);
            c = mix(c, c * mix(vec3(1.0), uBlush * 1.6, 0.6), a.b * uBlushA * 0.7);
            c = mix(c, uLip * (0.45 + 2.2 * l), a.r * uLipA * 0.92);
            c = mix(c, vec3(0.03, 0.02, 0.025), ln * uLiner * 0.95);
            diffuseColor.rgb = c;
          }`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
            roughnessFactor = mix(roughnessFactor, 0.32, texture2D(mA, vMapUv).r * uLipA * 0.8);
            roughnessFactor = mix(roughnessFactor, roughnessFactor - 0.14, texture2D(mB, vMapUv).r * uGlow);
            roughnessFactor = mix(roughnessFactor, 0.8, hmG);
            `);
      };
      const lashMat = new THREE.MeshStandardMaterial({ map: lash, color: 0x2b1d18, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 });
      const bodyMat = new THREE.MeshStandardMaterial({ map: body, roughness: 0.82, metalness: 0 });
      let scalpGeo = null;
      gltf.scene.traverse((m) => {
        if (!m.isMesh) return;
        if (m.name === 'scalp' || (m.parent && m.parent.name === 'scalp')) { scalpGeo = m.geometry; m.visible = false; return; }
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        const mm = mats.map((x) => (x.name === 'head' ? headMat : x.name === 'opacity' ? lashMat : bodyMat));
        m.material = mm.length === 1 ? mm[0] : mm; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
      });
      pivot.add(gltf.scene);
      // soch fon oqimida o‘stiriladi; Worker ishlamasa — shu oqimda
      let worker = null;
      try {
        worker = new Worker(new URL('./hair-worker.js', import.meta.url), { type: 'module' });
        worker.postMessage({ init: true, p: scalpGeo.attributes.position.array.slice(), n: scalpGeo.attributes.normal.array.slice(), field, sdf });
        worker.onmessage = (e) => { const j = jobs.get(e.data.id); if (!j) return; jobs.delete(e.data.id); e.data.error ? j.reject(new Error(e.data.error)) : j.resolve(e.data.g); };
        worker.onerror = () => { worker = null; jobs.forEach((j) => j.reject(new Error('worker'))); jobs.clear(); };
      } catch (e) { worker = null; }
      const local = () => scalpFrom(scalpGeo, fieldSampler(field), sdfSampler(sdf));
      let localS = null;
      return {
        grow: (key) => (worker
          ? new Promise((resolve, reject) => { const id = ++jobId; jobs.set(id, { resolve, reject }); worker.postMessage({ id, key, density }); })
          : new Promise((r) => setTimeout(() => r(groom(localS || (localS = local()), key, { density })), 30))
        ).catch(() => groom(localS || (localS = local()), key, { density })),
      };
    })();
    return baseP;
  }

  const hairMat = hairMaterial(THREE, HU);
  const coreMat = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.78 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0x17110f, roughness: 0.45 });
  const cache = new Map(), pending = new Map(); // uslub → {line, extra}
  async function hairFor(key) {
    if (cache.has(key)) { const v = cache.get(key); cache.delete(key); cache.set(key, v); return v; }
    if (pending.has(key)) return pending.get(key);
    const pr = (async () => {
      const { grow } = await loadBase();
      const g = await grow(key);
      return { line: hairObject(THREE, g, hairMat), extra: extras(THREE, key, coreMat, tieMat) };
    })();
    pending.set(key, pr);
    let v; try { v = await pr; } finally { pending.delete(key); }
    cache.set(key, v);
    while (cache.size > (small ? 3 : 4)) { const [k, old] = cache.entries().next().value; if (old === current) break; cache.delete(k); old.line.geometry.dispose(); old.extra.traverse((m) => m.geometry && m.geometry.dispose()); }
    return v;
  }

  let current = null, curKey = '', size = [0, 0], host = null, raf = 0, visible = false, t0 = performance.now(), loadingKey = '';
  function resize() {
    if (!host) return; const r = host.getBoundingClientRect(); const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (w === size[0] && h === size[1]) return; size = [w, h]; renderer.setSize(w, h, false); cam.aspect = w / h;
    cam.fov = w / h < 0.75 ? 27 : 24; cam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  const io = new IntersectionObserver((es) => { es.forEach((e) => { if (e.target === host) { visible = e.isIntersecting; if (visible) loop(); } }); }, { threshold: 0.05 });
  const lerp = (a, b, k) => a + (b - a) * k;
  function loop() {
    if (raf || !visible) return;
    let prev = performance.now();
    const step = (now) => {
      raf = 0; if (!visible) return;
      const dt = Math.min(0.25, (now - prev) / 1000); prev = now; const k = 1 - Math.exp(-dt * 7);
      for (const n in goal) U[n].value = lerp(U[n].value, goal[n], k);
      for (const n in goalCol) U[n].value.lerp(goalCol[n], k);
      U.uSkin.value.lerp(goalSkin, k); coreMat.color.copy(U.uHair.value).multiplyScalar(0.55);
      if (!opts.reduce && now - lastUser > 2600) { const s = (now - t0) / 1000; pivot.rotation.y = lerp(pivot.rotation.y, Math.sin(s * 0.45) * 0.5, 0.03); }
      controls.update(); renderer.render(scene, cam);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  const api = {
    canvas, debug: { pivot, renderer, scene, cam, controls },
    attach(el) {
      if (host === el) return; if (host) { ro.unobserve(host); io.unobserve(host); }
      host = el; el.appendChild(canvas); size = [0, 0]; ro.observe(el); io.observe(el); resize(); loop();
    },
    async setStyle(key) {
      key = STYLES[key] ? key : 'long'; if (key === curKey || key === loadingKey) return; loadingKey = key;
      canvas.classList.add('swap'); if (opts.onLoading) opts.onLoading(true);
      try {
        const h = await hairFor(key); if (loadingKey !== key) return;
        await new Promise((r) => setTimeout(r, current ? 200 : 0));
        if (current) { pivot.remove(current.line); pivot.remove(current.extra); }
        pivot.add(h.line); pivot.add(h.extra); current = h; curKey = key; U.uTie.value = STYLES[key].tie ? 1 : 0;
      } catch (e) { if (opts.onError) opts.onError(e); }
      finally { if (loadingKey === key) loadingKey = ''; canvas.classList.remove('swap'); if (opts.onLoading) opts.onLoading(false); }
    },
    // L: {lips, eyes, brows, lashes, blush, skin(glow), hair, hairstyle, skinTone}
    setLook(L = {}) {
      const set = (n, hex, on, amt = 1) => { if (on) goalCol[n].copy(hex3(hex, THREE)); goal[n + 'A'] = on ? amt : 0; };
      set('uLip', L.lips, !!L.lips); set('uEye', L.eyes, !!L.eyes); set('uBlush', L.blush, !!L.blush); set('uBrow', L.brows, !!L.brows);
      goalCol.uHair.copy(hex3(L.hair || NATURAL_HAIR, THREE));
      goal.uLiner = L.lashes ? 1 : 0; goal.uGlow = L.skin ? 1 : 0;
      const tone = SKIN_TONES.find((s) => s.id === (L.skinTone || '')) || SKIN_TONES[0]; goalSkin.set(...tone.tint);
      api.setStyle(L.hairstyle || opts.defaultStyle || 'long');
    },
    // bo‘sh paytda boshqa turmaklarni oldindan tayyorlab qo‘yish
    preload(keys) {
      const idle = window.requestIdleCallback || ((f) => setTimeout(f, 400));
      const next = () => { const k = keys.shift(); if (!k) return; idle(() => hairFor(k).catch(() => {}).finally(next)); };
      next();
    },
  };
  return api;
}
