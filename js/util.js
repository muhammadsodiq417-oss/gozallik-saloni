import { MONTHS, DAYS_SHORT, T } from './i18n.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const money = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
export const priceText = (s, lang) => `${money(s.price)} ${T[lang].sum}${s.from ? (lang === 'uz' ? T.uz.from : '') : ''}`.replace(/^/, s.from && lang === 'ru' ? T.ru.from + ' ' : '');
export const durText = (m, lang) => {
  m = Number(m) || 0; const h = Math.floor(m / 60), r = m % 60, t = T[lang];
  return h ? `${h} ${t.hour}${r ? ' ' + r + ' ' + t.min : ''}` : `${r} ${t.min}`;
};

// Sana kaliti: YYYY-MM-DD (mahalliy vaqt bo‘yicha)
const p2 = (n) => String(n).padStart(2, '0');
export const dkey = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const toMin = (hm) => { const [h, m] = String(hm || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
export const toHM = (m) => `${p2(Math.floor(m / 60))}:${p2(m % 60)}`;
export const dateText = (k, lang, withDay = true) => {
  const d = fromKey(k); const base = `${d.getDate()}-${MONTHS[lang][d.getMonth()]}`;
  const txt = lang === 'ru' ? `${d.getDate()} ${MONTHS.ru[d.getMonth()]}` : base;
  return withDay ? `${txt}, ${DAYS_SHORT[lang][d.getDay()].toLowerCase()}` : txt;
};

// Ish vaqti: hours[0..6] (0 = yakshanba) → {open, close, off}
export const dayHours = (settings, d) => {
  const h = (settings.hours || [])[d.getDay()] || {};
  return { open: h.open || '09:00', close: h.close || '20:00', off: !!h.off };
};

// Shu xizmatni bajaradigan faol stilistlar
export const mastersFor = (masters, svc) => masters.filter((m) => m.on !== false && (!svc || !m.cats || !m.cats.length || m.cats.includes(svc.cat)));

// Bo‘sh vaqtlar: [{t:'10:00', free:true}]
export function slotsFor({ settings, svc, masterId, dateKey, busy, masters, now = new Date() }) {
  const d = fromKey(dateKey); const h = dayHours(settings, d);
  if (h.off || !svc) return [];
  const step = Number(settings.step) || 30, dur = Number(svc.dur) || step;
  const open = toMin(h.open), close = toMin(h.close);
  const isToday = dateKey === dkey(now);
  const minStart = isToday ? now.getHours() * 60 + now.getMinutes() + 30 : -1;
  const pool = masterId ? masters.filter((m) => m.id === masterId) : mastersFor(masters, svc);
  const cap = Math.max(1, pool.length);
  const dayBusy = busy.filter((b) => b.date === dateKey);
  const out = [];
  for (let t = open; t + dur <= close; t += step) {
    if (t < minStart) continue;
    const over = dayBusy.filter((b) => { const s = toMin(b.time), e = s + (Number(b.dur) || step); return s < t + dur && t < e; });
    let free;
    if (masterId) free = !over.some((b) => b.master === masterId);
    else {
      const ids = new Set(pool.map((m) => m.id));
      const taken = over.filter((b) => !b.master || ids.has(b.master)).length;
      free = taken < cap;
    }
    out.push({ t: toHM(t), free });
  }
  return out;
}

// Telefon: +998 XX XXX XX XX
export const phoneDigits = (v) => { let d = String(v || '').replace(/\D/g, ''); if (d.startsWith('998')) d = d.slice(3); return d.slice(0, 9); };
export const phoneFmt = (v) => {
  const d = phoneDigits(v); let s = '+998';
  if (d.length) s += ' ' + d.slice(0, 2); if (d.length > 2) s += ' ' + d.slice(2, 5);
  if (d.length > 5) s += ' ' + d.slice(5, 7); if (d.length > 7) s += ' ' + d.slice(7, 9);
  return s;
};
export const telHref = (v) => { const d = phoneDigits(v); return d.length === 9 ? 'tel:+998' + d : ''; };
export const instaHref = (v) => {
  v = String(v || '').trim(); if (!v) return '';
  if (/^https:\/\//i.test(v)) return v;
  return 'https://instagram.com/' + v.replace(/^@/, '').replace(/[^\w.]/g, '');
};
export const instaName = (v) => { v = String(v || '').trim(); const m = v.match(/instagram\.com\/([\w.]+)/i); return '@' + (m ? m[1] : v.replace(/^@/, '')); };
export const safeUrl = (v) => (/^https:\/\//i.test(String(v || '').trim()) ? String(v).trim() : '');

// Rasmni kichraytirish (admin yuklagan foto): max tomoni `max` px, JPEG
export function shrinkImage(file, max = 1000, q = 0.8) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', q));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Rasmni o‘qib bo‘lmadi')); };
    img.src = url;
  });
}
export const isImg = (v) => typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(v);

// Trendlar foizi: oxirgi `days` kundagi (bekor qilinmagan) bronlarning necha foizida trenddagi hamma xizmat bor
export function trendStats(bookings, trends, days = 60) {
  const from = dkey(addDays(new Date(), -days));
  const list = (bookings || []).filter((b) => b.status !== 'bekor' && b.date >= from);
  const n = list.length;
  return (trends || []).map((tr) => {
    const k = n ? list.filter((b) => (tr.svcIds || []).length && tr.svcIds.every((id) => (b.svcIds || []).includes(id))).length : 0;
    return { ...tr, pct: n ? Math.round((k / n) * 1000) / 10 : 0, count: k, total: n };
  });
}
// Bronlardan eng ko‘p uchraydigan xizmatlar to‘plami (kamida 2 ta xizmat, kamida 2 marta)
export function comboSuggestions(bookings, days = 60, limit = 5) {
  const from = dkey(addDays(new Date(), -days)); const m = new Map();
  (bookings || []).filter((b) => b.status !== 'bekor' && b.date >= from && (b.svcIds || []).length >= 2).forEach((b) => {
    const k = [...b.svcIds].sort().join('|'); m.set(k, (m.get(k) || 0) + 1);
  });
  return [...m.entries()].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]).slice(0, limit).map(([k, c]) => ({ svcIds: k.split('|'), count: c }));
}
