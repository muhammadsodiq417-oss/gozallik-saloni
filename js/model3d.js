// Realistik 3D model (Microsoft Rocketbox, MIT litsenziya): aylantiriladi, soch/teri rangi va makiyaj shader orqali.
// three.js CDN'dan (index.html dagi importmap orqali) yuklanadi. WebGL bo‘lmasa — null qaytadi va sayt SVG modelga o‘tadi.

export const HAIRSTYLE_MODELS = {
  long: { id: '08', hairL: 0.019 },
  waves: { id: '15', hairL: 0.074 },
  bob: { id: '05', hairL: 0.024 },
  updo: { id: '17', hairL: 0.218 },
  ponytail: { id: '01', hairL: 0.2 },
  short: { id: '13', hairL: 0.296 },
};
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

const BASE = 'models/';
const hex3 = (h, THREE) => { const c = new THREE.Color(h || '#000000'); c.convertSRGBToLinear(); return c; };

export async function createViewer(opts = {}) {
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return null;
  let THREE, GLTFLoader, OrbitControls;
  try {
    THREE = await import('three');
    ({ GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'));
    ({ OrbitControls } = await import('three/addons/controls/OrbitControls.js'));
  } catch (e) { return null; }

  const canvas = document.createElement('canvas'); canvas.className = 'm3-canvas';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(24, 1, 0.05, 20);
  scene.add(new THREE.HemisphereLight(0xfff4f6, 0xd9b8c0, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(1.2, 1.6, 2.4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd9e4, 1.4); rim.position.set(-1.8, 1.2, -1.6); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffefe8, 0.6); fill.position.set(-1.5, 0.2, 1.5); scene.add(fill);
  const pivot = new THREE.Group(); scene.add(pivot);
  const target = new THREE.Vector3(0, -0.15, 0);
  cam.position.set(0, -0.13, 1.05); cam.lookAt(target);
  const controls = new OrbitControls(cam, canvas);
  controls.target.copy(target); controls.enablePan = false; controls.enableZoom = false; controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minPolarAngle = Math.PI / 2 - 0.25; controls.maxPolarAngle = Math.PI / 2 + 0.18; controls.rotateSpeed = 0.7;
  let lastUser = 0; controls.addEventListener('start', () => { lastUser = performance.now(); canvas.classList.add('grab'); });
  controls.addEventListener('end', () => { lastUser = performance.now(); canvas.classList.remove('grab'); });

  // umumiy uniformlar (hamma materiallar ulashadi) — qiymatlar silliq o‘zgaradi
  const U = {
    uLip: { value: new THREE.Color() }, uLipA: { value: 0 }, uEye: { value: new THREE.Color() }, uEyeA: { value: 0 },
    uBlush: { value: new THREE.Color() }, uBlushA: { value: 0 }, uBrow: { value: new THREE.Color() }, uBrowA: { value: 0 },
    uLiner: { value: 0 }, uSkin: { value: new THREE.Vector3(1, 1, 1) }, uGlow: { value: 0 },
    uHair: { value: new THREE.Color() }, uHairA: { value: 0 }, uHairL: { value: 0.2 },
  };
  const goal = { uLipA: 0, uEyeA: 0, uBlushA: 0, uBrowA: 0, uLiner: 0, uGlow: 0, uHairA: 0 };
  const goalCol = { uLip: new THREE.Color(), uEye: new THREE.Color(), uBlush: new THREE.Color(), uBrow: new THREE.Color(), uHair: new THREE.Color() };
  const goalSkin = new THREE.Vector3(1, 1, 1);

  const tl = new THREE.TextureLoader();
  const loadTex = (url, srgb, flip = true) => new Promise((res, rej) => tl.load(url, (t) => { t.flipY = flip; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; res(t); }, undefined, rej));
  const cache = {};
  async function loadModel(key) {
    const M = HAIRSTYLE_MODELS[key] || HAIRSTYLE_MODELS.long; const id = M.id;
    if (cache[id]) return cache[id];
    const p = BASE + 'm' + id;
    const [gltf, head, norm, body, hair, mA, mB, mC, mH] = await Promise.all([
      new GLTFLoader().loadAsync(p + '.glb'), loadTex(p + '_head.jpg', true), loadTex(p + '_norm.jpg', false), loadTex(p + '_body.jpg', true),
      loadTex(p + '_hair.webp', true), loadTex(p + '_a.png', false), loadTex(p + '_b.png', false), loadTex(p + '_c.png', false), loadTex(p + '_h.png', false),
    ]);
    const headMat = new THREE.MeshStandardMaterial({ map: head, normalMap: norm, roughness: 0.58, metalness: 0 });
    headMat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U, { mA: { value: mA }, mB: { value: mB }, mC: { value: mC } });
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D mA; uniform sampler2D mB; uniform sampler2D mC;
        uniform vec3 uLip; uniform float uLipA; uniform vec3 uEye; uniform float uEyeA; uniform vec3 uBlush; uniform float uBlushA;
        uniform vec3 uBrow; uniform float uBrowA; uniform float uLiner; uniform vec3 uSkin; uniform float uGlow;
        uniform vec3 uHair; uniform float uHairA; uniform float uHairL;`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec3 a = texture2D(mA, vMapUv).rgb; vec3 b = texture2D(mB, vMapUv).rgb; float ln = texture2D(mC, vMapUv).r;
          vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          c = mix(c, c * uSkin, b.r);
          c *= 1.0 + 0.10 * uGlow * b.r;
          vec3 ht = mix(vec3(dot(uHair, vec3(0.2126, 0.7152, 0.0722))), uHair, 0.82);
          vec3 hc = ht * clamp(pow(l / max(uHairL, 0.01), 0.8), 0.0, 2.6);
          c = mix(c, min(hc, vec3(1.0)), b.g * uHairA);
          c = mix(c, uBrow * (0.55 + 1.6 * l), b.b * uBrowA * 0.92);
          c = mix(c, c * mix(vec3(1.0), uEye * 1.7, 0.7), a.g * uEyeA * 0.85);
          c = mix(c, c * mix(vec3(1.0), uBlush * 1.6, 0.6), a.b * uBlushA * 0.7);
          c = mix(c, uLip * (0.45 + 2.2 * l), a.r * uLipA * 0.92);
          c = mix(c, vec3(0.03, 0.02, 0.025), ln * uLiner * 0.95);
          diffuseColor.rgb = c;
        }`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.32, texture2D(mA, vMapUv).r * uLipA * 0.8);
          roughnessFactor = mix(roughnessFactor, roughnessFactor - 0.14, texture2D(mB, vMapUv).r * uGlow);`);
    };
    const hairMat = new THREE.MeshStandardMaterial({ map: hair, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.5, metalness: 0 });
    hairMat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U, { mH: { value: mH } });
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D mH; uniform vec3 uHair; uniform float uHairA; uniform float uHairL;`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        { float h = texture2D(mH, vMapUv).r; vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          vec3 ht = mix(vec3(dot(uHair, vec3(0.2126, 0.7152, 0.0722))), uHair, 0.82);
          vec3 hc = ht * clamp(pow(l / max(uHairL, 0.01), 0.8), 0.0, 2.6);
          diffuseColor.rgb = mix(c, min(hc, vec3(1.0)), h * uHairA); }`);
    };
    const bodyMat = new THREE.MeshStandardMaterial({ map: body, roughness: 0.8, metalness: 0 });
    gltf.scene.traverse((m) => {
      if (!m.isMesh) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const mm = mats.map((x) => (x.name === 'head' ? headMat : x.name === 'opacity' ? hairMat : bodyMat));
      m.material = mm.length === 1 ? mm[0] : mm;
      m.frustumCulled = false;
    });
    return (cache[id] = { scene: gltf.scene, hairL: M.hairL });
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
      U.uSkin.value.lerp(goalSkin, k);
      if (!opts.reduce && now - lastUser > 2600) { const s = (now - t0) / 1000; pivot.rotation.y = lerp(pivot.rotation.y, Math.sin(s * 0.45) * 0.5, 0.03); }
      controls.update(); renderer.render(scene, cam);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  const api = {
    canvas,
    attach(el) {
      if (host === el) return; if (host) { ro.unobserve(host); io.unobserve(host); }
      host = el; el.appendChild(canvas); size = [0, 0]; ro.observe(el); io.observe(el); resize(); loop();
    },
    async setStyle(key) {
      key = HAIRSTYLE_MODELS[key] ? key : 'long'; if (key === curKey || key === loadingKey) return; loadingKey = key;
      canvas.classList.add('swap'); if (opts.onLoading) opts.onLoading(true);
      try {
        const m = await loadModel(key); if (loadingKey !== key) return;
        await new Promise((r) => setTimeout(r, current ? 260 : 0));
        if (current) pivot.remove(current.scene);
        pivot.add(m.scene); current = m; curKey = key; U.uHairL.value = m.hairL;
      } catch (e) { if (opts.onError) opts.onError(e); }
      finally { if (loadingKey === key) loadingKey = ''; canvas.classList.remove('swap'); if (opts.onLoading) opts.onLoading(false); }
    },
    // L: {lips, eyes, brows, lashes, blush, skin(glow), hair, hairstyle, skinTone}
    setLook(L = {}) {
      const set = (n, hex, on, amt = 1) => { if (on) goalCol[n].copy(hex3(hex, THREE)); goal[n + 'A'] = on ? amt : 0; };
      set('uLip', L.lips, !!L.lips); set('uEye', L.eyes, !!L.eyes); set('uBlush', L.blush, !!L.blush); set('uBrow', L.brows, !!L.brows);
      set('uHair', L.hair, !!L.hair);
      goal.uLiner = L.lashes ? 1 : 0; goal.uGlow = L.skin ? 1 : 0;
      const tone = SKIN_TONES.find((s) => s.id === (L.skinTone || '')) || SKIN_TONES[0]; goalSkin.set(...tone.tint);
      api.setStyle(L.hairstyle || opts.defaultStyle || 'long');
    },
    preload(keys) { keys.forEach((k) => loadModel(k).catch(() => {})); },
  };
  return api;
}
