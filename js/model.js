// Model qiz yuzi: tanlangan xizmatlarga qarab ko‘rinish o‘zgaradi. Qatlamlar 3D chuqurlikda turadi,
// barmoq/sichqoncha bilan yoki o‘zi sekin buriladi.
import { esc } from './util.js';

export const LOOK_TYPES = [
  { id: 'lips', uz: 'Lab rangi', ru: 'Цвет губ', color: true },
  { id: 'eyes', uz: 'Ko‘z soyasi', ru: 'Тени для век', color: true },
  { id: 'brows', uz: 'Qosh', ru: 'Брови', color: true },
  { id: 'lashes', uz: 'Kiprik', ru: 'Ресницы', color: false },
  { id: 'blush', uz: 'Upa-rumyana', ru: 'Румяна', color: true },
  { id: 'skin', uz: 'Yuz terisi (yorqinlik)', ru: 'Сияние кожи', color: false },
  { id: 'hair', uz: 'Soch rangi', ru: 'Цвет волос', color: true },
  { id: 'hairstyle', uz: 'Soch turmagi', ru: 'Причёска', color: false, values: true },
  { id: 'nails', uz: 'Tirnoq rangi', ru: 'Цвет ногтей', color: true },
];
export const HAIRSTYLES = [
  { id: 'long', uz: 'Uzun to‘g‘ri', ru: 'Длинные прямые' },
  { id: 'waves', uz: 'To‘lqinli', ru: 'Локоны' },
  { id: 'bob', uz: 'Kalta (kare)', ru: 'Каре' },
  { id: 'updo', uz: 'Yig‘ma (pricheska)', ru: 'Собранная причёска' },
  { id: 'ponytail', uz: 'Dumcha (ot dumi)', ru: 'Хвост' },
  { id: 'short', uz: 'Qisqa (piksi)', ru: 'Короткая (пикси)' },
];
const SVG_STYLE = { ponytail: 'updo', short: 'bob' };
// Mijoz sinab ko‘radigan ranglar
export const SHADES = {
  lips: [['#b3264b', 'malina', 'малиновый'], ['#d0506a', 'pushti', 'розовый'], ['#8e1c3b', 'vishnya', 'вишнёвый'], ['#c97a6d', 'nude', 'нюд'], ['#c0392b', 'qizil', 'красный']],
  eyes: [['#c99a86', 'bej', 'бежевый'], ['#7d4a63', 'olxo‘ri', 'сливовый'], ['#a8774f', 'bronza', 'бронзовый'], ['#5b6b8a', 'kulrang-ko‘k', 'серо-синий'], ['#d6a3a8', 'atirgul', 'розовый']],
  brows: [['#3b2418', 'to‘q jigarrang', 'тёмно-коричневый'], ['#6b4630', 'jigarrang', 'коричневый'], ['#1f1614', 'qora', 'чёрный']],
  blush: [['#ee8f9b', 'pushti', 'розовый'], ['#f2a48c', 'shaftoli', 'персиковый'], ['#d9757f', 'atirgul', 'розовый тёмный']],
  hair: [['#2c1a14', 'to‘q kashtan', 'тёмный каштан'], ['#7a3b2a', 'mis-kashtan', 'медный каштан'], ['#a5683c', 'karamel', 'карамель'], ['#d1a36a', 'oltin sariq', 'золотистый блонд'], ['#5a2330', 'qizg‘ish olcha', 'вишнёвый']],
  nails: [['#b0123f', 'malina', 'малиновый'], ['#e8b4b8', 'pudra', 'пудровый'], ['#2b1d23', 'qora', 'чёрный'], ['#c0392b', 'qizil', 'красный'], ['#f3d9c7', 'nude', 'нюд']],
};
export const shadeName = (type, hex, lang) => { const s = (SHADES[type] || []).find((x) => x[0].toLowerCase() === String(hex).toLowerCase()); return s ? (lang === 'ru' ? s[2] : s[1]) : ''; };

const SKIN = '#f2d0be', SKIN_SH = '#e0b09b', SKIN_HI = '#fbe7dc', HAIR0 = '#2c1a14';
const shade = (hex, k) => { // k<0 qoraytirish, k>0 oqartirish
  const n = parseInt(String(hex).slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = (c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  return '#' + [f(r), f(g), f(b)].map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0')).join('');
};

// --- soch shakllari (orqa qatlam) ---
const BACK = {
  long: 'M200,58 C116,58 80,128 84,214 C88,300 72,382 62,458 C96,476 138,468 150,444 C140,380 130,300 130,232 L270,232 C270,300 260,380 250,444 C262,468 304,476 338,458 C328,382 312,300 316,214 C320,128 284,58 200,58 Z',
  waves: 'M200,58 C114,58 78,128 82,212 C84,262 68,292 80,330 C90,362 66,392 74,428 C82,462 126,474 150,446 C134,410 154,380 138,350 C124,320 140,280 130,232 L270,232 C260,280 276,320 262,350 C246,380 266,410 250,446 C274,474 318,462 326,428 C334,392 310,362 320,330 C332,292 316,262 318,212 C322,128 286,58 200,58 Z',
  bob: 'M200,60 C118,60 82,128 84,214 C86,268 92,316 108,344 C126,356 146,346 142,322 L258,322 C254,346 274,356 292,344 C308,316 314,268 316,214 C318,128 282,60 200,60 Z',
  updo: 'M200,80 C132,80 102,132 104,200 C106,228 110,246 116,258 L284,258 C290,246 294,228 296,200 C298,132 268,80 200,80 Z',
};
// --- old soch (peshona ustidagi qatlam) ---
const FRONT = {
  long: 'M200,70 C138,68 102,122 106,196 C116,150 152,116 214,110 C252,108 284,132 294,184 C298,120 262,70 200,70 Z',
  waves: 'M200,70 C136,68 100,124 104,200 C112,156 148,118 212,110 C250,106 286,130 296,190 C300,120 264,70 200,70 Z',
  bob: 'M200,72 C140,70 104,124 108,198 C126,150 160,122 222,114 C256,112 284,140 292,192 C296,124 260,72 200,72 Z',
  updo: 'M200,86 C146,84 114,128 116,182 C134,146 166,124 210,120 C246,118 276,138 286,178 C288,128 256,86 200,86 Z',
};

function hairDefs(id, c) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(c, 0.22)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, -0.35)}"/></linearGradient>`;
}
const strands = (style, c) => {
  const s = shade(c, 0.3);
  if (style === 'updo') return `<path d="M150,120 C175,100 225,98 252,116" stroke="${s}" stroke-width="2" fill="none" opacity=".5"/>`;
  return `<path d="M150,118 C168,104 196,100 222,104" stroke="${s}" stroke-width="2" fill="none" opacity=".55"/><path d="M128,170 C140,140 166,120 200,114" stroke="${s}" stroke-width="1.6" fill="none" opacity=".4"/>`;
};

function layerBack(L, u) {
  const style = SVG_STYLE[L.hairstyle] || L.hairstyle || 'long', c = L.hair || HAIR0;
  const bun = style === 'updo' ? `<circle cx="200" cy="66" r="40" fill="url(#hb${u})"/><path d="M172,62 C182,44 214,40 226,58 C216,52 190,52 180,70" stroke="${shade(c, 0.3)}" stroke-width="2" fill="none" opacity=".6"/>` : '';
  const wave = style === 'waves' ? `<path d="M92,300 C104,330 88,360 98,392" stroke="${shade(c, 0.3)}" stroke-width="2" fill="none" opacity=".45"/><path d="M308,300 C296,330 312,360 302,392" stroke="${shade(c, 0.3)}" stroke-width="2" fill="none" opacity=".45"/>` : '';
  return `<svg viewBox="0 0 400 520" aria-hidden="true"><defs>${hairDefs('hb' + u, c)}</defs>${bun}<path d="${BACK[style]}" fill="url(#hb${u})"/>${wave}</svg>`;
}
function layerBody() {
  return `<svg viewBox="0 0 400 520" aria-hidden="true"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SKIN}"/><stop offset="1" stop-color="${SKIN_SH}"/></linearGradient></defs>
  <path d="M163,292 C166,332 162,364 152,396 L248,396 C238,364 234,332 237,292 Z" fill="url(#sk)"/>
  <path d="M40,520 C50,446 108,412 158,392 L242,392 C292,412 350,446 360,520 Z" fill="${SKIN}"/>
  <path d="M168,316 C186,344 214,344 232,316 C226,350 176,350 168,316 Z" fill="${SKIN_SH}" opacity=".55"/>
  <path d="M146,402 C168,410 186,412 200,412 C214,412 232,410 254,402" stroke="${SKIN_SH}" stroke-width="2" fill="none" opacity=".6"/>
  <path d="M40,520 C48,476 78,452 110,442 C150,470 250,470 290,442 C322,452 352,476 360,520 Z" fill="#f3dce2"/>
  <path d="M110,442 C150,470 250,470 290,442" stroke="#e3bcc6" stroke-width="2" fill="none"/></svg>`;
}
function layerFace(L) {
  const glow = L.skin ? `<radialGradient id="gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` : '';
  return `<svg viewBox="0 0 400 520" aria-hidden="true"><defs>
    <radialGradient id="fc" cx=".46" cy=".42" r=".62"><stop offset="0" stop-color="${L.skin ? shade(L.skin, 0.25) : SKIN_HI}"/><stop offset=".7" stop-color="${L.skin || SKIN}"/><stop offset="1" stop-color="${SKIN_SH}"/></radialGradient>${glow}</defs>
    <ellipse cx="111" cy="226" rx="10" ry="20" fill="${SKIN_SH}"/><ellipse cx="289" cy="226" rx="10" ry="20" fill="${SKIN_SH}"/>
    <path d="M200,92 C258,92 290,140 288,205 C286,262 252,318 200,338 C148,318 114,262 112,205 C110,140 142,92 200,92 Z" fill="url(#fc)"/>
    ${L.skin ? `<ellipse cx="150" cy="246" rx="34" ry="20" fill="url(#gl)" opacity=".7"/><ellipse cx="250" cy="246" rx="34" ry="20" fill="url(#gl)" opacity=".7"/><ellipse cx="200" cy="150" rx="46" ry="24" fill="url(#gl)" opacity=".55"/><path d="M200,228 L200,262" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/>` : ''}
  </svg>`;
}
function eye(cx, flip, L) {
  const s = flip ? -1 : 1, x = (v) => cx + s * v; // v: markazdan masofa
  const lidUp = `M${x(-30)},217 C${x(-16)},199 ${x(14)},198 ${x(28)},214`;
  const shape = `M${x(-30)},217 C${x(-16)},200 ${x(14)},199 ${x(28)},214 C${x(14)},225 ${x(-16)},227 ${x(-30)},217 Z`;
  const sh = L.eyes ? `<path d="M${x(-32)},216 C${x(-22)},188 ${x(18)},186 ${x(30)},212 C${x(16)},198 ${x(-18)},199 ${x(-32)},216 Z" fill="${L.eyes}" opacity=".8"/><path d="M${x(-32)},216 C${x(-22)},194 ${x(18)},192 ${x(30)},212" stroke="${shade(L.eyes, -0.3)}" stroke-width="3" fill="none" opacity=".5"/>` : `<path d="M${x(-30)},214 C${x(-18)},200 ${x(14)},198 ${x(28)},212" stroke="${SKIN_SH}" stroke-width="5" fill="none" opacity=".6"/>`;
  const long = !!L.lashes, n = long ? 7 : 4, lc = '#1a1214';
  let lashes = '';
  for (let i = 0; i < n; i++) { // kiprik ko‘zning tashqi burchagidan boshlanadi va tashqariga-yuqoriga qaraydi
    const t = long ? 0.02 + i * 0.075 : 0.03 + i * 0.1;
    const px = (1 - t) ** 3 * x(-30) + 3 * (1 - t) ** 2 * t * x(-16) + 3 * (1 - t) * t * t * x(14) + t ** 3 * x(28);
    const py = (1 - t) ** 3 * 217 + 3 * (1 - t) ** 2 * t * 199 + 3 * (1 - t) * t * t * 198 + t ** 3 * 214;
    const th = ((long ? 30 : 38) + i * (long ? 10 : 13)) * (Math.PI / 180), len = long ? 14 - i * 0.9 : 7 - i * 0.6;
    const dx = -s * Math.cos(th) * len, dy = -Math.sin(th) * len;
    lashes += `<path d="M${px.toFixed(1)},${py.toFixed(1)} q${(dx * 0.25).toFixed(1)},${(dy * 0.75).toFixed(1)} ${dx.toFixed(1)},${dy.toFixed(1)}" stroke="${lc}" stroke-width="${long ? 1.7 : 1.3}" fill="none" stroke-linecap="round"/>`;
  }
  return `${sh}<path d="${shape}" fill="#fff"/><clipPath id="ec${flip ? 1 : 0}"><path d="${shape}"/></clipPath>
    <g clip-path="url(#ec${flip ? 1 : 0})"><circle cx="${x(0)}" cy="213" r="10" fill="#5a3a2c"/><circle cx="${x(0)}" cy="213" r="5" fill="#1d1210"/><circle cx="${x(-3)}" cy="209" r="2.4" fill="#fff"/></g>
    <path d="${lidUp}" stroke="${lc}" stroke-width="${long ? 3.4 : 2.4}" fill="none" stroke-linecap="round"/>${lashes}
    <path d="M${x(-26)},221 C${x(-12)},228 ${x(12)},226 ${x(24)},218" stroke="${SKIN_SH}" stroke-width="1.2" fill="none"/>
    <path d="M${x(-26)},205 C${x(-12)},193 ${x(12)},193 ${x(24)},204" stroke="${SKIN_SH}" stroke-width="1.4" fill="none" opacity=".7"/>`;
}
function layerFeatures(L) {
  const bc = L.brows || '#5b3b2c', bw = L.brows ? 6.5 : 4.5;
  const brow = (f) => { const s = f ? -1 : 1, x = (v) => 200 + s * v; return `<path d="M${x(-70)},191 C${x(-56)},${L.brows ? 174 : 178} ${x(-30)},${L.brows ? 171 : 175} ${x(-8)},183" stroke="${bc}" stroke-width="${bw}" fill="none" stroke-linecap="round" opacity="${L.brows ? 0.95 : 0.8}"/>`; };
  const lc = L.lips || '#cf8681', lcD = shade(lc, -0.25), lcH = shade(lc, 0.35);
  const blush = L.blush ? `<radialGradient id="bl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${L.blush}" stop-opacity=".75"/><stop offset="1" stop-color="${L.blush}" stop-opacity="0"/></radialGradient>` : '';
  return `<svg viewBox="0 0 400 520" aria-hidden="true"><defs>${blush}</defs>
    ${L.blush ? `<ellipse cx="146" cy="258" rx="32" ry="22" fill="url(#bl)"/><ellipse cx="254" cy="258" rx="32" ry="22" fill="url(#bl)"/>` : ''}
    ${brow(false)}${brow(true)}
    <g transform="translate(-37,0)">${eye(200, false, L)}</g><g transform="translate(37,0)">${eye(200, true, L)}</g>
    <path d="M206,236 C208,250 212,258 213,264 C208,269 199,270 192,267" stroke="${SKIN_SH}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".85"/>
    <path d="M186,266 C190,262 194,264 196,267 M204,267 C206,264 210,262 214,266" stroke="${shade(SKIN_SH, -0.15)}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".7"/>
    <path d="M170,294 C182,285 192,283 200,289 C208,283 218,285 230,294 C214,298 186,298 170,294 Z" fill="${lcD}"/>
    <path d="M170,294 C184,313 216,313 230,294 C214,300 186,300 170,294 Z" fill="${lc}"/>
    <path d="M186,303 C194,307 206,307 214,303" stroke="${lcH}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/>
    <path d="M170,294 C186,297 214,297 230,294" stroke="${shade(lc, -0.45)}" stroke-width="1.4" fill="none" opacity=".7"/>
  </svg>`;
}
function layerFront(L, u) {
  const style = SVG_STYLE[L.hairstyle] || L.hairstyle || 'long', c = L.hair || HAIR0;
  return `<svg viewBox="0 0 400 520" aria-hidden="true"><defs>${hairDefs('hf' + u, c)}</defs><path d="${FRONT[style]}" fill="url(#hf${u})"/>${strands(style, c)}</svg>`;
}
function layerHand(L) {
  if (!L.nails) return '';
  const nc = L.nails, f = (x, y, h, r) => `<g transform="rotate(${r} ${x} ${y + h})"><rect x="${x - 10}" y="${y}" width="20" height="${h}" rx="10" fill="${SKIN}" stroke="${SKIN_SH}" stroke-width="1"/><rect x="${x - 6.5}" y="${y + 3}" width="13" height="16" rx="6.5" fill="${nc}"/><rect x="${x - 3.5}" y="${y + 5}" width="3" height="8" rx="1.5" fill="#fff" opacity=".45"/></g>`;
  return `<svg viewBox="0 0 400 520" aria-hidden="true"><g class="hand">
    <path d="M262,520 C256,486 262,458 282,446 C300,436 330,438 344,452 C356,470 356,498 352,520 Z" fill="${SKIN}"/>
    ${f(284, 400, 62, -9)}${f(303, 390, 70, -3)}${f(321, 394, 66, 3)}${f(338, 408, 54, 9)}
    <g transform="rotate(-48 266 470)"><rect x="257" y="430" width="18" height="50" rx="9" fill="${SKIN}"/><rect x="259.5" y="433" width="13" height="15" rx="6.5" fill="${nc}"/></g>
    <path d="M276,470 C290,462 320,462 340,470" stroke="${SKIN_SH}" stroke-width="1.6" fill="none" opacity=".6"/></g></svg>`;
}

let seq = 0;
// el: konteyner; L: {lips, eyes, brows, lashes, blush, skin, hair, hairstyle, nails}
export function renderModel(el, L = {}) {
  const u = ++seq;
  el.innerHTML = `<div class="m3d"><div class="m3d-stage">
    <div class="m3d-l" style="--z:-34px">${layerBack(L, u)}</div>
    <div class="m3d-l" style="--z:-8px">${layerBody()}</div>
    <div class="m3d-l" style="--z:10px">${layerFace(L)}</div>
    <div class="m3d-l" style="--z:22px">${layerFeatures(L)}</div>
    <div class="m3d-l" style="--z:34px">${layerFront(L, u)}</div>
    ${L.nails ? `<div class="m3d-l" style="--z:60px">${layerHand(L)}</div>` : ''}
  </div></div>`;
}

// 3D egilish: barmoq/sichqoncha bilan buriladi; harakat bo‘lmasa o‘zi sekin tebranadi
export function attachTilt(host) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rx = 0, ry = 0, tx = 0, ty = 0, last = 0, raf = 0, t0 = performance.now();
  const stage = () => host.querySelector('.m3d-stage');
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (now - last > 2500 && !reduce) { const k = (now - t0) / 1000; tx = Math.sin(k * 0.6) * 9; ty = Math.sin(k * 0.4) * 3; }
    rx += (ty - rx) * 0.08; ry += (tx - ry) * 0.08;
    const s = stage(); if (s) s.style.transform = `rotateX(${(-rx).toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  };
  const move = (cx, cy) => { const r = host.getBoundingClientRect(); tx = ((cx - r.left) / r.width - 0.5) * 34; ty = ((cy - r.top) / r.height - 0.5) * 18; last = performance.now(); };
  host.addEventListener('pointermove', (e) => move(e.clientX, e.clientY));
  host.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY); }, { passive: true });
  if (reduce) { const s = stage(); if (s) s.style.transform = 'none'; return; }
  const io = new IntersectionObserver((es) => { es.forEach((x) => { if (x.isIntersecting) { if (!raf) raf = requestAnimationFrame(loop); } else { cancelAnimationFrame(raf); raf = 0; } }); });
  io.observe(host);
}

// Tanlangan xizmatlardan ko‘rinish to‘plash; mijoz tanlagan rang (over) ustun
export function lookFrom(services, over = {}) {
  const L = {};
  services.forEach((s) => {
    const k = s.look; if (!k || !k.type) return;
    if (k.type === 'hairstyle') L.hairstyle = k.value || 'waves';
    else if (k.type === 'lashes') L.lashes = true;
    else if (k.type === 'skin') L.skin = k.color || '#ffe0d6';
    else L[k.type] = over[k.type] || k.color || (SHADES[k.type] || [[null]])[0][0];
  });
  if (over.hairstyle) L.hairstyle = over.hairstyle;
  if (over.hairColor) L.hair = over.hairColor;
  if (over.skinTone) L.skinTone = over.skinTone;
  return L;
}
export const lookTypeName = (id, lang) => { const t = LOOK_TYPES.find((x) => x.id === id); return t ? t[lang] : id; };
export const styleName = (id, lang) => { const h = HAIRSTYLES.find((x) => x.id === id); return h ? h[lang] : ''; };
export { esc as _esc };
